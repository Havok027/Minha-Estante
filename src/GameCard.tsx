import { Focusable } from "@decky/ui";
import { memo, useRef } from "react";
import { useCover } from "./cover";
import { formatHours, isAchPlatinum } from "./logic";
import { t } from "./i18n";
import { STATUS_COLORS, statusFg } from "./theme";
import type { FooterKeys } from "./shelfKeys";
import { SPINE_STYLE, platformColor } from "./types";
import type { Game, ShelfView } from "./types";

/** Tamanho da letra da fita na lombada, para o nome inteiro caber (STEAM, PLAYSTATION…). */
function ribSize(label: string): number {
  return label.length <= 6 ? 11 : label.length <= 8 ? 9 : 8;
}

export type OpenFn = (g: Game, from?: { x: number; y: number }) => void;

interface Props {
  g: Game;
  view: ShelfView;
  onOpen: OpenFn;
  footer?: FooterKeys;
  /** Seleção em lote ligada: o toque marca/desmarca em vez de abrir o jogo. */
  selecting?: boolean;
  selected?: boolean;
}

/** Caixa de marcação da seleção em lote (canto superior direito). */
function Check({ on }: { on: boolean }) {
  return <span className={on ? "ms-bcheck on" : "ms-bcheck"}>{on ? "✓" : ""}</span>;
}

/** Card da estante: capa da Steam com a fita da plataforma por cima (ou a lombada, no modo Lombadas). */
function GameCardBase({ g, view, onOpen, footer, selecting = false, selected = false }: Props) {
  const { src, onError } = useCover(g);
  const cell = useRef<HTMLDivElement>(null);
  const color = platformColor(g.platform);
  const open = () => {
    const r = cell.current?.getBoundingClientRect();
    onOpen(g, r ? { x: r.left + r.width / 2, y: r.top + r.height / 2 } : undefined);
  };

  const cellCls = `ms-cell${selecting ? " ms-selmode" : ""}${selected ? " ms-sel" : ""}`;
  const okLabel = selecting ? t("batch_toggle") : t("actions");

  if (view === "list") {
    return (
      <div className={`${cellCls} ms-list-cell`} data-gid={g.id} ref={cell}>
        <Focusable className="ms-lrow" onActivate={open} onOKActionDescription={okLabel} {...(footer ?? {})}>
          {selecting ? <Check on={selected} /> : null}
          <div className="ms-lcover" style={{ background: `linear-gradient(160deg, ${color}, #14181f)` }}>
            {src ? <img src={src} loading="lazy" decoding="async" alt="" onError={onError} /> : null}
          </div>
          <div className="ms-ltxt">
            <b>{g.name}</b>
            <span>
              <i className="ms-lrib" style={{ background: color }}>{t(`rib_${g.platform}`)}</i>
              {g.is_live ? " ♾️" : ""} {formatHours(g.playtime_min)}
            </span>
          </div>
          {g.status ? (
            <span className="ms-lstatus" style={{ background: STATUS_COLORS[g.status], color: statusFg(g.status) }}>
              {t(`st_${g.status}`)}
            </span>
          ) : null}
        </Focusable>
      </div>
    );
  }

  if (view === "spines") {
    const sp = SPINE_STYLE[g.platform];
    return (
      <div className={`${cellCls} ms-spine-cell`} data-gid={g.id} ref={cell}>
        <Focusable
          className="ms-spine"
          style={{ ["--sp-bg" as any]: sp.bg, ["--sp-fg" as any]: sp.fg }}
          onActivate={open}
          onOKActionDescription={okLabel}
          {...(footer ?? {})}
        >
          {selecting ? <Check on={selected} /> : null}
          <div className="ms-rib" style={{ background: color, fontSize: ribSize(t(`rib_${g.platform}`)), letterSpacing: 0 }}>
            {t(`rib_${g.platform}`)}
          </div>
          <div className="ms-spine-t">
            <span>{g.name}</span>
          </div>
          <div className="ms-spine-bar" style={{ background: g.status ? STATUS_COLORS[g.status] : "transparent" }} />
        </Focusable>
      </div>
    );
  }

  return (
    <div className={cellCls} data-gid={g.id} ref={cell}>
      <Focusable className={g.is_live && isAchPlatinum(g) ? "ms-card plat" : "ms-card"} onActivate={open} onOKActionDescription={okLabel} {...(footer ?? {})}>
        {selecting ? <Check on={selected} /> : null}
        <div className="ms-rib" style={{ background: color }}>
          {t(`rib_${g.platform}`)}
        </div>
        <div className="ms-cover" style={{ background: `linear-gradient(160deg, ${color}, #14181f)` }}>
          {src ? (
            <img src={src} loading="lazy" decoding="async" alt="" onError={onError} />
          ) : (
            <span className="ms-ph">{g.name}</span>
          )}
          {g.is_live ? <span className="ms-livebadge">♾️</span> : null}
          {g.is_live && isAchPlatinum(g) ? <span className="ms-platbadge">🏆</span> : null}
          {g.status ? (
            <span className="ms-status" style={{ background: STATUS_COLORS[g.status], color: statusFg(g.status) }}>
              {t(`st_${g.status}`)}
            </span>
          ) : null}
          <div className="ms-info">
            {g.name} · {formatHours(g.playtime_min)}
          </div>
        </div>
      </Focusable>
    </div>
  );
}

const GameCard = memo(
  GameCardBase,
  (a, b) =>
    a.onOpen === b.onOpen &&
    a.view === b.view &&
    a.footer === b.footer &&
    a.selecting === b.selecting &&
    a.selected === b.selected &&
    (a.g === b.g ||
      (a.g.id === b.g.id &&
        a.g.name === b.g.name &&
        a.g.status === b.g.status &&
        a.g.platform === b.g.platform &&
        a.g.cover_url === b.g.cover_url &&
        a.g.is_live === b.g.is_live &&
        a.g.playtime_min === b.g.playtime_min))
);

export default GameCard;
