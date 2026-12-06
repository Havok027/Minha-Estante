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

const GLASS_BLUR = "blur(14px) saturate(140%)";

/** Botão padrão do plugin: vidro fosco (glassmorphism), igual em todas as telas. */
export const BTN: CSSProperties = {
  width: "auto", minWidth: 0, padding: "8px 16px", borderRadius: 16, fontWeight: 600, fontSize: 14,
  border: "1px solid rgba(255,255,255,.28)",
  background: "linear-gradient(135deg, rgba(255,255,255,.18), rgba(255,255,255,.05))",
  backdropFilter: GLASS_BLUR,
  boxShadow: "0 8px 22px rgba(0,0,0,.28), inset 0 1px 0 rgba(255,255,255,.38)",
  color: "#fff",
};

/** Botão selecionado/ativo: vidro com tom violeta e brilho. */
export const BTN_ON: CSSProperties = {
  ...BTN,
  border: "1px solid rgba(190,170,255,.8)",
  background: "linear-gradient(135deg, rgba(150,120,255,.62), rgba(110,80,230,.32))",
  boxShadow: "0 0 18px rgba(124,92,255,.5), 0 8px 22px rgba(0,0,0,.25), inset 0 1px 0 rgba(255,255,255,.45)",
};

/** Botão de estado: vidro tingido com a cor do estado; `on` deixa mais forte e com brilho. */
export const statusBtn = (color: string, on: boolean, fg: string): CSSProperties => ({
  ...BTN,
  flex: "1 1 0", padding: "8px 6px", fontSize: 13, fontWeight: 700,
  border: `1px solid ${on ? color : `${color}aa`}`,
  background: on
    ? `linear-gradient(135deg, ${color}ee, ${color}88)`
    : `linear-gradient(135deg, ${color}44, ${color}12)`,
  boxShadow: on
    ? `0 0 18px ${color}88, 0 8px 22px rgba(0,0,0,.25), inset 0 1px 0 rgba(255,255,255,.45)`
    : "0 8px 22px rgba(0,0,0,.25), inset 0 1px 0 rgba(255,255,255,.28)",
  color: on ? fg : "#fff",
});

/** Etiqueta Live service (não é um estado: um jogo zerado também pode ser live service). */
export const LIVE_COLOR = "#14b8a6";
export const LIVE_ICON = "♾️";
