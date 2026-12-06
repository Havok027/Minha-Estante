import { ConfirmModal, Focusable, ModalRoot, showModal } from "@decky/ui";
import { useEffect, useState } from "react";
import { deleteVideo, listVideos } from "./api";
import type { VideoFile } from "./api";
import { localeTag, t, useLang } from "./i18n";
import { GButton, Skin } from "./ui";

interface Props {
  closeModal?: () => void;
}

const mb = (n: number): string => (n / 1048576).toFixed(1);

/** Gerenciador dos vídeos de créditos (Vídeos/Minha Estante): miniatura, tamanho e apagar. */
export default function VideosModal({ closeModal }: Props) {
  useLang();
  const [list, setList] = useState<VideoFile[] | null>(null);
  const [error, setError] = useState("");

  const load = () =>
    listVideos()
      .then((l) => setList(l))
      .catch((e) => setError(String((e as any)?.message ?? e)));

  useEffect(() => {
    void load();
  }, []);

  const total = (list ?? []).reduce((a, v) => a + v.size, 0);

  return (
    <ModalRoot closeModal={closeModal} onCancel={closeModal}>
      <Skin>
        <div className="ms-rv-title">
          <b>{t("videos_manage")}</b>
          <span>{list ? t("videos_total", { n: list.length, mb: mb(total) }) : ""}</span>
        </div>
        {error ? <div className="ms-res">{error}</div> : null}
        {list && list.length === 0 ? <div className="ms-res">{t("videos_empty")}</div> : null}
        <div className="ms-vlist">
          {(list ?? []).map((v) => (
            <Focusable key={v.file} className="ms-vrow" {...({ "flow-children": "horizontal" } as any)}>
              <div className="ms-vthumb">{v.thumb ? <img src={v.thumb} alt="" /> : <span>🎬</span>}</div>
              <div className="ms-vinfo">
                <b>{v.name}</b>
                <span>
                  {mb(v.size)} MB · {new Date(v.mtime * 1000).toLocaleDateString(localeTag())} · {v.file.split(".").pop()?.toUpperCase()}
                </span>
              </div>
              <div className="ms-vact">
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
          <GButton on autoFocus={!list || list.length === 0} onClick={() => closeModal?.()}>
            {t("win_close")}
          </GButton>
        </div>
      </Skin>
    </ModalRoot>
  );
}
