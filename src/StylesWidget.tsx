import { useEffect, useState } from "react";
import { getGenres } from "./api";
import { t, useLang } from "./i18n";
import type { Genre, GenreState, GenreStats } from "./insightLogic";
import { STATES, completionBadge, genreCount, highlights, legendStates, miniRows } from "./insightLogic";
import { formatHours } from "./logic";
import { useGames } from "./store";
import { STATUS_COLORS } from "./theme";
import type { Period } from "./types";

export const STATE_COLORS: Record<GenreState, string> = {
  finished: STATUS_COLORS.finished,
  queue: STATUS_COLORS.queue,
  playing: STATUS_COLORS.playing,
  dropped: STATUS_COLORS.dropped,
  played: "#8a93b2",
};
export const MEDALS = ["🥇", "🥈", "🥉"];

export function useGenres(period: Period, offset: number): GenreStats | null {
  const games = useGames();
  const key = `${period}:${offset}`;
  const [res, setRes] = useState<{ key: string; data: GenreStats } | null>(null);
  useEffect(() => {
    let alive = true;
    getGenres(period, offset)
      .then((d) => alive && setRes({ key, data: d }))
      .catch(() => undefined);
    return () => {
      alive = false;
    };
  }, [key, games]);
  // dado de outro período nunca aparece sob o título do período novo
  return res && res.key === key ? res.data : null;
}

/** Barra com a proporção de cada estado (zerados, quero zerar, jogando, desisti, outros). */
export function Stack({ g, max }: { g: Genre; max: number }) {
  return (
    <span className="ms-stack">
      {STATES.map((s) => (g[s] ? <i key={s} style={{ width: `${(g[s] / max) * 100}%`, background: STATE_COLORS[s] }} /> : null))}
    </span>
  );
}

export const gameCount = (g: Genre) => genreCount(g);
const nGames = (n: number) => t(n === 1 ? "n_game_one" : "n_game_many", { n });
const BADGE_ICON = { good: "✓", mid: "!", high: "⚠", none: "" } as const;

/** Versão pequena: legenda das cores, estilos mais fortes (nome, barra, horas, jogos, conclusão) e os 3 destaques do período. */
export default function StylesWidget({ period, offset, size = "4x2" }: { period: Period; offset: number; size?: string }) {
  useLang();
  const data = useGenres(period, offset);
  if (!data) return null;
  if (!data.items.length) return <div className="ms-chart-empty">{t("empty_in", { p: t(`period_${period}`) })}</div>;
  const wide = size === "4x2";
  const top = miniRows(data.items, wide ? 4 : size.endsWith("x3") ? 6 : 3);
  const max = Math.max(1, ...top.map(gameCount));
  const hl = highlights(data.items);
  const cards = [
    { k: "played", icon: "🏆", label: t("hl_played"), g: hl.played, sub: hl.played ? `${formatHours(hl.played.minutes)} · ${nGames(gameCount(hl.played))}` : "" },
    { k: "done", icon: "⭐", label: t("hl_done"), g: hl.completion, sub: hl.completion ? t("hl_done_sub", { n: hl.completion.rate ?? 0, h: formatHours(hl.completion.minutes) }) : "" },
    { k: "drop", icon: "⚠️", label: t("hl_drop"), g: hl.dropped, sub: hl.dropped ? t("hl_drop_sub", { n: hl.dropped.dropped, h: formatHours(hl.dropped.minutes) }) : "" },
  ];
  const summary = (
    <div className={`ms-sw-hls${wide ? " col" : ""}`}>
      {cards.map((c) => (
        <div key={c.k} className={`ms-sw-hl ${c.k}`}>
          <small>
            {c.icon} {c.label}
          </small>
          <b>{c.g?.name ?? "–"}</b>
          <span>{c.sub || "–"}</span>
        </div>
      ))}
    </div>
  );
  return (
    <div className={`ms-sw${wide ? " wide" : ""}`}>
      {wide ? null : summary}
      <div className="ms-sw-main">
        <div className="ms-sw-legend">
          {legendStates(top).map((s) => (
            <span key={s}>
              <i style={{ background: STATE_COLORS[s] }} />
              {t(`gs_${s}`)}
            </span>
          ))}
        </div>
        {top.map((g) => {
          const b = completionBadge(g);
          return (
            <div key={g.name} className="ms-sw-row">
              <span className="ms-sw-name">
                {MEDALS[data.top3.indexOf(g.name)] ?? ""} {g.name}
              </span>
              <Stack g={g} max={max} />
              <span className="ms-sw-val">
                {formatHours(g.minutes)} · {nGames(gameCount(g))}
              </span>
              <span className={`ms-sw-badge ${b.level}`}>{b.pct === null ? "–" : `${BADGE_ICON[b.level]}${b.pct}%`}</span>
            </div>
          );
        })}
      </div>
      {wide ? summary : null}
    </div>
  );
}
