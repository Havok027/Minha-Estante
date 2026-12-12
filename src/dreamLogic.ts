/** Meu Sonho: contas e filtros sem React (testáveis no Node). */

export interface DreamItem {
  appid: number;
  name: string;
  added_at: number;
  retail: number | null; // Loja Oficial: menor preço em lojas oficiais (GG.deals) ou o da Steam
  keyshop: number | null; // Keyshop mais barata (GG.deals)
  low_retail: number | null; // menor histórico (GG.deals)
  low_keyshop: number | null;
  low6_retail: number | null; // menor nos últimos 6 meses (registrado pelo plugin)
  low6_keyshop: number | null;
  steam_initial: number | null;
  steam_final: number | null;
  steam_discount: number | null;
  currency: string | null;
  url: string | null;
  checked_at: number;
  error: string | null;
  retail_shop?: string | null; // nome da loja do menor preço oficial (ex.: Steam)
  keyshop_shop?: string | null; // nome da keyshop mais barata (ex.: Eneba)
  cover?: string | null; // capa retrato real da Steam (caminho com hash)
  header?: string | null; // capa larga real da Steam
}

export interface PricePoint {
  day: string; // AAAA-MM-DD
  retail: number | null;
  keyshop: number | null;
}

export type DreamFilter = "all" | "sale" | "low";
export const DREAM_FILTERS: DreamFilter[] = ["all", "sale", "low"];

/** Menor dos dois preços atuais (o que você pagaria hoje). */
export function bestPrice(it: DreamItem): number | null {
  const v = [it.retail, it.keyshop].filter((x): x is number => typeof x === "number");
  return v.length ? Math.min(...v) : null;
}

/** Desconto da Keyshop sobre a Loja Oficial, em % inteiro negativo (ex.: -33); null sem os dois preços. */
export function keyshopCut(it: DreamItem): number | null {
  if (it.retail === null || it.keyshop === null || it.retail <= 0) return null;
  return Math.round(((it.keyshop - it.retail) / it.retail) * 100);
}

/** Maior desconto visível no card, em % positivo: o da Steam ou o da Keyshop sobre a Oficial; 0 se nenhum. */
export function bestCut(it: DreamItem): number {
  const k = keyshopCut(it);
  return Math.max(it.steam_discount ?? 0, k !== null && k < 0 ? -k : 0);
}

/** Onde está o menor preço de hoje: a Keyshop só vale se for realmente mais barata que a Oficial. */
export function bestSide(it: DreamItem): "retail" | "keyshop" | null {
  if (it.keyshop !== null && (it.retail === null || it.keyshop < it.retail)) return "keyshop";
  return it.retail !== null ? "retail" : null;
}

/** Em promoção: desconto na Steam ou loja oficial abaixo do preço cheio da Steam. */
export function onSale(it: DreamItem): boolean {
  if ((it.steam_discount ?? 0) > 0) return true;
  return it.retail !== null && it.steam_initial !== null && it.steam_initial > 0 && it.retail < it.steam_initial * 0.98;
}

/** No menor histórico: preço atual até 2% acima do menor já visto (GG.deals ou 6 meses do plugin). */
export function atLow(it: DreamItem): boolean {
  const near = (cur: number | null, ...lows: (number | null)[]) => {
    const l = lows.filter((x): x is number => typeof x === "number" && x > 0);
    return cur !== null && l.length > 0 && cur <= Math.min(...l) * 1.02;
  };
  return near(it.retail, it.low_retail, it.low6_retail) || near(it.keyshop, it.low_keyshop, it.low6_keyshop);
}

export function applyDreamFilter(items: DreamItem[], f: DreamFilter): DreamItem[] {
  if (f === "sale") return items.filter(onSale);
  if (f === "low") return items.filter(atLow);
  return items;
}

/** Resumo do painel: soma do menor preço de hoje e a economia frente à Loja Oficial. */
export function summary(items: DreamItem[]): { total: number; savings: number; priced: number; ratio: number; currency: string | null } {
  let total = 0;
  let official = 0;
  let priced = 0;
  let currency: string | null = null;
  for (const it of items) {
    const b = bestPrice(it);
    if (b === null) continue;
    priced++;
    total += b;
    official += it.retail ?? b;
    currency = currency ?? it.currency;
  }
  const savings = Math.max(0, official - total);
  return { total: round2(total), savings: round2(savings), priced, ratio: official > 0 ? savings / official : 0, currency };
}

/** Melhores ofertas para o widget: maior economia da Keyshop sobre a Oficial primeiro. */
export function topDeals(items: DreamItem[], n = 3): DreamItem[] {
  const score = (it: DreamItem) => keyshopCut(it) ?? (onSale(it) ? -(it.steam_discount ?? 1) : 1);
  return items.filter((it) => bestPrice(it) !== null).sort((a, b) => score(a) - score(b)).slice(0, n);
}

export interface MonthPoint {
  key: string; // AAAA-MM
  retail: number | null;
  keyshop: number | null;
}

/** Série mensal dos últimos 6 meses (menor preço de cada mês); o mês atual inclui o preço de hoje. */
export function monthlySeries(points: PricePoint[], now: Date, current?: { retail: number | null; keyshop: number | null }): MonthPoint[] {
  const out: MonthPoint[] = [];
  for (let i = 5; i >= 0; i--) {
    const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
    out.push({ key: `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`, retail: null, keyshop: null });
  }
  const at = new Map(out.map((m) => [m.key, m]));
  const take = (m: MonthPoint, r: number | null, k: number | null) => {
    if (typeof r === "number") m.retail = m.retail === null ? r : Math.min(m.retail, r);
    if (typeof k === "number") m.keyshop = m.keyshop === null ? k : Math.min(m.keyshop, k);
  };
  for (const p of points) {
    const m = at.get(p.day.slice(0, 7));
    if (m) take(m, p.retail, p.keyshop);
  }
  if (current) take(out[5], current.retail, current.keyshop);
  return out;
}

/** Menor preço da série (qualquer loja); null sem dados. */
export function lowOf(series: MonthPoint[]): number | null {
  const v = series.flatMap((m) => [m.retail, m.keyshop]).filter((x): x is number => typeof x === "number");
  return v.length ? Math.min(...v) : null;
}

/** Meses com algum preço: menos de 6 = histórico ainda em formação (o GG.deals não entrega a série). */
export function filledMonths(series: MonthPoint[]): number {
  return series.filter((m) => m.retail !== null || m.keyshop !== null).length;
}

/** Formata o preço na moeda do GG.deals/Steam (R$ 134,50). */
export function formatMoney(v: number | null, currency: string | null, locale = "pt-BR"): string {
  if (v === null || !Number.isFinite(v)) return "—";
  try {
    return new Intl.NumberFormat(locale, { style: "currency", currency: currency || "BRL" }).format(v);
  } catch {
    return v.toFixed(2);
  }
}

function round2(n: number): number {
  return Math.round(n * 100) / 100;
}
