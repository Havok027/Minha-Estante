// Lógica pura dos gráficos (sem imports de execução: testada direto pelo Node).
export interface GameMin {
  id: number;
  min: number;
}
export interface HoursDetail {
  unit: "day" | "month";
  points: { k: string; min: number; live?: number; cur: boolean; games: GameMin[] }[];
}
export type GenreState = "finished" | "queue" | "playing" | "dropped" | "played";
export interface Genre {
  name: string;
  minutes: number;
  finished: number;
  playing: number;
  dropped: number;
  played: number;
  queue: number;
  rate: number | null;
  score: number;
  ids: Record<GenreState, number[]>;
}
export interface GenreStats {
  items: Genre[];
  top3: string[];
  total: number;
  tagged: number;
  mins: Record<string, number>;
}
export interface Recap {
  year: number;
  years: number[];
  platinum: number[];
  finished: number[];
  playing: number[];
  /** Jogos Live service ativos no ano (estado próprio, não contam como zerados). */
  live?: number[];
  minutes: number;
  /** Minutos por prateleira: zerados e platinados usam o tempo total do jogo; os demais, as horas do ano. */
  hours?: { platinum: number; finished: number; playing: number; live: number };
  /** Minutos de cada jogo das prateleiras (chave = id). */
  game_min?: Record<string, number>;
  top: GameMin[];
  genres: string[];
}

export const STATES: GenreState[] = ["finished", "queue", "playing", "dropped", "played"];

/** Minutos de cada barra; com um jogo escolhido, só os dele. */
export function barValues(d: HoursDetail, gameId: number | null): number[] {
  return d.points.map((p) => (gameId === null ? p.min : p.games.find((g) => g.id === gameId)?.min ?? 0));
}

/** Jogos da barra escolhida, ou do período inteiro, do mais jogado ao menos. */
export function gamesIn(d: HoursDetail, key: string | null): GameMin[] {
  const sum = new Map<number, number>();
  for (const p of d.points) {
    if (key !== null && p.k !== key) continue;
    for (const g of p.games) sum.set(g.id, (sum.get(g.id) ?? 0) + g.min);
  }
  return [...sum].map(([id, min]) => ({ id, min })).sort((a, b) => b.min - a.min);
}

/** Jogos do estilo no filtro de estado (sem filtro: todos os estados). */
export const genreCount = (g: Genre, state: GenreState | null = null): number =>
  state ? g[state] ?? 0 : STATES.reduce((a, k) => a + (g[k] ?? 0), 0);

/** Estilos visíveis no filtro de estado, ordenados por quantidade de jogos ou por horas. */
export function sortGenres(items: Genre[], state: GenreState | null, byHours: boolean): Genre[] {
  return items
    .filter((g) => genreCount(g, state) > 0)
    .sort((a, b) => (byHours ? b.minutes - a.minutes : genreCount(b, state) - genreCount(a, state)) || a.name.localeCompare(b.name));
}

export interface Highlights {
  played: Genre | null;
  completion: Genre | null;
  dropped: Genre | null;
}

/** Os 3 destaques: mais jogado (horas), maior conclusão e mais desistidos. */
export function highlights(items: Genre[]): Highlights {
  const best = (ok: (g: Genre) => boolean, ...keys: ((g: Genre) => number)[]): Genre | null =>
    items
      .filter(ok)
      .sort((a, b) => {
        for (const k of keys) if (k(b) !== k(a)) return k(b) - k(a);
        return a.name.localeCompare(b.name);
      })[0] ?? null;
  return {
    played: best((g) => g.minutes > 0, (g) => g.minutes),
    completion: best((g) => g.rate !== null && g.finished > 0, (g) => g.rate ?? 0, (g) => g.finished),
    dropped: best((g) => g.dropped > 0, (g) => g.dropped, (g) => g.minutes),
  };
}

/** Estados que aparecem de fato nas linhas mostradas (legenda do card pequeno), na ordem das barras. */
export const legendStates = (items: Genre[]): GenreState[] => STATES.filter((s) => items.some((g) => (g[s] ?? 0) > 0));

export type Badge = { level: "good" | "mid" | "high" | "none"; pct: number | null };

/** Selo de conclusão da linha: zerados ÷ (zerados + desisti); sem concluídos/desistidos, "none". */
export function completionBadge(g: Genre): Badge {
  const r = risk(g);
  if (r.level === "none") return { level: "none", pct: null };
  return { level: r.level === "low" ? "good" : r.level, pct: 100 - (r.drop ?? 0) };
}

/** Linhas do card resumido: os estilos mais fortes do período (já vêm ordenados do backend). */
export const miniRows = (items: Genre[], rows: number): Genre[] => items.slice(0, Math.max(0, rows));

export type RiskLevel = "none" | "low" | "mid" | "high";

/** Risco de abandono do estilo: desistidos ÷ (zerados + desistidos). Alto a partir de 50%, médio a partir de 30%. */
export function risk(g: Genre): { level: RiskLevel; drop: number | null } {
  const closed = g.finished + g.dropped;
  if (!closed) return { level: "none", drop: null };
  const drop = Math.round((100 * g.dropped) / closed);
  return { level: drop >= 50 ? "high" : drop >= 30 ? "mid" : "low", drop };
}

export type Advice = "avoid" | "careful" | "good" | "neutral";

/** Ajuda na compra: evitar onde costuma desistir; boa aposta onde costuma zerar. */
export function advice(g: Genre): Advice {
  const r = risk(g).level;
  if (r === "high") return "avoid";
  if (r === "mid") return "careful";
  return r === "low" && g.finished > 0 ? "good" : "neutral";
}

/** Zerados do recap: platinado também conta como zerado. */
export const recapTotals = (r: Pick<Recap, "platinum" | "finished">): { platinum: number; finished: number } => ({
  platinum: r.platinum.length,
  finished: r.platinum.length + r.finished.length,
});

/** Percentual da meta (0 a 100); sem meta, null. */
export const goalPct = (n: number, goal: number): number | null => (goal > 0 ? Math.min(100, Math.round((100 * n) / goal)) : null);

/** Total, média por barra decorrida (até a barra atual; período passado: todas) e pico das barras. */
export function hoursStats(values: number[], cur: number): { total: number; avg: number; peak: number; peakAt: number } {
  const total = values.reduce((a, b) => a + b, 0);
  const elapsed = cur >= 0 ? cur + 1 : values.length;
  let peak = 0;
  let peakAt = -1;
  values.forEach((v, i) => {
    if (v > peak) {
      peak = v;
      peakAt = i;
    }
  });
  return { total, avg: elapsed ? total / elapsed : 0, peak, peakAt };
}
