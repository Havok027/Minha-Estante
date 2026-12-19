import type { BatchOp } from "./batchLogic";
import type { DreamItem, PricePoint } from "./dreamLogic";
import type { ApiStatus, Grid } from "./coverLogic";
import type { GenreStats, HoursDetail, Recap } from "./insightLogic";
import { callable } from "@decky/api";
import type {
  AchItem, Candidate, Dashboard, Game, HltbEntry, Period, Platform, RankEntry, Status, SteamItem,
  SyncResult,
} from "./types";

export const getGames = callable<[], Game[]>("get_games");
export const syncSteam = callable<[items: SteamItem[]], SyncResult>("sync_steam");
export const addManual = callable<
  [name: string, platform: Platform, status: Status | null],
  Game
>("add_manual");
export const setStatus = callable<[id: number, status: Status | null], Game | null>("set_status");
export const setPlatform = callable<[id: number, platform: Platform], Game | null>("set_platform");
/** Seleção em lote: estado, plataforma ou tirar da estante de vários jogos numa chamada (devolve os alterados). */
export const batchUpdate = callable<[ids: number[], op: BatchOp], Game[]>("batch_update");
/** Meu Sonho (preços do GG.deals e da Steam, com cache em disco no backend). */
export interface DreamList {
  items: DreamItem[];
  has_key: boolean;
  source: "itad" | null; // de onde vêm os preços
  region: string;
  busy: boolean;
  last_ok: number; // hora da última resposta sem erro do GG.deals (0 = nunca)
}
export interface StoreTagStatus {
  code: "port" | "none" | "ok" | "error" | "nogenre" | "off";
  targets: number;
  appid: number | null;
  detail: string;
}
export const storeTagCheck = callable<[], StoreTagStatus>("store_tag_check");
export const dreamList = callable<[], DreamList>("dream_list");
export const dreamAdd = callable<[appid: number, name: string], DreamItem>("dream_add");
export const dreamRemove = callable<[appid: number], boolean>("dream_remove");
export const dreamHistory = callable<[appid: number], PricePoint[]>("dream_history");
export const dreamSearch = callable<[term: string], { items: { appid: number; name: string }[]; error: string | null }>("dream_search");
export const dreamTest = callable<[key: string, region: string], { ok: boolean; error: string | null; found?: boolean }>("dream_test");
export const dreamSetTarget = callable<[appid: number, value: number | null], number | null>("dream_set_target");
export const dreamImport = callable<[steamid: string, manual: boolean], { added: number; total: number; removed?: number; error: string | null }>("dream_import");
export const dreamRefresh = callable<[force: boolean], { started: boolean }>("dream_refresh");
export const reorderGames = callable<[ids: number[]], { id: number; sort_order: number }[]>("reorder_games");
export const resetProgress = callable<[wipeHours: boolean], number>("reset_progress");
export const getHardware = callable<[], string>("get_hardware");
export const getReview = callable<[id: number], Record<string, number[] | string> | null>("get_review");
export const saveReview = callable<
  [id: number, data: Record<string, number[] | string>],
  Record<string, number[] | string>
>("save_review");
export const saveVideoChunk = callable<[name: string, index: number, b64: string, ext: string], string>("save_video_chunk");
export interface VideoFile {
  file: string;
  name: string;
  size: number;
  mtime: number;
  thumb: string | null;
}
export const finishVideo = callable<[name: string, ext: string], { file: string; converted: boolean; reason: string }>("finish_video");
export const saveVideoThumb = callable<[name: string, b64: string], string>("save_video_thumb");
export const listVideos = callable<[], VideoFile[]>("list_videos");
export const readVideoChunk = callable<[file: string, offset: number], { data: string; size: number }>("read_video_chunk");
export const deleteVideo = callable<[file: string], boolean>("delete_video");
export const getHoursDetail = callable<[period: Period, offset: number], HoursDetail>("get_hours_detail");
export const getGenres = callable<[period: Period, offset: number], GenreStats>("get_genres");
export const getRecap = callable<[year: number], Recap>("get_recap");
export const getAvatar = callable<[url: string, steamid: string], string | null>("get_avatar");
export const getCover = callable<[id: number], string | null>("get_cover");
export interface CoverResult {
  status: ApiStatus;
  game: string | null;
  grids: Grid[];
  cdn: string | null;
}
export const sgdbFind = callable<[id: number, query: string | null], CoverResult>("sgdb_find");
export const setCover = callable<[id: number, url: string | null], Game | null>("set_cover");
export const deleteGame = callable<[id: number], boolean>("delete_game");
export const getSettings = callable<[], Record<string, string>>("get_settings");
export const setSetting = callable<[key: string, value: string], boolean>("set_setting");
export const setTabOrder = callable<[order: string[]], string[]>("set_tab_order");

export const startHltb = callable<[ids: number[]], boolean>("start_hltb");
export const hltbSearch = callable<[query: string], HltbEntry[]>("hltb_search");
export const hltbLinkEntry = callable<[id: number, entry: HltbEntry], Game>("hltb_link_entry");
export const hltbLinkId = callable<[id: number, hltbId: number], Game>("hltb_link_id");
export const getCandidates = callable<[], Candidate[]>("get_candidates");
export const dismissCandidate = callable<[id: number], Game | null>("dismiss_candidate");
export const restoreDismissed = callable<[], number>("restore_dismissed");
export const getRanking = callable<[], RankEntry[]>("get_ranking");
export const getAchPending = callable<[limit: number, exclude: number[]], { id: number; appid: number }[]>(
  "get_ach_pending"
);
export const syncAchievements = callable<
  [items: AchItem[]],
  { saved: number; promoted: number[] }
>("sync_achievements");
export const getDashboard = callable<[period: Period, offset: number], Dashboard>("get_dashboard");

const NOT_GAMES = ["proton", "steam linux runtime", "steamworks", "redistributable", "directx", "vcredist"];

/** Descobre os appids da biblioteca (instalados ou não), tentando várias fontes do cliente Steam. */
async function discoverAppIds(): Promise<number[]> {
  const w = window as any;
  const clean = (list: any[]): number[] =>
    list.map((a) => Number(a?.appid ?? a)).filter((n) => Number.isFinite(n) && n > 0 && n <= 0x7fffffff);
  const sources: (() => Promise<any[] | undefined> | any[] | undefined)[] = [
    () => w.SteamClient?.Apps?.GetAllApps?.(),
    () => w.collectionStore?.allAppsCollection?.allApps,
    () => w.collectionStore?.allGamesCollection?.allApps,
    () => w.appStore?.allApps,
    () => (w.appStore?.m_mapApps instanceof Map ? Array.from(w.appStore.m_mapApps.keys()) : undefined),
  ];
  for (const src of sources) {
    try {
      const list = await src();
      if (list && list.length) {
        const ids = clean(Array.from(list));
        if (ids.length) return ids;
      }
    } catch {
      /* tenta a próxima fonte */
    }
  }
  return [];
}

/** Instalado neste aparelho: 1/0, ou indefinido quando a Steam não informa (nesse caso nenhuma regra age). */
function installedOf(o: any): number | undefined {
  const flags = [o?.local_per_client_data?.installed, o?.installed].filter((v) => typeof v === "boolean");
  if (!flags.length) return undefined;
  return flags.some(Boolean) ? 1 : 0;
}

/** Lê a biblioteca salva no aparelho: nome, tempo de jogo e último jogado de cada jogo da Steam. */
export async function readSteamLibrary(): Promise<SteamItem[]> {
  const store = (window as any).appStore;
  if (!store?.GetAppOverviewByAppID) return [];
  const out: SteamItem[] = [];
  for (const appid of await discoverAppIds()) {
    try {
      const o = store.GetAppOverviewByAppID(appid);
      if (!o) continue;
      if (o.app_type !== undefined && o.app_type !== 1) continue; // 1 = jogo (exclui ferramentas e DLC)
      const name = String(o.display_name ?? "").trim();
      const lower = name.toLowerCase();
      if (!name || NOT_GAMES.some((p) => lower.includes(p))) continue;
      out.push({
        appid,
        name,
        playtime_min: Number(o.minutes_playtime_forever) || 0,
        last_played: Number(o.rt_last_time_played) || 0,
        purchased: Number(o.rt_purchased_time) || 0,
        // -1 = campo ausente neste aparelho (o backend não usa o limite das duas semanas)
        recent_min: o.minutes_playtime_last_two_weeks == null ? -1 : Number(o.minutes_playtime_last_two_weeks) || 0,
        installed: installedOf(o),
      });
    } catch {
      /* ignora jogo com dados incompletos */
    }
  }
  return out;
}
