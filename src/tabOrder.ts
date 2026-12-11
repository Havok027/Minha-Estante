/** Abas do plugin e a ordem padrão (a mesma lista vale no backend, em db.TAB_IDS). */
export const DEFAULT_TABS = ["overview", "decide", "all", "library", "dream"];

/** Lê a ordem salva (JSON); ignora ids inválidos e repetidos e põe no fim os que faltam. Qualquer erro volta ao padrão. */
export function normalizeTabOrder(raw: unknown): string[] {
  let list: unknown = raw;
  if (typeof raw === "string") {
    try {
      list = JSON.parse(raw);
    } catch {
      return [...DEFAULT_TABS];
    }
  }
  if (!Array.isArray(list)) return [...DEFAULT_TABS];
  const out: string[] = [];
  for (const id of list) if (typeof id === "string" && DEFAULT_TABS.includes(id) && !out.includes(id)) out.push(id);
  for (const id of DEFAULT_TABS) if (!out.includes(id)) out.push(id);
  return out;
}

/** Move a aba da posição `from` uma casa para cima (-1) ou para baixo (+1). */
export function moveTab(order: string[], from: number, dir: -1 | 1): string[] {
  const to = from + dir;
  if (from < 0 || to < 0 || from >= order.length || to >= order.length) return order;
  const next = [...order];
  [next[from], next[to]] = [next[to], next[from]];
  return next;
}
