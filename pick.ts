import { currentLang } from "./i18n";
import type { Candidate, Game } from "./types";

export interface Item {
  g: Game;
  c: Candidate;
}

export interface Chip {
  id: string;
  label: string;
  test: (it: Item) => boolean;
}

export interface Group {
  id: string;
  title: string;
  chips: Chip[];
}

type L = Record<string, string>;
const DICT: Record<string, L> = {
  pt: {
    hours: "Horas jogadas", h0: "Menos de 1 h", h1: "1 a 10 h", h2: "10 a 50 h", h3: "50 h ou mais",
    sug: "Sugestão", s_finished: "Zerei", s_queue: "Quero zerar", s_playing: "Jogando", s_dropped: "Desisti", s_live: "Live service", s_none: "Sem sugestão",
    ach: "Conquistas", a_none: "Sem conquistas", a_part: "Em andamento", a_full: "100%", a_most: "85% ou mais",
    last: "Última vez que jogou", l_never: "Nunca", l_30: "Últimos 30 dias", l_180: "1 a 6 meses", l_365: "6 a 12 meses", l_old: "Mais de 1 ano",
    hltb: "Tempo do HLTB", r_over: "Passou da história", r_half: "Entre 50% e 100%", r_low: "Menos de 50%", r_none: "Sem dados",
    tags: "Tags",
  },
  en: {
    hours: "Hours played", h0: "Under 1 h", h1: "1 to 10 h", h2: "10 to 50 h", h3: "50 h or more",
    sug: "Suggestion", s_finished: "Beat it", s_queue: "Want to beat", s_playing: "Playing", s_dropped: "Dropped", s_live: "Live service", s_none: "No suggestion",
    ach: "Achievements", a_none: "None", a_part: "In progress", a_full: "100%", a_most: "85% or more",
    last: "Last played", l_never: "Never", l_30: "Last 30 days", l_180: "1 to 6 months", l_365: "6 to 12 months", l_old: "Over 1 year",
    hltb: "HLTB time", r_over: "Past the story", r_half: "Between 50% and 100%", r_low: "Under 50%", r_none: "No data",
    tags: "Tags",
  },
  es: {
    hours: "Horas jugadas", h0: "Menos de 1 h", h1: "1 a 10 h", h2: "10 a 50 h", h3: "50 h o más",
    sug: "Sugerencia", s_finished: "Terminé", s_queue: "Quiero terminar", s_playing: "Jugando", s_dropped: "Abandoné", s_live: "Live service", s_none: "Sin sugerencia",
    ach: "Logros", a_none: "Sin logros", a_part: "En curso", a_full: "100%", a_most: "85% o más",
    last: "Última vez", l_never: "Nunca", l_30: "Últimos 30 días", l_180: "1 a 6 meses", l_365: "6 a 12 meses", l_old: "Más de 1 año",
    hltb: "Tiempo de HLTB", r_over: "Pasó la historia", r_half: "Entre 50% y 100%", r_low: "Menos de 50%", r_none: "Sin datos",
    tags: "Tags",
  },
};

export function tagsOf(g: Game): string[] {
  let names: string[] = [];
  try {
    const v = JSON.parse(g.tags_json ?? "[]");
    names = Array.isArray(v) ? v.map(String) : [];
  } catch {
    names = [];
  }
  names = names.filter((n) => n !== "Live service");
  if (g.is_live || g.live_hint) names.push("Live service"); // estado escolhido ou sugestão das tags da Steam
  return names;
}

/** Grupos de filtro para selecionar vários jogos de uma vez (dentro do grupo: ou; entre grupos: e). */
export function buildGroups(items: Item[]): Group[] {
  const L = DICT[currentLang()] ?? DICT.pt;
  const hours = (it: Item) => it.g.playtime_min / 60;
  const idle = (it: Item) => it.c.idle_days;
  const ratio = (it: Item) => it.c.ratio;
  // percentual exato (o do backend é arredondado: 99,6% virava 100%)
  const achPct = (it: Item) => (100 * (it.g.ach_unlocked ?? 0)) / (it.g.ach_total || 1);
  const sug: Group = {
    id: "sug", title: L.sug,
    chips: [
      { id: "s_playing", label: `★ ${L.s_playing}`, test: (it) => !it.c.auto && it.c.suggestion === "playing" },
      { id: "s_queue", label: `★ ${L.s_queue}`, test: (it) => it.c.rule === "queue" },
      { id: "s_finished", label: `★ ${L.s_finished}`, test: (it) => !it.c.auto && it.c.suggestion === "finished" },
      { id: "s_live", label: `★ ${L.s_live}`, test: (it) => it.c.suggestion === "live" },
      { id: "s_dropped", label: `★ ${L.s_dropped}`, test: (it) => it.c.suggestion === "dropped" },
      { id: "s_none", label: L.s_none, test: (it) => !it.c.auto && it.c.suggestion === null },
    ],
  };
  const groups: Group[] = [
    {
      id: "hours", title: L.hours,
      chips: [
        { id: "h0", label: L.h0, test: (it) => hours(it) < 1 },
        { id: "h1", label: L.h1, test: (it) => hours(it) >= 1 && hours(it) < 10 },
        { id: "h2", label: L.h2, test: (it) => hours(it) >= 10 && hours(it) < 50 },
        { id: "h3", label: L.h3, test: (it) => hours(it) >= 50 },
      ],
    },
    {
      id: "ach", title: L.ach,
      chips: [
        { id: "a_none", label: L.a_none, test: (it) => !it.g.ach_total },
        { id: "a_part", label: L.a_part, test: (it) => !!it.g.ach_total && achPct(it) < 100 },
        { id: "a_most", label: L.a_most, test: (it) => !!it.g.ach_total && achPct(it) >= 85 },
        { id: "a_full", label: L.a_full, test: (it) => !!it.g.ach_total && achPct(it) >= 100 },
      ],
    },
    {
      id: "last", title: L.last,
      chips: [
        { id: "l_never", label: L.l_never, test: (it) => idle(it) === null },
        { id: "l_30", label: L.l_30, test: (it) => idle(it) !== null && (idle(it) as number) <= 30 },
        { id: "l_180", label: L.l_180, test: (it) => idle(it) !== null && (idle(it) as number) > 30 && (idle(it) as number) <= 180 },
        { id: "l_365", label: L.l_365, test: (it) => idle(it) !== null && (idle(it) as number) > 180 && (idle(it) as number) <= 365 },
        { id: "l_old", label: L.l_old, test: (it) => idle(it) !== null && (idle(it) as number) > 365 },
      ],
    },
    {
      id: "hltb", title: L.hltb,
      chips: [
        { id: "r_over", label: L.r_over, test: (it) => ratio(it) !== null && (ratio(it) as number) >= 1 },
        { id: "r_half", label: L.r_half, test: (it) => ratio(it) !== null && (ratio(it) as number) >= 0.5 && (ratio(it) as number) < 1 },
        { id: "r_low", label: L.r_low, test: (it) => ratio(it) !== null && (ratio(it) as number) < 0.5 },
        { id: "r_none", label: L.r_none, test: (it) => ratio(it) === null },
      ],
    },
  ];
  // tags mais comuns entre os jogos a decidir
  const count = new Map<string, number>();
  for (const it of items.filter((x) => !x.c.auto)) for (const tg of tagsOf(it.g)) count.set(tg, (count.get(tg) ?? 0) + 1);
  const top = [...count.entries()].sort((a, b) => b[1] - a[1]).slice(0, 24);
  if (top.length) {
    groups.push({
      id: "tags", title: L.tags,
      chips: top.map(([name, n]) => ({ id: `t:${name}`, label: `${name} (${n})`, test: (it) => tagsOf(it.g).includes(name) })),
    });
  }
  // os demais grupos consideram só a lista principal
  const rest = groups.map((g) => ({
    ...g,
    chips: g.chips.map((c) => ({ ...c, test: (it: Item) => !it.c.auto && c.test(it) })),
  }));
  return [sug, ...rest];
}

/** Jogos que combinam com os chips escolhidos (nenhum chip escolhido = nenhum jogo). */
export function matching(items: Item[], groups: Group[], picked: Set<string>): Item[] {
  const active = groups
    .map((g) => g.chips.filter((c) => picked.has(c.id)))
    .filter((chips) => chips.length > 0);
  if (!active.length) return [];
  return items.filter((it) => active.every((chips) => chips.some((c) => c.test(it))));
}
