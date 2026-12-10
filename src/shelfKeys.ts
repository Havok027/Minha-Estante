import { useEffect, useRef } from "react";
import type { RefObject } from "react";

/** Botões do controle (SteamClient.Input): X, Y e o gatilho direito digital (R2). */
export const BTN_X = 2;
export const BTN_Y = 3;
export const BTN_R2 = 29;

export type ShelfKey = "sort" | "filter" | "view";

/** X troca a ordem, Y troca o filtro e R2 alterna Capas/Lombadas. Outros botões não fazem nada. */
export function shelfKeyOf(button: number): ShelfKey | null {
  return button === BTN_X ? "sort" : button === BTN_Y ? "filter" : button === BTN_R2 ? "view" : null;
}

interface Handlers {
  /** Só Minha coleção e Baú. */
  enabled: boolean;
  sort: () => void;
  filter: () => void;
  view: () => void;
}

/**
 * Atalhos da estante com o foco em QUALQUER ponto da página (cards, busca, painel lateral, menus do topo).
 * O rodapé do Tabs só pega com o foco na aba, então os botões são lidos direto do controle.
 * Só age se o foco estiver dentro da página: janelas, menus abertos e o jogo em execução ficam de fora.
 */
export function useShelfKeys(root: RefObject<HTMLElement>, h: Handlers): void {
  const ref = useRef(h);
  ref.current = h;
  useEffect(() => {
    const input = (globalThis as any).SteamClient?.Input;
    const reg = input?.RegisterForControllerInputMessages?.((_i: number, button: number, pressed: boolean) => {
      const key = shelfKeyOf(button);
      if (!pressed || !key || !ref.current.enabled) return;
      const el = root.current;
      const active = document.activeElement;
      if (!el || !active || !el.contains(active)) return;
      ref.current[key]();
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
