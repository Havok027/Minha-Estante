import { ModalRoot } from "@decky/ui";
import { useEffect, useRef, useState } from "react";
import { readVideoChunk } from "./api";
import { t, useLang } from "./i18n";
import { GButton, Skin } from "./ui";

interface Props {
  file: string;
  title: string;
  closeModal?: () => void;
}

const MAX_PREVIEW = 80 * 1024 * 1024;

/** Preview do vídeo dentro do plugin: lê o arquivo em pedaços e toca por um Blob local. */
export default function VideoPreview({ file, title, closeModal }: Props) {
  useLang();
  const vid = useRef<HTMLVideoElement>(null);
  const [url, setUrl] = useState("");
  const [pct, setPct] = useState(0);
  const [err, setErr] = useState("");
  const [playing, setPlaying] = useState(false);

  useEffect(() => {
    let dead = false;
    let made = "";
    (async () => {
      try {
        const parts: Uint8Array[] = [];
        let off = 0;
        let size = 1;
        while (off < size && !dead) {
          const r = await readVideoChunk(file, off);
          size = r.size;
          if (size > MAX_PREVIEW) {
            setErr(t("video_too_big"));
            return;
          }
          const bin = atob(r.data);
          const arr = new Uint8Array(bin.length);
          for (let i = 0; i < bin.length; i++) arr[i] = bin.charCodeAt(i);
          if (!arr.length) break;
          parts.push(arr);
          off += arr.length;
          setPct(Math.min(100, Math.round((off / size) * 100)));
        }
        if (dead) return;
        const type = file.toLowerCase().endsWith(".mp4") ? "video/mp4" : "video/webm";
        made = URL.createObjectURL(new Blob(parts as BlobPart[], { type }));
        setUrl(made);
      } catch (e) {
        setErr(String((e as any)?.message ?? e));
      }
    })();
    return () => {
      dead = true;
      if (made) URL.revokeObjectURL(made);
    };
  }, [file]);

  const toggle = () => {
    const v = vid.current;
    if (!v) return;
    if (v.paused) void v.play();
    else v.pause();
  };

  return (
    <ModalRoot closeModal={closeModal} onCancel={closeModal}>
      <Skin>
        <div className="ms-rv-title">
          <b>{title}</b>
        </div>
        {err ? <div className="ms-res">{err}</div> : null}
        {!url && !err ? <div className="ms-res">{t("video_loading", { p: pct })}</div> : null}
        {url ? (
          <div className="ms-pv">
            <video
              ref={vid}
              src={url}
              autoPlay
              loop
              playsInline
              onPlay={() => setPlaying(true)}
              onPause={() => setPlaying(false)}
            />
          </div>
        ) : null}
        <div className="ms-modal-actions">
          {url ? (
            <GButton on autoFocus onClick={toggle}>
              {playing ? t("video_pause") : t("video_play")}
            </GButton>
          ) : null}
          <GButton autoFocus={!url} onClick={() => closeModal?.()}>
            {t("win_close")}
          </GButton>
        </div>
      </Skin>
    </ModalRoot>
  );
}
