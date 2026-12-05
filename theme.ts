import type { Status } from "./types";

export const ACCENT = "#7c5cff";

export const STATUS_COLORS: Record<Status, string> = {
  playing: "#3b82f6", // azul
  finished: "#22c55e", // verde
  platinum: "#dfe6ee", // platina
  queue: "#f59e0b",
  dropped: "#ef4444", // vermelho
};

export const STATUS_ICONS: Record<Status, string> = {
  playing: "🎮",
  finished: "✅",
  platinum: "🏆",
  queue: "🎯",
  dropped: "🪦",
};

/** Cor do texto sobre o fundo do estado (a platina é clara). */
export const statusFg = (s: Status): string => (s === "platinum" ? "#1b2430" : "#fff");
