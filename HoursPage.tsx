import { DialogButton, Focusable } from "@decky/ui";
import { useEffect, useState } from "react";
import { getHoursDetail } from "./api";
import { detailState } from "./detailNav";
import { openGameMenu } from "./GameMenu";
import { localeTag, t, useLang } from "./i18n";
import { barValues, gamesIn } from "./insightLogic";
import type { HoursDetail } from "./insightLogic";
import { formatHours } from "./logic";
import PeriodBar from "./PeriodBar";
import { useGames } from "./store";
import { CSS_ALL } from "./styles";
import { BTN } from "./theme";

/** Horas jogadas em tela cheia: valor de cada barra, jogos do dia/mês e filtro por jogo. */
export default function HoursPage() {
  useLang();
  const games = useGames();
  const [view, setView] = useState(detailState());
  const [data, setData] = useState<HoursDetail | null>(null);
  const [key, setKey] = useState<string | null>(null);
  const [gameId, setGameId] = useState<number | null>(null);
  useEffect(() => {
    let alive = true;
    setData(null);
    setKey(null);
    getHoursDetail(view.period, view.offset)
      .then((d) => alive && setData(d))
      .catch(() => undefined);
    return () => {
      alive = false;
    };
  }, [view.period, view.offset, games]);

  const byId = new Map(games.map((g) => [g.id, g]));
  const values = data ? barValues(data, gameId) : [];
  const max = Math.max(1, ...values);
  const total = values.reduce((a, b) => a + b, 0);
  const name = (k: string) => {
    const [y, m, d] = k.split("-").map(Number);
    return new Date(y, m - 1, d || 1).toLocaleDateString(localeTag(), d ? { day: "numeric", month: "short" } : { month: "short", year: "numeric" });
  };
  const at = data?.points.findIndex((p) => p.k === key) ?? -1;
  const game = gameId === null ? null : byId.get(gameId);

  return (
    <div className="ms-full ms-glass-scope">
      <style>{CSS_ALL}</style>
      <div className="ms-row">
        <b>{t("chart_title")}</b>
        <PeriodBar period={view.period} offset={view.offset} onChange={(period, offset) => setView({ period, offset })} />
      </div>
      <Focusable className="ms-split" {...({ "flow-children": "horizontal" } as any)}>
        <Focusable {...({ "flow-children": "vertical" } as any)}>
          <b>
            {key && at >= 0 ? `${name(key)}: ${formatHours(values[at])}` : `${t("chart_total")}: ${formatHours(total)}`}
            {game ? ` · ${game.name}` : ""}
          </b>
          <Focusable className="ms-bars" {...({ "flow-children": "horizontal" } as any)}>
            {data?.points.map((p, i) => (
              <Focusable
                key={p.k}
                className={p.k === key ? "ms-bar on" : "ms-bar"}
                onActivate={() => setKey(p.k === key ? null : p.k)}
              >
                <i style={{ height: `${(values[i] / max) * 92}%` }} />
                {data.unit === "day" ? Number(p.k.slice(8)) : name(p.k).slice(0, 3)}
              </Focusable>
            ))}
          </Focusable>
          <span className="ms-hint">{total ? t("hours_hint") : t("chart_empty")}</span>
          {game ? (
            <DialogButton className="ms-own" style={BTN} onClick={() => openGameMenu(game)}>
              {t("open_game")}
            </DialogButton>
          ) : null}
        </Focusable>
        <Focusable {...({ "flow-children": "vertical" } as any)}>
          {(data ? gamesIn(data, key) : []).map((x) => (
            <Focusable
              key={x.id}
              className={x.id === gameId ? "ms-line on" : "ms-line"}
              onActivate={() => setGameId(x.id === gameId ? null : x.id)}
            >
              <span>{byId.get(x.id)?.name ?? "?"}</span>
              <span>{formatHours(x.min)}</span>
            </Focusable>
          ))}
        </Focusable>
      </Focusable>
    </div>
  );
}
