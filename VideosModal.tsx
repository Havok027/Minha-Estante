import { ConfirmModal, Focusable, ModalRoot, showModal } from "@decky/ui";
import { useEffect, useState } from "react";
import { FaPlay } from "react-icons/fa";
import { deleteVideo, listVideos } from "./api";
import type { VideoFile } from "./api";
import { localeTag, t, useLang } from "./i18n";
import VideoPreview from "./VideoPreview";
import { GButton, Skin } from "./ui";
import type { Game } from "./types";

interface Props {
  /** Se vier, mostra só os vídeos desse jogo. */
  game?: Game;
  closeModal?: () => void;
  /** Chamado ao fechar (o widget da Visão geral recarrega a lista). */
  onClose?: () => void;
}

/** Mesmo nome-base que o backend usa ao salvar (media.safe_name). */
const stemOf = (name: string): string =>
  (name.replace(/[^\p{L}\p{N}_\- ]+/gu, "").trim().replace(/ /g, "_") || "jogo").slice(0, 60);

const mb = (n: number): string => (n / 1048576).toFixed(1);

/** Gerenciador dos vídeos de créditos (Vídeos/Minha Estante): miniatura, tamanho e apagar. */
export default function VideosModal({ game, closeModal, onClose }: Props) {
  useLang();
  const [list, setList] = useState<VideoFile[] | null>(null);
  const [error, setError] = useState("");

  const load = () =>
    listVideos()
      .then((l) => setList(l))
      .catch((e) => setError(String((e as any)?.message ?? e)));

  useEffect(() => {
    void load();
    return () => onClose?.();
  }, []);

  const shown = (list ?? []).filter((v) => !game || v.file.slice(0, v.file.lastIndexOf(".")) === stemOf(game.name));
  const total = shown.reduce((a, v) => a + v.size, 0);

  return (
    <ModalRoot closeModal={closeModal} onCancel={closeModal}>
      <Skin>
        <div className="ms-rv-title">
          <b>{game ? game.name : t("videos_manage")}</b>
          <span>{list ? t("videos_total", { n: shown.length, mb: mb(total) }) : ""}</span>
        </div>
        {error ? <div className="ms-res">{error}</div> : null}
        {list && shown.length === 0 ? <div className="ms-res">{t("videos_empty")}</div> : null}
        <div className="ms-vlist">
          {shown.map((v) => (
            <Focusable key={v.file} className="ms-vrow" {...({ "flow-children": "horizontal" } as any)}>
              <div className="ms-vthumb">{v.thumb ? <img src={v.thumb} alt="" /> : <span>🎬</span>}</div>
              <div className="ms-vinfo">
                <b>{v.name}</b>
                <span>
                  {mb(v.size)} MB · {new Date(v.mtime * 1000).toLocaleDateString(localeTag())} · {v.file.split(".").pop()?.toUpperCase()}
                </span>
              </div>
              <div className="ms-vact">
                <GButton on onClick={() => showModal(<VideoPreview file={v.file} title={v.name} />)}>
                  <FaPlay />
                  <span>{t("video_play")}</span>
                </GButton>
                <GButton
                  onClick={() =>
                    showModal(
                      <ConfirmModal
                        strTitle={t("videos_delete_title")}
                        strDescription={t("videos_delete_desc", { name: v.name })}
                        strOKButtonText={t("videos_delete")}
                        bDestructiveWarning
                        onOK={() => void deleteVideo(v.file).then(load)}
                      />
                    )
                  }
                >
                  {t("videos_delete")}
                </GButton>
              </div>
            </Focusable>
          ))}
        </div>
        <div className="ms-modal-actions">
          <GButton on autoFocus={shown.length === 0} onClick={() => closeModal?.()}>
            {t("win_close")}
          </GButton>
        </div>
      </Skin>
    </ModalRoot>
  );
}
