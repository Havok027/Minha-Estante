import { Focusable, ModalRoot } from "@decky/ui";
import { FaMinus, FaPlus } from "react-icons/fa";
import { t, useLang } from "./i18n";
import { restoreIgnored, saveSetting, useGames, useSettings } from "./store";
import { GButton, Skin } from "./ui";

const RULES = ["playing", "queue", "finished", "ach", "dropped", "quick"];

interface Param {
  key: string;
  label: string;
  unit: string;
  min: number;
  max: number;
  step: number;
  def: number;
}

/** Valores ajustáveis das regras (mesmos padrões do backend em estimate.RULE_DEFAULTS). */
export const PARAMS: Param[] = [
  { key: "rule_auto_play_h", label: "rule_p_play_h", unit: "h", min: 1, max: 24, step: 1, def: 2 },
  { key: "rule_auto_play_days", label: "rule_p_play_days", unit: "d", min: 1, max: 30, step: 1, def: 7 },
  { key: "rule_new_days", label: "rule_p_new_days", unit: "d", min: 1, max: 90, step: 1, def: 15 },
  { key: "rule_min_min", label: "rule_p_min_min", unit: "min", min: 0, max: 600, step: 5, def: 30 },
  { key: "rule_drop_days", label: "rule_p_drop_days", unit: "d", min: 30, max: 1500, step: 30, def: 365 },
  { key: "rule_drop_h", label: "rule_p_drop_h", unit: "h", min: 1, max: 200, step: 1, def: 7 },
];

export function paramValue(p: Param, raw: string | undefined): number {
  const n = parseInt(raw ?? "", 10);
  return Number.isFinite(n) ? Math.min(p.max, Math.max(p.min, n)) : p.def;
}

function ParamRow({ p }: { p: Param }) {
  const value = paramValue(p, useSettings()[p.key]);
  const set = (v: number) => void saveSetting(p.key, String(Math.min(p.max, Math.max(p.min, v))));
  return (
    <div>
      <div className="ms-modal-label">{t(p.label)}</div>
      <Focusable className="ms-stepper ms-compact" {...({ "flow-children": "horizontal" } as any)}>
        <GButton label="-" onClick={() => set(value - p.step)} disabled={value <= p.min}>
          <FaMinus />
        </GButton>
        <div className="ms-stepper-val">
          {value}
          <small>{p.unit}</small>
        </div>
        <GButton label="+" onClick={() => set(value + p.step)} disabled={value >= p.max}>
          <FaPlus />
        </GButton>
      </Focusable>
    </div>
  );
}

/** Liga/desliga cada regra do filtro automático (guardado em "auto_off") e ajusta os valores das regras. */
export default function RulesModal({ closeModal }: { closeModal?: () => void }) {
  useLang();
  const off = (useSettings().auto_off ?? "").split(",").filter(Boolean);
  const ignored = useGames().filter((g) => !!g.hltb_dismissed).length;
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
        <div className="ms-rv-title">
          <b>{t("rules_values")}</b>
        </div>
        {PARAMS.map((p) => (
          <ParamRow key={p.key} p={p} />
        ))}
        <GButton wide onClick={() => PARAMS.forEach((p) => void saveSetting(p.key, String(p.def)))}>
          {t("rules_defaults")}
        </GButton>
        {ignored > 0 ? (
          <GButton wide onClick={() => void restoreIgnored()}>
            ↩ {t("restore_ignored", { n: ignored })}
          </GButton>
        ) : null}
        <GButton onClick={() => closeModal?.()}>{t("win_close")}</GButton>
      </Skin>
    </ModalRoot>
  );
}
