import { DialogButton, Focusable, Navigation, TextField, showModal } from "@decky/ui";
import { useEffect, useRef, useState } from "react";
import { getRecap } from "./api";
import { THEMES } from "./credits";
import type { ThemeId } from "./credits";
import { coverUrls } from "./cover";
import { t, useLang } from "./i18n";
import InlineDropdown from "./dropdown";
import { goalPct, recapTotals } from "./insightLogic";
import type { Recap } from "./insightLogic";
import { TRACKS, canMake, effectiveMusic, initialSrc, previewMusic, stopPreview } from "./music";
import { chooseMusicFile, getMusicFile, listMusicFiles, pickMusicPath } from "./customMusic";
import type { FoundMusic, MusicFile } from "./customMusic";
import { toaster } from "@decky/api";
import type { MusicId, MusicSrc } from "./music";
import { buildScene, playScene, startRecap } from "./recap";
import type { Scene } from "./recap";
import { saveSetting, useGames, useSettings } from "./store";
import { CSS_ALL } from "./styles";
import PreviewModal from "./RecapPreview";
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

/** Linha seletora compacta: ‹ opção ativa (posição/total) ›. */
function Stepper<T>({ options, value, onChange }: { options: { data: T; label: string }[]; value: T; onChange: (v: T) => void }) {
  const at = options.findIndex((o) => o.data === value);
  const step = (n: number) => onChange(options[(at + n + options.length) % options.length].data);
  const btn = (n: number, text: string, label?: string) => (
    <DialogButton className="ms-own ms-glow" style={BTN} aria-label={label} onClick={() => step(n)}>
      {text}
    </DialogButton>
  );
  return (
    <Focusable className="ms-rc-step" {...({ "flow-children": "horizontal" } as any)}>
      {btn(-1, "‹", t("prev_period"))}
      {btn(1, `${options[at]?.label} · ${at + 1}/${options.length}`)}
      {btn(1, "›", t("next_period"))}
    </Focusable>
  );
}

/** Prévia ao vivo (sem som) ao lado dos temas: refaz a cena quando ano, nome ou tema mudam. */
function LivePreview({ build, deps }: { build: () => Promise<Scene>; deps: unknown[] }) {
  const screen = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    let alive = true;
    let stop: (() => void) | undefined;
    const timer = setTimeout(() => {
      void build()
        .then((s) => {
          if (alive && screen.current) stop = playScene(screen.current, s);
        })
        .catch((e) => console.warn("[Minha Estante] prévia", e));
    }, 400);
    return () => {
      alive = false;
      clearTimeout(timer);
      stop?.();
    };
  }, deps);
  return (
    <div className="ms-rc-pvbox">
      <canvas ref={screen} aria-label={t("recap_preview")} />
    </div>
  );
}

/** Recap anual em tela cheia (mesmo padrão das outras telas): resumo, prévia ao vivo do vídeo e configurações. */
export default function RecapPage() {
  useLang();
  const games = useGames();
  const settings = useSettings();
  const [year, setYear] = useState(new Date().getFullYear());
  const [data, setData] = useState<Recap | null>(null);
  const [player, setPlayer] = useState("");
  const [theme, setTheme] = useState<ThemeId>("confete");
  const [track, setTrack] = useState<MusicId>("festa");
  const [src, setSrc] = useState<MusicSrc>(initialSrc(settings.video_music_src, undefined));
  const [progress, setProgress] = useState<number | null>(null);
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
  const years = data?.years ?? [year];
  const tot = data ? recapTotals(data) : null;
  const hours = data ? Math.round(data.minutes / 60) : 0;
  const pct = tot ? goalPct(tot.finished, goal) : null;
  const byId = new Map(games.map((g) => [g.id, g]));
  const ready = !!data && (tot!.finished > 0 || data.playing.length > 0 || (data.live?.length ?? 0) > 0 || data.minutes > 0);

  const name = player.trim() || "Você";
  const [musicFile, setMusicFile] = useState<MusicFile | null>(null);
  useEffect(() => {
    void getMusicFile().then(setMusicFile);
  }, []);
  const [found, setFound] = useState<FoundMusic[] | null>(null);
  useEffect(() => {
    if (src === "mp3" && found === null) void listMusicFiles().then(setFound);
  }, [src, found]);
  const music = effectiveMusic(src, track);
  const musicOk = canMake(src, !!musicFile);
  const switchSrc = (next: MusicSrc) => {
    if (next === src) return;
    stopPreview();
    setSrc(next);
  };
  const pickTrack = (id: MusicId) => {
    setTrack(id);
    previewMusic(id);
  };
  const applyFile = (job: Promise<MusicFile>) => {
    stopPreview();
    job
      .then((file) => {
        setMusicFile(file);
        previewMusic("arquivo");
      })
      .catch((e) => {
        console.warn("[Minha Estante] música própria", e);
        toaster.toast({ title: t("video_music"), body: t("music_file_err") });
      });
  };
  const preview = () => {
    if (!data) return;
    stopPreview();
    showModal(<PreviewModal build={() => buildScene(data, games, name, theme, year, goal)} music={music} />);
  };
  const make = () => {
    if (!ready || progress !== null) return;
    if (!musicOk) {
      toaster.toast({ title: t("music_need_file"), body: t("music_need_file_body") });
      return;
    }
    void saveSetting("video_music_src", src);
    stopPreview();
    setProgress(0);
    void startRecap(year, games, name, theme, music, goal, (p) => setProgress(Math.round(p * 100))).finally(() => setProgress(null));
  };

  return (
    <Focusable className="ms-full ms-glass-scope ms-rcp" onSecondaryButton={preview} onSecondaryActionDescription={t("recap_preview")}>
      <style>{CSS_ALL}</style>
      <div className="ms-rcp-head">
        <span className="ms-rcp-ico">🏅</span>
        <div>
          <b>
            {t("recap_btn")} · {year}
          </b>
          <small>{data ? t("recap_numbers", { p: tot!.platinum, f: tot!.finished, h: hours }) : "…"}</small>
        </div>
      </div>
      <div className="ms-rcp-body">
        <div className="ms-rc-left">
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
          {data?.hours && (
            <div className="ms-rc-sub">
              {t("recap_split", { p: Math.round(data.hours.platinum / 60), f: Math.round(data.hours.finished / 60) })}
            </div>
          )}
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
        </div>
        <div className="ms-rc-right">
          <div className="ms-modal-label">{t("recap_year")}</div>
          <InlineDropdown options={years.map((y) => ({ data: y, label: String(y) }))} selected={year} onChange={setYear} />
          <div className="ms-modal-label">{t("video_name_label")}</div>
          <TextField value={player} onChange={(e: { target: { value: string } }) => setPlayer(e.target.value)} />
          <div className="ms-modal-label">{t("video_theme")}</div>
          <Stepper options={THEMES.map((id) => ({ data: id, label: t(`th_${id}`) }))} value={theme} onChange={setTheme} />
          <div className="ms-modal-label">{t("video_music")}</div>
          <Focusable className="ms-rc-act" {...({ "flow-children": "horizontal" } as any)}>
            {(["plugin", "mp3"] as MusicSrc[]).map((k) => (
              <DialogButton key={k} className="ms-own ms-glow" style={src === k ? BTN_ON : BTN} onClick={() => switchSrc(k)}>
                {t(k === "plugin" ? "music_src_plugin" : "music_src_mp3")}
              </DialogButton>
            ))}
          </Focusable>
          {src === "plugin" ? (
            <Stepper options={TRACKS.map((m) => ({ data: m.id, label: m.label }))} value={track} onChange={pickTrack} />
          ) : (
            <>
              {found && found.length > 0 && (
                <InlineDropdown
                  options={[{ data: "", label: t("music_files_pick") }, ...found.map((f) => ({ data: f.path, label: `🎵 ${f.name}` }))]}
                  selected={found.find((f) => f.name === musicFile?.name)?.path ?? ""}
                  onChange={(p: string) => p && applyFile(pickMusicPath(p))}
                />
              )}
              {found && !found.length && <div className="ms-chart-empty">{t("music_files_empty")}</div>}
              {musicFile && <div className="ms-rc-sub">{t("music_current", { name: musicFile.name })}</div>}
              <DialogButton className="ms-own ms-glow" style={BTN} onClick={() => applyFile(chooseMusicFile())}>
                {t("music_browse")}
              </DialogButton>
            </>
          )}
          <Focusable className="ms-rc-act" {...({ "flow-children": "horizontal" } as any)}>
            <DialogButton className="ms-own ms-glow ms-on ms-rc-main" style={{ ...BTN_ON, opacity: ready && musicOk ? 1 : 0.5 }} onClick={make}>
              {progress !== null
                ? t("recap_making", { pct: progress })
                : !ready
                  ? t("recap_empty")
                  : musicOk
                    ? `🎬 ${t("recap_create")}`
                    : `🔒 ${t("music_need_file")}`}
            </DialogButton>
            <DialogButton className="ms-own ms-glow" style={BTN} onClick={() => showModal(<VideosModal />)}>
              {t("videos_manage")}
            </DialogButton>
            <DialogButton className="ms-own ms-glow" style={BTN} onClick={() => Navigation.NavigateBack()}>
              {t("win_close")}
            </DialogButton>
          </Focusable>
        </div>
        {data && <LivePreview build={() => buildScene(data, games, name, theme, year, goal)} deps={[data, games, name, theme, year, goal]} />}
      </div>
    </Focusable>
  );
}
