import { useEffect, useState } from "react";
import { getGenres } from "./api";
import { t, useLang } from "./i18n";
import type { Genre, GenreState, GenreStats } from "./insightLogic";
import { STATES, genreCount } from "./insightLogic";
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
  const [data, setData] = useState<GenreStats | null>(null);
  useEffect(() => {
    let alive = true;
    getGenres(period, offset)
      .then((d) => alive && setData(d))
      .catch(() => undefined);
    return () => {
      alive = false;
    };
  }, [period, offset, games]);
  return data;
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

/** Versão pequena: os estilos mais fortes do período (a quantidade segue a altura do widget). */
export default function StylesWidget({ period, offset, rows = 4 }: { period: Period; offset: number; rows?: number }) {
  useLang();
  const data = useGenres(period, offset);
  if (!data) return null;
  if (!data.items.length) return <div className="ms-chart-empty">{t("empty_in", { p: t(`period_${period}`) })}</div>;
  const top = data.items.slice(0, rows);
  const max = Math.max(1, ...top.map(gameCount));
  return (
    <div className="ms-mini-genres">
      {top.map((g) => (
        <div key={g.name} className="ms-line ms-genre">
          <span>
            {MEDALS[data.top3.indexOf(g.name)] ?? ""} {g.name}
          </span>
          <Stack g={g} max={max} />
          <span>{formatHours(g.minutes)}</span>
        </div>
      ))}
    </div>
  );
}
