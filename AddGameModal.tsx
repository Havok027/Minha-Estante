import { toaster } from "@decky/api";
import { DialogButton, Focusable, ModalRoot, TextField } from "@decky/ui";
import { useState } from "react";
import InlineDropdown from "./dropdown";
import { useT } from "./i18n";
import { createManual } from "./store";
import { STATUS_COLORS, statusBtn, statusFg } from "./theme";
import { GButton, Skin } from "./ui";
import { PLATFORMS } from "./types";
import type { Platform, Status } from "./types";

interface Props {
  closeModal?: () => void;
}

const START: Status[] = ["playing", "finished", "platinum", "live"];

/** Adicionar jogo à mão (emuladores e jogos que não vêm da Steam): estado inicial Jogando, Zerado ou Platinado. */
export default function AddGameModal({ closeModal }: Props) {
  const t = useT();
  const [name, setName] = useState("");
  const [platform, setPlatform] = useState<Platform>("emulator");
  const [status, setStatus] = useState<Status>("playing");
  const [busy, setBusy] = useState(false);
  const options = PLATFORMS.filter((p) => p.id !== "steam").map((p) => ({
    data: p.id,
    label: t(`plat_${p.id}`),
  }));

  const add = async () => {
    if (!name.trim() || busy) return;
    setBusy(true);
    try {
      await createManual(name.trim(), platform, status);
      toaster.toast({ title: t("added_ok"), body: `${name.trim()} · ${t(`st_${status}`)}` });
      closeModal?.();
    } catch (e) {
      console.warn("[Minha Estante] adicionar jogo", e);
      toaster.toast({ title: t("add_error"), body: String((e as any)?.message ?? e) });
      setBusy(false);
    }
  };

  return (
    <ModalRoot closeModal={closeModal} onCancel={closeModal}>
      <Skin>
        <div className="ms-rv-title">
          <b>{t("add_game")}</b>
        </div>
        <div className="ms-modal-label">{t("game_name")}</div>
        <TextField value={name} onChange={(e: { target: { value: string } }) => setName(e.target.value)} />
        <InlineDropdown label={t("platform")} options={options} selected={platform} onChange={setPlatform} />
        <div className="ms-modal-label">{t("add_status")}</div>
        <Focusable className="ms-btnrow" {...({ "flow-children": "horizontal" } as any)}>
          {START.map((s) => (
            <DialogButton
              key={s}
              className="ms-own"
              style={statusBtn(STATUS_COLORS[s], status === s, statusFg(s))}
              onClick={() => setStatus(s)}
            >
              {status === s ? "■ " : "□ "}
              {t(`st_${s}`)}
            </DialogButton>
          ))}
        </Focusable>
        <div className="ms-modal-actions">
          <GButton on disabled={!name.trim() || busy} onClick={() => void add()}>
            {t("add")}
          </GButton>
          <GButton onClick={() => closeModal?.()}>{t("select_cancel")}</GButton>
        </div>
      </Skin>
    </ModalRoot>
  );
}
