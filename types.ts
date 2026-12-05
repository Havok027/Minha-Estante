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

export const STATUS_COLORS: Record<Status, string> = {
  playing: "#2e9e5b",
  finished: "#3b82c4",
  platinum: "#a78bfa",
  queue: "#d99a2b",
  dropped: "#b4534b",
};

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
