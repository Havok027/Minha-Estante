import { DialogButton, Focusable, Navigation, showModal } from "@decky/ui";
import { useMemo } from "react";
import InlineDropdown from "./dropdown";
import GamesStrip from "./GamesStrip";
import GoalModal from "./GoalModal";
import HoursChart from "./HoursChart";
import { openGameMenu } from "./GameMenu";
import { localeTag, t, useLang } from "./i18n";
import { useDashboard } from "./insights";
import { formatHours } from "./logic";
import NextGame from "./NextGame";
import Ring from "./Ring";
import { useGames } from "./store";
import { ACCENT, BTN, BTN_ON, LIVE_COLOR, LIVE_ICON, STATUS_COLORS, STATUS_ICONS } from "./theme";
import type { Game, Period, Status } from "./types";

export type PickKey = Status | "decide" | "live";

interface Props {
  period: Period;
  onPeriod: (p: Period) => void;
  decideCount: number;
  onPick?: (k: PickKey) => void;
  compact?: boolean;
}

const PERIODS: Period[] = ["month", "year", "all"];

let lastOpen = 0;

/** Abre a janela do jogo; no menu rápido fecha o painel antes. Ignora toque duplo (onActivate + onClick). */
function openCurrent(g: Game, fromQam?: boolean) {
  if (Date.now() - lastOpen < 600) return;
  lastOpen = Date.now();
  if (fromQam) Navigation.CloseSideMenus();
  openGameMenu(g);
}

export default function Dashboard({ period, onPeriod, decideCount, onPick, compact }: Props) {
  useLang();
  const d = useDashboard(period);
  const games = useGames();
  const current = useMemo(() => games.find((g) => g.id === d?.current_id), [games, d]);
  if (!d) return null;

  const now = new Date();
  const title =
    period === "month"
      ? t("goal_month_title", { month: now.toLocaleDateString(localeTag(), { month: "long" }) })
      : period === "year"
      ? t("goal_year_title", { year: now.getFullYear() })
      : t("all_time");
  const sub = d.goal > 0 ? t("goal_progress", { n: d.finished, goal: d.goal }) : t("goal_hint");

  const tiles: { key: PickKey; label: string; value: number; color: string; icon: string }[] = [
    { key: "playing", label: t("ct_playing"), value: d.counts.playing, color: STATUS_COLORS.playing, icon: STATUS_ICONS.playing },
    { key: "finished", label: t("ct_finished"), value: d.finished, color: STATUS_COLORS.finished, icon: STATUS_ICONS.finished },
    { key: "platinum", label: t("ct_platinum"), value: d.platinum, color: STATUS_COLORS.platinum, icon: STATUS_ICONS.platinum },
    { key: "queue", label: t("ct_queue"), value: d.counts.queue, color: STATUS_COLORS.queue, icon: STATUS_ICONS.queue },
    { key: "dropped", label: t("ct_dropped"), value: d.counts.dropped, color: STATUS_COLORS.dropped, icon: STATUS_ICONS.dropped },
    { key: "live", label: t("ct_live"), value: d.live ?? 0, color: LIVE_COLOR, icon: LIVE_ICON },
    ...(decideCount > 0 ? [{ key: "decide" as PickKey, label: t("ct_decide"), value: decideCount, color: ACCENT, icon: "🔎" }] : []),
  ];

  const byId = new Map(games.map((g) => [g.id, g]));
  const topMax = Math.max(1, ...d.series.top.map((x) => x.min));

  const goalPanel = (
    <div className="ms-panel ms-goal">
      <Ring value={d.finished} goal={d.goal} label={t("finished_word")} size={compact ? 86 : 120} />
      <div>
        <h3>{title}</h3>
        <p>{sub}</p>
        {period !== "all" ? (
          <DialogButton
            className="ms-own ms-glow"
            style={{ ...BTN_ON, padding: "6px 16px" }}
            onClick={() => showModal(<GoalModal period={period} />)}
          >
            {d.goal > 0 ? t("edit_goal") : t("set_goal")}
          </DialogButton>
        ) : null}
      </div>
    </div>
  );

  const minis = (
    <div className="ms-two">
      <div className="ms-panel ms-mini">
        <small>{t("hours_played")}</small>
        <b>{formatHours(d.played_min)}</b>
      </div>
      <div className="ms-panel ms-mini">
        <small>{t("streak")}</small>
        <b>🔥 {d.streak === 1 ? t("streak_one") : t("streak_many", { n: d.streak })}</b>
      </div>
    </div>
  );

  const currentCard = current ? (
    <Focusable
      className="ms-panel ms-now ms-link"
      onActivate={() => openCurrent(current, compact)}
      onClick={() => openCurrent(current, compact)}
      onOKActionDescription={t("open_game")}
    >
      <span className="ms-ico">🎮</span>
      <div>
        <b>{current.name}</b>
        <small>{formatHours(current.playtime_min)}</small>
      </div>
    </Focusable>
  ) : (
    <div className="ms-panel ms-now">
      <span className="ms-ico">🎮</span>
      <div>
        <b>{t("nothing_running")}</b>
        <small>{t("add_to_queue")}</small>
      </div>
    </div>
  );

  const tilesRow = (
    <Focusable className="ms-tiles" {...({ "flow-children": "grid" } as any)}>
      {tiles.map((x) => (
        <Focusable key={x.key} className="ms-tile" onActivate={() => onPick?.(x.key)}>
          <div>
            <small>
              <i style={{ background: x.color }} />
              {x.label}
            </small>
            <b style={{ color: x.color }}>{x.value}</b>
          </div>
          <span className="ms-ico">{x.icon}</span>
        </Focusable>
      ))}
    </Focusable>
  );

  const periodPicker = compact ? (
    <InlineDropdown options={PERIODS.map((p) => ({ data: p, label: t(`period_${p}`) }))} selected={period} onChange={onPeriod} />
  ) : (
    <Focusable className="ms-periods" {...({ "flow-children": "horizontal" } as any)}>
      {PERIODS.map((p) => (
        <DialogButton
          className="ms-own ms-glow"
          key={p}
          style={{ ...(p === period ? BTN_ON : BTN), padding: "4px 18px" }}
          onClick={() => onPeriod(p)}
        >
          {t(`period_${p}`)}
        </DialogButton>
      ))}
    </Focusable>
  );

  const counts = (
    <div className="ms-res" style={{ padding: "0 4px" }}>
      {t("mapped")}: {d.mapped} · {t("on_shelf")}: {d.shelf}
    </div>
  );

  if (compact) {
    return (
      <div className="ms-dash compact">
        {periodPicker}
        {counts}
        {goalPanel}
        {minis}
        <div className="ms-panel ms-chartp">
          <div className="ms-chartp-title">{t("chart_title")}</div>
          <HoursChart series={d.series} compact />
        </div>
        {currentCard}
        <NextGame onOpen={(g) => openCurrent(g, true)} />
        {tilesRow}
      </div>
    );
  }

  return (
    <div className="ms-dash wide">
      <div className="ms-toprow">
        {periodPicker}
        {counts}
      </div>

      <div className="ms-grid2">
        <div className="ms-col">
          {goalPanel}
          {minis}
          {currentCard}
          <NextGame onOpen={(g) => openCurrent(g, false)} />
        </div>
        <div className="ms-col">
          <div className="ms-panel ms-chartp">
            <div className="ms-chartp-title">{t("chart_title")}</div>
            <HoursChart series={d.series} />
          </div>
          {d.series.top.length ? (
            <div className="ms-panel ms-top">
              <div className="ms-chartp-title">{t("top_games")}</div>
              <Focusable className="ms-top-list" {...({ "flow-children": "vertical" } as any)}>
                {d.series.top.map((x) => {
                  const g = byId.get(x.id);
                  if (!g) return null;
                  return (
                    <Focusable
                      key={x.id}
                      className="ms-top-row"
                      onActivate={() => openCurrent(g, false)}
                      onClick={() => openCurrent(g, false)}
                      onOKActionDescription={t("open_game")}
                    >
                      <span className="ms-top-name">{g.name}</span>
                      <span className="ms-top-bar">
                        <i style={{ width: `${Math.max(4, (x.min / topMax) * 100)}%` }} />
                      </span>
                      <span className="ms-top-h">{formatHours(x.min)}</span>
                    </Focusable>
                  );
                })}
              </Focusable>
            </div>
          ) : null}
        </div>
      </div>

      <GamesStrip games={games} period={period} onOpen={(g) => openCurrent(g, false)} />

      {tilesRow}
    </div>
  );
}
