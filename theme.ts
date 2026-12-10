import type { CSSProperties } from "react";
import type { Status } from "./types";

export const ACCENT = "#7c5cff";

/** Identidade do Live service: ciano/teal, ícone infinito. */
export const LIVE_COLOR = "#14b8a6";
export const LIVE_ICON = "♾️";

export const STATUS_COLORS: Record<Status, string> = {
  playing: "#3b82f6", // azul
  finished: "#22c55e", // verde
  platinum: "#dfe6ee", // platina
  queue: "#f59e0b",
  dropped: "#ef4444", // vermelho
  live: LIVE_COLOR, // ciano
};

export const STATUS_ICONS: Record<Status, string> = {
  playing: "🎮",
  finished: "✅",
  platinum: "🏆",
  queue: "🎯",
  dropped: "🪦",
  live: LIVE_ICON,
};

/** Cor do texto sobre o fundo do estado (a platina é clara). */
export const statusFg = (s: Status): string => (s === "platinum" ? "#1b2430" : s === "live" ? "#04201c" : "#fff");


/** Botão padrão do plugin: vidro discreto e neutro (o roxo fica por conta do tema do Steam). */
export const BTN: CSSProperties = {
  width: "auto", minWidth: 0, padding: "8px 16px", borderRadius: 16, fontWeight: 600, fontSize: 14,
  border: "1px solid rgba(255,255,255,.18)",
  background: "linear-gradient(135deg, rgba(255,255,255,.10), rgba(255,255,255,.03))",
  boxShadow: "0 2px 6px rgba(0,0,0,.35)",
  color: "#fff",
};

/** Botão selecionado/ativo: vidro mais claro, sem brilho. */
export const BTN_ON: CSSProperties = {
  ...BTN,
  border: "1px solid rgba(255,255,255,.5)",
  background: "linear-gradient(135deg, rgba(255,255,255,.26), rgba(255,255,255,.10))",
  boxShadow: "0 2px 8px rgba(0,0,0,.4)",
};

/** Botão de estado: tingido com a cor do estado; `on` deixa mais forte, com brilho leve. */
export const statusBtn = (color: string, on: boolean, fg: string): CSSProperties => ({
  ...BTN,
  flex: "1 1 0", padding: "8px 6px", fontSize: 13, fontWeight: 700,
  border: `1px solid ${on ? color : `${color}99`}`,
  background: on
    ? `linear-gradient(135deg, ${color}dd, ${color}88)`
    : `linear-gradient(135deg, ${color}2e, ${color}10)`,
  boxShadow: on ? `0 0 8px ${color}55, 0 2px 6px rgba(0,0,0,.35)` : "0 2px 6px rgba(0,0,0,.3)",
  color: on ? fg : "#fff",
});

