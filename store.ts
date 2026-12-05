import { addEventListener, removeEventListener, toaster } from "@decky/api";
import { useEffect, useState } from "react";
import {
  addManual, deleteGame, dismissConfirmation, getGames, getSettings, readSteamLibrary,
  setSetting, setStatus, startHltb, syncSteam,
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
  games = await getGames();
  loaded = true;
  emit();
}

export function applyGame(g: Game): void {
  games = games.map((x) => (x.id === g.id ? g : x));
  emit();
}

export async function changeStatus(id: number, status: Status | null): Promise<void> {
  const g = await setStatus(id, status);
  if (g) applyGame(g);
}

export async function dismissConfirm(id: number): Promise<void> {
  const g = await dismissConfirmation(id);
  if (g) applyGame(g);
}

export async function createManual(name: string, platform: Platform): Promise<void> {
  const g = await addManual(name, platform, null);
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
    const items = readSteamLibrary();
    if (!items.length) return null;
    const r = await syncSteam(items);
    if (r.added || r.updated || !loaded) await refreshGames();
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
}

export async function syncNow(): Promise<void> {
  const r = await runSync();
  const body =
    r === null ? t("sync_fail") : r.added || r.updated ? t("synced_body", { added: r.added, updated: r.updated }) : t("sync_none");
  toaster.toast({ title: t("synced"), body });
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
  cancelSync();
}
