import type { Game, SortMode, Status, StatusFilter } from "./types";

export const SORTS: SortMode[] = ["manual", "recent", "az", "platform"];
export const FILTERS: StatusFilter[] = [
  "all", "playing", "finished", "platinum", "queue", "dropped", "live", "none",
];

/** Estados que ficam na estante (Desisti e "sem estado" só aparecem na Biblioteca). */
export const SHELF_STATUSES: Status[] = ["playing", "finished", "platinum", "queue"];
export const SHELF_FILTERS: StatusFilter[] = ["all", "playing", "finished", "platinum", "queue", "live"];

const collator = new Intl.Collator(undefined, { sensitivity: "base", numeric: true });

export function nextOf<T>(list: T[], current: T): T {
  return list[(list.indexOf(current) + 1) % list.length];
}

export function applyView(
  games: Game[],
  platform: string,
  filter: StatusFilter,
  sort: SortMode
): Game[] {
  const out = games.filter(
    (g) =>
      (platform === "all" || g.platform === platform) &&
      (filter === "all" ||
        (filter === "live"
          ? !!g.is_live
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
