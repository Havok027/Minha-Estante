import { Focusable, ModalRoot, showModal } from "@decky/ui";
import { FaMinus, FaPlus } from "react-icons/fa";
import HelpModal from "./HelpModal";
import { t, useLang } from "./i18n";
import { restoreIgnored, saveSetting, useGames, useSettings } from "./store";
import { statusBtn } from "./theme";
import { GButton, Skin } from "./ui";

/** auto = filtro automático (muda o estado); decide = sugestões de Para decidir; all = os dois (Visão geral). */
export type RulesScope = "auto" | "decide" | "all";

const AUTO_RULES = ["playing", "newopen", "ignored", "queue", "drop_play", "drop_queue", "live_idle", "uninstalled"];

/** Filtro automático separado por tópico: cada regra com os valores que ela usa. */
const AUTO_TOPICS = [
  { id: "playing", rules: [{ id: "playing", params: ["rule_auto_play_h", "rule_auto_play_days"] }, { id: "newopen", params: ["rule_new_days"] }, { id: "ignored", params: ["rule_ignored_h"] }] },
  { id: "queue", rules: [{ id: "queue", params: ["rule_new_days"] }] },
  { id: "drop", rules: [{ id: "drop_play", params: ["rule_auto_drop_play_days"] }, { id: "drop_queue", params: ["rule_auto_drop_queue_days"] }] },
  { id: "live", rules: [{ id: "live_idle", params: ["rule_live_idle_days"] }] },
  { id: "uninst", rules: [{ id: "uninstalled", params: ["rule_uninstall_drop_days"] }] },
];
const DECIDE_RULES = ["finished", "ach", "dropped", "quick"];

interface Param {
  key: string;
  label: string;
  desc: string;
  unit: string;
  min: number;
  max: number;
  step: number;
  def: number;
}

/** Valores do filtro automático (mesmos padrões do backend em estimate.RULE_DEFAULTS). */
export const AUTO_PARAMS: Param[] = [
  { key: "rule_auto_play_h", label: "rule_p_play_h", desc: "rule_d_play_h", unit: "h", min: 1, max: 24, step: 1, def: 2 },
  { key: "rule_auto_play_days", label: "rule_p_play_days", desc: "rule_d_play_days", unit: "d", min: 1, max: 30, step: 1, def: 7 },
  { key: "rule_ignored_h", label: "rule_p_ign_h", desc: "rule_d_ign_h", unit: "h", min: 1, max: 24, step: 1, def: 2 },
  { key: "rule_auto_drop_play_days", label: "rule_p_dropplay", desc: "rule_d_dropplay", unit: "d", min: 10, max: 365, step: 5, def: 30 },
  { key: "rule_uninstall_drop_days", label: "rule_p_uninst", desc: "rule_d_uninst", unit: "d", min: 10, max: 365, step: 5, def: 40 },
  { key: "rule_live_idle_days", label: "rule_p_liveidle", desc: "rule_d_liveidle", unit: "d", min: 10, max: 365, step: 5, def: 40 },
  { key: "rule_auto_drop_queue_days", label: "rule_p_dropqueue", desc: "rule_d_dropqueue", unit: "d", min: 15, max: 720, step: 15, def: 60 },
  { key: "rule_new_days", label: "rule_p_new_days", desc: "rule_d_new_days", unit: "d", min: 1, max: 90, step: 1, def: 15 },
];

/** Valores das sugestões de Para decidir. */
export const DECIDE_PARAMS: Param[] = [
  { key: "rule_decide_new_days", label: "rule_p_dnew_days", desc: "rule_d_dnew_days", unit: "d", min: 1, max: 90, step: 1, def: 15 },
  { key: "rule_min_min", label: "rule_p_min_min", desc: "rule_d_min_min", unit: "min", min: 0, max: 600, step: 5, def: 30 },
  { key: "rule_drop_days", label: "rule_p_drop_days", desc: "rule_d_drop_days", unit: "d", min: 30, max: 1500, step: 30, def: 365 },
  { key: "rule_drop_h", label: "rule_p_drop_h", desc: "rule_d_drop_h", unit: "h", min: 1, max: 200, step: 1, def: 7 },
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
      <div style={{ fontSize: 12, opacity: 0.7, margin: "0 0 6px", lineHeight: 1.35 }}>{t(p.desc)}</div>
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
  const val = (key: string) => paramValue(PARAMS.find((p) => p.key === key) ?? PARAMS[0], settings[key]);
  const vars = {
    h: val("rule_auto_play_h"), ih: val("rule_ignored_h"), dp: val("rule_auto_drop_play_days"), dq: val("rule_auto_drop_queue_days"), li: val("rule_live_idle_days"), ud: val("rule_uninstall_drop_days"), d: val("rule_auto_play_days"), n: val("rule_new_days"),
    dn: val("rule_decide_new_days"), m: val("rule_min_min"), dd: val("rule_drop_days"), dh: val("rule_drop_h"),
  };
  // título da regra no guia; "(desligada)" quando todas as chaves dela estão desligadas
  const head = (key: string, keys: string[]) =>
    `## ${t(key)}${keys.length > 0 && keys.every((k) => off.includes(k)) ? t("guide_off") : ""}`;
  const guide = () =>
    showModal(
      <HelpModal
        title={t(`guide_${kind}_title`)}
        lines={
          kind === "auto"
            ? [
                head("g_a_playing_h", ["playing"]), t("g_a_playing_w", vars), t("g_a_playing_r"),
                head("g_a_new_h", ["newopen"]), t("g_a_new_w", vars), t("g_a_new_r"),
                head("g_a_ign_h", ["ignored"]), t("g_a_ign_w", vars), t("g_a_ign_r"),
                head("g_a_queue_h", ["queue"]), t("g_a_queue_w", vars), t("g_a_queue_r"),
                head("g_a_dropplay_h", ["drop_play"]), t("g_a_dropplay_w", vars), t("g_a_dropplay_r", vars),
                head("g_a_dropqueue_h", ["drop_queue"]), t("g_a_dropqueue_w", vars), t("g_a_dropqueue_r", vars),
                head("g_a_liveidle_h", ["live_idle"]), t("g_a_liveidle_w", vars), t("g_a_liveidle_r"),
                head("g_a_uninst_h", ["uninstalled"]), t("g_a_uninst_w", vars), t("g_a_uninst_r", vars),
                `## ${t("g_a_never_h")}`, t("g_a_never_w"), t("g_a_never_r"),
              ]
            : [
                head("g_d_new_h", []), t("g_d_new_w", vars), t("g_d_new_r"),
                head("g_d_min_h", []), t("g_d_min_w", vars), t("g_d_min_r"),
                head("g_d_fin_h", ["finished", "ach"]), t("g_d_fin_w"), t("g_d_fin_r"),
                head("g_d_drop_h", ["dropped", "quick"]), t("g_d_drop_w", vars), t("g_d_drop_r"),
                head("g_d_play_h", []), t("g_d_play_w"), t("g_d_play_r"),
                t("g_d_end"),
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
      <div className={`ms-rv-title ms-rules-${kind}`}>
        <b>{t(`rules_sec_${kind}`)}</b>
        <span>{t(`rules_sec_${kind}_sub`)}</span>
      </div>
      {kind === "auto" ? (
        <>
          {AUTO_TOPICS.map((tp) => (
            <div key={tp.id} className="ms-topic">
              <div className="ms-topic-h">
                <b>{t(`rules_topic_${tp.id}`)}</b>
                <span>{t(`rules_topic_${tp.id}_sub`)}</span>
              </div>
              {tp.rules.map((r) => (
                <div key={r.id} className="ms-topic-rule">
                  <GButton wide on={!off.includes(r.id)} onClick={() => flip(r.id)}>
                    {off.includes(r.id) ? "○" : "●"} {t(`rule_${r.id}`, vars)}
                  </GButton>
                  {r.params.map((k) => (
                    <ParamRow key={k} p={PARAMS.find((p) => p.key === k) ?? PARAMS[0]} />
                  ))}
                </div>
              ))}
            </div>
          ))}
          <div className="ms-topic">
            <div className="ms-topic-h">
              <b>{t("g_a_never_h")}</b>
            </div>
            <div className="ms-topic-note">{t("g_a_never_w")}</div>
          </div>
        </>
      ) : (
        <>
          {rules.map((r) => (
            <GButton key={r} wide on={!off.includes(r)} onClick={() => flip(r)}>
              {off.includes(r) ? "○" : "●"} {t(`rule_${r}`, vars)}
            </GButton>
          ))}
          {params.map((p) => (
            <ParamRow key={p.key} p={p} />
          ))}
        </>
      )}
      <GButton wide style={statusBtn("#fbbf24", true, "#2b2000")} onClick={guide}>
        💡 {t("rules_guide")}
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
        {scope === "all" ? <div className="ms-rules-sep" /> : null}
        {scope !== "auto" ? <Section kind="decide" rules={DECIDE_RULES} params={DECIDE_PARAMS} /> : null}
        <GButton onClick={() => closeModal?.()}>{t("win_close")}</GButton>
      </Skin>
    </ModalRoot>
  );
}
