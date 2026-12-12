/** Contas do gráfico de preços (sem React, testáveis no Node). */

export interface Domain {
  lo: number;
  hi: number;
}

/** Faixa do eixo Y que acompanha os preços da janela visível (a partir do mês `from`), com folga em cima e embaixo. */
export function domainFor(prices: (number | null)[], from: number): Domain {
  const v = prices.filter((p, i): p is number => i >= from && typeof p === "number");
  if (!v.length) return { lo: 0, hi: 1 };
  const lo = Math.min(...v);
  const hi = Math.max(...v);
  const pad = Math.max((hi - lo) * 0.18, hi * 0.06, 0.5);
  return { lo: Math.max(0, lo - pad), hi: hi + pad };
}

export function lerpDomain(a: Domain, b: Domain, p: number): Domain {
  return { lo: a.lo + (b.lo - a.lo) * p, hi: a.hi + (b.hi - a.hi) * p };
}

/** Marcas "redondas" do eixo (1, 2, 2,5, 5 × 10^n) dentro da faixa; `step` serve para decidir se mostra centavos. */
export function niceTicks(lo: number, hi: number, count = 4): { ticks: number[]; step: number } {
  const span = Math.max(hi - lo, 1e-6);
  const raw = span / count;
  const mag = Math.pow(10, Math.floor(Math.log10(raw)));
  const norm = raw / mag;
  const step = (norm <= 1 ? 1 : norm <= 2 ? 2 : norm <= 2.5 ? 2.5 : norm <= 5 ? 5 : 10) * mag;
  const ticks: number[] = [];
  for (let v = Math.ceil(lo / step - 1e-9) * step; v <= hi + 1e-9; v += step) ticks.push(Math.round(v * 100) / 100);
  return { ticks, step };
}

/** Índice do ponto (com preço, dentro da janela) mais perto da posição x; -1 se não houver. */
export function nearestIndex(xs: number[], prices: (number | null)[], from: number, vx: number): number {
  let best = -1;
  let bd = Infinity;
  xs.forEach((x, i) => {
    if (i < from - 0.01 || typeof prices[i] !== "number") return;
    const d = Math.abs(x - vx);
    if (d < bd) {
      bd = d;
      best = i;
    }
  });
  return best;
}

export const MONTH_NAMES: Record<string, string[]> = {
  pt: ["jan", "fev", "mar", "abr", "mai", "jun", "jul", "ago", "set", "out", "nov", "dez"],
  en: ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"],
  es: ["ene", "feb", "mar", "abr", "may", "jun", "jul", "ago", "sep", "oct", "nov", "dic"],
};

/** "2026-09" -> { name: "set", year: "2026" } no idioma pedido (pt, en ou es). */
export function monthLabel(key: string, lang: string): { name: string; year: string } | null {
  const m = /^(\d{4})-(\d{2})$/.exec(key);
  if (!m) return null;
  const names = MONTH_NAMES[lang] ?? MONTH_NAMES.en;
  return { name: names[Number(m[2]) - 1], year: m[1] };
}
