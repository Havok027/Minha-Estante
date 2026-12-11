/** Lógica pura da seleção em lote (Minha coleção e Baú), sem React: testável no Node. */
import type { Platform, Status } from "./types";

/** Toque longo (dedo ou A do controle) que liga a seleção em lote. */
export const BATCH_HOLD_MS = 650;
/** Antes disso, segurar e mover ainda arrasta a capa (ordem manual). */
export const DRAG_ARM_MS = 380;
/** Limite enviado ao backend por chamada (a biblioteca inteira cabe com folga). */
export const BATCH_MAX = 1000;

/** Ordem dos botões no painel (grade 2x3), igual ao layout aprovado. */
export const BATCH_STATUSES: Status[] = ["playing", "finished", "platinum", "queue", "live", "dropped"];

export const BATCH_LABEL: Record<Status, string> = {
  playing: "q_playing",
  finished: "q_finished",
  platinum: "st_platinum",
  queue: "st_queue",
  live: "q_live",
  dropped: "q_dropped",
};

export interface BatchOp {
  status?: Status;
  platform?: Platform;
  off_shelf?: boolean;
}

/** Marca ou desmarca um jogo, mantendo a ordem de seleção. */
export function toggleId(sel: number[], id: number): number[] {
  return sel.includes(id) ? sel.filter((x) => x !== id) : [...sel, id];
}

/** Só os jogos que ainda estão na tela (filtro, busca ou mudança de estado tiram os outros). */
export function pruneIds(sel: number[], visible: number[]): number[] {
  const set = new Set(visible);
  const out = sel.filter((id) => set.has(id));
  return out.length === sel.length ? sel : out;
}

export function allSelected(sel: number[], visible: number[]): boolean {
  return visible.length > 0 && visible.every((id) => sel.includes(id));
}

/** Monta a operação a partir do que foi escolhido no painel; nada escolhido = null (botão fica travado). */
export function buildOp(status: Status | null, platform: Platform | null): BatchOp | null {
  const op: BatchOp = {};
  if (status) op.status = status;
  if (platform) op.platform = platform;
  return op.status || op.platform ? op : null;
}

/** Ids únicos, positivos e dentro do limite. */
export function cleanIds(ids: number[]): number[] {
  const out: number[] = [];
  for (const id of ids) {
    if (Number.isInteger(id) && id > 0 && !out.includes(id)) out.push(id);
    if (out.length >= BATCH_MAX) break;
  }
  return out;
}
