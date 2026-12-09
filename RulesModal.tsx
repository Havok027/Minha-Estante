import { Focusable, ModalRoot, showModal } from "@decky/ui";
import { FaMinus, FaPlus } from "react-icons/fa";
import HelpModal from "./HelpModal";
import { t, useLang } from "./i18n";
import { restoreIgnored, saveSetting, useGames, useSettings } from "./store";
import { GButton, Skin } from "./ui";

/** auto = filtro automático (muda o estado); decide = sugestões de Para decidir; all = os dois (Visão geral). */
export type RulesScope = "auto" | "decide" | "all";

const AUTO_RULES = ["playing", "queue"];
const DECIDE_RULES = ["finished", "ach", "dropped", "quick"];

interface Param {
  key: string;
  label: string;
  unit: string;
  min: number;
  max: number;
  step: number;
  def: number;
}

/** Valores do filtro automático (mesmos padrões do backend em estimate.RULE_DEFAULTS). */
export const AUTO_PARAMS: Param[] = [
  { key: "rule_auto_play_h", label: "rule_p_play_h", unit: "h", min: 1, max: 24, step: 1, def: 2 },
  { key: "rule_auto_play_days", label: "rule_p_play_days", unit: "d", min: 1, max: 30, step: 1, def: 7 },
  { key: "rule_new_days", label: "rule_p_new_days", unit: "d", min: 1, max: 90, step: 1, def: 15 },
];

/** Valores das sugestões de Para decidir. */
export const DECIDE_PARAMS: Param[] = [
  { key: "rule_decide_new_days", label: "rule_p_dnew_days", unit: "d", min: 1, max: 90, step: 1, def: 15 },
  { key: "rule_min_min", label: "rule_p_min_min", unit: "min", min: 0, max: 600, step: 5, def: 30 },
  { key: "rule_drop_days", label: "rule_p_drop_days", unit: "d", min: 30, max: 1500, step: 30, def: 365 },
  { key: "rule_drop_h", label: "rule_p_drop_h", unit: "h", min: 1, max: 200, step: 1, def: 7 },
];

export const PARAMS: Param[] = [...AUTO_PARAMS, ...DECIDE_PARAMS];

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

interface SectionProps {
  kind: "auto" | "decide";
  rules: string[];
  params: Param[];
}

/** Uma seção: título, o que ela faz, regras liga/desliga, valores, guia prático e restaurar padrões. */
function Section({ kind, rules, params }: SectionProps) {
  const settings = useSettings();
  const ignored = useGames().filter((g) => !!g.hltb_dismissed).length;
  const off = (settings.auto_off ?? "").split(",").filter(Boolean);
  const flip = (r: string) =>
    void saveSetting("auto_off", (off.includes(r) ? off.filter((x) => x !== r) : [...off, r]).join(","));
  const v = (key: string) => paramValue(params.find((p) => p.key === key) ?? params[0], settings[key]);
  const guide = () =>
    showModal(
      <HelpModal
        title={t(`guide_${kind}_title`)}
        lines={
          kind === "auto"
            ? [
                t("guide_auto_1", { h: v("rule_auto_play_h"), d: v("rule_auto_play_days") }),
                t("guide_auto_2", { n: v("rule_new_days") }),
                t("guide_auto_3"),
                t("guide_auto_4"),
              ]
            : [
                t("guide_decide_1", { m: v("rule_min_min") }),
                t("guide_decide_2", { n: v("rule_decide_new_days") }),
                t("guide_decide_3", { dd: v("rule_drop_days"), dh: v("rule_drop_h") }),
                t("guide_decide_4"),
              ]
        }
      />
    );
  const defaults = () => {
    params.forEach((p) => void saveSetting(p.key, String(p.def)));
    void saveSetting("auto_off", off.filter((x) => !rules.includes(x)).join(","));
  };
  return (
    <>
      <div className="ms-rv-title">
        <b>{t(`rules_sec_${kind}`)}</b>
        <span>{t(`rules_sec_${kind}_sub`)}</span>
      </div>
      {rules.map((r) => (
        <GButton key={r} wide on={!off.includes(r)} onClick={() => flip(r)}>
          {off.includes(r) ? "○" : "●"} {t(`rule_${r}`)}
        </GButton>
      ))}
      {params.map((p) => (
        <ParamRow key={p.key} p={p} />
      ))}
      <GButton wide onClick={guide}>
        ? {t("rules_guide")}
      </GButton>
      <GButton wide onClick={defaults}>
        {t("rules_defaults")}
      </GButton>
      {kind === "decide" && ignored > 0 ? (
        <GButton wide onClick={() => void restoreIgnored()}>
          ↩ {t("restore_ignored", { n: ignored })}
        </GButton>
      ) : null}
    </>
  );
}

/**
 * Configurar regras. Em Para decidir (scope "decide") só as sugestões; na Visão geral (scope "all")
 * as duas seções, cada uma com título próprio: o filtro automático muda o estado, as sugestões só sugerem.
 */
export default function RulesModal({ closeModal, scope = "all" }: { closeModal?: () => void; scope?: RulesScope }) {
  useLang();
  return (
    <ModalRoot closeModal={closeModal} onCancel={closeModal}>
      <Skin>
        <div className="ms-rv-title">
          <b>{t("rules")}</b>
          <span>{t("rules_hint")}</span>
        </div>
        {scope !== "decide" ? <Section kind="auto" rules={AUTO_RULES} params={AUTO_PARAMS} /> : null}
        {scope !== "auto" ? <Section kind="decide" rules={DECIDE_RULES} params={DECIDE_PARAMS} /> : null}
        <GButton onClick={() => closeModal?.()}>{t("win_close")}</GButton>
      </Skin>
    </ModalRoot>
  );
}
