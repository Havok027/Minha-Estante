import { ModalRoot } from "@decky/ui";
import { useEffect, useRef } from "react";
import { t } from "./i18n";
import { previewMusic, stopPreview } from "./music";
import type { MusicId } from "./music";
import { playScene } from "./recap";
import type { Scene } from "./recap";
import { CSS_ALL } from "./styles";

/** Prévia em tela do MP4: mesma cena do vídeo, com a música escolhida. */
export default function PreviewModal({ build, music, closeModal }: { build: () => Promise<Scene>; music: MusicId; closeModal?: () => void }) {
  const screen = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    let alive = true;
    let stop: (() => void) | undefined;
    void build().then((s) => {
      if (!alive || !screen.current) return;
      stop = playScene(screen.current, s);
      previewMusic(music, 30);
    });
    return () => {
      alive = false;
      stop?.();
      stopPreview();
    };
  }, []);
  return (
    <ModalRoot closeModal={closeModal}>
      <style>{CSS_ALL}</style>
      <div className="ms-rc-pv">
        <canvas ref={screen} aria-label={t("recap_preview")} />
      </div>
    </ModalRoot>
  );
}

