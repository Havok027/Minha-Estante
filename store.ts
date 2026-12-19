import { addEventListener, removeEventListener, toaster } from "@decky/api";
import { useEffect, useState } from "react";
import { collectAchievements } from "./achievements";
import { disposeDream } from "./dreamStore";
import { cleanIds } from "./batchLogic";
import type { BatchOp } from "./batchLogic";
import {
  addManual, batchUpdate, deleteGame, dismissCandidate, getGames, getSettings, readSteamLibrary,
  reorderGames, resetProgress, restoreDismissed, setCover, setPlatform, setSetting, setStatus, setTabOrder, startHltb, syncSteam,
} from "./api";
import { setLanguagePref, t } from "./i18n";
import type { LangPref } from "./i18n";
import type { Game, Platform, Status, SyncResult } from "./types";

export interface HltbProgress {
  done: number;
  total: number;
}

let games: Game[] = [];
let settings: Record<string, string> = {};
let progress: HltbProgress | null = null;
let loaded = false;
const subs = new Set<() => void>();
const emit = () => subs.forEach((f) => f());

function useTick(): void {
  const [, bump] = useState(0);
  useEffect(() => {
    const f = () => bump((n) => n + 1);
    subs.add(f);
    return () => {
      subs.delete(f);
    };
  }, []);
}

let tabRequest: string | null = null;
let tabSeq = 0;

/** Pede à estante para abrir uma aba (acesso rápido a partir do menu rápido ou da visão geral). */
export function requestTab(id: string): void {
  tabRequest = id;
  tabSeq++;
  emit();
}

export function takeTabRequest(): string | null {
  const id = tabRequest;
  tabRequest = null;
  return id;
}

/** Número do último pedido de aba; muda a cada pedido, mesmo repetido. */
export function useTabRequest(): number {
  useTick();
  return tabSeq;
}

export function useGames(): Game[] {
  useTick();
  useEffect(() => {
    if (!loaded) refreshGames().catch(() => undefined);
  }, []);
  return games;
}

export function useSettings(): Record<string, string> {
  useTick();
  return settings;
}

export function useHltbProgress(): HltbProgress | null {
  useTick();
  return progress;
}

export async function refreshGames(): Promise<void> {
  const before = loaded ? games : null;
  games = await getGames();
  loaded = true;
  emit();
  if (before) notifyAutoMoves(before, games);
}

/** Avisa pela Steam quando o filtro automático mudou o estado de um jogo que já estava na lista. */
function notifyAutoMoves(before: Game[], after: Game[]): void {
  const prev = new Map(before.map((g) => [g.id, g]));
  const moved = after.filter((g) => {
    const old = prev.get(g.id);
    return !!old && !!g.auto_status && old.status !== g.status && (g.status === "playing" || g.status === "queue" || g.status === "dropped");
  });
  if (moved.length === 0) return;
  const title = t("auto_moved_title");
  if (moved.length > 3) {
    toaster.toast({ title, body: t("auto_moved_many", { n: moved.length }) });
    return;
  }
  const dropDays = (from: string | null | undefined): number =>
    from === "playing"
      ? parseInt(settings.rule_auto_drop_play_days ?? "", 10) || 30
      : parseInt(settings.rule_auto_drop_queue_days ?? "", 10) || 60;
  for (const g of moved) {
    if (g.status === "dropped") {
      toaster.toast({ title, body: t("auto_dropped_one", { name: g.name, d: dropDays(prev.get(g.id)?.status) }) });
      continue;
    }
    const left = !!prev.get(g.id)?.hltb_dismissed && !g.hltb_dismissed;
    toaster.toast({ title, body: t(left ? "auto_moved_ignored" : "auto_moved_one", { name: g.name, status: t(`st_${g.status}`) }) });
  }
}

export function applyGame(g: Game): void {
  games = games.map((x) => (x.id === g.id ? g : x));
  emit();
}

export async function changeStatus(id: number, status: Status | null): Promise<void> {
  const g = await setStatus(id, status);
  if (g) applyGame(g);
}

export async function changeCover(id: number, url: string | null): Promise<void> {
  const g = await setCover(id, url);
  if (g) applyGame(g);
}

export async function changePlatform(id: number, platform: Platform): Promise<void> {
  const g = await setPlatform(id, platform);
  if (g) applyGame(g);
}

/** Aplica a mesma mudança a vários jogos (uma chamada ao backend) e atualiza só os que mudaram. */
export async function applyBatch(ids: number[], op: BatchOp): Promise<number> {
  const list = cleanIds(ids);
  if (!list.length) return 0;
  const rows = await batchUpdate(list, op);
  if (rows.length) {
    const byId = new Map(rows.map((g) => [g.id, g]));
    games = games.map((g) => byId.get(g.id) ?? g);
    emit();
  }
  return rows.length;
}

/** Aplica a nova ordem (ids na ordem em que aparecem na tela) e guarda no backend. */
export async function moveGames(ids: number[]): Promise<void> {
  const rows = await reorderGames(ids);
  const pos = new Map(rows.map((r) => [r.id, r.sort_order]));
  games = games.map((g) => (pos.has(g.id) ? { ...g, sort_order: pos.get(g.id) as number } : g));
  emit();
}

export async function ignoreCandidate(id: number): Promise<void> {
  const g = await dismissCandidate(id);
  if (g) applyGame(g);
}

/** Desfaz o Ignorar de todos os jogos e recarrega a lista. */
export async function restoreIgnored(): Promise<number> {
  const n = await restoreDismissed();
  if (n) await refreshGames();
  return n;
}

/** Tira da estante como o "Ignorar" de Para decidir: o jogo fica só na Biblioteca. */
export async function takeOffShelf(id: number): Promise<void> {
  await changeStatus(id, null);
  await ignoreCandidate(id);
}

export async function createManual(name: string, platform: Platform, status: Status | null = null): Promise<void> {
  const g = await addManual(name, platform, status);
  games = [...games, g];
  emit();
}

export async function removeGame(id: number): Promise<void> {
  if (await deleteGame(id)) {
    games = games.filter((x) => x.id !== id);
    emit();
  }
}

export async function saveSetting(key: string, value: string): Promise<void> {
  await setSetting(key, value);
  settings = { ...settings, [key]: value };
  emit();
}

/** Salva a ordem das abas (validada no backend) e atualiza a tela na hora. */
export async function saveTabOrder(order: string[]): Promise<void> {
  const clean = await setTabOrder(order);
  settings = { ...settings, tab_order: JSON.stringify(clean) };
  emit();
}

export async function saveLanguage(pref: LangPref): Promise<void> {
  setLanguagePref(pref);
  await saveSetting("language", pref);
}

/** Pede ao backend para buscar os tempos no HLTB (em segundo plano, com progresso por evento). */
export async function startHltbJob(ids: number[] = []): Promise<void> {
  try {
    await startHltb(ids);
  } catch (e) {
    console.warn("[Minha Estante] HLTB", e);
  }
}

let syncing = false;
let timer: ReturnType<typeof setTimeout> | undefined;

export async function runSync(): Promise<SyncResult | null> {
  if (syncing) return null;
  syncing = true;
  try {
    const items = await readSteamLibrary();
    if (!items.length) return null;
    const r = await syncSteam(items);
    if (r.added || r.updated || r.playing || r.auto || r.removed || !loaded) await refreshGames();
    scheduleAch(1500); // conquistas dos jogos novos ou atualizados
    return r;
  } catch (e) {
    console.error("[Minha Estante] sync falhou", e);
    return null;
  } finally {
    syncing = false;
  }
}

/** Sincronização sob demanda com debounce (sem polling). */
export function scheduleSync(ms = 5000): void {
  if (timer) clearTimeout(timer);
  timer = setTimeout(() => {
    timer = undefined;
    void runSync();
  }, ms);
}

export function cancelSync(): void {
  if (timer) clearTimeout(timer);
  timer = undefined;
  if (achTimer) clearTimeout(achTimer);
  achTimer = undefined;
}

let achRunning = false;
let achTimer: ReturnType<typeof setTimeout> | undefined;

const ACH_BUDGET_MS = 150000;

/** Lê as conquistas em lotes; jogos com 100% viram platinados e entram na estante sozinhos. */
export async function runAchievements(): Promise<void> {
  if (achRunning) return;
  achRunning = true;
  let saved = 0;
  let more = false;
  const promoted = new Set<number>();
  const skip: number[] = [];
  const started = Date.now();
  try {
    for (let round = 0; round < 40; round++) {
      if (Date.now() - started > ACH_BUDGET_MS) {
        more = true;
        break;
      }
      const r = await collectAchievements(40, skip);
      skip.push(...r.tried); // quem falhou não bloqueia os próximos da fila
      saved += r.saved;
      r.promoted.forEach((id) => promoted.add(id));
      if (r.pending < 40) break;
    }
  } catch (e) {
    console.warn("[Minha Estante] conquistas", e);
  } finally {
    achRunning = false;
  }
  if (saved > 0) await refreshGames();
  if (promoted.size > 0) {
    toaster.toast({ title: t("platinum_auto_title"), body: t("platinum_auto_body", { n: promoted.size }) });
  }
  if (more && saved > 0) scheduleAch(5000); // continua de onde parou
}

export function scheduleAch(ms = 3000): void {
  if (achTimer) clearTimeout(achTimer);
  achTimer = setTimeout(() => {
    achTimer = undefined;
    void runAchievements();
  }, ms);
}

export async function syncNow(): Promise<void> {
  const r = await runSync();
  const body =
    r === null ? t("sync_fail") : r.added || r.updated ? t("synced_body", { added: r.added, updated: r.updated }) : t("sync_none");
  toaster.toast({ title: t("synced"), body });
}

/** Reinicia o progresso e lê a biblioteca da Steam de novo. Com wipeHours, os gráficos de horas também zeram. */
export async function resetAll(wipeHours = false): Promise<void> {
  cancelSync();
  for (let i = 0; i < 50 && syncing; i++) await new Promise((r) => setTimeout(r, 200));
  await resetProgress(wipeHours);
  games = [];
  emit();
  const r = await runSync();
  await refreshGames();
  toaster.toast({
    title: t(wipeHours ? "reset_hours_done" : "reset_done"),
    body: r === null ? t("sync_fail") : t("synced_body", { added: r.added, updated: r.updated }),
  });
}

const onProgress = (p: HltbProgress) => {
  progress = p;
  emit();
};
const onDone = () => {
  progress = null;
  emit();
  void refreshGames();
};

export async function initStore(): Promise<void> {
  addEventListener<[HltbProgress]>("hltb_progress", onProgress);
  addEventListener<[unknown]>("hltb_done", onDone);
  addEventListener<[unknown]>("tags_done", onDone);
  try {
    settings = await getSettings();
    setLanguagePref((settings.language as LangPref) ?? "auto");
  } catch (e) {
    console.warn("[Minha Estante] settings", e);
  }
  try {
    await refreshGames();
  } catch (e) {
    console.warn("[Minha Estante] games", e);
  }
  scheduleSync(3000);
}

export function disposeStore(): void {
  removeEventListener("hltb_progress", onProgress);
  removeEventListener("hltb_done", onDone);
  removeEventListener("tags_done", onDone);
  disposeDream();
  cancelSync();
}
