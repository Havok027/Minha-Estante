import { Tabs } from "@decky/ui";
import { useEffect, useMemo, useState } from "react";
import ConfirmList from "./ConfirmList";
import Dashboard from "./Dashboard";
import type { PickKey } from "./Dashboard";
import { openGameMenu } from "./GameMenu";
import { useT } from "./i18n";
import { useConfirmations } from "./insights";
import { FILTERS, SORTS, applyView, nextOf } from "./logic";
import Shelf from "./Shelf";
import { scheduleSync, useGames } from "./store";
import { CSS, CSS_DASH } from "./styles";
import { PLATFORMS } from "./types";
import type { Period, SortMode, StatusFilter } from "./types";

export default function EstantePage() {
  const t = useT();
  const games = useGames();
  const confirmations = useConfirmations();
  const [tab, setTab] = useState("overview");
  const [period, setPeriod] = useState<Period>("month");
  const [sort, setSort] = useState<SortMode>("manual");
  const [filter, setFilter] = useState<StatusFilter>("all");

  useEffect(() => {
    scheduleSync(300); // sincroniza ao abrir (incremental, só grava o que mudou)
  }, []);

  const counts = useMemo(() => {
    const c: Record<string, number> = { all: games.length };
    for (const g of games) c[g.platform] = (c[g.platform] ?? 0) + 1;
    return c;
  }, [games]);

  const tabIds = useMemo(
    () => ["overview", "confirm", "all", ...PLATFORMS.filter((p) => counts[p.id]).map((p) => p.id as string)],
    [counts]
  );
  const active = tabIds.includes(tab) ? tab : "overview";
  const isShelf = active !== "overview" && active !== "confirm";

  const view = useMemo(
    () => (isShelf ? applyView(games, active, filter, sort) : []),
    [games, active, filter, sort, isShelf]
  );

  const pick = (k: PickKey) => {
    if (k === "confirm") {
      setTab("confirm");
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
    if (id === "confirm") return `${t("to_confirm")} (${confirmations.length})`;
    if (id === "all") return `${t("tab_all")} (${counts.all ?? 0})`;
    return `${t(`plat_${id}`)} (${counts[id] ?? 0})`;
  };

  const contentOf = (id: string) => {
    if (id !== active) return <div />;
    if (id === "overview") {
      return (
        <div className="ms-scroll">
          <Dashboard period={period} onPeriod={setPeriod} confirmCount={confirmations.length} onPick={pick} />
        </div>
      );
    }
    if (id === "confirm") return <ConfirmList />;
    return <Shelf games={view} onOpen={openGameMenu} />;
  };

  const tabs = tabIds.map((id) => ({
    id,
    title: titleOf(id),
    content: contentOf(id),
    footer: id === "overview" || id === "confirm" ? undefined : footer,
  }));

  return (
    <div style={{ marginTop: "40px", height: "calc(100% - 40px)" }}>
      <style>{CSS + CSS_DASH}</style>
      <Tabs activeTab={active} onShowTab={(id: string) => setTab(id)} tabs={tabs} autoFocusContents />
    </div>
  );
}
