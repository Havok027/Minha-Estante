import { useCallback, useEffect, useMemo, useRef } from "react";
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

/** Janela em que um segundo disparo da mesma tecla é ignorado (os dois caminhos podem chegar juntos). */
export const DEDUPE_MS = 350;

/** Atalhos do rodapé: X troca a ordem e Y troca o filtro. */
export interface FooterKeys {
  onSecondaryButton: () => void;
  onSecondaryActionDescription: string;
  onOptionsButton: () => void;
  onOptionsActionDescription: string;
}

interface Handlers {
  /** Só Minha coleção e Baú. */
  enabled: boolean;
  sort: () => void;
  filter: () => void;
  view: () => void;
  sortLabel: string;
  filterLabel: string;
}

/** O Steam marca o elemento com foco do controle com a classe gpfocus (e os pais com gpfocuswithin). */
export function hasPadFocus(root: HTMLElement | null): boolean {
  if (!root) return false;
  const active = document.activeElement;
  return !!root.querySelector(".gpfocus, .gpfocuswithin") || (!!active && root.contains(active));
}

/**
 * Atalhos da estante com o foco em qualquer ponto da página (cards, busca, painel lateral, menus do topo).
 * Dois caminhos levam ao mesmo disparo: as propriedades de foco (rodapé) e a leitura direta do controle.
 * Um disparo repetido em até DEDUPE_MS é ignorado, então os dois juntos nunca trocam duas vezes.
 * Devolve o rodapé para o Tabs e para os cards.
 */
export function useShelfKeys(root: RefObject<HTMLElement>, h: Handlers): FooterKeys {
  const ref = useRef(h);
  ref.current = h;
  const last = useRef<Record<ShelfKey, number>>({ sort: 0, filter: 0, view: 0 });
  const fire = useCallback((key: ShelfKey) => {
    if (!ref.current.enabled) return;
    const now = Date.now();
    if (now - last.current[key] < DEDUPE_MS) return;
    last.current[key] = now;
    ref.current[key]();
  }, []);

  useEffect(() => {
    const input = (globalThis as any).SteamClient?.Input;
    const reg = input?.RegisterForControllerInputMessages?.((_i: number, button: number, pressed: boolean) => {
      const key = shelfKeyOf(button);
      if (!pressed || !key || !hasPadFocus(root.current)) return; // janelas e menus abertos ficam de fora
      fire(key);
    });
    return () => {
      try {
        reg?.unregister?.();
      } catch {
        /* nada a desfazer */
      }
    };
  }, [root, fire]);

  return useMemo(
    () => ({
      onSecondaryButton: () => fire("sort"),
      onSecondaryActionDescription: h.sortLabel,
      onOptionsButton: () => fire("filter"),
      onOptionsActionDescription: h.filterLabel,
    }),
    [fire, h.sortLabel, h.filterLabel]
  );
}
