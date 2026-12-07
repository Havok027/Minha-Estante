import { Focusable, ModalRoot } from "@decky/ui";
import { useState } from "react";
import { FaMinus, FaPlus } from "react-icons/fa";
import { GButton, Skin } from "./ui";
import { useSettings, saveSetting } from "./store";
import { useT } from "./i18n";

interface Props {
  period: "month" | "year";
  closeModal?: () => void;
}

const MAX = 999;

/** Editar meta: botões − e + e um Confirmar que salva e fecha. */
export default function GoalModal({ period, closeModal }: Props) {
  const t = useT();
  const settings = useSettings();
  const key = period === "month" ? "goal_month" : "goal_year";
  const [value, setValue] = useState(() => Math.min(MAX, Math.max(0, parseInt(settings[key] ?? "0", 10) || 0)));
  return (
    <ModalRoot closeModal={closeModal} onCancel={closeModal}>
      <Skin>
        <div className="ms-modal-label">{t("goal_label")}</div>
        <Focusable className="ms-stepper" {...({ "flow-children": "horizontal" } as any)}>
          <GButton label="-" onClick={() => setValue((v) => Math.max(0, v - 1))} disabled={value <= 0}>
            <FaMinus />
          </GButton>
          <div className="ms-stepper-val">
            {value}
            <small>{t("games_word")}</small>
          </div>
          <GButton label="+" onClick={() => setValue((v) => Math.min(MAX, v + 1))} disabled={value >= MAX}>
            <FaPlus />
          </GButton>
        </Focusable>
        <GButton
          on
          onClick={async () => {
            await saveSetting(key, String(value));
            closeModal?.();
          }}
        >
          {t("goal_confirm")}
        </GButton>
      </Skin>
    </ModalRoot>
  );
}
