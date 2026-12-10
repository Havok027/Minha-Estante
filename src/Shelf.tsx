import { DialogButton, Focusable, TextField } from "@decky/ui";
import { memo, useEffect, useRef, useState } from "react";
import type { PointerEvent as RPointerEvent, RefObject } from "react";
import { FaFilter, FaGripLinesVertical, FaSearch, FaSortAmountDown, FaThLarge } from "react-icons/fa";
import { useActions } from "./Actions";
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

/** Medidor em arco (270°), estilo potência: zerados da estante / total da estante. */
function Gauge({ done, total }: { done: number; total: number }) {
  const t = useT();
  const p = total > 0 ? Math.min(1, done / total) : 0;
  const R = 80;
  const C = 2 * Math.PI * R;
  const arc = 0.75 * C;
  return (
    <div className="ms-gauge-big">
      <svg viewBox="0 0 200 200" aria-hidden="true">
        <defs>
          <linearGradient id="msgrad" x1="0" y1="1" x2="1" y2="0">
            <stop offset="0%" stopColor="#3b6cff" />
            <stop offset="100%" stopColor="#7fd0ff" />
          </linearGradient>
        </defs>
        <g transform="rotate(135 100 100)" fill="none" strokeWidth="18" strokeLinecap="round">
          <circle cx="100" cy="100" r={R} stroke="rgba(80,90,200,.28)" strokeDasharray={`${arc} ${C}`} />
          {p > 0 ? <circle cx="100" cy="100" r={R} stroke="url(#msgrad)" strokeDasharray={`${arc * p} ${C}`} /> : null}
        </g>
        <text x="100" y="108" textAnchor="middle" fill="#fff">
          <tspan fontSize="48" fontWeight="800">{done}</tspan>
          <tspan fontSize="24" dx="6" opacity=".8">/ {total}</tspan>
        </text>
        <text x="100" y="148" textAnchor="middle" fontSize="13" fontWeight="700" fill="#fff" opacity=".85" letterSpacing="1">
          {t("games_word").toUpperCase()}
        </text>
        <text x="100" y="166" textAnchor="middle" fontSize="13" fontWeight="700" fill="#fff" opacity=".85" letterSpacing="1">
          {t("done_label").toUpperCase()}
        </text>
      </svg>
    </div>
  );
}

const HOLD_MS = 380;
const MOVE_TOL = 10;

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
  const lang = useLang();
  const grid = useRef<HTMLDivElement>(null);
  const drag = useRef<Drag | null>(null);
  const hold = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const start = useRef<{ id: number; el: HTMLElement; x: number; y: number; pid: number } | null>(null);
  const blockClick = useRef(false);
  const [dropId, setDropId] = useState<number | null>(null);

  // Durante o arrasto o navegador não pode rolar a tela.
  useEffect(() => {
    const el = grid.current;
    if (!el) return;
    const stop = (e: TouchEvent) => {
      if (drag.current && e.cancelable) e.preventDefault();
    };
    el.addEventListener("touchmove", stop, { passive: false });
    return () => el.removeEventListener("touchmove", stop);
  }, []);

  useEffect(() => () => clearTimeout(hold.current), []);

  const finish = (commit: boolean) => {
    clearTimeout(hold.current);
    start.current = null;
    const d = drag.current;
    drag.current = null;
    if (!d) return;
    d.el.classList.remove("ms-dragging");
    d.el.style.transform = "";
    setDropId(null);
    blockClick.current = true;
    setTimeout(() => (blockClick.current = false), 350);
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

  const onDown = (e: RPointerEvent) => {
    if (!onReorder || e.button > 0) return;
    const el = (e.target as HTMLElement).closest?.("[data-gid]") as HTMLElement | null;
    if (!el) return;
    const id = Number(el.dataset.gid);
    start.current = { id, el, x: e.clientX, y: e.clientY, pid: e.pointerId };
    clearTimeout(hold.current);
    hold.current = setTimeout(() => {
      const s = start.current;
      if (!s) return;
      drag.current = { id: s.id, el: s.el, x0: s.x, y0: s.y, over: null };
      s.el.classList.add("ms-dragging");
      try {
        grid.current?.setPointerCapture(s.pid);
      } catch {
        /* sem captura: o arrasto continua dentro da grade */
      }
    }, HOLD_MS);
  };

  const onMove = (e: RPointerEvent) => {
    const s = start.current;
    const d = drag.current;
    if (d) {
      d.el.style.transform = `translate(${e.clientX - d.x0}px, ${e.clientY - d.y0}px) scale(1.08)`;
      const hit = cellAt(e.clientX, e.clientY, d.el);
      const over = hit ? Number(hit.dataset.gid) : null;
      if (over !== d.over) {
        d.over = over;
        setDropId(over !== null && over !== d.id ? over : null);
      }
    } else if (s && Math.hypot(e.clientX - s.x, e.clientY - s.y) > MOVE_TOL) {
      clearTimeout(hold.current); // era rolagem, não arrasto
      start.current = null;
    }
  };

  return (
    <div className="ms-split">
      <div className="ms-main">
      <div className="ms-filterbar">
        <InlineDropdown options={sortOptions} selected={sort} onChange={onSortChange} icon={<FaSortAmountDown />} footer={footer} />
        <InlineDropdown options={filterOptions} selected={filter} onChange={onFilterChange} icon={<FaFilter />} footer={footer} />
        <DialogButton
          className="ms-own ms-glow"
          style={searching || query ? BTN_ON : BTN}
          aria-label={t("search")}
          onClick={() => setSearching((v) => !v)}
          {...(footer ?? {})}
        >
          <FaSearch />
        </DialogButton>
      </div>
      {searching || query ? (
        <div className="ms-searchrow">
          <TextField value={query} placeholder={t("search_game")} onChange={(e: { target: { value: string } }) => onQuery(e.target.value)} />
        </div>
      ) : null}
      {onReorder ? <div className="ms-drag-hint">{t("drag_hint")}</div> : null}
      {games.length === 0 ? (
        <div className="ms-empty">{t("no_games")}</div>
      ) : (
        <Focusable style={{ display: "contents" }} {...({ "flow-children": "grid" } as any)} {...(footer ?? {})}>
        <div
          className="ms-grid"
          key={`${lang}-${view}`}
          ref={grid}
          onPointerDown={onDown}
          onPointerMove={onMove}
          onPointerUp={() => finish(true)}
          onPointerCancel={() => finish(false)}
          onClickCapture={(e) => {
            if (blockClick.current) {
              e.stopPropagation();
              e.preventDefault();
            }
          }}
        >
          {games.map((g) => (
            <GameCard key={`${g.id}-${g.cover_url ?? ""}`} g={g} view={view} onOpen={onOpen} footer={footer} />
          ))}
        </div>
        </Focusable>
      )}
      <DropMarker id={dropId} root={grid} />
      </div>
      <aside className="ms-side">
        {gauge ? <Gauge done={gauge.done} total={gauge.total} /> : null}
        <div className="ms-side-row">
          <b>{t("view_mode")}</b>
          <Focusable className="ms-seg" {...({ "flow-children": "horizontal" } as any)} {...(footer ?? {})}>
            <DialogButton className="ms-own" style={view === "covers" ? BTN_ON : BTN} aria-label={t("view_covers")} onClick={() => onView("covers")} {...(footer ?? {})}>
              <FaThLarge />
            </DialogButton>
            <DialogButton className="ms-own" style={view === "spines" ? BTN_ON : BTN} aria-label={t("view_spines")} onClick={() => onView("spines")} {...(footer ?? {})}>
              <FaGripLinesVertical />
            </DialogButton>
          </Focusable>
        </div>
        <div className="ms-side-cap">{t("view_now", { v: view === "covers" ? t("view_covers") : t("view_spines") })}</div>
        <div className="ms-topic">{t("actions_title")}</div>
        {actions.map((a) => (
          <GButton key={a.id} icon={a.icon} onClick={a.run} footer={footer}>
            {a.label}
          </GButton>
        ))}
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
