import { DialogButton, Focusable, ModalRoot, TextField, showModal } from "@decky/ui";
import { useEffect, useRef, useState } from "react";
import { t, useLang } from "./i18n";
import { TRACKS, canMake, effectiveMusic, initialSrc, isTrack, previewMusic, stopPreview } from "./music";
import type { MusicId, MusicSrc } from "./music";
import type { Review } from "./review";
import { saveSetting, useSettings } from "./store";
import { CSS_ALL } from "./styles";
import { BTN, BTN_ON } from "./theme";
import type { Game } from "./types";
import { THEMES, previewTheme } from "./credits";
import type { ThemeId } from "./credits";
import VideosModal from "./VideosModal";
import { startVideoJob, steamName } from "./videoJob";
import { chooseMusicFile, getMusicFile, listMusicFiles, pickMusicPath } from "./customMusic";
import type { FoundMusic, MusicFile } from "./customMusic";
import { toaster } from "@decky/api";

interface Props {
  game: Game;
  review: Review;
  closeModal?: () => void;
}

/** Baixar vídeo: escolha a música (cada toque toca uma prévia) e o vídeo é criado em segundo plano. */
export default function VideoModal({ game, review, closeModal }: Props) {
  useLang();
  const settings = useSettings();
  const [src, setSrc] = useState<MusicSrc>(initialSrc(settings.video_music_src, settings.video_music));
  const [track, setTrack] = useState<MusicId>(isTrack(settings.video_music) ? settings.video_music : "padrao");

  const [theme, setTheme] = useState<ThemeId>(THEMES.includes(settings.video_theme as ThemeId) ? (settings.video_theme as ThemeId) : "classico");
  const [player, setPlayer] = useState(settings.video_name ?? "");
  useEffect(() => stopPreview, []);
  const screen = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    if (!screen.current) return;
    return previewTheme(screen.current, {
      theme,
      title: game.name,
      subtitle: t(`th_${theme}`).toUpperCase(),
      coverUrl: null,
      blocks: [{ label: t("video_name_label"), value: player.trim() || "Você" }],
    });
  }, [theme, player, game.name]);
  useEffect(() => {
    // sem nome salvo: usa o nome do perfil Steam
    if (!settings.video_name) void steamName().then((n) => setPlayer((p) => p || n));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const [musicFile, setMusicFile] = useState<MusicFile | null>(null);
  useEffect(() => {
    void getMusicFile().then(setMusicFile);
  }, []);
  const [found, setFound] = useState<FoundMusic[] | null>(null);
  useEffect(() => {
    if (src === "mp3" && found === null) void listMusicFiles().then(setFound);
  }, [src, found]);
  const music = effectiveMusic(src, track);
  const ok = canMake(src, !!musicFile);

  /** Troca a fonte: a outra fica escondida e não entra no vídeo. */
  const switchSrc = (next: MusicSrc) => {
    if (next === src) return;
    stopPreview();
    setSrc(next);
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
  const pickTrack = (id: MusicId) => {
    setTrack(id);
    previewMusic(id);
  };

  const make = () => {
    if (!ok) {
      toaster.toast({ title: t("music_need_file"), body: t("music_need_file_body") });
      return;
    }
    stopPreview();
    void saveSetting("video_music", track);
    void saveSetting("video_music_src", src);
    if (player.trim()) void saveSetting("video_name", player.trim());
    void saveSetting("video_theme", theme);
    void startVideoJob(game, review, music, player.trim() || "Você", theme);
    closeModal?.();
  };

  return (
    <ModalRoot closeModal={closeModal} onCancel={closeModal}>
      <style>{CSS_ALL}</style>
      <div className="ms-rv ms-glass-scope">
        <div className="ms-rv-title">
          <b>{game.name}</b>
          <span>{t("video_title")}</span>
        </div>
        <div className="ms-rv-sh">{t("video_name_label")}</div>
        <TextField value={player} onChange={(e: { target: { value: string } }) => setPlayer(e.target.value)} />
        <div className="ms-rv-sh">{t("video_theme")}</div>
        <div className="ms-vp">
        <Focusable className="ms-btnrow g2" {...({ "flow-children": "grid" } as any)}>
          {THEMES.map((id) => (
            <DialogButton key={id} className="ms-own" style={theme === id ? BTN_ON : BTN} onClick={() => setTheme(id)}>
              {t(`th_${id}`)}
            </DialogButton>
          ))}
        </Focusable>
        <canvas ref={screen} aria-label={t("video_preview")} />
        </div>
        <div className="ms-rv-sh">{t("video_music")}</div>
        <Focusable className="ms-btnrow g2" {...({ "flow-children": "horizontal" } as any)}>
          {(["plugin", "mp3"] as MusicSrc[]).map((k) => (
            <DialogButton key={k} className="ms-own" style={src === k ? BTN_ON : BTN} onClick={() => switchSrc(k)}>
              {t(k === "plugin" ? "music_src_plugin" : "music_src_mp3")}
            </DialogButton>
          ))}
        </Focusable>
        {src === "plugin" ? (
          <Focusable className="ms-opts" {...({ "flow-children": "vertical" } as any)}>
            {TRACKS.map((m) => (
              <DialogButton
                key={m.id}
                className="ms-own"
                style={{ ...(track === m.id ? BTN_ON : BTN), width: "100%", textAlign: "left", justifyContent: "flex-start" }}
                onClick={() => pickTrack(m.id)}
              >
                {track === m.id ? "■ " : "□ "}
                {m.label}
                {track === m.id && m.id !== "mudo" ? ` · ♪ ${t("video_preview")}` : ""}
              </DialogButton>
            ))}
          </Focusable>
        ) : (
          <Focusable className="ms-opts" {...({ "flow-children": "vertical" } as any)}>
            <div className="ms-rv-sh">{musicFile ? t("music_current", { name: musicFile.name }) : t("music_files")}</div>
            {found && !found.length && <div className="ms-chart-empty">{t("music_files_empty")}</div>}
            {(found ?? []).map((f) => (
              <DialogButton
                key={f.path}
                className="ms-own"
                style={{ ...(musicFile?.name === f.name ? BTN_ON : BTN), width: "100%", textAlign: "left", justifyContent: "flex-start" }}
                onClick={() => applyFile(pickMusicPath(f.path))}
              >
                {musicFile?.name === f.name ? "■ " : "□ "}🎵 {f.name} <small style={{ opacity: 0.6, marginLeft: 6 }}>{f.folder}</small>
              </DialogButton>
            ))}
            <DialogButton className="ms-own" style={{ ...BTN, width: "100%" }} onClick={() => applyFile(chooseMusicFile())}>
              {t("music_browse")}
            </DialogButton>
          </Focusable>
        )}
        <Focusable className="ms-win-row" style={{ marginTop: 14 }} {...({ "flow-children": "horizontal" } as any)}>
          <DialogButton className="ms-own" style={{ ...BTN_ON, flex: 1, opacity: ok ? 1 : 0.5 }} onClick={make}>
            {ok ? t("video_make") : `🔒 ${t("music_need_file")}`}
          </DialogButton>
          <DialogButton className="ms-own" style={{ ...BTN, flex: 1 }} onClick={() => showModal(<VideosModal game={game} />)}>
            {t("videos_manage")}
          </DialogButton>
          <DialogButton className="ms-own" style={{ ...BTN, flex: 1 }} onClick={() => closeModal?.()}>
            {t("win_close")}
          </DialogButton>
        </Focusable>
      </div>
    </ModalRoot>
  );
}
