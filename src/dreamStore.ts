import { addEventListener, removeEventListener } from "@decky/api";
import { useEffect, useState } from "react";
import { dreamAdd, dreamHistory, dreamList, dreamRefresh, dreamRemove } from "./api";
import type { DreamList } from "./api";
import type { DreamItem, PricePoint } from "./dreamLogic";

/** Estado do Meu Sonho, compartilhado entre a aba, o widget do Painel e a janela de preços. */
let state: DreamList = { items: [], has_key: false, region: "br", busy: false };
let loaded = false;
let loading: Promise<void> | null = null;
let lastError: string | null = null;
const history = new Map<number, PricePoint[]>(); // cache da sessão; o disco fica no backend
const subs = new Set<() => void>();
const emit = () => subs.forEach((f) => f());

const onUpdated = (res: { error?: string | null } | undefined) => {
  lastError = res?.error ?? null;
  history.clear(); // ponto novo do dia
  void reloadDream();
};
let listening = false;

function listen(): void {
  if (listening) return;
  listening = true;
  addEventListener<[{ error?: string | null }]>("dream_updated", onUpdated);
}

export function disposeDream(): void {
  if (listening) removeEventListener("dream_updated", onUpdated);
  listening = false;
}

export async function reloadDream(): Promise<void> {
  if (loading) return loading;
  loading = (async () => {
    try {
      state = await dreamList();
      loaded = true;
    } catch (e) {
      console.warn("[Minha Estante] meu sonho", e);
    } finally {
      loading = null;
      emit();
    }
  })();
  return loading;
}

/** Lista e estado; na primeira vez carrega e pede os preços vencidos (TTL no backend, nada bloqueia a tela). */
export function useDream(): DreamList & { loaded: boolean; error: string | null } {
  const [, bump] = useState(0);
  useEffect(() => {
    const f = () => bump((n) => n + 1);
    subs.add(f);
    listen();
    if (!loaded) void reloadDream().then(() => void refreshDream(false));
    return () => {
      subs.delete(f);
    };
  }, []);
  return { ...state, loaded, error: lastError ?? state.items.find((i) => i.error)?.error ?? null };
}

/** Busca os preços em segundo plano; o evento dream_updated recarrega a lista. */
export async function refreshDream(force: boolean): Promise<boolean> {
  try {
    const r = await dreamRefresh(force);
    if (r.started) {
      state = { ...state, busy: true };
      emit();
    }
    return r.started;
  } catch {
    return false;
  }
}

export async function addDream(appid: number, name: string): Promise<DreamItem | null> {
  const it = await dreamAdd(appid, name);
  await reloadDream();
  return it ?? null;
}

export async function removeDream(appid: number): Promise<void> {
  state = { ...state, items: state.items.filter((i) => i.appid !== appid) };
  history.delete(appid);
  emit();
  await dreamRemove(appid);
}

export function dreamItem(appid: number | null | undefined): DreamItem | null {
  return appid ? state.items.find((i) => i.appid === appid) ?? null : null;
}

/** Histórico diário (até 6 meses) do backend; falha de rede/banco devolve o que já houver no cache. */
export function useDreamHistory(appid: number | null): { points: PricePoint[]; failed: boolean } {
  const [res, setRes] = useState<{ points: PricePoint[]; failed: boolean }>({ points: history.get(appid ?? 0) ?? [], failed: false });
  useEffect(() => {
    if (!appid) return;
    let alive = true;
    const cached = history.get(appid);
    if (cached) setRes({ points: cached, failed: false });
    dreamHistory(appid)
      .then((p) => {
        history.set(appid, p);
        if (alive) setRes({ points: p, failed: false });
      })
      .catch(() => alive && setRes({ points: cached ?? [], failed: true }));
    return () => {
      alive = false;
    };
  }, [appid, state.items.find((i) => i.appid === appid)?.checked_at]);
  return res;
}
