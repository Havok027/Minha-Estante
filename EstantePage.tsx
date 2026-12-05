import { Tabs } from "@decky/ui";
import { useEffect, useMemo, useState } from "react";
import { openGameMenu } from "./GameMenu";
import { useT } from "./i18n";
import { FILTERS, SORTS, applyView, nextOf } from "./logic";
import Shelf from "./Shelf";
import { scheduleSync, useGames } from "./store";
import { CSS } from "./styles";
import { PLATFORMS } from "./types";
import type { SortMode, StatusFilter } from "./types";

export default function EstantePage() {
  const t = useT();
  const games = useGames();
  const [tab, setTab] = useState("all");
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
    () => ["all", ...PLATFORMS.filter((p) => counts[p.id]).map((p) => p.id as string)],
    [counts]
  );
  const active = tabIds.includes(tab) ? tab : "all";

  const view = useMemo(() => applyView(games, active, filter, sort), [games, active, filter, sort]);

  const footer = {
    onSecondaryButton: () => setSort((s) => nextOf(SORTS, s)),
    onSecondaryActionDescription: `${t("sort")}: ${t(`sort_${sort}`)}`,
    onOptionsButton: () => setFilter((f) => nextOf(FILTERS, f)),
    onOptionsActionDescription: `${t("filter")}: ${t(filter === "all" || filter === "none" ? `filter_${filter}` : `st_${filter}`)}`,
  };

  const tabs = tabIds.map((id) => ({
    id,
    title: `${id === "all" ? t("tab_all") : t(`plat_${id}`)} (${counts[id] ?? 0})`,
    content: id === active ? <Shelf games={view} onOpen={openGameMenu} /> : <div />,
    footer,
  }));

  return (
    <div style={{ marginTop: "40px", height: "calc(100% - 40px)" }}>
      <style>{CSS}</style>
      <Tabs activeTab={active} onShowTab={(id: string) => setTab(id)} tabs={tabs} autoFocusContents />
    </div>
  );
}
