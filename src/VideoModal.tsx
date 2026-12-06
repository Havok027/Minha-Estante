import { DialogButton, Focusable, ModalRoot } from "@decky/ui";
import { useEffect, useState } from "react";
import { t, useLang } from "./i18n";
import { MUSICS, previewMusic, stopPreview } from "./music";
import type { MusicId } from "./music";
import type { Review } from "./review";
import { saveSetting, useSettings } from "./store";
import { CSS_ALL } from "./styles";
import { BTN, BTN_ON } from "./theme";
import type { Game } from "./types";
import { startVideoJob } from "./videoJob";

interface Props {
  game: Game;
  review: Review;
  closeModal?: () => void;
}

/** Baixar vídeo: escolha a música (cada toque toca uma prévia) e o vídeo é criado em segundo plano. */
export default function VideoModal({ game, review, closeModal }: Props) {
  useLang();
  const settings = useSettings();
  const [music, setMusic] = useState<MusicId>((settings.video_music as MusicId) || "padrao");

  useEffect(() => stopPreview, []);

  const pick = (id: MusicId) => {
    setMusic(id);
    previewMusic(id);
  };

  const make = () => {
    stopPreview();
    void saveSetting("video_music", music);
    void startVideoJob(game, review, music);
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
        <div className="ms-rv-sh">{t("video_music")}</div>
        <Focusable className="ms-opts" {...({ "flow-children": "vertical" } as any)}>
          {MUSICS.map((m) => (
            <DialogButton
              key={m.id}
              className="ms-own"
              style={{ ...(music === m.id ? BTN_ON : BTN), width: "100%", textAlign: "left", justifyContent: "flex-start" }}
              onClick={() => pick(m.id)}
            >
              {music === m.id ? "■ " : "□ "}
              {m.label}
              {music === m.id && m.id !== "mudo" ? ` · ♪ ${t("video_preview")}` : ""}
            </DialogButton>
          ))}
        </Focusable>
        <Focusable className="ms-win-row" style={{ marginTop: 14 }} {...({ "flow-children": "horizontal" } as any)}>
          <DialogButton className="ms-own" style={{ ...BTN_ON, flex: 1 }} onClick={make}>
            {t("video_make")}
          </DialogButton>
          <DialogButton className="ms-own" style={{ ...BTN, flex: 1 }} onClick={() => closeModal?.()}>
            {t("win_close")}
          </DialogButton>
        </Focusable>
      </div>
    </ModalRoot>
  );
}
