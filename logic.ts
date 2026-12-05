import type { Game, SortMode, StatusFilter } from "./types";

export const SORTS: SortMode[] = ["manual", "recent", "az", "platform"];
export const FILTERS: StatusFilter[] = [
  "all", "playing", "finished", "platinum", "queue", "dropped", "none",
];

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
      (filter === "all" || (filter === "none" ? g.status === null : g.status === filter))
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
