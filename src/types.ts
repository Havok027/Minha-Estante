export type Status = "playing" | "finished" | "platinum" | "queue" | "dropped";
export type Platform = "steam" | "switch" | "playstation" | "xbox" | "emulator" | "other";
export type SortMode = "manual" | "recent" | "az" | "platform";
export type StatusFilter = "all" | "none" | Status;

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
}

export type Period = "month" | "year" | "all";

export interface HltbEntry {
  id: number;
  name: string;
  main_min: number;
  extra_min: number;
  full_min: number;
}

export interface Confirmation {
  id: number;
  confidence: number;
  ratio: number;
  idle_days: number;
}

export interface Dashboard {
  period: Period;
  finished: number;
  platinum: number;
  goal: number;
  hours_min: number;
  streak: number;
  counts: { playing: number; queue: number; dropped: number };
  current_id: number | null;
}

export interface SteamItem {
  appid: number;
  name: string;
  playtime_min: number;
  last_played: number;
}

export interface SyncResult {
  added: number;
  updated: number;
  total: number;
}

export const ROUTE = "/minha-estante";

export const STATUSES: Status[] = ["playing", "finished", "platinum", "queue", "dropped"];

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
