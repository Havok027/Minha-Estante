import { toaster } from "@decky/api";
import { useEffect, useState } from "react";
import {
  addManual, deleteGame, getGames, getSettings, readSteamLibrary,
  setSetting, setStatus, syncSteam,
} from "./api";
import { setLanguagePref, t } from "./i18n";
import type { LangPref } from "./i18n";
import type { Game, Platform, Status, SyncResult } from "./types";

let games: Game[] = [];
let loaded = false;
const subs = new Set<() => void>();
const emit = () => subs.forEach((f) => f());

export async function refreshGames(): Promise<void> {
  games = await getGames();
  loaded = true;
  emit();
}

export function useGames(): Game[] {
  const [, bump] = useState(0);
  useEffect(() => {
    const f = () => bump((n) => n + 1);
    subs.add(f);
    if (!loaded) refreshGames().catch(() => undefined);
    return () => {
      subs.delete(f);
    };
  }, []);
  return games;
}

export async function changeStatus(id: number, status: Status | null): Promise<void> {
  const g = await setStatus(id, status);
  if (g) {
    games = games.map((x) => (x.id === g.id ? g : x));
    emit();
  }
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
  const body = r === null ? t("sync_fail") : r.added || r.updated ? t("synced_body", r as any) : t("sync_none");
  toaster.toast({ title: t("synced"), body });
}

export async function saveLanguage(pref: LangPref): Promise<void> {
  setLanguagePref(pref);
  await setSetting("language", pref);
}

export async function initStore(): Promise<void> {
  try {
    const s = await getSettings();
    setLanguagePref((s.language as LangPref) ?? "auto");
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
