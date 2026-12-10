import type { Candidate, Game, SortMode, Status, StatusFilter } from "./types";

export const SORTS: SortMode[] = ["manual", "recent", "az", "platform"];
export const GROUP_FILTERS: StatusFilter[] = ["g_decide", "g_auto", "g_ignored", "g_low", "g_never"];
export const FILTERS: StatusFilter[] = [
  "all", "playing", "finished", "platinum", "queue", "dropped", "live", "none", ...GROUP_FILTERS,
];

/** Estados que ficam na estante (Desisti e "sem estado" só aparecem na Biblioteca). */
export const SHELF_STATUSES: Status[] = ["playing", "finished", "platinum", "queue", "live"];
export const SHELF_FILTERS: StatusFilter[] = ["all", "playing", "finished", "platinum", "queue", "live"];

export type LibGroup = "shelf" | "dropped" | "decide" | "auto" | "ignored" | "low" | "never";

/** Em que grupo cada jogo da Biblioteca está (um só por jogo, então a soma dos grupos fecha com o total). */
export function libraryGroups(games: Game[], cands: Candidate[]): Map<number, LibGroup> {
  const byId = new Map(cands.map((c) => [c.id, c]));
  const out = new Map<number, LibGroup>();
  for (const g of games) {
    const c = byId.get(g.id);
    let grp: LibGroup;
    if (g.status !== null && SHELF_STATUSES.includes(g.status)) grp = "shelf";
    else if (g.status === "dropped") grp = "dropped";
    else if (c && !c.auto) grp = "decide";
    else if (c) grp = "auto";
    else if (g.hltb_dismissed) grp = "ignored";
    else if (g.playtime_min > 0) grp = "low";
    else grp = "never";
    out.set(g.id, grp);
  }
  return out;
}

export function groupCounts(groups: Map<number, LibGroup>): Record<LibGroup, number> {
  const n: Record<LibGroup, number> = { shelf: 0, dropped: 0, decide: 0, auto: 0, ignored: 0, low: 0, never: 0 };
  groups.forEach((v) => {
    n[v]++;
  });
  return n;
}

const collator = new Intl.Collator(undefined, { sensitivity: "base", numeric: true });

/** Jogo com todas as conquistas. Em Live service o estado não muda, só ganha o selo de platinado. */
export function isAchPlatinum(g: Game): boolean {
  const total = g.ach_total ?? 0;
  return total > 0 && (g.ach_unlocked ?? 0) >= total;
}

export function nextOf<T>(list: T[], current: T): T {
  return list[(list.indexOf(current) + 1) % list.length];
}

export function applyView(
  games: Game[],
  platform: string,
  filter: StatusFilter,
  sort: SortMode,
  groups?: Map<number, LibGroup>
): Game[] {
  const out = games.filter(
    (g) =>
      (platform === "all" || g.platform === platform) &&
      (filter === "all" ||
        (filter.startsWith("g_")
          ? groups?.get(g.id) === filter.slice(2)
          : filter === "none"
          ? g.status === null
          : filter === "finished"
          ? g.status === "finished" || g.status === "platinum" // platinado também é zerado
          : g.status === filter))
  );
  switch (sort) {
    case "recent":
      return out.sort((a, b) => b.last_played - a.last_played);
    case "az":
      return out.sort((a, b) => collator.compare(a.name, b.name));
    case "platform":
      return out.sort(
        (a, b) => collator.compare(a.platform, b.platform) || collator.compare(a.name, b.name)
      );
    default:
      return out.sort((a, b) => a.sort_order - b.sort_order || a.id - b.id);
  }
}

export function formatHours(minutes: number): string {
  return `${hoursNum(minutes)} h`;
}

export function hoursNum(minutes: number): string {
  const h = minutes / 60;
  return h.toLocaleString(undefined, { maximumFractionDigits: h < 10 ? 1 : 0 });
}
