import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import type { RefObject } from "react";
import { BATCH_HOLD_MS, pruneIds, toggleId } from "./batchLogic";
import { hasPadFocus } from "./shelfKeys";

/** Botão A do controle (SteamClient.Input; X = 2 e Y = 3 em shelfKeys). */
export const BTN_A = 0;
/** Espera curta para a mensagem do botão A chegar antes de abrir o jogo. */
export const GATE_MS = 40;
/** Depois de soltar um toque longo, a ativação que chegar nesse intervalo é descartada. */
export const SWALLOW_MS = 400;

/** Id do card com o foco do controle dentro da grade (o Steam marca o foco com gpfocus). */
function focusedGid(root: HTMLElement | null): number | null {
  const el = root?.querySelector(".gpfocus")?.closest?.("[data-gid]") as HTMLElement | null;
  const id = el ? Number(el.dataset.gid) : NaN;
  return Number.isFinite(id) ? id : null;
}

/**
 * Segurar A sobre uma capa liga a seleção em lote; um toque rápido segue abrindo o jogo.
 * O Steam pode ativar o card ao apertar ou ao soltar o botão, então:
 * - A apertado e ainda não segurado: a abertura espera o botão soltar (antes do tempo = toque normal);
 * - segurou até BATCH_HOLD_MS: chama onHold e a ativação seguinte é descartada.
 * Sem a leitura do controle (API ausente), a ativação abre na hora, como antes.
 * Devolve `gate(tap)`, usado no onActivate do card.
 */
export function usePadHold(root: RefObject<HTMLElement>, enabled: boolean, onHold: (id: number) => void) {
  const hold = useRef(onHold);
  hold.current = onHold;
  const on = useRef(enabled);
  on.current = enabled;
  const down = useRef(false);
  const consumed = useRef(0);
  const pending = useRef<(() => void) | null>(null);
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const hasApi = useRef(false);

  useEffect(() => {
    const input = (globalThis as any).SteamClient?.Input;
    const reg = input?.RegisterForControllerInputMessages?.((_i: number, button: number, pressed: boolean) => {
      if (button !== BTN_A) return;
      clearTimeout(timer.current);
      if (pressed) {
        if (!on.current || !hasPadFocus(root.current)) return; // janelas e menus abertos ficam de fora
        const id = focusedGid(root.current);
        if (id === null) return;
        down.current = true;
        timer.current = setTimeout(() => {
          if (!down.current) return;
          consumed.current = Date.now();
          pending.current = null;
          hold.current(id);
        }, BATCH_HOLD_MS);
        return;
      }
      down.current = false;
      if (consumed.current) consumed.current = Date.now(); // a janela de descarte conta a partir de soltar
      const tap = pending.current;
      pending.current = null;
      if (tap) tap();
    });
    hasApi.current = !!reg;
    return () => {
      hasApi.current = false;
      clearTimeout(timer.current);
      try {
        reg?.unregister?.();
      } catch {
        /* nada a desfazer */
      }
    };
  }, [root]);

  return useCallback((tap: () => void) => {
    const swallow = (): boolean => {
      if (!consumed.current || Date.now() - consumed.current > SWALLOW_MS) return false;
      consumed.current = 0; // o toque longo já selecionou: ignora a ativação do mesmo aperto
      return true;
    };
    if (swallow()) return;
    if (!hasApi.current || !on.current) return tap();
    if (down.current) {
      pending.current = tap; // espera soltar: toque curto abre, longo seleciona
      return;
    }
    // a mensagem do controle pode chegar logo depois da ativação: espera um instante antes de abrir
    setTimeout(() => {
      if (swallow()) return;
      if (down.current) pending.current = tap;
      else tap();
    }, GATE_MS);
  }, []);
}

export interface Batch {
  active: boolean;
  /** Selecionados que ainda estão na tela, na ordem em que foram marcados. */
  sel: number[];
  start: (id: number) => void;
  toggle: (id: number) => void;
  all: () => void;
  none: () => void;
  cancel: () => void;
}

/** Estado da seleção em lote, o mesmo para Minha coleção e Baú. */
export function useBatch(visible: number[]): Batch {
  const [active, setActive] = useState(false);
  const [raw, setRaw] = useState<number[]>([]);
  const vis = useRef(visible);
  vis.current = visible;
  const sel = useMemo(() => pruneIds(raw, visible), [raw, visible]);
  const start = useCallback((id: number) => {
    setActive(true);
    setRaw((r) => (r.includes(id) ? r : [...r, id]));
  }, []);
  const toggle = useCallback((id: number) => setRaw((r) => toggleId(r, id)), []);
  const all = useCallback(() => setRaw([...vis.current]), []);
  const none = useCallback(() => setRaw([]), []);
  const cancel = useCallback(() => {
    setActive(false);
    setRaw([]);
  }, []);
  return useMemo(() => ({ active, sel, start, toggle, all, none, cancel }), [active, sel, start, toggle, all, none, cancel]);
}
