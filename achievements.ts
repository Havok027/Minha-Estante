import { getAchPending, syncAchievements } from "./api";
import type { AchItem } from "./types";

const sleep = (ms: number) => new Promise<void>((r) => setTimeout(r, ms));
const WORKERS = 4;

/** Cache de conquistas que o próprio cliente Steam mantém (barato, sem rede). */
function fromCache(appid: number): AchItem | null {
  try {
    const e = (window as any).appAchievementProgressCache?.m_achievementProgress?.mapCache?.get?.(appid);
    if (e && Number(e.total) > 0) {
      const total = Number(e.total);
      const unlocked = e.all_unlocked ? total : Number(e.unlocked) || 0;
      return { appid, total, unlocked };
    }
  } catch {
    /* sem cache */
  }
  return null;
}

/** Pede as conquistas ao cliente Steam (funciona até para jogos não instalados). */
async function onDemand(appid: number): Promise<AchItem | null> {
  try {
    const p = (window as any).SteamClient?.Apps?.GetMyAchievementsForApp?.(String(appid));
    if (!p || typeof p.then !== "function") return null;
    const timeout = new Promise<never>((_, rej) => setTimeout(() => rej(new Error("timeout")), 5000));
    const r: any = await Promise.race([p, timeout]);
    if (r?.result !== 1) return null;
    const list: any[] = r.data?.rgAchievements ?? [];
    return { appid, total: list.length, unlocked: list.filter((a) => a.bAchieved).length };
  } catch {
    return null;
  }
}

export interface AchRound {
  pending: number;
  saved: number;
  promoted: number[];
  tried: number[];
}

/**
 * Uma rodada: lê as conquistas dos jogos que ainda faltam e manda ao backend.
 * `skip` guarda os jogos que já falharam nesta execução, para não travarem a fila.
 */
export async function collectAchievements(limit = 40, skip: number[] = []): Promise<AchRound> {
  const pending = await getAchPending(limit, skip);
  const items: AchItem[] = [];
  let next = 0;
  const worker = async () => {
    while (next < pending.length) {
      const p = pending[next++];
      const it = fromCache(p.appid) ?? (await onDemand(p.appid));
      if (it) items.push(it);
      await sleep(60);
    }
  };
  await Promise.all(Array.from({ length: Math.min(WORKERS, pending.length) }, worker));
  const tried = pending.map((p) => p.id);
  if (!items.length) return { pending: pending.length, saved: 0, promoted: [], tried };
  const r = await syncAchievements(items);
  return { pending: pending.length, saved: r.saved, promoted: r.promoted, tried };
}
