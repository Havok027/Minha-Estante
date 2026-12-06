import { DialogButton, Dropdown, Focusable, showModal } from "@decky/ui";
import { useMemo } from "react";
import { ddOptions } from "./dropdown";
import GoalModal from "./GoalModal";
import { localeTag, t, useLang } from "./i18n";
import { useDashboard } from "./insights";
import { formatHours } from "./logic";
import Ring from "./Ring";
import { useGames } from "./store";
import { ACCENT, BTN, BTN_ON, LIVE_COLOR, LIVE_ICON, STATUS_COLORS, STATUS_ICONS } from "./theme";
import type { Period, Status } from "./types";

export type PickKey = Status | "decide" | "live";

interface Props {
  period: Period;
  onPeriod: (p: Period) => void;
  decideCount: number;
  onPick?: (k: PickKey) => void;
  compact?: boolean;
}

const PERIODS: Period[] = ["month", "year", "all"];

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

  return (
    <div className={compact ? "ms-dash compact" : "ms-dash wide"}>
      {compact ? (
        <Dropdown
          rgOptions={ddOptions(
            PERIODS.map((p) => ({ data: p, label: t(`period_${p}`) })),
            period
          )}
          selectedOption={period}
          onChange={(o: { data: unknown }) => onPeriod(o.data as Period)}
        />
      ) : (
        <Focusable className="ms-periods" {...({ "flow-children": "horizontal" } as any)}>
          {PERIODS.map((p) => (
            <DialogButton
              className="ms-own"
              key={p}
              style={{ ...(p === period ? BTN_ON : BTN), padding: "4px 14px" }}
              onClick={() => onPeriod(p)}
            >
              {t(`period_${p}`)}
            </DialogButton>
          ))}
        </Focusable>
      )}

      <div className="ms-res" style={{ padding: "0 4px" }}>
        {t("mapped")}: {d.mapped} · {t("on_shelf")}: {d.shelf}
      </div>

      <div className="ms-panel ms-goal">
        <Ring value={d.finished} goal={d.goal} label={t("finished_word")} size={compact ? 86 : 120} />
        <div>
          <h3>{title}</h3>
          <p>{sub}</p>
          {period !== "all" ? (
            <DialogButton
              className="ms-own"
              style={{ ...BTN_ON, padding: "6px 16px" }}
              onClick={() => showModal(<GoalModal period={period} />)}
            >
              {d.goal > 0 ? t("edit_goal") : t("set_goal")}
            </DialogButton>
          ) : null}
        </div>
      </div>

      <div className="ms-two">
        <div className="ms-panel ms-mini">
          <small>{t("hours_played")}</small>
          <b>{formatHours(d.hours_min)}</b>
        </div>
        <div className="ms-panel ms-mini">
          <small>{t("streak")}</small>
          <b>🔥 {d.streak === 1 ? t("streak_one") : t("streak_many", { n: d.streak })}</b>
        </div>
      </div>

      <div className="ms-panel ms-now">
        <span className="ms-ico">🎮</span>
        <div>
          <b>{current ? current.name : t("nothing_running")}</b>
          <small>{current ? formatHours(current.playtime_min) : t("add_to_queue")}</small>
        </div>
      </div>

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
    </div>
  );
}
