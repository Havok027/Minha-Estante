import { ModalRoot } from "@decky/ui";
import { t, useLang } from "./i18n";
import { GButton, Skin } from "./ui";

interface Props {
  title: string;
  lines: string[];
  closeModal?: () => void;
}

/** Janela de ajuda simples: título, parágrafos e Fechar (B também fecha). */
export default function HelpModal({ title, lines, closeModal }: Props) {
  useLang();
  return (
    <ModalRoot closeModal={closeModal} onCancel={closeModal}>
      <Skin>
        <div className="ms-rv-title" style={{ marginBottom: 10 }}>
          <b>{title}</b>
        </div>
        <div className="ms-helptext">
          {lines.map((l, i) =>
            l.startsWith("## ") ? (
              <p key={i} style={{ marginTop: i ? 14 : 0, marginBottom: 4, opacity: 1, fontSize: 15 }}>
                <b>{l.slice(3)}</b>
              </p>
            ) : (
              <p key={i}>{l}</p>
            )
          )}
        </div>
        <div className="ms-modal-actions">
          <GButton on autoFocus onClick={() => closeModal?.()}>
            {t("win_close")}
          </GButton>
        </div>
      </Skin>
    </ModalRoot>
  );
}
