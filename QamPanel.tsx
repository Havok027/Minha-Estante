import { DialogButton, Focusable, ModalRoot, Navigation, PanelSection, PanelSectionRow, showModal } from "@decky/ui";
import { useEffect, useMemo, useState } from "react";
import { FaBookOpen, FaCog, FaListOl, FaPen } from "react-icons/fa";
import { LanguagePicker, useActions } from "./Actions";
import DreamSpark from "./DreamSpark";
import GameDetail from "./GameDetail";
import Signature from "./EasterEgg";
import HelpModal from "./HelpModal";
import { t, useT } from "./i18n";
import { storeTagCheck } from "./api";
import { renderWidget, wName } from "./DashPanel";
import type { WId } from "./DashPanel";
import { useDashboard, usePendingCount } from "./insights";
import { DEFAULT_QAM, MAX_QAM, QAM_SIZES, addQam, colsOf, isAuto, isBlock, loadQam, missingQam, moveQam, qamHeight, removeQam, resizeQam, saveQam, sizeOf } from "./qamLayout";
import type { QamItem } from "./qamLayout";
import { setQamEditing, useQamEditing } from "./qamEdit";
import { useRunningAppId } from "./running";
import { requestTab, saveSetting, scheduleSync, useGames, useSettings } from "./store";
import InlineDropdown from "./dropdown";
import { CSS_ALL } from "./styles";
import { BTN } from "./theme";
import { GButton, Skin } from "./ui";
import TabOrderModal from "./TabOrderModal";
import { ROUTE } from "./types";
import type { Period } from "./types";

const PERIODS: Period[] = ["month", "year", "all"];

const blockName = (id: string): string =>
  id === "running" ? t("qam_b_running") : id === "actions" ? t("actions_title") : id === "dreamspark" ? t("qam_w_dreamspark") : wName(id as WId);

function QamAddModal({ missing, onPick, closeModal }: { missing: string[]; onPick: (id: string) => void; closeModal?: () => void }) {
  useT();
  return (
    <ModalRoot closeModal={closeModal} onCancel={closeModal}>
      <Skin>
        <div className="ms-modal-label">{t("panel_add")}</div>
        {missing.length ? (
          missing.map((id) => (
            <GButton
              key={id}
              onClick={() => {
                onPick(id);
                closeModal?.();
              }}
            >
              {blockName(id)}
            </GButton>
          ))
        ) : (
          <div className="ms-res">{t("panel_none")}</div>
        )}
        <GButton onClick={() => closeModal?.()}>{t("win_close")}</GButton>
      </Skin>
    </ModalRoot>
  );
}

const THRESHOLDS = [50, 60, 70, 80, 90];

const showConfidenceHelp = () =>
  showModal(
    <HelpModal
      title={t("confirm_threshold")}
      lines={[t("conf_help_1"), t("conf_help_2"), t("conf_help_3")]}
    />
  );

export default function QamPanel() {
  useT();
  const games = useGames();
  const settings = useSettings();
  const actions = useActions();
  const pending = usePendingCount();
  const runningId = useRunningAppId();
  const [period, setPeriod] = useState<Period>("month");
  const [openSettings, setOpenSettings] = useState(false);
  const [edit, setEdit] = useQamEditing();
  const [storeMsg, setStoreMsg] = useState("");
  const layout = useMemo(() => loadQam(settings.qam_layout), [settings.qam_layout]);
  const d = useDashboard(period);

  const running = runningId === null ? undefined : games.find((g) => g.appid === runningId);

  useEffect(() => {
    // jogo aberto que ainda não está na estante: sincroniza para ele aparecer
    if (runningId !== null && !running) scheduleSync(800);
  }, [runningId, running]);

  const thresholds = THRESHOLDS.map((n) => ({ data: n, label: `${n}%` }));
  const save = (next: QamItem[]) => void saveSetting("qam_layout", saveQam(next));
  const missing = missingQam(layout);
  const full = layout.length >= MAX_QAM;
  const goShelf = (id?: string) => {
    if (id) requestTab(id);
    Navigation.CloseSideMenus();
    Navigation.Navigate(ROUTE);
  };
  const pick = (k: string) => goShelf(k === "decide" ? "decide" : k === "dropped" ? "library:dropped" : `all:${k}`);
  const nowD = new Date();
  const ref = d?.ref ?? { year: nowD.getFullYear(), month: nowD.getMonth() + 1 };

  /** Conteúdo de um item. Blocos (jogo aberto, ações) têm altura livre; widgets, altura fixa da grade. */
  const body = (it: QamItem): React.ReactNode => {
    if (it.id === "running") {
      if (running) return <GameDetail game={running} />;
      return edit ? <div className="ms-dmuted">{t("qam_running_hint")}</div> : null;
    }
    if (it.id === "actions") {
      return (
        <div className="ms-qlist">
          <div className="ms-topic">{t("actions_title")}</div>
          <GButton on icon={<FaBookOpen />} onClick={() => goShelf()}>
            {t("open_shelf")}
          </GButton>
          {actions
            .filter((a) => a.group !== "settings")
            .map((a) => (
              <GButton key={a.id} icon={a.icon} onClick={a.run}>
                {a.label}
              </GButton>
            ))}
        </div>
      );
    }
    const size = sizeOf(it);
    if (it.id === "dreamspark") return <DreamSpark size={size} onOpen={() => goShelf("dream")} />;
    if (!d) return null;
    return renderWidget(it.id as WId, { d, games, period, size, refDate: ref, decideCount: pending, offset: 0, onPick: (k) => pick(k) });
  };

  const bar = (it: QamItem, i: number) => (
    <Focusable className="ms-qe" {...({ "flow-children": "horizontal" } as any)}>
      <DialogButton className="ms-own ms-glow" aria-label={t("w_left")} disabled={i === 0} style={BTN} onClick={() => save(moveQam(layout, i, -1))}>
        ◀
      </DialogButton>
      <DialogButton className="ms-own ms-glow" aria-label={t("w_right")} disabled={i === layout.length - 1} style={BTN} onClick={() => save(moveQam(layout, i, 1))}>
        ▶
      </DialogButton>
      {(QAM_SIZES[it.id]?.length ?? 0) > 1 ? (
        <DialogButton className="ms-own ms-glow" aria-label={t("qam_size")} style={BTN} onClick={() => save(resizeQam(layout, i))}>
          ⤢
        </DialogButton>
      ) : null}
      <DialogButton className="ms-own ms-glow" aria-label={t("w_remove")} style={BTN} onClick={() => save(removeQam(layout, i))}>
        ✕
      </DialogButton>
    </Focusable>
  );

  // Em edição, B encerra a edição (e só ele, além de Concluir); fora dela o B segue o padrão do Steam.
  const Wrap: any = edit ? Focusable : "div";
  const wrapProps = edit ? { onCancel: () => setQamEditing(false), onCancelActionDescription: t("panel_done") } : {};
  return (
    <Wrap className="ms-glass-scope ms-qam" {...wrapProps}>
      <style>{CSS_ALL}</style>
      {edit ? (
        <PanelSection>
          <div className="ms-topic">{t("qam_edit")}</div>
          <PanelSectionRow>
            <GButton disabled={full || !missing.length} onClick={() => showModal(<QamAddModal missing={missing} onPick={(id) => save(addQam(layout, id))} />)}>
              + {t("panel_add")}
            </GButton>
          </PanelSectionRow>
          {full ? <div className="ms-dmuted">{t("qam_full", { n: MAX_QAM })}</div> : null}
          <PanelSectionRow>
            <GButton onClick={() => save(DEFAULT_QAM)}>{t("panel_reset")}</GButton>
          </PanelSectionRow>
          <PanelSectionRow>
            <GButton on onClick={() => setQamEditing(false)}>
              {t("panel_done")}
            </GButton>
          </PanelSectionRow>
        </PanelSection>
      ) : null}
      <PanelSection>
        <PanelSectionRow>
          <InlineDropdown options={PERIODS.map((p) => ({ data: p, label: t(`period_${p}`) }))} selected={period} onChange={setPeriod} />
        </PanelSectionRow>
        <div className="ms-qgrid">
          {layout.map((it, i) => {
            const content = body(it);
            if (!edit && content === null) return null;
            const block = isBlock(it.id);
            return (
              <div key={it.id} className={`ms-qcell${block ? " blk" : ""}`} style={{ gridColumn: `span ${colsOf(it)}` }}>
                {edit ? (
                  <>
                    <div className="ms-qe-name">{blockName(it.id)}</div>
                    {bar(it, i)}
                  </>
                ) : null}
                {block ? content : (
                  // em edição os botões do widget ficam inertes: só a barra de edição responde
                  <div
                    className={`ms-w ms-qw ${isAuto(it.id) ? "auto" : "fix"}${edit ? " ms-qinert" : ""}`}
                    style={isAuto(it.id) ? undefined : { height: qamHeight(sizeOf(it)) }}
                    {...(edit ? ({ inert: "" } as any) : {})}
                  >
                    {content}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </PanelSection>
      {edit && layout.length === 0 ? <div className="ms-dmuted">{t("qam_none")}</div> : null}
      <PanelSection>
        <PanelSectionRow>
          <GButton icon={<FaCog />} onClick={() => setOpenSettings((v) => !v)}>
            {t("settings_title")} {openSettings ? "▴" : "▾"}
          </GButton>
        </PanelSectionRow>
        {openSettings ? (
          <>
            <PanelSectionRow>
              <InlineDropdown
                label={t("confirm_threshold")}
                options={thresholds}
                selected={Number(settings.confirm_threshold ?? 60)}
                onChange={(n) => void saveSetting("confirm_threshold", String(n))}
                onHelp={showConfidenceHelp}
              />
            </PanelSectionRow>
            <PanelSectionRow>
              <LanguagePicker />
            </PanelSectionRow>
            <PanelSectionRow>
              <GButton icon={<FaListOl />} onClick={() => showModal(<TabOrderModal />)}>
                {t("tabs_order")}
              </GButton>
            </PanelSectionRow>
            <PanelSectionRow>
              <GButton
                onClick={() => {
                  setStoreMsg("…");
                  storeTagCheck()
                    .then((r) => setStoreMsg(t(`store_chk_${r.code}`, { n: r.targets, appid: r.appid ?? "", detail: r.detail })))
                    .catch(() => setStoreMsg(t("store_chk_error", { detail: "" })));
                }}
              >
                {t("store_check")}
              </GButton>
            </PanelSectionRow>
            {storeMsg ? <div className="ms-dmuted">{storeMsg}</div> : null}
            <PanelSectionRow>
              <GButton on={settings.store_tag !== "0"} onClick={() => void saveSetting("store_tag", settings.store_tag === "0" ? "1" : "0")}>
                {settings.store_tag === "0" ? t("store_tag_off") : t("store_tag_on")}
              </GButton>
            </PanelSectionRow>
            <PanelSectionRow>
              <GButton
                icon={<FaPen />}
                on={edit}
                onClick={() => {
                  setEdit(true);
                  setOpenSettings(false);
                }}
              >
                {t("qam_edit")}
              </GButton>
            </PanelSectionRow>
            {actions
              .filter((a) => a.group === "settings")
              .map((a) => (
                <PanelSectionRow key={a.id}>
                  <GButton icon={a.icon} onClick={a.run}>
                    {a.label}
                  </GButton>
                </PanelSectionRow>
              ))}
          </>
        ) : null}
      </PanelSection>
      <Signature className="ms-sign" />
    </Wrap>
  );
}
