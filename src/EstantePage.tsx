import { Tabs } from "@decky/ui";
import { useEffect, useMemo, useState } from "react";
import AchievementRanking from "./AchievementRanking";
import CandidateList from "./ConfirmList";
import Dashboard from "./Dashboard";
import type { PickKey } from "./Dashboard";
import { openGameMenu } from "./GameMenu";
import { useT } from "./i18n";
import { useCandidates } from "./insights";
import { FILTERS, SORTS, applyView, nextOf } from "./logic";
import Shelf from "./Shelf";
import { scheduleSync, useGames } from "./store";
import { CSS, CSS_CARDS, CSS_DASH } from "./styles";
import { PLATFORMS } from "./types";
import type { Period, SortMode, StatusFilter } from "./types";

export default function EstantePage() {
  const t = useT();
  const games = useGames();
  const candidates = useCandidates();
  const [tab, setTab] = useState("overview");
  const [period, setPeriod] = useState<Period>("month");
  const [sort, setSort] = useState<SortMode>("manual");
  const [filter, setFilter] = useState<StatusFilter>("all");

  useEffect(() => {
    scheduleSync(300); // sincroniza ao abrir (incremental, só grava o que mudou)
  }, []);

  const shelf = useMemo(() => games.filter((g) => g.status !== null), [games]);

  const counts = useMemo(() => {
    const c: Record<string, number> = { all: shelf.length };
    for (const g of shelf) c[g.platform] = (c[g.platform] ?? 0) + 1;
    return c;
  }, [shelf]);

  const tabIds = useMemo(
    () => [
      "overview", "decide", "ranking", "all",
      ...PLATFORMS.filter((p) => counts[p.id]).map((p) => p.id as string),
      "library",
    ],
    [counts]
  );
  const active = tabIds.includes(tab) ? tab : "overview";
  const isShelf = !["overview", "decide", "ranking"].includes(active);

  const view = useMemo(
    () =>
      isShelf
        ? active === "library"
          ? applyView(games, "all", filter, sort)
          : applyView(shelf, active, filter, sort)
        : [],
    [games, shelf, active, filter, sort, isShelf]
  );

  const pick = (k: PickKey) => {
    if (k === "decide") {
      setTab("decide");
    } else {
      setFilter(k);
      setTab("all");
    }
  };

  const footer = {
    onSecondaryButton: () => setSort((s) => nextOf(SORTS, s)),
    onSecondaryActionDescription: `${t("sort")}: ${t(`sort_${sort}`)}`,
    onOptionsButton: () => setFilter((f) => nextOf(FILTERS, f)),
    onOptionsActionDescription: `${t("filter")}: ${t(
      filter === "all" || filter === "none" ? `filter_${filter}` : `st_${filter}`
    )}`,
  };

  const titleOf = (id: string): string => {
    if (id === "overview") return t("overview");
    if (id === "decide") return `${t("to_decide")} (${candidates.length})`;
    if (id === "ranking") return t("ranking");
    if (id === "all") return `${t("tab_shelf")} (${counts.all ?? 0})`;
    if (id === "library") return `${t("tab_library")} (${games.length})`;
    return `${t(`plat_${id}`)} (${counts[id] ?? 0})`;
  };

  const contentOf = (id: string) => {
    if (id !== active) return <div />;
    if (id === "overview") {
      return (
        <div className="ms-scroll">
          <Dashboard period={period} onPeriod={setPeriod} decideCount={candidates.length} onPick={pick} />
        </div>
      );
    }
    if (id === "decide") return <CandidateList />;
    if (id === "ranking") return <AchievementRanking />;
    return <Shelf games={view} onOpen={openGameMenu} />;
  };

  const tabs = tabIds.map((id) => ({
    id,
    title: titleOf(id),
    content: contentOf(id),
    footer: ["overview", "decide", "ranking"].includes(id) ? undefined : footer,
  }));

  return (
    <div style={{ marginTop: "40px", height: "calc(100% - 40px)" }}>
      <style>{CSS + CSS_DASH + CSS_CARDS}</style>
      <Tabs activeTab={active} onShowTab={(id: string) => setTab(id)} tabs={tabs} autoFocusContents />
    </div>
  );
}
