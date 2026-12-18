import RulesModal from "./RulesModal";
import StylesWidget from "./StylesWidget";
import { Expand, openDetail } from "./detailNav";
import { DialogButton, Focusable, ModalRoot, Navigation, showModal } from "@decky/ui";
import { useMemo, useState } from "react";
import type { ReactNode } from "react";
import GamesStrip from "./GamesStrip";
import GoalModal from "./GoalModal";
import HoursChart from "./HoursChart";
import { openGameMenu } from "./GameMenu";
import { localeTag, t, useLang } from "./i18n";
import { useDashboard, usePendingCount } from "./insights";
import { formatHours } from "./logic";
import NextGame from "./NextGame";
import RatioChart from "./RatioChart";
import VideosWidget from "./VideosWidget";
import DreamWidget from "./DreamWidget";
import Ring from "./Ring";
import { saveSetting, useGames, useSettings } from "./store";
import { ACCENT, BTN, BTN_ON, LIVE_COLOR, LIVE_ICON, STATUS_COLORS, STATUS_ICONS } from "./theme";
import { HOURS_ROUTE, RECAP_ROUTE, STYLES_ROUTE } from "./types";
import type { Dashboard, Game, Period } from "./types";
import type { PickKey } from "./Dashboard";
import { GButton, Skin } from "./ui";

export type WId = "goal" | "ratio" | "chart" | "hours" | "streak" | "current" | "next" | "top" | "status" | "strip" | "videos" | "styles" | "dream";
interface Item {
  id: WId;
  size: string; // "colunas x linhas"
}

/** Tamanhos permitidos de cada widget (colunas x linhas); o primeiro é o padrão ao adicionar. */
const SIZES: Record<WId, string[]> = {
  goal: ["2x2", "2x1"],
  ratio: ["2x2", "4x2"],
  chart: ["2x2", "4x2", "2x3"],
  hours: ["1x1", "2x1"],
  streak: ["1x1", "2x1"],
  current: ["2x1", "4x1"],
  next: ["2x3", "4x3"],
  top: ["2x3", "2x2", "4x2"],
  status: ["4x1", "2x2", "4x2"],
  strip: ["4x3", "4x2"],
  videos: ["4x2", "2x2", "2x3"],
  styles: ["4x2", "2x2", "2x3"],
  dream: ["4x3", "2x3"],
};

/** Ordem pensada para leitura: metas e relação no topo, depois horas, números rápidos, listas e vídeos. */
const DEFAULT_LAYOUT: Item[] = [
  { id: "goal", size: "2x2" },
  { id: "ratio", size: "2x2" },
  { id: "dream", size: "4x3" },
  { id: "styles", size: "4x2" },
  { id: "chart", size: "4x2" },
  { id: "hours", size: "1x1" },
  { id: "streak", size: "1x1" },
  { id: "current", size: "2x1" },
  { id: "status", size: "4x1" },
  { id: "top", size: "2x3" },
  { id: "next", size: "2x3" },
  { id: "strip", size: "4x3" },
  { id: "videos", size: "4x2" },
];

const ALL_IDS = Object.keys(SIZES) as WId[];

export const wName = (id: WId): string =>
  ({
    goal: t("w_goal"),
    ratio: t("ratio_title"),
    chart: t("chart_title"),
    hours: t("hours_played"),
    streak: t("streak"),
    current: t("now_playing"),
    next: t("next_title"),
    top: t("top_games"),
    status: t("w_status"),
    strip: t("strip_title"),
    videos: t("videos_widget"),
    styles: t("styles_title"),
    dream: t("dream_widget"),
  })[id];

/** Lê o layout salvo; sem nada salvo usa o padrão. Ignora widgets e tamanhos desconhecidos.
 * Layout salvo em versões antigas (lista simples) ganha uma vez os widgets novos no fim. */
function loadLayout(raw: string | undefined): Item[] {
  if (!raw) return DEFAULT_LAYOUT;
  try {
    const parsed = JSON.parse(raw);
    const legacy = Array.isArray(parsed);
    const arr = legacy ? parsed : parsed?.items;
    if (!Array.isArray(arr)) return DEFAULT_LAYOUT;
    const seen = new Set<string>();
    const out: Item[] = [];
    for (const x of arr) {
      const id = x?.id as WId;
      if (!SIZES[id] || seen.has(id)) continue;
      seen.add(id);
      out.push({ id, size: SIZES[id].includes(x.size) ? x.size : SIZES[id][0] });
    }
    if (!seen.has("styles") && !(parsed?.v >= 3)) {
      // widget novo: entra uma vez, acima do gráfico de horas
      const at = out.findIndex((x) => x.id === "chart");
      out.splice(at < 0 ? out.length : at, 0, { id: "styles", size: "4x2" });
      seen.add("styles");
    }
    if (!seen.has("dream") && !(parsed?.v >= 4)) {
      // v0.17.29: Meu Sonho entra uma vez, logo abaixo da meta e da relação
      const at = out.findIndex((x) => x.id === "ratio");
      out.splice(at < 0 ? 0 : at + 1, 0, { id: "dream", size: "4x3" });
      seen.add("dream");
    }
    if (legacy) {
      for (const id of ["ratio", "videos"] as WId[]) if (!seen.has(id)) out.push({ id, size: SIZES[id][0] });
    }
    return out;
  } catch {
    return DEFAULT_LAYOUT;
  }
}

const PERIODS: Period[] = ["month", "year", "all"];

function AddWidgetModal({ missing, onPick, closeModal }: { missing: WId[]; onPick: (id: WId) => void; closeModal?: () => void }) {
  useLang();
  return (
    <ModalRoot closeModal={closeModal} onCancel={closeModal}>
      <Skin>
        <div className="ms-modal-label">{t("panel_add")}</div>
        {missing.length ? (
          missing.map((id) => (
            <GButton
              key={id}
              onClick={() => {
                onPick(id);
                closeModal?.();
              }}
            >
              {wName(id)}
            </GButton>
          ))
        ) : (
          <div className="ms-res">{t("panel_none")}</div>
        )}
        <GButton onClick={() => closeModal?.()}>{t("win_close")}</GButton>
      </Skin>
    </ModalRoot>
  );
}

export interface Ctx {
  d: Dashboard;
  games: Game[];
  period: Period;
  size: string;
  refDate: { year: number; month: number };
  decideCount: number;
  offset: number;
  onPick: (k: PickKey) => void;
}

export function renderWidget(id: WId, c: Ctx): ReactNode {
  const { d, games, period, size, refDate } = c;
  if (id === "dream") return <DreamWidget size={size} />;
  if (id === "goal") {
    const now = new Date(refDate.year, refDate.month - 1, 1);
    const title =
      period === "month"
        ? t("goal_month_title", { month: now.toLocaleDateString(localeTag(), { month: "long" }) })
        : period === "year"
        ? t("goal_year_title", { year: now.getFullYear() })
        : t("all_time");
    const small = size === "2x1";
    return (
      <div className="ms-panel ms-goal">
        <Ring value={d.finished} goal={d.goal} label={t("finished_word")} size={small ? 72 : 120} />
        <div>
          <h3>{title}</h3>
          {small ? null : <p>{d.goal > 0 ? t("goal_progress", { n: d.finished, goal: d.goal }) : t("goal_hint")}</p>}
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
  }
  if (id === "ratio") {
    return (
      <div className="ms-panel ms-chartp">
        <div className="ms-chartp-title">{t("ratio_title")} · {t(`period_${period}`)}</div>
        <RatioChart ratio={d.ratio} />
      </div>
    );
  }
  if (id === "chart") {
    return (
      <div className="ms-panel ms-chartp">
        <div className="ms-chartp-head">
          <div className="ms-chartp-title">{t("chart_title")}</div>
          <Expand onClick={() => openDetail(HOURS_ROUTE, period, c.offset)} />
        </div>
        <HoursChart series={d.series} />
      </div>
    );
  }
  if (id === "styles") {
    return (
      <div className="ms-panel ms-chartp">
        <div className="ms-chartp-head">
          <div className="ms-chartp-title">{t("styles_title")} · {t(`period_${period}`)}</div>
          <Expand onClick={() => openDetail(STYLES_ROUTE, period, c.offset)} />
        </div>
        <StylesWidget period={period} offset={c.offset} size={size} />
      </div>
    );
  }
  if (id === "hours" || id === "streak") {
    return (
      <div className="ms-panel ms-mini">
        <small>{id === "hours" ? t("hours_played") : t("streak")}</small>
        <b>
          {id === "hours"
            ? formatHours(d.played_min)
            : `🔥 ${d.streak === 1 ? t("streak_one") : t("streak_many", { n: d.streak })}`}
        </b>
      </div>
    );
  }
  if (id === "current") {
    const g = games.find((x) => x.id === d.current_id);
    return g ? (
      <Focusable className="ms-panel ms-now ms-link" onActivate={() => openGameMenu(g)} onClick={() => openGameMenu(g)} onOKActionDescription={t("open_game")}>
        <span className="ms-ico">🎮</span>
        <div>
          <b>{g.name}</b>
          <small>{formatHours(g.playtime_min)}</small>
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
  }
  if (id === "next") return <NextGame onOpen={(g) => openGameMenu(g)} />;
  if (id === "top") {
    const max = Math.max(1, ...d.series.top.map((x) => x.min));
    const byId = new Map(games.map((g) => [g.id, g]));
    return (
      <div className="ms-panel ms-top">
        <div className="ms-chartp-title">{t("top_games")}</div>
        {d.series.top.length ? (
          <Focusable className="ms-top-list" {...({ "flow-children": "vertical" } as any)}>
            {d.series.top.map((x) => {
              const g = byId.get(x.id);
              if (!g) return null;
              return (
                <Focusable key={x.id} className="ms-top-row" onActivate={() => openGameMenu(g)} onClick={() => openGameMenu(g)} onOKActionDescription={t("open_game")}>
                  <span className="ms-top-name">{g.name}</span>
                  <span className="ms-top-bar">
                    <i style={{ width: `${Math.max(4, (x.min / max) * 100)}%` }} />
                  </span>
                  <span className="ms-top-h">{formatHours(x.min)}</span>
                </Focusable>
              );
            })}
          </Focusable>
        ) : (
          <div className="ms-chart-empty">{t("empty_in", { p: t(`period_${period}`) })}</div>
        )}
      </div>
    );
  }
  if (id === "status") {
    const tiles = [
      { key: "playing", label: t("ct_playing"), value: d.counts.playing, color: STATUS_COLORS.playing, icon: STATUS_ICONS.playing },
      { key: "finished", label: t("ct_finished"), value: d.finished, color: STATUS_COLORS.finished, icon: STATUS_ICONS.finished },
      { key: "platinum", label: t("ct_platinum"), value: d.platinum, color: STATUS_COLORS.platinum, icon: STATUS_ICONS.platinum },
      { key: "queue", label: t("ct_queue"), value: d.counts.queue, color: STATUS_COLORS.queue, icon: STATUS_ICONS.queue },
      { key: "dropped", label: t("ct_dropped"), value: d.counts.dropped, color: STATUS_COLORS.dropped, icon: STATUS_ICONS.dropped },
      { key: "live", label: t("ct_live"), value: d.live ?? 0, color: LIVE_COLOR, icon: LIVE_ICON },
      ...(c.decideCount > 0 ? [{ key: "decide", label: t("ct_decide"), value: c.decideCount, color: ACCENT, icon: "🔎" }] : []),
    ];
    const pick = (k: string) => c.onPick(k as PickKey);
    const cols = size === "4x1" ? tiles.length : size === "2x2" ? 2 : 4;
    return (
      <div className="ms-panel ms-wstatus">
        <Focusable className="ms-tiles" style={{ gridTemplateColumns: `repeat(${cols}, minmax(0, 1fr))` }} {...({ "flow-children": "grid" } as any)}>
          {tiles.map((x) => (
            <Focusable key={x.key} className="ms-tile" onActivate={() => pick(x.key)}>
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
  if (id === "videos") return <VideosWidget size={size} period={period} refDate={refDate} />;
  return <GamesStrip games={games} period={period} refDate={refDate} onOpen={(g) => openGameMenu(g)} />;
}

/** Visão geral em tela cheia: widgets que podem ser reordenados, redimensionados, removidos e adicionados. */
interface PanelProps {
  period: Period;
  onPeriod: (p: Period) => void;
  offset: number;
  onOffset: (n: number) => void;
  onPick: (k: PickKey) => void;
}

export default function DashPanel({ period, onPeriod, offset, onOffset, onPick }: PanelProps) {
  useLang();
  const settings = useSettings();
  const games = useGames();
  const pending = usePendingCount();
  const [edit, setEdit] = useState(false);
  const d = useDashboard(period, offset);
  const layout = useMemo(() => loadLayout(settings.dash_layout), [settings.dash_layout]);

  const save = (next: Item[]) => void saveSetting("dash_layout", JSON.stringify({ v: 4, items: next }));
  const move = (i: number, dir: -1 | 1) => {
    const j = i + dir;
    if (j < 0 || j >= layout.length) return;
    const next = [...layout];
    [next[i], next[j]] = [next[j], next[i]];
    save(next);
  };
  const resize = (i: number) => {
    const sizes = SIZES[layout[i].id];
    const next = [...layout];
    next[i] = { ...next[i], size: sizes[(sizes.indexOf(next[i].size) + 1) % sizes.length] };
    save(next);
  };
  const remove = (i: number) => save(layout.filter((_, k) => k !== i));
  const missing = ALL_IDS.filter((id) => !layout.some((x) => x.id === id));
  const addWidget = (id: WId) => save([...layout, { id, size: SIZES[id][0] }]);

  const nowD = new Date();
  const ref = d?.ref ?? { year: nowD.getFullYear(), month: nowD.getMonth() + 1 };
  const refLabel =
    period === "year"
      ? String(ref.year)
      : new Date(ref.year, ref.month - 1, 1)
          .toLocaleDateString(localeTag(), { month: "long", year: "numeric" })
          .replace(/^./, (ch) => ch.toUpperCase());

  return (
    <div className="ms-dpage">
      <div className="ms-dp-head">
        <Focusable className="ms-periods ms-pseg" {...({ "flow-children": "horizontal" } as any)}>
          {PERIODS.map((p) => (
            <DialogButton
              key={p}
              className={p === period ? "ms-own ms-glow ms-on" : "ms-own ms-glow"}
              style={{ ...(p === period ? BTN_ON : BTN), padding: "4px 18px" }}
              onClick={() => onPeriod(p)}
            >
              {t(`period_${p}`)}
            </DialogButton>
          ))}
        </Focusable>
        {period !== "all" ? (
          <Focusable className="ms-periods ms-refnav" {...({ "flow-children": "horizontal" } as any)}>
            <DialogButton className="ms-own ms-glow" aria-label={t("prev_period")} style={BTN} onClick={() => onOffset(offset - 1)}>
              ‹
            </DialogButton>
            <span className="ms-reflabel">{refLabel}</span>
            <DialogButton className="ms-own ms-glow" aria-label={t("next_period")} disabled={offset >= 0} style={BTN} onClick={() => onOffset(Math.min(0, offset + 1))}>
              ›
            </DialogButton>
          </Focusable>
        ) : null}
        <div className="ms-dp-spacer" />
        <Focusable className="ms-periods ms-dp-actions" {...({ "flow-children": "horizontal" } as any)}>
          {edit ? (
            <>
              <DialogButton className="ms-own ms-glow" style={BTN} onClick={() => showModal(<AddWidgetModal missing={missing} onPick={addWidget} />)}>
                + {t("panel_add")}
              </DialogButton>
              <DialogButton className="ms-own ms-glow" style={BTN} onClick={() => save(DEFAULT_LAYOUT)}>
                {t("panel_reset")}
              </DialogButton>
            </>
          ) : null}
          <DialogButton className="ms-own ms-glow ms-rc-hl" style={BTN} onClick={() => Navigation.Navigate(RECAP_ROUTE)}>
            ✨ {t("recap_btn")}
          </DialogButton>
          <DialogButton className="ms-own ms-glow" style={BTN} onClick={() => showModal(<RulesModal scope="all" />)}>
            ⚙ {t("rules")}
          </DialogButton>
          <DialogButton className={edit ? "ms-own ms-glow ms-on" : "ms-own ms-glow"} style={edit ? BTN_ON : BTN} onClick={() => setEdit(!edit)}>
            {edit ? t("panel_done") : t("panel_edit")}
          </DialogButton>
        </Focusable>
      </div>
      <div className="ms-dp-scroll">
        {d ? (
          <div className="ms-dgrid">
            {layout.map((it, i) => {
              const [c, r] = it.size.split("x").map(Number);
              return (
                <div key={it.id} className={edit ? "ms-w editing" : "ms-w"} style={{ gridColumn: `span ${c}`, gridRow: `span ${r}` }}>
                  {renderWidget(it.id, { d, games, period, size: it.size, refDate: ref, decideCount: pending, offset, onPick })}
                  {edit ? (
                    <div className="ms-w-edit">
                      <span className="ms-w-name">
                        {wName(it.id)} · {c}×{r}
                      </span>
                      <Focusable className="ms-w-btns" {...({ "flow-children": "horizontal" } as any)}>
                        <DialogButton className="ms-own ms-glow" aria-label={t("w_left")} disabled={i === 0} style={BTN} onClick={() => move(i, -1)}>
                          ◀
                        </DialogButton>
                        <DialogButton className="ms-own ms-glow" aria-label={t("w_right")} disabled={i === layout.length - 1} style={BTN} onClick={() => move(i, 1)}>
                          ▶
                        </DialogButton>
                        <DialogButton className="ms-own ms-glow" aria-label={t("w_resize")} disabled={SIZES[it.id].length < 2} style={BTN} onClick={() => resize(i)}>
                          ⤢
                        </DialogButton>
                        <DialogButton className="ms-own ms-glow" aria-label={t("w_remove")} style={BTN} onClick={() => remove(i)}>
                          ✕
                        </DialogButton>
                      </Focusable>
                    </div>
                  ) : null}
                </div>
              );
            })}
          </div>
        ) : null}
        {d && layout.length === 0 ? <div className="ms-res" style={{ padding: 16 }}>{t("panel_none")}</div> : null}
      </div>
    </div>
  );
}
