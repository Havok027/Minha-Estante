import { callable } from "@decky/api";
import type {
  Confirmation, Dashboard, Game, HltbEntry, Period, Platform, Status, SteamItem, SyncResult,
} from "./types";

export const getGames = callable<[], Game[]>("get_games");
export const syncSteam = callable<[items: SteamItem[]], SyncResult>("sync_steam");
export const addManual = callable<
  [name: string, platform: Platform, status: Status | null],
  Game
>("add_manual");
export const setStatus = callable<[id: number, status: Status | null], Game | null>("set_status");
export const deleteGame = callable<[id: number], boolean>("delete_game");
export const getSettings = callable<[], Record<string, string>>("get_settings");
export const setSetting = callable<[key: string, value: string], boolean>("set_setting");

export const startHltb = callable<[ids: number[]], boolean>("start_hltb");
export const hltbSearch = callable<[query: string], HltbEntry[]>("hltb_search");
export const hltbLinkEntry = callable<[id: number, entry: HltbEntry], Game>("hltb_link_entry");
export const hltbLinkId = callable<[id: number, hltbId: number], Game>("hltb_link_id");
export const getConfirmations = callable<[], Confirmation[]>("get_confirmations");
export const dismissConfirmation = callable<[id: number], Game | null>("dismiss_confirmation");
export const getDashboard = callable<[period: Period], Dashboard>("get_dashboard");

/** Lê a biblioteca direto do cliente Steam (interno, pode mudar entre versões). */
export function readSteamLibrary(): SteamItem[] {
  const apps: any[] = (window as any).appStore?.allApps ?? [];
  const out: SteamItem[] = [];
  for (const a of apps) {
    if (!a || a.app_type !== 1) continue; // 1 = jogo (exclui atalhos, ferramentas, DLC)
    const name = String(a.display_name ?? "").trim();
    const appid = Number(a.appid);
    if (!name || !Number.isFinite(appid)) continue;
    out.push({
      appid,
      name,
      playtime_min: Number(a.minutes_playtime_forever) || 0,
      last_played: Number(a.rt_last_time_played) || 0,
    });
  }
  return out;
}
