import {
  ButtonItem, DropdownItem, ModalRoot, PanelSection, PanelSectionRow, TextField,
} from "@decky/ui";
import { useState } from "react";
import { useT } from "./i18n";
import { createManual } from "./store";
import { PLATFORMS } from "./types";
import type { Platform } from "./types";

interface Props {
  closeModal?: () => void;
}

export default function AddGameModal({ closeModal }: Props) {
  const t = useT();
  const [name, setName] = useState("");
  const [platform, setPlatform] = useState<Platform>("switch");
  const options = PLATFORMS.filter((p) => p.id !== "steam").map((p) => ({
    data: p.id,
    label: t(`plat_${p.id}`),
  }));
  return (
    <ModalRoot closeModal={closeModal} onCancel={closeModal}>
      <PanelSection title={t("add_game")}>
        <PanelSectionRow>
          <TextField
            label={t("game_name")}
            value={name}
            onChange={(e) => setName(e.target.value)}
          />
        </PanelSectionRow>
        <PanelSectionRow>
          <DropdownItem
            label={t("platform")}
            rgOptions={options}
            selectedOption={platform}
            onChange={(o) => setPlatform(o.data as Platform)}
          />
        </PanelSectionRow>
        <PanelSectionRow>
          <ButtonItem
            layout="below"
            disabled={!name.trim()}
            onClick={async () => {
              await createManual(name.trim(), platform);
              closeModal?.();
            }}
          >
            {t("add")}
          </ButtonItem>
        </PanelSectionRow>
      </PanelSection>
    </ModalRoot>
  );
}
