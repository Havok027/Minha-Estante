/** Menu rápido (QAM) editável, em grade de 2 colunas (como a tela inicial de um celular). Sem React, testável no Node. */

export interface QamItem {
  id: string;
  /** "colunas x linhas" (mesma medida da grade em tela cheia, mas só 1 ou 2 colunas); sem valor usa o primeiro permitido. */
  size?: string;
}

/** Blocos de lista (largura total, altura livre) e widgets (células da grade, altura fixa). */
export const QAM_BLOCKS = ["running", "actions"];
/** `dreamspark` só existe no menu rápido: preço do melhor jogo do Meu Sonho com mini gráfico. */
export const QAM_WIDGETS = ["goal", "hours", "streak", "current", "next", "status", "ratio", "chart", "top", "videos", "styles", "dream", "dreamspark"];
export const QAM_ALL: string[] = [...QAM_BLOCKS, ...QAM_WIDGETS];

/** Tamanhos permitidos de cada widget no menu rápido; o primeiro é o padrão. O "strip" (4 colunas) não cabe e fica de fora. */
export const QAM_SIZES: Record<string, string[]> = {
  goal: ["2x1", "2x2"],
  hours: ["1x1", "2x1"],
  streak: ["1x1", "2x1"],
  current: ["2x1"],
  next: ["2x3"],
  status: ["2x2"],
  ratio: ["2x2"],
  chart: ["2x2", "2x3"],
  top: ["2x2", "2x3"],
  videos: ["2x2", "2x3"],
  styles: ["2x2", "2x3"],
  dream: ["2x3"],
  dreamspark: ["1x1", "2x1", "2x2"],
};

/** A tela atual do menu rápido é o padrão (Meta, Horas, Sequência, jogo atual, próximo jogo, botões de estado e ações). */
export const DEFAULT_QAM: QamItem[] = [
  { id: "running" },
  { id: "goal" },
  { id: "hours" },
  { id: "streak" },
  { id: "current" },
  { id: "next" },
  { id: "status" },
  { id: "actions" },
];

/** Limite do painel: itens a mais deixam o menu longo e pesado. */
export const MAX_QAM = 12;

const ROW_PX = 116; // mesma linha da tela cheia: lista (Meu Sonho, Mais jogados...) e gráfico não podem ser cortados
const GAP_PX = 10;

/** Widgets que crescem conforme o conteúdo (sem altura fixa): texto e botões nunca ficam cortados. */
const AUTO = ["goal", "hours", "streak", "current", "next", "status"]; // os demais têm altura fixa da grade
export const isAuto = (id: string): boolean => AUTO.includes(id);

export const isBlock = (id: string): boolean => QAM_BLOCKS.includes(id);

export const sizeOf = (it: QamItem): string => {
  const allowed = QAM_SIZES[it.id];
  return allowed ? (it.size && allowed.includes(it.size) ? it.size : allowed[0]) : "2x1";
};

/** Colunas que o item ocupa (1 ou 2); blocos ocupam as duas. */
export const colsOf = (it: QamItem): number => (isBlock(it.id) ? 2 : Math.min(2, Number(sizeOf(it).split("x")[0]) || 2));

/** Altura em px de um widget no menu rápido. */
export function qamHeight(size: string): number {
  const rows = Math.max(1, Number(size.split("x")[1]) || 1);
  return rows * ROW_PX + (rows - 1) * GAP_PX;
}

/** "summary" era um bloco único nas versões anteriores; vira os widgets que ele mostrava. */
const LEGACY: Record<string, string[]> = { summary: ["goal", "hours", "streak", "current", "next", "status"] };

/** Lê o layout salvo; sem nada salvo usa o padrão. Ignora desconhecidos e repetidos e respeita o limite. Lista vazia salva vale. */
export function loadQam(raw: string | undefined | null): QamItem[] {
  if (!raw) return DEFAULT_QAM;
  try {
    const parsed = JSON.parse(raw);
    const arr = Array.isArray(parsed) ? parsed : parsed?.items;
    if (!Array.isArray(arr)) return DEFAULT_QAM;
    const seen = new Set<string>();
    const out: QamItem[] = [];
    const push = (id: unknown, size?: unknown) => {
      if (typeof id !== "string" || !QAM_ALL.includes(id) || seen.has(id) || out.length >= MAX_QAM) return;
      seen.add(id);
      const allowed = QAM_SIZES[id];
      out.push(typeof size === "string" && allowed?.includes(size) ? { id, size } : { id });
    };
    for (const x of arr) {
      const id = typeof x === "string" ? x : x?.id;
      if (LEGACY[id]) LEGACY[id].forEach((w) => push(w));
      else push(id, typeof x === "object" ? x?.size : undefined);
    }
    return out;
  } catch {
    return DEFAULT_QAM;
  }
}

export const saveQam = (items: QamItem[]): string => JSON.stringify({ v: 2, items });

export function moveQam(items: QamItem[], i: number, dir: -1 | 1): QamItem[] {
  const j = i + dir;
  if (i < 0 || i >= items.length || j < 0 || j >= items.length) return items;
  const next = items.slice();
  [next[i], next[j]] = [next[j], next[i]];
  return next;
}

export const removeQam = (items: QamItem[], i: number): QamItem[] => items.filter((_, k) => k !== i);

/** Adiciona no fim; devolve a mesma lista se já existe, é desconhecido ou o limite foi atingido. */
export function addQam(items: QamItem[], id: string): QamItem[] {
  if (!QAM_ALL.includes(id) || items.some((x) => x.id === id) || items.length >= MAX_QAM) return items;
  return [...items, { id }];
}

/** Troca para o próximo tamanho permitido do item. */
export function resizeQam(items: QamItem[], i: number): QamItem[] {
  const it = items[i];
  const allowed = it && QAM_SIZES[it.id];
  if (!allowed || allowed.length < 2) return items;
  const next = allowed[(allowed.indexOf(sizeOf(it)) + 1) % allowed.length];
  return items.map((x, k) => (k === i ? { id: x.id, size: next } : x));
}

export const missingQam = (items: QamItem[]): string[] => QAM_ALL.filter((id) => !items.some((x) => x.id === id));
