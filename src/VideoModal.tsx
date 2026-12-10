import { DialogButton, Focusable, ModalRoot, TextField, showModal } from "@decky/ui";
import InlineDropdown from "./dropdown";
import Stepper from "./Stepper";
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
      <div className="ms-rv ms-rcp ms-glass-scope ms-rvx">
        <div className="ms-rv-title ms-rvx-title">
          <b>{game.name}</b>
          <span>{t("video_title")}</span>
        </div>
        <div className="ms-rc-right">
          <div className="ms-modal-label">{t("video_name_label")}</div>
          <TextField value={player} onChange={(e: { target: { value: string } }) => setPlayer(e.target.value)} />
          <div className="ms-modal-label">{t("video_theme")}</div>
          <Stepper options={THEMES.map((id) => ({ data: id, label: t(`th_${id}`) }))} value={theme} onChange={setTheme} />
          <div className="ms-modal-label">{t("video_music")}</div>
          <Focusable className="ms-rc-src" {...({ "flow-children": "horizontal" } as any)}>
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
            <DialogButton className="ms-own ms-glow ms-on ms-rc-main" style={{ ...BTN_ON, opacity: ok ? 1 : 0.5 }} onClick={make}>
              {ok ? `🎬 ${t("video_make")}` : `🔒 ${t("music_need_file")}`}
            </DialogButton>
            <DialogButton className="ms-own ms-glow" style={BTN} onClick={() => showModal(<VideosModal game={game} />)}>
              {t("videos_manage")}
            </DialogButton>
            <DialogButton className="ms-own ms-glow" style={BTN} onClick={() => closeModal?.()}>
              {t("win_close")}
            </DialogButton>
          </Focusable>
        </div>
        <div className="ms-rc-pvbox">
          <canvas ref={screen} aria-label={t("video_preview")} />
        </div>
      </div>
    </ModalRoot>
  );
}
