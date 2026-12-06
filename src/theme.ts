import type { CSSProperties } from "react";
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

/** Botão padrão do plugin: pílula azulada translúcida com brilho suave (igual em todas as telas). */
export const BTN: CSSProperties = {
  width: "auto", minWidth: 0, padding: "8px 16px", borderRadius: 14, fontWeight: 600, fontSize: 14,
  border: "1px solid rgba(150,160,255,.38)",
  background: "linear-gradient(180deg, rgba(64,70,128,.62), rgba(28,31,64,.78))",
  boxShadow: "inset 0 1px 0 rgba(255,255,255,.14), 0 0 12px rgba(110,120,255,.14)",
  color: "#fff",
};

/** Botão selecionado/ativo (roxo-azulado). */
export const BTN_ON: CSSProperties = {
  ...BTN,
  border: "1px solid rgba(170,150,255,.9)",
  background: "linear-gradient(180deg, #8f74ff, #5b43d6)",
  boxShadow: "0 0 16px rgba(124,92,255,.55), inset 0 1px 0 rgba(255,255,255,.3)",
};

/** Botão de estado com a cor do estado; `on` deixa preenchido com brilho. */
export const statusBtn = (color: string, on: boolean, fg: string): CSSProperties => ({
  ...BTN,
  flex: "1 1 0", padding: "8px 6px", fontSize: 13, fontWeight: 700,
  border: `1px solid ${on ? color : `${color}99`}`,
  background: on
    ? `linear-gradient(180deg, ${color}, ${color}cc)`
    : `linear-gradient(180deg, ${color}38, ${color}14)`,
  boxShadow: on ? `0 0 16px ${color}77, inset 0 1px 0 rgba(255,255,255,.3)` : `inset 0 1px 0 rgba(255,255,255,.1)`,
  color: on ? fg : "#fff",
});
