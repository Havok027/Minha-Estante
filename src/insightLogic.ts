// Lógica pura dos gráficos (sem imports de execução: testada direto pelo Node).
export interface GameMin {
  id: number;
  min: number;
}
export interface HoursDetail {
  unit: "day" | "month";
  points: { k: string; min: number; cur: boolean; games: GameMin[] }[];
}
export type GenreState = "finished" | "playing" | "dropped" | "played";
export interface Genre {
  name: string;
  minutes: number;
  finished: number;
  playing: number;
  dropped: number;
  played: number;
  rate: number | null;
  score: number;
  ids: Record<GenreState, number[]>;
}
export interface GenreStats {
  items: Genre[];
  top3: string[];
  total: number;
  tagged: number;
}
export interface Recap {
  year: number;
  years: number[];
  platinum: number[];
  finished: number[];
  playing: number[];
  minutes: number;
  top: GameMin[];
  genres: string[];
}

export const STATES: GenreState[] = ["finished", "playing", "dropped", "played"];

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

/** Estilos visíveis no filtro de estado, ordenados por quantidade de jogos ou por horas. */
export function sortGenres(items: Genre[], state: GenreState | null, byHours: boolean): Genre[] {
  const count = (g: Genre) => (state ? g[state] : g.finished + g.playing + g.dropped + g.played);
  return items
    .filter((g) => count(g) > 0)
    .sort((a, b) => (byHours ? b.minutes - a.minutes : count(b) - count(a)) || a.name.localeCompare(b.name));
}
