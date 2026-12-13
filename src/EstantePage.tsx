import { Tabs } from "@decky/ui";
import { useEffect, useMemo, useRef, useState } from "react";
import { useShelfKeys } from "./shelfKeys";
import CandidateList from "./ConfirmList";
import DashPanel from "./DashPanel";
import Signature from "./EasterEgg";
import type { PickKey } from "./Dashboard";
import { openGameMenu } from "./GameMenu";
import { useT } from "./i18n";
import { useCandidates, usePendingCount } from "./insights";
import { FILTERS, SHELF_FILTERS, SHELF_STATUSES, SORTS, applyView, libraryGroups, nextOf } from "./logic";
import { takePanelPeriod } from "./panelNav";
import Shelf from "./Shelf";
import DreamPage from "./DreamPage";
import { DREAM_FILTERS, DREAM_SORTS } from "./dreamLogic";
import type { DreamFilter, DreamSort } from "./dreamLogic";
import { useDream } from "./dreamStore";
import { moveGames, saveSetting, scheduleSync, takeTabRequest, useGames, useSettings, useTabRequest } from "./store";
import { CSS_ALL } from "./styles";
import { DEFAULT_TABS, normalizeTabOrder } from "./tabOrder";
import { SHELF_VIEWS } from "./types";
import type { Period, ShelfView, SortMode, StatusFilter } from "./types";

/** Abas: Visão geral, Para decidir, Estante (jogando, zerados, platinados, quero zerar) e Biblioteca. */
const BASE_TABS = DEFAULT_TABS;

/** Guarda a aba e os filtros: a página do jogo é outra rota e, ao voltar, a estante reabre onde estava. */
let memo = { tab: "overview", period: "month" as Period, sort: "manual" as SortMode, filter: "all" as StatusFilter, query: "", dreamSort: "recent" as DreamSort, dreamFilter: "all" as DreamFilter };

export default function EstantePage() {
  const t = useT();
  const games = useGames();
  const settings = useSettings();
  const request = useTabRequest();
  const pending = usePendingCount();
  const cands = useCandidates();
  const dreamCount = useDream().items.length;
  const [tab, setTab] = useState(memo.tab);
  const [period, setPeriod] = useState<Period>(memo.period);
  const [offset, setOffset] = useState(0); // 0 = mês/ano atual; -1 = anterior...
  const [sort, setSort] = useState<SortMode>(memo.sort);
  const [filter, setFilter] = useState<StatusFilter>(memo.filter);
  const [query, setQuery] = useState(memo.query);
  const [dreamSort, setDreamSort] = useState<DreamSort>(memo.dreamSort);
  const [dreamFilter, setDreamFilter] = useState<DreamFilter>(memo.dreamFilter);

  useEffect(() => {
    // acesso rápido: o menu rápido e os cards da visão geral pedem uma aba (e filtro) específica
    const id = takeTabRequest();
    const p = takePanelPeriod();
    if (p) {
      setPeriod(p);
      setOffset(0);
    }
    if (id) openTarget(id);
  }, [request]);

  useEffect(() => {
    memo = { tab, period, sort, filter, query, dreamSort, dreamFilter };
  }, [tab, period, sort, filter, query, dreamSort, dreamFilter]);

  useEffect(() => {
    scheduleSync(300); // sincroniza ao abrir (incremental, só grava o que mudou)
  }, []);

  // "Para decidir" fica sempre visível; vazio mostra atalhos (sincronizar e regras) e o contador conta só os pendentes
  // a ordem das abas vem das configurações (L1/R1 seguem a mesma ordem); inválida ou vazia = padrão
  const TAB_IDS = useMemo(() => normalizeTabOrder(settings.tab_order), [settings.tab_order]);

  const openTarget = (id: string) => {
    const [target, f] = id.split(":");
    if (!BASE_TABS.includes(target)) return;
    setFilter((f as StatusFilter) || "all");
    setTab(target);
  };

  const shelf = useMemo(
    () => games.filter((g) => g.status !== null && SHELF_STATUSES.includes(g.status)),
    [games]
  );

  // medidor fixo: só a estante (zerados + platinados / total), sem depender de filtro ou aba
  const gauge = useMemo(
    () => ({ done: shelf.filter((g) => g.status === "finished" || g.status === "platinum").length, total: shelf.length }),
    [shelf]
  );

  const active = TAB_IDS.includes(tab) ? tab : "overview";
  const filters = active === "all" ? SHELF_FILTERS : FILTERS;
  const effFilter = filters.includes(filter) ? filter : "all";
  const shelfView: ShelfView = SHELF_VIEWS.includes(settings.shelf_view as ShelfView) ? (settings.shelf_view as ShelfView) : "covers";

  const groups = useMemo(() => libraryGroups(games, cands), [games, cands]);

  const view = useMemo(() => {
    const base =
      active === "library"
        ? applyView(games, "all", effFilter, sort, groups)
        : active === "all"
        ? applyView(shelf, "all", effFilter, sort)
        : [];
    const q = query.trim().toLowerCase();
    return q ? base.filter((g) => g.name.toLowerCase().includes(q)) : base;
  }, [games, shelf, groups, active, effFilter, sort, query]);

  const pick = (k: PickKey) => {
    if (k === "decide") setTab("decide");
    else if (k === "dropped") openTarget("library:dropped");
    else openTarget(`all:${k}`);
  };

  const labelOf = (f: StatusFilter): string =>
    f.startsWith("g_") ? t(`grp_${f.slice(2)}`) : t(f === "all" || f === "none" ? `filter_${f}` : `st_${f}`);
  const isDream = active === "dream";
  const filterLabel = t("filter") + ": " + (isDream ? t(`dream_f_${dreamFilter}`) : labelOf(effFilter));
  const sortLabel = `${t("sort")}: ${isDream ? t(`dream_s_${dreamSort}`) : t(`sort_${sort}`)}`;
  const nextSort = () => (isDream ? setDreamSort((s) => nextOf(DREAM_SORTS, s)) : setSort((s) => nextOf(SORTS, s)));
  const nextFilter = () => (isDream ? setDreamFilter((f) => nextOf(DREAM_FILTERS, f)) : setFilter(nextOf(filters, effFilter)));

  // X (ordem), Y (filtro) e R2 (capas/lombadas) valem com o foco em qualquer ponto da página
  const pageRef = useRef<HTMLDivElement>(null);
  const footer = useShelfKeys(pageRef, {
    enabled: active === "all" || active === "library" || isDream,
    sort: nextSort,
    filter: nextFilter,
    view: () => {
      if (!isDream) void saveSetting("shelf_view", nextOf(SHELF_VIEWS, shelfView));
    },
    sortLabel,
    filterLabel,
  });

  const titleOf = (id: string): string => {
    if (id === "overview") return t("overview");
    if (id === "decide") return `${t("to_decide")} (${pending})`;
    if (id === "all") return `${t("tab_shelf")} (${shelf.length})`;
    if (id === "dream") return `${t("tab_dream")} (${dreamCount})`;
    return `${t("tab_library")} (${games.length})`;
  };

  const contentOf = (id: string) => {
    if (id !== active) return <div />;
    if (id === "overview") {
      return (
        <div className="ms-dpage-wrap">
          <DashPanel period={period} onPeriod={(p) => { setPeriod(p); setOffset(0); }} offset={offset} onOffset={setOffset} onPick={pick} />
        </div>
      );
    }
    if (id === "decide") return <CandidateList />;
    if (id === "dream") return <DreamPage sort={dreamSort} onSort={setDreamSort} filter={dreamFilter} onFilter={setDreamFilter} footer={footer} />;
    return (
      <Shelf
        games={view}
        onOpen={openGameMenu}
        view={shelfView}
        onView={(v) => void saveSetting("shelf_view", v)}
        onReorder={sort === "manual" && id === "all" ? (ids) => void moveGames(ids) : undefined}
        sort={sort}
        sortOptions={SORTS.map((s) => ({ data: s, label: t(`sort_${s}`) }))}
        onSortChange={setSort}
        filter={effFilter}
        filterOptions={filters.map((f) => ({ data: f, label: labelOf(f) }))}
        onFilterChange={setFilter}
        query={query}
        onQuery={setQuery}
        gauge={gauge}
        footer={footer}
      />
    );
  };

  const tabs = TAB_IDS.map((id) => ({
    id,
    title: titleOf(id),
    content: contentOf(id),
    footer: id === "overview" || id === "decide" ? undefined : footer,
  }));

  return (
    <div ref={pageRef} className="ms-page ms-glass-scope" style={{ marginTop: "40px", height: "calc(100% - 40px)" }}>
      <style>{CSS_ALL}</style>
      <Tabs activeTab={active} onShowTab={(id: string) => setTab(id)} tabs={tabs} autoFocusContents />
      <Signature />
    </div>
  );
}
