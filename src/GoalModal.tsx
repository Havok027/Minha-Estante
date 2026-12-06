import { ModalRoot, PanelSection, PanelSectionRow, TextField } from "@decky/ui";
import { useState } from "react";
import { GButton, Skin } from "./ui";
import { useSettings, saveSetting } from "./store";
import { useT } from "./i18n";

interface Props {
  period: "month" | "year";
  closeModal?: () => void;
}

export default function GoalModal({ period, closeModal }: Props) {
  const t = useT();
  const settings = useSettings();
  const key = period === "month" ? "goal_month" : "goal_year";
  const [value, setValue] = useState(settings[key] ?? "");
  return (
    <ModalRoot closeModal={closeModal} onCancel={closeModal}>
      <Skin>
      <PanelSection title={t("goal_label")}>
        <PanelSectionRow>
          <TextField mustBeNumeric value={value} onChange={(e) => setValue(e.target.value)} />
        </PanelSectionRow>
        <PanelSectionRow>
           <GButton
            onClick={async () => {
              const n = Math.max(0, parseInt(value, 10) || 0);
              await saveSetting(key, String(n));
              closeModal?.();
            }}
          >
            {t("save")}
          </GButton>
        </PanelSectionRow>
      </PanelSection>
      </Skin>
    </ModalRoot>
  );
}
