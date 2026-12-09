import { DialogButton, Focusable, ModalRoot, TextField, showModal } from "@decky/ui";
import { useEffect, useRef, useState } from "react";
import { getRecap } from "./api";
import { THEMES } from "./credits";
import type { ThemeId } from "./credits";
import { coverUrls } from "./cover";
import { t, useLang } from "./i18n";
import { goalPct, recapTotals } from "./insightLogic";
import type { Recap } from "./insightLogic";
import { MUSICS, previewMusic, stopPreview } from "./music";
import type { MusicId } from "./music";
import { buildScene, playScene, startRecap } from "./recap";
import type { Scene } from "./recap";
import { useGames, useSettings } from "./store";
import { CSS_ALL } from "./styles";
import { BTN, BTN_ON } from "./theme";
import { steamName } from "./videoJob";
import VideosModal from "./VideosModal";

function Cover({ src, name, hours }: { src: string | undefined; name: string; hours: number }) {
  return (
    <div className="ms-rc-cover">
      {src ? <img src={src} alt="" /> : <span>{name}</span>}
      <small>🕒 {hours < 10 ? hours.toFixed(1).replace(/\.0$/, "") : Math.round(hours)} h</small>
    </div>
  );
}

/** Recap anual em duas colunas: resumo (ou prévia ao vivo do vídeo) à esquerda; ano, nome, tema, música e ações à direita. */
export default function RecapModal({ closeModal }: { closeModal?: () => void }) {
  useLang();
  const games = useGames();
  const settings = useSettings();
  const [year, setYear] = useState(new Date().getFullYear());
  const [data, setData] = useState<Recap | null>(null);
  const [player, setPlayer] = useState("");
  const [theme, setTheme] = useState<ThemeId>("confete");
  const [music, setMusic] = useState<MusicId>("festa");
  const [preview, setPreview] = useState(false);
  const [scene, setScene] = useState<Scene | null>(null);
  const screen = useRef<HTMLCanvasElement>(null);
  const goal = Number(settings.goal_year) || 0;

  useEffect(() => {
    void steamName().then(setPlayer);
    return stopPreview;
  }, []);
  useEffect(() => {
    let alive = true;
    setData(null);
    void getRecap(year).then((d) => alive && setData(d));
    return () => {
      alive = false;
    };
  }, [year]);
  // a cena só é montada com a prévia aberta (e com pequena espera enquanto o nome é digitado)
  useEffect(() => {
    if (!preview || !data) return;
    let alive = true;
    setScene(null);
    const wait = setTimeout(() => void buildScene(data, games, player.trim() || "Você", theme, year, goal).then((s) => alive && setScene(s)), 350);
    return () => {
      alive = false;
      clearTimeout(wait);
    };
  }, [preview, data, theme, player, year, goal, games]);
  useEffect(() => {
    if (!preview || !scene || !screen.current) return;
    return playScene(screen.current, scene);
  }, [preview, scene]);

  const years = data?.years ?? [year];
  const at = Math.max(0, years.indexOf(year));
  const go = (n: number) => setYear(years[Math.min(years.length - 1, Math.max(0, at + n))]);
  const tot = data ? recapTotals(data) : null;
  const hours = data ? Math.round(data.minutes / 60) : 0;
  const pct = tot ? goalPct(tot.finished, goal) : null;
  const byId = new Map(games.map((g) => [g.id, g]));
  const ready = !!data && (tot!.finished > 0 || data.playing.length > 0 || data.minutes > 0);

  const pick = (id: MusicId) => {
    setMusic(id);
    previewMusic(id);
  };
  const make = () => {
    if (!ready) return;
    stopPreview();
    void startRecap(year, games, player.trim() || "Você", theme, music, goal);
    closeModal?.();
  };
  const chip = (on: boolean) => ({ ...(on ? BTN_ON : BTN), fontSize: 12 });

  return (
    <ModalRoot closeModal={closeModal} onCancel={closeModal}>
      <style>{CSS_ALL}</style>
      <div className="ms-glass-scope ms-modal ms-rc">
        <Focusable
          className={`ms-rc-left${preview ? " pv" : ""}`}
          onSecondaryButton={() => setPreview(!preview)}
          onSecondaryActionDescription={t("recap_preview")}
        >
          {preview ? (
            <div className="ms-rc-screen">
              <canvas ref={screen} aria-label={t("recap_preview")} />
              {!scene ? <span className="ms-hint">…</span> : null}
            </div>
          ) : (
            <>
              <div className="ms-rc-year">{t("recap_year_of", { year })}</div>
              <div className="ms-rc-nums">
                <div>
                  <b>🏆 {tot?.platinum ?? "–"}</b>
                  <small>{t("ct_platinum")}</small>
                </div>
                <div>
                  <b>🎮 {tot?.finished ?? "–"}</b>
                  <small>{t("ct_finished")}</small>
                </div>
                <div>
                  <b>⏱ {data ? `${hours} h` : "–"}</b>
                  <small>{t("recap_played")}</small>
                </div>
              </div>
              <div className="ms-rc-sub">{t("recap_top", { year })}</div>
              {data && data.top.length ? (
                <div className="ms-rc-covers">
                  {data.top.map((x) => {
                    const g = byId.get(x.id);
                    return g ? <Cover key={x.id} src={coverUrls(g)[0]} name={g.name} hours={x.min / 60} /> : null;
                  })}
                </div>
              ) : (
                <div className="ms-chart-empty">{data ? t("recap_empty") : "…"}</div>
              )}
              <div className="ms-rc-goal">
                {pct !== null ? t("recap_goal", { n: tot!.finished, goal, pct }) : t("recap_nogoal")}
                <span className="ms-rc-bar">
                  <i style={{ width: `${pct ?? 0}%` }} />
                </span>
              </div>
            </>
          )}
        </Focusable>
        <div className="ms-rc-right">
          <div className="ms-rc-scroll">
            <div className="ms-rc-top">
            <div>
            <div className="ms-modal-label">{t("recap_year")}</div>
            <Focusable className="ms-rc-yr" {...({ "flow-children": "horizontal" } as any)}>
              <DialogButton className="ms-own ms-glow ms-on" style={BTN_ON} onClick={() => setYear(years[(at + 1) % years.length])}>
                📅 {year}
              </DialogButton>
              <DialogButton className="ms-own ms-glow" style={BTN} disabled={at <= 0} aria-label={t("prev_period")} onClick={() => go(-1)}>
                ‹
              </DialogButton>
              <DialogButton className="ms-own ms-glow" style={BTN} disabled={at >= years.length - 1} aria-label={t("next_period")} onClick={() => go(1)}>
                ›
              </DialogButton>
            </Focusable>
            </div>
            <div>
            <div className="ms-modal-label">{t("video_name_label")}</div>
            <TextField value={player} onChange={(e: { target: { value: string } }) => setPlayer(e.target.value)} />
            </div>
            </div>
            <div className="ms-modal-label">{t("video_theme")}</div>
            <Focusable className="ms-rc-chips" {...({ "flow-children": "row" } as any)}>
              {THEMES.map((id) => (
                <DialogButton key={id} className={`ms-own ms-glow ms-chip${theme === id ? " ms-on" : ""}`} style={chip(theme === id)} onClick={() => setTheme(id)}>
                  {t(`th_${id}`)}
                </DialogButton>
              ))}
            </Focusable>
            <div className="ms-modal-label">{t("video_music")}</div>
            <Focusable className="ms-rc-chips" {...({ "flow-children": "row" } as any)}>
              {MUSICS.map((m) => (
                <DialogButton key={m.id} className={`ms-own ms-glow ms-chip${music === m.id ? " ms-on" : ""}`} style={chip(music === m.id)} onClick={() => pick(m.id)}>
                  {m.label}
                </DialogButton>
              ))}
            </Focusable>
          </div>
          <Focusable className="ms-rc-act" {...({ "flow-children": "horizontal" } as any)}>
            <DialogButton className="ms-own ms-glow ms-on ms-rc-main" style={{ ...BTN_ON, opacity: ready ? 1 : 0.5 }} onClick={make}>
              {ready ? `🎬 ${t("recap_create")}` : t("recap_empty")}
            </DialogButton>
            <DialogButton className={`ms-own ms-glow${preview ? " ms-on" : ""}`} style={preview ? BTN_ON : BTN} onClick={() => setPreview(!preview)}>
              ▶ {t("recap_preview")}
            </DialogButton>
            <DialogButton className="ms-own ms-glow" style={BTN} onClick={() => showModal(<VideosModal />)}>
              {t("videos_manage")}
            </DialogButton>
            <DialogButton className="ms-own ms-glow" style={BTN} onClick={() => closeModal?.()}>
              {t("win_close")}
            </DialogButton>
          </Focusable>
        </div>
      </div>
    </ModalRoot>
  );
}
