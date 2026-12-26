import { addEventListener, removeEventListener } from "@decky/api";
import { useEffect, useState } from "react";
import { dreamAdd, dreamHistory, dreamImport, dreamList, dreamRefresh, dreamRemove, dreamSetTarget } from "./api";
import type { DreamList } from "./api";
import type { DreamItem, PricePoint } from "./dreamLogic";
import { useGames } from "./store";

/** Estado do Meu Sonho, compartilhado entre a aba, o widget do Painel e a janela de preços. */
let state: DreamList = { items: [], has_key: false, source: null, region: "br", busy: false, last_ok: 0 };
/** Resultado da última importação da lista de desejos da Steam (a sessão inteira). */
export interface WishlistState {
  added: number;
  removed?: number;
  total: number;
  error: string | null;
  running: boolean;
}
let wishlist: WishlistState | null = null;
/** A lista de desejos é conferida ao abrir o Meu Sonho (intervalo mínimo) e de tempos em tempos em segundo plano. */
const WISH_MIN_GAP_MS = 60_000;
const WISH_EVERY_MS = 10 * 60_000;
let wishAt = 0;
let wishTimer: ReturnType<typeof setInterval> | null = null;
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

function checkWishlist(): void {
  if (!wishlist?.running && Date.now() - wishAt >= WISH_MIN_GAP_MS) void importWishlist(false);
}

/** Liga a conferência periódica, mesmo sem a aba aberta. */
export function watchWishlist(): void {
  listen();
  if (!wishTimer) wishTimer = setInterval(checkWishlist, WISH_EVERY_MS);
}

export function disposeDream(): void {
  if (wishTimer) clearInterval(wishTimer);
  wishTimer = null;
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
export function useDream(): DreamList & { loaded: boolean; error: string | null; wishlist: WishlistState | null } {
  const [, bump] = useState(0);
  const games = useGames();
  useEffect(() => {
    const f = () => bump((n) => n + 1);
    subs.add(f);
    listen();
    if (!loaded) void reloadDream().then(() => void refreshDream(false));
    checkWishlist();
    return () => {
      subs.delete(f);
    };
  }, []);
  // jogo que já está na biblioteca (comprado) sai da aba na hora; o backend também o remove da lista
  const owned = new Set(games.filter((g) => g.platform === "steam" && g.appid).map((g) => g.appid));
  const items = state.items.filter((i) => !owned.has(i.appid));
  return { ...state, items, loaded, wishlist, error: lastError ?? items.find((i) => i.error)?.error ?? null };
}

/** SteamID64 do perfil aberto no Steam (o backend usa o do último login se vier vazio). */
function mySteamId(): string {
  return String((window as any).App?.m_CurrentUser?.strSteamID ?? "");
}

/**
 * Importa a lista de desejos pública da Steam para o Meu Sonho. Automática: só o que falta e que você não removeu;
 * manual: também traz de volta os removidos. Lista privada ou vazia vira aviso, nunca erro na tela.
 */
export async function importWishlist(manual: boolean): Promise<WishlistState> {
  wishAt = Date.now();
  wishlist = { added: 0, total: 0, error: null, running: true };
  emit();
  try {
    const r = await dreamImport(mySteamId(), manual);
    wishlist = { ...r, running: false };
  } catch {
    wishlist = { added: 0, total: 0, error: "network", running: false };
  }
  emit();
  if (wishlist.added > 0 || (wishlist.removed ?? 0) > 0) await reloadDream();
  return wishlist;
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

/** Preço-alvo do alerta (null remove). */
export async function setDreamTarget(appid: number, value: number | null): Promise<void> {
  await dreamSetTarget(appid, value);
  await reloadDream();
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
