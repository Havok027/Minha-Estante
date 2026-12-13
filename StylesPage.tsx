import { DialogButton, Focusable } from "@decky/ui";
import { useRef, useState } from "react";
import { detailState } from "./detailNav";
import { openGameMenu } from "./GameMenu";
import { t, useLang } from "./i18n";
import { STATES, advice, genreCount, highlights, risk, sortGenres } from "./insightLogic";
import type { Genre, GenreState } from "./insightLogic";
import { formatHours } from "./logic";
import PeriodBar from "./PeriodBar";
import { useGames } from "./store";
import { CSS_ALL } from "./styles";
import { STATE_COLORS, useGenres } from "./StylesWidget";
import { applyStylesKey, useStylesKeys } from "./stylesKeys";
import { BTN, BTN_ON, STATUS_COLORS } from "./theme";

const DOTS = ["#38bdf8", "#6b8cff", "#f59e0b", "#a855f7", "#22c55e", "#3b82f6", "#ef4444", "#f472b6", "#14b8a6", "#eab308"];
const nGames = (n: number) => t(n === 1 ? "n_game_one" : "n_game_many", { n });

/** Estilos em tela cheia: onde você zera, quer zerar, joga e desiste, para decidir o que comprar. */
export default function StylesPage() {
  useLang();
  const games = useGames();
  const [view, setView] = useState(detailState());
  const [state, setState] = useState<GenreState | null>(null);
  const [byHours, setByHours] = useState(false);
  const [picked, setPicked] = useState<string | null>(null);
  const root = useRef<HTMLDivElement>(null);
  useStylesKeys(root, (key) => setView((v) => applyStylesKey(v, key))); // L1/R1 período, L2/R2 mês
  const data = useGenres(view.period, view.offset);
  const list = sortGenres(data?.items ?? [], state, byHours);
  const sel: Genre | undefined = list.find((g) => g.name === picked) ?? list[0];
  const val = (g: Genre) => (byHours ? g.minutes : genreCount(g, state));
  const max = Math.max(1, ...list.map(val));
  const byId = new Map(games.map((g) => [g.id, g]));
  const hl = highlights(data?.items ?? []);
  const period = t(`period_${view.period}`);
  const rk = sel ? risk(sel) : null;
  const adv = sel ? advice(sel) : null;
  const ids = sel ? (state ? sel.ids[state] : STATES.flatMap((s) => sel.ids[s])) : [];
  const minsOf = (id: number) => data?.mins?.[id] ?? 0;
  const top = ids
    .map((id) => byId.get(id))
    .filter((g): g is NonNullable<typeof g> => !!g)
    .sort((a, b) => minsOf(b.id) - minsOf(a.id) || b.playtime_min - a.playtime_min);

  const cards: { key: string; icon: string; label: string; g: Genre | null; sub: string }[] = [
    { key: "played", icon: "🏆", label: t("hl_played"), g: hl.played, sub: hl.played ? `${formatHours(hl.played.minutes)} · ${nGames(genreCount(hl.played))}` : "" },
    { key: "done", icon: "⭐", label: t("hl_done"), g: hl.completion, sub: hl.completion ? t("hl_done_sub", { n: hl.completion.rate ?? 0, h: formatHours(hl.completion.minutes) }) : "" },
    { key: "drop", icon: "⚠️", label: t("hl_drop"), g: hl.dropped, sub: hl.dropped ? t("hl_drop_sub", { n: hl.dropped.dropped, h: formatHours(hl.dropped.minutes) }) : "" },
  ];

  return (
    <div ref={root} style={{ display: "contents" }}>
    <Focusable
      className="ms-full ms-glass-scope ms-sty"
      onSecondaryButton={() => setByHours(!byHours)}
      onSecondaryActionDescription={t(byHours ? "by_games" : "by_hours")}
    >
      <style>{CSS_ALL}</style>
      <div className="ms-row">
        <b className="ms-sty-title">{t("styles_title")}</b>
        <PeriodBar period={view.period} offset={view.offset} onChange={(p, o) => setView({ period: p, offset: o })} />
      </div>
      <Focusable className="ms-row" {...({ "flow-children": "horizontal" } as any)}>
        {[null, ...STATES].map((s) => (
          <DialogButton key={s ?? "all"} className="ms-own ms-glow" style={s === state ? BTN_ON : BTN} onClick={() => setState(s)}>
            {t(s ? `gs_${s}` : "period_all")}
          </DialogButton>
        ))}
        <DialogButton className="ms-own ms-glow" style={BTN} onClick={() => setByHours(!byHours)}>
          % {t(byHours ? "by_hours" : "by_games")}
        </DialogButton>
      </Focusable>
      <div className="ms-top3">
        {cards.map((c) => (
          <div key={c.key} className={`ms-hl ${c.key}`}>
            <small>
              {c.icon} {c.label}
            </small>
            <b>{c.g?.name ?? "–"}</b>
            <span>{c.sub || t("empty_in", { p: period })}</span>
          </div>
        ))}
      </div>
      <Focusable className="ms-split ms-sty-split" {...({ "flow-children": "horizontal" } as any)}>
        <Focusable className="ms-panel" {...({ "flow-children": "vertical" } as any)}>
          <div className="ms-chartp-title">{t("styles_list")}</div>
          {list.length === 0 ? <span className="ms-hint">{t("empty_in", { p: period })}</span> : null}
          {list.map((g, i) => (
            <Focusable
              key={g.name}
              className={g === sel ? "ms-line ms-sg on" : "ms-line ms-sg"}
              onActivate={() => setPicked(g.name)}
              {...({ onGamepadFocus: () => setPicked(g.name) } as any)}
            >
              <span>
                <i className="ms-dot" style={{ background: DOTS[i % DOTS.length] }} />
                {g.name}
              </span>
              <span className="ms-sg-bar">
                <i style={{ width: `${Math.max(3, (val(g) / max) * 100)}%`, background: DOTS[i % DOTS.length] }} />
              </span>
              <span>{`${formatHours(g.minutes)} · ${nGames(genreCount(g, state))}`}</span>
            </Focusable>
          ))}
          {data ? <span className="ms-hint">{t("styles_cover", { n: data.tagged, total: data.total })}</span> : null}
          {view.period !== "all" ? <span className="ms-hint">{t("styles_note")}</span> : null}
        </Focusable>
        <Focusable className="ms-panel ms-sty-det" {...({ "flow-children": "vertical" } as any)}>
          {sel && rk ? (
            <>
              <div className="ms-chartp-title">{t("styles_detail", { name: sel.name })}</div>
              <b className="ms-sty-name">{sel.name}</b>
              <span className="ms-sty-total">{t("styles_total", { h: formatHours(sel.minutes), n: nGames(genreCount(sel)) })}</span>
              <div className="ms-chips">
                {STATES.map((s) => (
                  <span key={s} className="ms-pill" style={{ borderColor: STATE_COLORS[s], color: STATE_COLORS[s] }}>
                    {t(`gs_${s}`)}: {sel[s]}
                  </span>
                ))}
              </div>
              <span>
                {sel.rate !== null ? t("styles_rate2", { n: sel.rate, f: sel.finished, c: sel.finished + sel.dropped }) : t("styles_norate")}
              </span>
              <span className={`ms-pill ms-risk ${rk.level}`}>
                {rk.drop !== null ? t("risk_line", { lvl: t(`risk_${rk.level}`), n: rk.drop }) : t("risk_none")}
              </span>
              <span className={`ms-adv ${adv}`}>🛒 {t(`adv_${adv}`)}</span>
              <span className="ms-hint">{t("styles_interest", { q: sel.queue, p: sel.playing })}</span>
              <div className="ms-chartp-title">{t("styles_top", { name: sel.name })}</div>
              {top.map((g) => (
                <Focusable key={g.id} className="ms-line ms-sg-game" onActivate={() => openGameMenu(g)} onClick={() => openGameMenu(g)}>
                  <span>{g.name}</span>
                  <span>{formatHours(minsOf(g.id))}</span>
                  <span style={{ color: g.status ? STATUS_COLORS[g.status] : undefined }}>{g.status ? t(`st_${g.status}`) : "–"}</span>
                </Focusable>
              ))}
            </>
          ) : (
            <span className="ms-hint">{t("empty_in", { p: period })}</span>
          )}
        </Focusable>
      </Focusable>
    </Focusable>
    </div>
  );
}
