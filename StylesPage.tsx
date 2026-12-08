import { DialogButton, Focusable } from "@decky/ui";
import { useState } from "react";
import { detailState } from "./detailNav";
import { openGameMenu } from "./GameMenu";
import { t, useLang } from "./i18n";
import { STATES, sortGenres } from "./insightLogic";
import type { GenreState } from "./insightLogic";
import { formatHours } from "./logic";
import PeriodBar from "./PeriodBar";
import { useGames } from "./store";
import { CSS_ALL } from "./styles";
import { MEDALS, Stack, gameCount, useGenres } from "./StylesWidget";
import { BTN, BTN_ON } from "./theme";

/** Estilos em tela cheia: filtro por estado, ordem por jogos ou horas e detalhes de cada gênero. */
export default function StylesPage() {
  useLang();
  const games = useGames();
  const [view, setView] = useState(detailState());
  const [state, setState] = useState<GenreState | null>(null);
  const [byHours, setByHours] = useState(false);
  const [picked, setPicked] = useState<string | null>(null);
  const data = useGenres(view.period, view.offset);
  const list = sortGenres(data?.items ?? [], state, byHours);
  const sel = list.find((g) => g.name === picked) ?? list[0];
  const max = Math.max(1, ...list.map(gameCount));
  const byId = new Map(games.map((g) => [g.id, g]));

  return (
    <div className="ms-full ms-glass-scope">
      <style>{CSS_ALL}</style>
      <div className="ms-row">
        <b>{t("styles_title")}</b>
        <PeriodBar period={view.period} offset={view.offset} onChange={(period, offset) => setView({ period, offset })} />
      </div>
      <Focusable className="ms-row" {...({ "flow-children": "horizontal" } as any)}>
        {[null, ...STATES].map((s) => (
          <DialogButton key={s ?? "all"} className="ms-own" style={s === state ? BTN_ON : BTN} onClick={() => setState(s)}>
            {t(s ? `gs_${s}` : "period_all")}
          </DialogButton>
        ))}
        <DialogButton className="ms-own" style={BTN} onClick={() => setByHours(!byHours)}>
          ⇅ {t(byHours ? "by_hours" : "by_games")}
        </DialogButton>
      </Focusable>
      {data?.top3.length ? (
        <div className="ms-top3">
          {data.top3.map((n, i) => (
            <div key={n}>
              <b>
                {MEDALS[i]} {n}
              </b>
              {formatHours(data.items.find((g) => g.name === n)?.minutes ?? 0)}
            </div>
          ))}
        </div>
      ) : null}
      <Focusable className="ms-split" {...({ "flow-children": "horizontal" } as any)}>
        <Focusable {...({ "flow-children": "vertical" } as any)}>
          {list.length === 0 ? <span className="ms-hint">{t("styles_empty")}</span> : null}
          {list.map((g) => (
            <Focusable key={g.name} className={g === sel ? "ms-line ms-genre on" : "ms-line ms-genre"} onActivate={() => setPicked(g.name)}>
              <span>{g.name}</span>
              <Stack g={g} max={max} />
              <span>{byHours ? formatHours(g.minutes) : state ? g[state] : gameCount(g)}</span>
            </Focusable>
          ))}
          {data ? <span className="ms-hint">{t("styles_cover", { n: data.tagged, total: data.total })}</span> : null}
        </Focusable>
        <Focusable {...({ "flow-children": "vertical" } as any)}>
          {sel ? (
            <>
              <b>{sel.name}</b>
              <span>{formatHours(sel.minutes)}</span>
              <span>{STATES.map((s) => `${t(`gs_${s}`)}: ${sel[s]}`).join(" · ")}</span>
              {sel.rate !== null ? <span>{t("styles_rate", { n: sel.rate })}</span> : null}
              {(state ? sel.ids[state] : STATES.flatMap((s) => sel.ids[s])).map((id) => {
                const g = byId.get(id);
                return g ? (
                  <Focusable key={id} className="ms-line" onActivate={() => openGameMenu(g)}>
                    <span>{g.name}</span>
                    <span>{formatHours(g.playtime_min)}</span>
                  </Focusable>
                ) : null;
              })}
            </>
          ) : null}
        </Focusable>
      </Focusable>
    </div>
  );
}
