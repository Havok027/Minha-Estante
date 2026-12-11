import { DialogButton, Focusable, TextField } from "@decky/ui";
import { memo, useCallback, useEffect, useMemo, useRef, useState } from "react";
import type { PointerEvent as RPointerEvent, ReactNode, RefObject } from "react";
import { FaFilter, FaGripLinesVertical, FaList, FaSearch, FaSortAmountDown, FaThLarge } from "react-icons/fa";
import { useActions } from "./Actions";
import { BATCH_HOLD_MS, DRAG_ARM_MS } from "./batchLogic";
import { BatchBar, BatchPanel, cancelKeys } from "./BatchPanel";
import { useBatch, usePadHold } from "./batchPress";
import InlineDropdown from "./dropdown";
import GameCard from "./GameCard";
import type { OpenFn } from "./GameCard";
import { t, useLang, useT } from "./i18n";
import { BTN, BTN_ON } from "./theme";
import type { FooterKeys } from "./shelfKeys";
import { GButton } from "./ui";
import type { Game, ShelfView, SortMode, StatusFilter } from "./types";

interface Props {
  games: Game[];
  onOpen: OpenFn;
  view: ShelfView;
  onView: (v: ShelfView) => void;
  /** Só na ordem manual: segurar e arrastar muda a posição. */
  onReorder?: (ids: number[]) => void;
  sort: SortMode;
  sortOptions: { data: SortMode; label: string }[];
  onSortChange: (s: SortMode) => void;
  filter: StatusFilter;
  filterOptions: { data: StatusFilter; label: string }[];
  onFilterChange: (f: StatusFilter) => void;
  query: string;
  onQuery: (q: string) => void;
  /** Zerados da estante / total da estante (fixo, não muda com filtro nem aba). */
  gauge?: { done: number; total: number };
  /** X (ordem) e Y (filtro) com o foco dentro da janela. */
  footer?: FooterKeys;
}

/** Medidor em anel (layout aprovado): zerados da estante / total, com a linha da meta ao lado. */
function Gauge({ done, total }: { done: number; total: number }) {
  const t = useT();
  const p = total > 0 ? Math.min(1, done / total) : 0;
  const R = 40;
  const C = 2 * Math.PI * R;
  return (
    <div className="ms-gring">
      <svg viewBox="0 0 100 100" aria-hidden="true">
        <defs>
          <linearGradient id="msgrad" x1="0" y1="1" x2="1" y2="0">
            <stop offset="0%" stopColor="#3b6cff" />
            <stop offset="100%" stopColor="#5fe0ff" />
          </linearGradient>
        </defs>
        <g transform="rotate(-90 50 50)" fill="none" strokeWidth="9" strokeLinecap="round">
          <circle cx="50" cy="50" r={R} stroke="rgba(80,110,200,.25)" />
          {p > 0 ? <circle cx="50" cy="50" r={R} stroke="url(#msgrad)" strokeDasharray={`${C * p} ${C}`} /> : null}
        </g>
      </svg>
      <div className="ms-gring-txt">
        <div className="ms-gring-n">
          <b>{done}</b>
          <span>/ {total}</span>
        </div>
        <div className="ms-gring-l">{`${t("games_word")} ${t("done_label")}`.toUpperCase()}</div>
        <div className="ms-gring-m">{t("gauge_meta", { d: done, t: total })}</div>
      </div>
    </div>
  );
}

const MOVE_TOL = 10;

/** Modos da estante (layout aprovado): Capas, Lista e Lombadas. */
const VIEW_BTNS: [ShelfView, ReactNode][] = [
  ["covers", <FaThLarge key="c" />],
  ["list", <FaList key="l" />],
  ["spines", <FaGripLinesVertical key="s" />],
];

interface Drag {
  id: number;
  el: HTMLElement;
  x0: number;
  y0: number;
  over: number | null;
}

function cellAt(x: number, y: number, skip: HTMLElement): HTMLElement | null {
  const prev = skip.style.pointerEvents;
  skip.style.pointerEvents = "none";
  const hit = document.elementFromPoint(x, y)?.closest?.("[data-gid]") as HTMLElement | null;
  skip.style.pointerEvents = prev;
  return hit;
}

function ShelfBase({
  games, onOpen, view, onView, onReorder, sort, sortOptions, onSortChange, filter, filterOptions, onFilterChange,
  query, onQuery, gauge, footer,
}: Props) {
  const actions = useActions();
  const [searching, setSearching] = useState(query !== "");
  // Filtrar / Ordenar fica no painel lateral (layout aprovado); abre sozinho com uma busca ativa
  const [tools, setTools] = useState(query !== "");
  const lang = useLang();
  const grid = useRef<HTMLDivElement>(null);
  const drag = useRef<Drag | null>(null);
  const hold = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const start = useRef<{ id: number; el: HTMLElement; x: number; y: number; pid: number } | null>(null);
  const blockClick = useRef(false);
  const [dropId, setDropId] = useState<number | null>(null);
  const main = useRef<HTMLDivElement>(null);
  const selHold = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const armed = useRef(false); // segurou o bastante para arrastar (ordem manual)
  const heldSel = useRef(false); // o toque longo acabou de ligar a seleção

  // seleção em lote: a mesma lógica nas duas abas (Minha coleção e Baú)
  const ids = useMemo(() => games.map((g) => g.id), [games]);
  const batch = useBatch(ids);
  const selected = useMemo(() => new Set(batch.sel), [batch.sel]);
  const reorder = batch.active ? undefined : onReorder;
  const gate = usePadHold(main, !batch.active, batch.start);
  const act = useRef<OpenFn>(onOpen);
  act.current = (g, from) => (batch.active ? batch.toggle(g.id) : gate(() => onOpen(g, from)));
  const onCard = useCallback<OpenFn>((g, from) => act.current(g, from), []);
  // com a seleção ligada, B cancela em qualquer card ou botão da estante
  const keys = useMemo(
    () => (batch.active ? ({ ...(footer ?? {}), ...cancelKeys(batch) } as FooterKeys) : footer),
    [batch.active, batch.cancel, footer] // eslint-disable-line react-hooks/exhaustive-deps
  );

  // Durante o arrasto o navegador não pode rolar a tela.
  useEffect(() => {
    const el = grid.current;
    if (!el) return;
    const stop = (e: TouchEvent) => {
      if ((drag.current || armed.current) && e.cancelable) e.preventDefault();
    };
    el.addEventListener("touchmove", stop, { passive: false });
    return () => el.removeEventListener("touchmove", stop);
  }, []);

  useEffect(
    () => () => {
      clearTimeout(hold.current);
      clearTimeout(selHold.current);
    },
    []
  );

  // rolou a lista (dedo ou controle): não é toque longo, o gesto segue livre
  const onScroll = () => {
    if (!start.current || drag.current) return;
    clearTimeout(hold.current);
    clearTimeout(selHold.current);
    armed.current = false;
    start.current = null;
  };

  const blockNextClick = () => {
    blockClick.current = true;
    setTimeout(() => (blockClick.current = false), 350);
  };

  const finish = (commit: boolean) => {
    clearTimeout(hold.current);
    clearTimeout(selHold.current);
    armed.current = false;
    start.current = null;
    if (heldSel.current) {
      heldSel.current = false;
      blockNextClick(); // o soltar do toque longo não abre o jogo
    }
    const d = drag.current;
    drag.current = null;
    if (!d) return;
    d.el.classList.remove("ms-dragging");
    d.el.style.transform = "";
    setDropId(null);
    blockNextClick();
    if (commit && d.over !== null && d.over !== d.id && onReorder) {
      const ids = games.map((g) => g.id);
      const from = ids.indexOf(d.id);
      const to = ids.indexOf(d.over);
      if (from >= 0 && to >= 0) {
        ids.splice(to, 0, ids.splice(from, 1)[0]);
        onReorder(ids);
      }
    }
  };

  const beginDrag = (st: { id: number; el: HTMLElement; x: number; y: number; pid: number }) => {
    clearTimeout(selHold.current);
    drag.current = { id: st.id, el: st.el, x0: st.x, y0: st.y, over: null };
    st.el.classList.add("ms-dragging");
    try {
      grid.current?.setPointerCapture(st.pid);
    } catch {
      /* sem captura: o arrasto continua dentro da grade */
    }
  };

  /**
   * Toque na capa: rápido abre o jogo; segurar parado liga a seleção em lote (BATCH_HOLD_MS);
   * na ordem manual, segurar e depois mover arrasta (DRAG_ARM_MS). Com a seleção ligada, o toque só marca.
   */
  const onDown = (e: RPointerEvent) => {
    if (e.button > 0 || batch.active) return;
    const el = (e.target as HTMLElement).closest?.("[data-gid]") as HTMLElement | null;
    if (!el) return;
    const id = Number(el.dataset.gid);
    start.current = { id, el, x: e.clientX, y: e.clientY, pid: e.pointerId };
    armed.current = false;
    clearTimeout(hold.current);
    clearTimeout(selHold.current);
    if (reorder) hold.current = setTimeout(() => (armed.current = !!start.current), DRAG_ARM_MS);
    selHold.current = setTimeout(() => {
      const st = start.current;
      if (!st || drag.current) return;
      armed.current = false;
      start.current = null;
      heldSel.current = true;
      batch.start(st.id);
    }, BATCH_HOLD_MS);
  };

  const onMove = (e: RPointerEvent) => {
    const st = start.current;
    const d = drag.current;
    if (d) {
      d.el.style.transform = `translate(${e.clientX - d.x0}px, ${e.clientY - d.y0}px) scale(1.08)`;
      const hit = cellAt(e.clientX, e.clientY, d.el);
      const over = hit ? Number(hit.dataset.gid) : null;
      if (over !== d.over) {
        d.over = over;
        setDropId(over !== null && over !== d.id ? over : null);
      }
    } else if (st && Math.hypot(e.clientX - st.x, e.clientY - st.y) > MOVE_TOL) {
      if (armed.current && reorder) {
        beginDrag(st); // segurou e moveu: arrasta
        return;
      }
      clearTimeout(hold.current); // era rolagem, não toque longo
      clearTimeout(selHold.current);
      start.current = null;
    }
  };

  return (
    <div className={batch.active ? "ms-split ms-batch" : "ms-split"}>
      <div className="ms-main" ref={main} onScroll={onScroll}>
      {batch.active ? <BatchBar batch={batch} visible={ids} /> : null}
      {!batch.active && games.length > 0 ? (
        <div className="ms-drag-hint">{reorder ? `${t("drag_hint")} ${t("batch_hint")}` : t("batch_hint")}</div>
      ) : null}
      {games.length === 0 ? (
        <div className="ms-empty">{t("no_games")}</div>
      ) : (
        <Focusable style={{ display: "contents" }} {...({ "flow-children": "grid" } as any)} {...(keys ?? {})}>
        <div
          className={view === "list" ? "ms-grid ms-grid-list" : "ms-grid"}
          key={`${lang}-${view}`}
          ref={grid}
          onPointerDown={onDown}
          onPointerMove={onMove}
          onPointerUp={() => finish(true)}
          onPointerCancel={() => finish(false)}
          onContextMenu={(e: { preventDefault: () => void }) => e.preventDefault()}
          onClickCapture={(e) => {
            if (blockClick.current) {
              e.stopPropagation();
              e.preventDefault();
            }
          }}
        >
          {games.map((g) => (
            <GameCard
              key={`${g.id}-${g.cover_url ?? ""}`}
              g={g}
              view={view}
              onOpen={onCard}
              footer={keys}
              selecting={batch.active}
              selected={selected.has(g.id)}
            />
          ))}
        </div>
        </Focusable>
      )}
      <DropMarker id={dropId} root={grid} />
      </div>
      <aside className="ms-side ms-sidecard">
        {batch.active ? (
          <BatchPanel batch={batch} />
        ) : (
        <>
        {gauge ? <Gauge done={gauge.done} total={gauge.total} /> : null}
        <div className="ms-side-rule" />
        <div className="ms-side-row">
          <div className="ms-side-col">
            <b>{t("view_mode")}</b>
            <span className="ms-side-cap">{t("view_now", { v: t(`view_${view}`) })}</span>
          </div>
          <Focusable className="ms-seg ms-seg3" {...({ "flow-children": "horizontal" } as any)} {...(footer ?? {})}>
            {VIEW_BTNS.map(([v, icon]) => (
              <DialogButton
                key={v}
                className={view === v ? "ms-own ms-on" : "ms-own"}
                style={view === v ? BTN_ON : BTN}
                aria-label={t(`view_${v}`)}
                onClick={() => onView(v)}
                {...(footer ?? {})}
              >
                {icon}
              </DialogButton>
            ))}
          </Focusable>
        </div>
        <GButton icon={<FaSearch />} on={tools} onClick={() => setTools((v) => !v)} footer={footer}>
          {t("filter_sort")}
        </GButton>
        {tools ? (
          <div className="ms-tools">
            <InlineDropdown options={sortOptions} selected={sort} onChange={onSortChange} icon={<FaSortAmountDown />} footer={footer} />
            <InlineDropdown options={filterOptions} selected={filter} onChange={onFilterChange} icon={<FaFilter />} footer={footer} />
            <DialogButton
              className="ms-own ms-glow"
              style={searching || query ? BTN_ON : BTN}
              aria-label={t("search")}
              onClick={() => setSearching((v) => !v)}
              {...(footer ?? {})}
            >
              <FaSearch /> {t("search_game")}
            </DialogButton>
            {searching || query ? (
              <TextField value={query} placeholder={t("search_game")} onChange={(e: { target: { value: string } }) => onQuery(e.target.value)} />
            ) : null}
          </div>
        ) : null}
        <div className="ms-side-rule" />
        {actions.map((a) => (
          <GButton key={a.id} icon={a.icon} onClick={a.run} footer={footer} tone={a.id === "sync" ? "primary" : a.id === "reset_hours" ? "warn" : undefined}>
            {a.label}
          </GButton>
        ))}
        </>
        )}
      </aside>
    </div>
  );
}

/** Marca a célula de destino durante o arrasto (sem re-renderizar a grade inteira). */
function DropMarker({ id, root }: { id: number | null; root: RefObject<HTMLDivElement> }) {
  useEffect(() => {
    const el = root.current;
    if (!el || id === null) return;
    const cell = el.querySelector(`[data-gid="${id}"]`);
    cell?.classList.add("ms-drop");
    return () => cell?.classList.remove("ms-drop");
  }, [id, root]);
  return null;
}

const Shelf = memo(ShelfBase);
export default Shelf;
