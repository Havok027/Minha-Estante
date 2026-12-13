/** Meu Sonho: contas e filtros sem React (testáveis no Node). Um preço só: o melhor da região, com o nome da loja. */

export interface DreamItem {
  appid: number;
  name: string;
  added_at: number;
  retail: number | null; // melhor preço de hoje em qualquer loja da região
  retail_shop?: string | null; // loja desse preço (Steam, Nuuvem, Eneba…)
  regular?: number | null; // preço normal (sem desconto) dessa loja
  cut?: number | null; // desconto em % sobre o preço normal
  low_1y?: number | null; // menor preço de 1 ano (IsThereAnyDeal)
  low_retail: number | null; // menor preço de todos os tempos
  low6_retail: number | null; // menor dos últimos 6 meses (histórico guardado)
  low12?: number | null; // menor dos últimos 12 meses (histórico guardado)
  steam_initial: number | null;
  steam_final: number | null;
  steam_discount: number | null;
  currency: string | null;
  url: string | null;
  checked_at: number;
  error: string | null;
  target?: number | null; // preço-alvo do alerta
  promo?: number; // 1 = cumpre alguma regra de alerta agora
  cover?: string | null; // capa retrato real da Steam (caminho com hash)
  header?: string | null; // capa larga real da Steam
}

export interface PricePoint {
  day: string; // AAAA-MM-DD
  price: number | null;
}

export type DreamFilter = "all" | "sale" | "low";
export const DREAM_FILTERS: DreamFilter[] = ["all", "sale", "low"];

/** Desconto visível, em % inteiro (0 = sem desconto). */
export function bestCut(it: DreamItem): number {
  return Math.max(0, it.cut ?? it.steam_discount ?? 0);
}

/** Em promoção: tem desconto sobre o preço normal. */
export function onSale(it: DreamItem): boolean {
  return it.retail !== null && bestCut(it) > 0;
}

/** No menor preço do período: até 2% acima do menor de 1 ano (ou de 6/12 meses guardados). */
export function atLow(it: DreamItem): boolean {
  const lows = [it.low_1y, it.low12, it.low6_retail].filter((x): x is number => typeof x === "number" && x > 0);
  return it.retail !== null && lows.length > 0 && it.retail <= Math.min(...lows) * 1.02;
}

export function applyDreamFilter(items: DreamItem[], f: DreamFilter): DreamItem[] {
  if (f === "sale") return items.filter(onSale);
  if (f === "low") return items.filter(atLow);
  return items;
}

export type DreamSort = "recent" | "price" | "cut" | "az";
export const DREAM_SORTS: DreamSort[] = ["recent", "price", "cut", "az"];

/** Ordem da grade: recentes (padrão), menor preço, maior desconto e A–Z. Sem preço vai para o fim. */
export function sortDream(items: DreamItem[], s: DreamSort): DreamItem[] {
  if (s === "recent") return items;
  const name = (a: DreamItem, b: DreamItem) => a.name.localeCompare(b.name, undefined, { sensitivity: "base" });
  const price = (it: DreamItem) => (it.retail === null ? Infinity : it.retail);
  const out = items.slice();
  if (s === "az") return out.sort(name);
  if (s === "price") return out.sort((a, b) => price(a) - price(b) || name(a, b));
  const cut = (it: DreamItem) => (it.retail === null ? -1 : bestCut(it));
  return out.sort((a, b) => cut(b) - cut(a) || price(a) - price(b) || name(a, b));
}

/** Melhores ofertas para o widget: maior desconto primeiro; jogos com alerta ativo na frente. */
export function topDeals(items: DreamItem[], n = 4): DreamItem[] {
  const score = (it: DreamItem) => -(bestCut(it) + (it.promo ? 1000 : 0));
  return items.filter((it) => it.retail !== null).sort((a, b) => score(a) - score(b)).slice(0, n);
}

export interface MonthPoint {
  key: string; // AAAA-MM
  price: number | null;
}

export type ChartRange = 6 | 12;

/** Série mensal (menor preço de cada mês) dos últimos `months` meses; o mês atual inclui o preço de hoje. */
export function monthlySeries(points: PricePoint[], now: Date, current?: number | null, months: ChartRange = 12): MonthPoint[] {
  const out: MonthPoint[] = [];
  for (let i = months - 1; i >= 0; i--) {
    const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
    out.push({ key: `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`, price: null });
  }
  const at = new Map(out.map((m) => [m.key, m]));
  const take = (m: MonthPoint, v: number | null) => {
    if (typeof v === "number") m.price = m.price === null ? v : Math.min(m.price, v);
  };
  for (const p of points) {
    const m = at.get(p.day.slice(0, 7));
    if (m) take(m, p.price);
  }
  if (current !== undefined) take(out[out.length - 1], current);
  return out;
}

/** Menor preço da série; null sem dados. */
export function lowOf(series: MonthPoint[]): number | null {
  const v = series.map((m) => m.price).filter((x): x is number => typeof x === "number");
  return v.length ? Math.min(...v) : null;
}

/** Meses com preço: menos que o pedido = histórico ainda em formação. */
export function filledMonths(series: MonthPoint[]): number {
  return series.filter((m) => m.price !== null).length;
}

/** Formata o preço na moeda da região (R$ 134,50). */
export function formatMoney(v: number | null, currency: string | null, locale = "pt-BR"): string {
  if (v === null || !Number.isFinite(v)) return "—";
  try {
    return new Intl.NumberFormat(locale, { style: "currency", currency: currency || "BRL" }).format(v);
  } catch {
    return v.toFixed(2);
  }
}

/** Link no formato do Discord: [texto](endereço). Colchetes do texto e parênteses do endereço são protegidos. */
export function discordLink(label: string, url: string): string {
  const text = label.replace(/\\/g, "\\\\").replace(/\[/g, "\\[").replace(/\]/g, "\\]");
  return `[${text}](${url.replace(/\(/g, "%28").replace(/\)/g, "%29").replace(/\s/g, "%20")})`;
}

/** Endereço para compartilhar: a página do jogo no IsThereAnyDeal ou, sem ela, a da loja Steam. */
export function shareUrl(it: DreamItem): string {
  return it.url || `https://store.steampowered.com/app/${it.appid}/`;
}
