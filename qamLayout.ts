/** Menu rápido (QAM) editável: lógica sem React, testável no Node. Salvo em `qam_layout`. */

/** Blocos do menu atual (padrão) e widgets iguais aos da Visão geral em tela cheia. */
export const QAM_BLOCKS = ["running", "summary", "actions"];
export const QAM_WIDGETS = ["goal", "ratio", "chart", "hours", "streak", "current", "next", "top", "status", "strip", "videos", "styles", "dream"];
export const QAM_ALL: string[] = [...QAM_BLOCKS, ...QAM_WIDGETS];

/** A tela atual do menu rápido é o padrão: jogo aberto, resumo e ações. Ajustes fica fixo no fim. */
export const DEFAULT_QAM: string[] = ["running", "summary", "actions"];

/** Limite do painel (largura de uma coluna e rolagem curta): itens a mais deixam o menu pesado. */
export const MAX_QAM = 10;

/** Tamanho de cada widget no menu rápido ("colunas x linhas" do tela cheia): sempre largura total, só a altura varia. */
export const QAM_SIZES: Record<string, string> = {
  goal: "2x1", ratio: "2x2", chart: "2x2", hours: "1x1", streak: "1x1", current: "2x1", next: "2x3",
  top: "2x2", status: "2x2", strip: "4x2", videos: "2x2", styles: "2x2", dream: "2x3",
};

const ROW_PX = 116; // mesma altura de linha da grade em tela cheia
const GAP_PX = 10;

/** Altura em px de um widget no menu rápido. */
export function qamHeight(size: string): number {
  const rows = Math.max(1, Number(size.split("x")[1]) || 1);
  return rows * ROW_PX + (rows - 1) * GAP_PX;
}

/** Lê o layout salvo; sem nada salvo usa o padrão. Ignora desconhecidos e repetidos e respeita o limite. Lista vazia salva vale. */
export function loadQam(raw: string | undefined | null): string[] {
  if (!raw) return DEFAULT_QAM;
  try {
    const parsed = JSON.parse(raw);
    const arr = Array.isArray(parsed) ? parsed : parsed?.items;
    if (!Array.isArray(arr)) return DEFAULT_QAM;
    const seen = new Set<string>();
    const out: string[] = [];
    for (const x of arr) {
      const id = typeof x === "string" ? x : x?.id;
      if (!QAM_ALL.includes(id) || seen.has(id)) continue;
      seen.add(id);
      out.push(id);
      if (out.length >= MAX_QAM) break;
    }
    return out;
  } catch {
    return DEFAULT_QAM;
  }
}

export const saveQam = (ids: string[]): string => JSON.stringify({ v: 1, items: ids.map((id) => ({ id })) });

export function moveQam(ids: string[], i: number, dir: -1 | 1): string[] {
  const j = i + dir;
  if (i < 0 || i >= ids.length || j < 0 || j >= ids.length) return ids;
  const next = ids.slice();
  [next[i], next[j]] = [next[j], next[i]];
  return next;
}

export const removeQam = (ids: string[], i: number): string[] => ids.filter((_, k) => k !== i);

/** Adiciona no fim; devolve a mesma lista se já existe, é desconhecido ou o limite foi atingido. */
export function addQam(ids: string[], id: string): string[] {
  if (!QAM_ALL.includes(id) || ids.includes(id) || ids.length >= MAX_QAM) return ids;
  return [...ids, id];
}

export const missingQam = (ids: string[]): string[] => QAM_ALL.filter((id) => !ids.includes(id));

/** Há widget que depende do período (Mês, Ano, Tudo)? */
export const hasPeriodWidget = (ids: string[]): boolean => ids.some((id) => QAM_WIDGETS.includes(id));
