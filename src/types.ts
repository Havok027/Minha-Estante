export type Status = "playing" | "finished" | "platinum" | "queue" | "dropped" | "live";
export type Platform = "steam" | "switch" | "playstation" | "xbox" | "emulator" | "other";
export type SortMode = "manual" | "recent" | "az" | "platform";
export type GroupFilter = "g_decide" | "g_auto" | "g_ignored" | "g_low" | "g_never";
export type StatusFilter = "all" | "none" | GroupFilter | Status;

export interface Game {
  id: number;
  appid: number | null;
  name: string;
  platform: Platform;
  status: Status | null;
  playtime_min: number;
  last_played: number;
  finished_at: number | null;
  sort_order: number;
  added_at: number;
  hltb_id: number | null;
  hltb_name: string | null;
  hltb_main_min: number | null;
  hltb_extra_min: number | null;
  hltb_full_min: number | null;
  hltb_source: "auto" | "manual" | "none" | null;
  hltb_dismissed: number | null;
  ach_total: number | null;
  ach_unlocked: number | null;
  auto_playing?: number;
  tags_json?: string | null;
  tag_live?: number | null;
  is_live?: number;
  /** 1 = as tags da Steam sugerem live service (só sugestão: quem decide é o usuário). */
  live_hint?: number;
  tags_read?: number;
  purchased_at?: number;
  cover_url?: string | null;
  dropped_at?: number | null;
  auto_status?: number;
}

export type Period = "month" | "year" | "all";

export interface HltbEntry {
  id: number;
  name: string;
  main_min: number;
  extra_min: number;
  full_min: number;
}

export interface Candidate {
  id: number;
  suggestion: Status | null;
  confidence: number | null;
  ratio: number | null;
  idle_days: number | null;
  ach_pct: number | null;
  rule?: Status | null;
  auto?: boolean;
  bought_days?: number | null;
}

export interface RankEntry {
  id: number;
  total: number;
  unlocked: number;
  pct: number;
}

export interface AchItem {
  appid: number;
  total: number;
  unlocked: number;
}

export interface HoursPoint {
  /** "AAAA-MM-DD" (dia) ou "AAAA-MM" (mês) */
  k: string;
  min: number;
  /** Parte das horas que veio de jogos Live service. */
  live?: number;
  cur: boolean;
}

export interface HoursSeries {
  unit: "day" | "month";
  points: HoursPoint[];
  top: { id: number; min: number }[];
  total: number;
  live_total?: number;
}

export interface Dashboard {
  period: Period;
  series: HoursSeries;
  played_min: number;
  finished: number;
  platinum: number;
  finished_all: number;
  platinum_all: number;
  goal: number;
  hours_min: number;
  streak: number;
  counts: { playing: number; queue: number; dropped: number; live?: number };
  ref: { year: number; month: number };
  ratio: { finished: number; platinum: number; playing: number; dropped: number; live?: number };
  live: number;
  current_id: number | null;
  mapped: number;
  shelf: number;
}

export interface SteamItem {
  appid: number;
  name: string;
  playtime_min: number;
  last_played: number;
  purchased?: number;
  recent_min?: number;
  /** 1 = instalado neste aparelho, 0 = desinstalado, ausente = a Steam não informou. */
  installed?: number;
}

export interface SyncResult {
  added: number;
  updated: number;
  total: number;
  playing?: number;
  auto?: number;
  removed?: number;
}

export const ROUTE = "/minha-estante";
export const GAME_ROUTE = "/minha-estante/jogo";
export const COVER_ROUTE = "/minha-estante/capa";
export const HOURS_ROUTE = "/minha-estante/horas";
export const STYLES_ROUTE = "/minha-estante/estilos";
export const RECAP_ROUTE = "/minha-estante/recap";
export const PANEL_ROUTE = "/minha-estante/painel";

export const STATUSES: Status[] = ["playing", "finished", "platinum", "queue", "dropped", "live"];

export const PLATFORMS: { id: Platform; color: string }[] = [
  { id: "steam", color: "#1b6fa8" },
  { id: "switch", color: "#e60012" },
  { id: "playstation", color: "#006fcd" },
  { id: "xbox", color: "#107c10" },
  { id: "emulator", color: "#8e44ad" },
  { id: "other", color: "#666d78" },
];

export const platformColor = (id: Platform): string =>
  PLATFORMS.find((p) => p.id === id)?.color ?? "#666d78";

export type ShelfView = "covers" | "list" | "spines";
export const SHELF_VIEWS: ShelfView[] = ["covers", "list", "spines"];

/** Código curto da plataforma, usado na fita da lombada. */
export const PLATFORM_CODES: Record<Platform, string> = {
  steam: "STE", switch: "SW", playstation: "PS", xbox: "XBO", emulator: "EMU", other: "OUT",
};

/** Cores da lombada (fundo e texto) por plataforma. */
export const SPINE_STYLE: Record<Platform, { bg: string; fg: string }> = {
  steam: { bg: "#1b1d27", fg: "#fff" },
  switch: { bg: "#ececf0", fg: "#1b1d27" },
  playstation: { bg: "#f1f1f6", fg: "#1b1d27" },
  xbox: { bg: "#22a73f", fg: "#fff" },
  emulator: { bg: "#2c2140", fg: "#fff" },
  other: { bg: "#2b2f38", fg: "#fff" },
};
