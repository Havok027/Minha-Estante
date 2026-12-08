import { ModalRoot } from "@decky/ui";
import { t, useLang } from "./i18n";
import { saveSetting, useSettings } from "./store";
import { GButton, Skin } from "./ui";

const RULES = ["playing", "queue", "finished", "ach", "dropped", "quick"];

/** Liga/desliga cada regra do filtro automático (guardado em "auto_off"). */
export default function RulesModal({ closeModal }: { closeModal?: () => void }) {
  useLang();
  const off = (useSettings().auto_off ?? "").split(",").filter(Boolean);
  const flip = (r: string) =>
    void saveSetting("auto_off", (off.includes(r) ? off.filter((x) => x !== r) : [...off, r]).join(","));
  return (
    <ModalRoot closeModal={closeModal} onCancel={closeModal}>
      <Skin>
        <div className="ms-rv-title">
          <b>{t("rules")}</b>
          <span>{t("rules_hint")}</span>
        </div>
        {RULES.map((r) => (
          <GButton key={r} wide on={!off.includes(r)} onClick={() => flip(r)}>
            {off.includes(r) ? "○" : "●"} {t(`rule_${r}`)}
          </GButton>
        ))}
        <GButton onClick={() => closeModal?.()}>{t("win_close")}</GButton>
      </Skin>
    </ModalRoot>
  );
}
