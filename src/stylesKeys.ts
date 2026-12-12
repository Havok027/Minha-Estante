import { useEffect, useRef } from "react";
import type { RefObject } from "react";
import { DEDUPE_MS, hasPadFocus } from "./shelfKeys";
import type { Period } from "./types";

/** Botões do controle (SteamClient.Input): gatilhos digitais e bumpers. */
export const BTN_L2 = 28;
export const BTN_R2 = 29;
export const BTN_L1 = 30;
export const BTN_R1 = 31;

export type StylesKey = "prevPeriod" | "nextPeriod" | "prevMonth" | "nextMonth";
export interface StylesView {
  period: Period;
  offset: number;
}

const PERIODS: Period[] = ["month", "year", "all"];

/** L1/R1 trocam Mês, Ano e Tudo; L2/R2 andam pelos meses (ou anos) anteriores e de volta ao atual. */
export function stylesKeyOf(button: number): StylesKey | null {
  return button === BTN_L1 ? "prevPeriod" : button === BTN_R1 ? "nextPeriod" : button === BTN_L2 ? "prevMonth" : button === BTN_R2 ? "nextMonth" : null;
}

/** Novo período/mês; devolve o mesmo objeto quando nada muda (sem renderização à toa). */
export function applyStylesKey(v: StylesView, key: StylesKey): StylesView {
  if (key === "prevPeriod" || key === "nextPeriod") {
    const step = key === "nextPeriod" ? 1 : -1;
    const period = PERIODS[(PERIODS.indexOf(v.period) + step + PERIODS.length) % PERIODS.length];
    return { period, offset: 0 };
  }
  if (v.period === "all") return v;
  const offset = Math.min(0, v.offset + (key === "nextMonth" ? 1 : -1)); // nunca o futuro
  return offset === v.offset ? v : { period: v.period, offset };
}

/**
 * Atalhos da tela Estilos de jogo com o foco em qualquer ponto dela (barras, lista, detalhes).
 * Só vale enquanto a tela está montada e com o foco dentro dela; janelas e menus abertos ficam de fora.
 * D-pad, A, B e X seguem como estão.
 */
export function useStylesKeys(root: RefObject<HTMLElement>, onKey: (key: StylesKey) => void) {
  const cb = useRef(onKey);
  cb.current = onKey;
  const last = useRef<Record<string, number>>({});
  useEffect(() => {
    const input = (globalThis as any).SteamClient?.Input;
    const reg = input?.RegisterForControllerInputMessages?.((_i: number, button: number, pressed: boolean) => {
      const key = stylesKeyOf(button);
      if (!pressed || !key || !hasPadFocus(root.current)) return;
      const now = Date.now();
      if (now - (last.current[key] ?? 0) < DEDUPE_MS / 2) return;
      last.current[key] = now;
      cb.current(key);
    });
    return () => {
      try {
        reg?.unregister?.();
      } catch {
        /* nada a desfazer */
      }
    };
  }, [root]);
}
