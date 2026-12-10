import { DialogButton, Focusable } from "@decky/ui";
import { useEffect, useState } from "react";
import type { Game } from "./types";
import { getHoursDetail } from "./api";
import { wideUrls } from "./cover";
import { detailState } from "./detailNav";
import { openGameMenu } from "./GameMenu";
import { localeTag, t, useLang } from "./i18n";
import { barValues, gamesIn, hoursStats } from "./insightLogic";
import type { HoursDetail } from "./insightLogic";
import { hoursNum } from "./logic";
import PeriodBar from "./PeriodBar";
import { useGames } from "./store";
import { CSS_ALL } from "./styles";
import { BTN, LIVE_ICON } from "./theme";

function Wide({ g }: { g: Game | undefined }) {
  const urls = g ? wideUrls(g) : [];
  const [i, setI] = useState(0);
  return <span className="ms-hg-cover">{urls[i] ? <img src={urls[i]} onError={() => setI(i + 1)} alt="" /> : null}</span>;
}

const hh = (min: number): string => `${hoursNum(min)} h`;

/** Horas jogadas em tela cheia: barras com valor, resumo do período e lista de jogos (toque numa barra ou num jogo para filtrar). */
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
    setGameId(null);
    getHoursDetail(view.period, view.offset)
      .then((d) => alive && setData(d))
      .catch(() => undefined);
    return () => {
      alive = false;
    };
  }, [view.period, view.offset, games]);

  const byId = new Map(games.map((g) => [g.id, g]));
  const values = data ? barValues(data, gameId) : [];
  const cur = data ? data.points.findIndex((p) => p.cur) : -1;
  const st = hoursStats(values, cur);
  const max = Math.max(1, ...values);
  const daily = data?.unit !== "month";
  const name = (k: string) => {
    const [y, m, d] = k.split("-").map(Number);
    return new Date(y, m - 1, d || 1).toLocaleDateString(localeTag(), d ? { day: "numeric", month: "short" } : { month: "short", year: "numeric" });
  };
  const at = data?.points.findIndex((p) => p.k === key) ?? -1;
  const game = gameId === null ? null : byId.get(gameId);
  const list = data ? gamesIn(data, key) : [];
  const tipAt = at >= 0 ? at : st.peakAt; // a dica mostra a barra escolhida ou o pico
  const unit = t(daily ? "per_day" : "per_month");
  const peakName = st.peakAt >= 0 && data ? (daily ? `${t("day_word")} ${Number(data.points[st.peakAt].k.slice(8))}` : name(data.points[st.peakAt].k)) : "";
  const showLabel = (k: string) => (daily ? [1, 5, 10, 15, 20, 25, 30, 31].includes(Number(k.slice(8))) : true);

  return (
    <div className="ms-full ms-glass-scope ms-hrs">
      <style>{CSS_ALL}</style>
      <div className="ms-row">
        <b className="ms-sty-title">{t("chart_title")}</b>
        <PeriodBar period={view.period} offset={view.offset} onChange={(p, o) => setView({ period: p, offset: o })} />
      </div>
      <Focusable className="ms-split ms-hrs-split" {...({ "flow-children": "horizontal" } as any)}>
        <Focusable className="ms-panel" {...({ "flow-children": "vertical" } as any)}>
          <b className="ms-hrs-total">
            {key && at >= 0 ? `${name(key)}: ${hh(values[at])}` : `${t("chart_total")}: ${hh(st.total)}`}
            {game ? ` · ${game.name}` : ""}
          </b>
          <span className="ms-hrs-sub">
            <span>{t("chart_avg")}: {hoursNum(st.avg)} h{unit}</span>
            {st.peakAt >= 0 ? <span>{t("chart_peak")}: {hh(st.peak)} ({peakName})</span> : null}
          </span>
          <Focusable className="ms-hbars" {...({ "flow-children": "horizontal" } as any)}>
            {st.avg > 0 ? <span className="ms-avgline" style={{ bottom: `calc(14px + (100% - 14px) * ${Math.min(1, st.avg / max)})` }} /> : null}
            {data?.points.map((p, i) => (
              <Focusable key={p.k} className={p.k === key ? "ms-hbar on" : "ms-hbar"} onActivate={() => setKey(p.k === key ? null : p.k)} onClick={() => setKey(p.k === key ? null : p.k)}>
                <span className="ms-hbar-fill">
                  {(i === tipAt || i === st.peakAt) && values[i] > 0 ? (
                    <em className="ms-hbar-tip" style={{ bottom: `calc(${(values[i] / max) * 100}% + 3px)` }}>
                      {hh(values[i])}
                    </em>
                  ) : null}
                  <i style={{ height: `max(3px, ${(values[i] / max) * 100}%)`, opacity: values[i] ? 1 : 0.35 }} />
                  {!game && (p.live ?? 0) > 0 && values[i] > 0 ? (
                    <i className="live" style={{ height: `max(2px, ${(Math.min(p.live ?? 0, values[i]) / max) * 100}%)` }} />
                  ) : null}
                </span>
                <small>{showLabel(p.k) ? (daily ? Number(p.k.slice(8)) : name(p.k).slice(0, 3)) : ""}</small>
              </Focusable>
            ))}
          </Focusable>
          <span className="ms-hint">{st.total ? t("hours_hint") : t("hours_empty_new")}</span>
          {game ? (
            <DialogButton className="ms-own ms-glow" style={BTN} onClick={() => openGameMenu(game)}>
              {t("open_game")}
            </DialogButton>
          ) : null}
        </Focusable>
        <Focusable className="ms-panel" {...({ "flow-children": "vertical" } as any)}>
          <div className="ms-hrs-head">
            <span className="ms-chartp-title">{t("strip_title")}</span>
            <span>{t(list.length === 1 ? "n_game_one" : "n_game_many", { n: list.length })}</span>
          </div>
          {list.length === 0 ? <span className="ms-hint">{t("empty_in", { p: t(`period_${view.period}`) })}</span> : null}
          {list.map((x) => {
            const g = byId.get(x.id);
            return (
              <Focusable key={x.id} className={x.id === gameId ? "ms-line ms-hg on" : "ms-line ms-hg"} onActivate={() => setGameId(x.id === gameId ? null : x.id)} onClick={() => setGameId(x.id === gameId ? null : x.id)}>
                <Wide g={g} />
                <span>{g?.status === "live" ? `${LIVE_ICON} ` : ""}{g?.name ?? t("hours_unknown")}</span>
                <span>{x.id === gameId ? "🎮 " : ""}{hh(x.min)}</span>
              </Focusable>
            );
          })}
        </Focusable>
      </Focusable>
    </div>
  );
}
