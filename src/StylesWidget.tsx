import { useEffect, useState } from "react";
import { getGenres } from "./api";
import { t, useLang } from "./i18n";
import type { Genre, GenreStats } from "./insightLogic";
import { STATES } from "./insightLogic";
import { formatHours } from "./logic";
import { useGames } from "./store";
import { STATUS_COLORS } from "./theme";
import type { Period } from "./types";

const COLORS = { finished: STATUS_COLORS.finished, playing: STATUS_COLORS.playing, dropped: STATUS_COLORS.dropped, played: "#8a93b2" };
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

/** Barra com a proporção de zerados, jogando, desisti e outros jogados. */
export function Stack({ g, max }: { g: Genre; max: number }) {
  return (
    <span className="ms-stack">
      {STATES.map((s) => (g[s] ? <i key={s} style={{ width: `${(g[s] / max) * 100}%`, background: COLORS[s] }} /> : null))}
    </span>
  );
}

export const gameCount = (g: Genre) => STATES.reduce((a, s) => a + g[s], 0);

/** Versão pequena: os 5 estilos mais fortes, com medalha nos 3 primeiros. */
export default function StylesWidget({ period, offset }: { period: Period; offset: number }) {
  useLang();
  const data = useGenres(period, offset);
  if (!data) return null;
  if (!data.items.length) return <div className="ms-chart-empty">{t("styles_empty")}</div>;
  const top = data.items.slice(0, 5);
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
