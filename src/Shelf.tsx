import { DialogButton, Focusable, showModal } from "@decky/ui";
import { memo, useEffect, useRef, useState } from "react";
import type { PointerEvent as RPointerEvent, RefObject } from "react";
import AddGameModal from "./AddGameModal";
import GameCard from "./GameCard";
import type { OpenFn } from "./GameCard";
import { t, useLang } from "./i18n";
import { syncNow } from "./store";
import { BTN } from "./theme";
import type { Game, ShelfView } from "./types";

interface Props {
  games: Game[];
  onOpen: OpenFn;
  view: ShelfView;
  onView: (v: ShelfView) => void;
  /** Só na ordem manual: segurar e arrastar muda a posição. */
  onReorder?: (ids: number[]) => void;
  filterText?: string;
  onFilter?: () => void;
  sortText?: string;
  onSort?: () => void;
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

function ShelfBase({ games, onOpen, view, onView, onReorder, filterText, onFilter, sortText, onSort }: Props) {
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
    <div className="ms-scroll">
      <Focusable className="ms-toolbar" {...({ "flow-children": "horizontal" } as any)}>
        <span className="ms-count">{games.length}</span>
        {onFilter ? (
          <DialogButton className="ms-own" style={BTN} onClick={onFilter}>
            {filterText}
          </DialogButton>
        ) : null}
        {onSort ? (
          <DialogButton className="ms-own" style={BTN} onClick={onSort}>
            {sortText}
          </DialogButton>
        ) : null}
        <DialogButton className="ms-own" style={BTN} onClick={() => onView(view === "covers" ? "spines" : "covers")}>
          {view === "covers" ? t("view_spines") : t("view_covers")}
        </DialogButton>
        <DialogButton className="ms-own" style={BTN} onClick={() => void syncNow()}>
          {t("sync")}
        </DialogButton>
        <DialogButton className="ms-own" style={BTN} onClick={() => showModal(<AddGameModal />)}>
          {t("add_game")}
        </DialogButton>
      </Focusable>
      {onReorder ? <div className="ms-drag-hint">{t("drag_hint")}</div> : null}
      {games.length === 0 ? (
        <div className="ms-empty">{t("no_games")}</div>
      ) : (
        <Focusable style={{ display: "contents" }} {...({ "flow-children": "grid" } as any)}>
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
            <GameCard key={`${g.id}-${g.cover_url ?? ""}`} g={g} view={view} onOpen={onOpen} />
          ))}
        </div>
        </Focusable>
      )}
      <DropMarker id={dropId} root={grid} />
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
