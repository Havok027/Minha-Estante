import { DialogButton, Focusable, ModalRoot, Navigation, PanelSection, PanelSectionRow, showModal } from "@decky/ui";
import { useEffect, useMemo, useState } from "react";
import { FaBookOpen, FaCog, FaListOl, FaPen } from "react-icons/fa";
import { LanguagePicker, useActions } from "./Actions";
import Dashboard from "./Dashboard";
import GameDetail from "./GameDetail";
import Signature from "./EasterEgg";
import HelpModal from "./HelpModal";
import { t, useT } from "./i18n";
import { renderWidget, wName } from "./DashPanel";
import type { WId } from "./DashPanel";
import { useDashboard, usePendingCount } from "./insights";
import { DEFAULT_QAM, MAX_QAM, QAM_SIZES, QAM_WIDGETS, addQam, hasPeriodWidget, loadQam, missingQam, moveQam, qamHeight, removeQam, saveQam } from "./qamLayout";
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
  id === "running" ? t("qam_b_running") : id === "summary" ? t("qam_b_summary") : id === "actions" ? t("actions_title") : wName(id as WId);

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
  const [edit, setEdit] = useState(false);
  const layout = useMemo(() => loadQam(settings.qam_layout), [settings.qam_layout]);
  const d = useDashboard(period);

  const running = runningId === null ? undefined : games.find((g) => g.appid === runningId);

  useEffect(() => {
    // jogo aberto que ainda não está na estante: sincroniza para ele aparecer
    if (runningId !== null && !running) scheduleSync(800);
  }, [runningId, running]);

  const thresholds = THRESHOLDS.map((n) => ({ data: n, label: `${n}%` }));
  const save = (next: string[]) => void saveSetting("qam_layout", saveQam(next));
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

  const body = (id: string): React.ReactNode => {
    if (id === "running") {
      if (running) {
        return (
          <PanelSectionRow>
            <GameDetail game={running} />
          </PanelSectionRow>
        );
      }
      return edit ? <div className="ms-dmuted">{t("qam_running_hint")}</div> : null;
    }
    if (id === "summary") {
      return (
        <PanelSectionRow>
          <Dashboard compact period={period} onPeriod={setPeriod} decideCount={pending} onPick={(k) => pick(k)} />
        </PanelSectionRow>
      );
    }
    if (id === "actions") {
      return (
        <>
          <div className="ms-topic">{t("actions_title")}</div>
          <PanelSectionRow>
            <GButton on icon={<FaBookOpen />} onClick={() => goShelf()}>
              {t("open_shelf")}
            </GButton>
          </PanelSectionRow>
          {actions
            .filter((a) => a.group !== "settings")
            .map((a) => (
              <PanelSectionRow key={a.id}>
                <GButton icon={a.icon} onClick={a.run}>
                  {a.label}
                </GButton>
              </PanelSectionRow>
            ))}
        </>
      );
    }
    if (!d || !QAM_WIDGETS.includes(id)) return null;
    const size = QAM_SIZES[id];
    return (
      <div className="ms-w ms-qw" style={{ height: qamHeight(size) }}>
        {renderWidget(id as WId, { d, games, period, size, refDate: ref, decideCount: pending, offset: 0, onPick: (k) => pick(k) })}
      </div>
    );
  };

  return (
    <div className="ms-glass-scope ms-qam">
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
            <GButton on onClick={() => setEdit(false)}>
              {t("panel_done")}
            </GButton>
          </PanelSectionRow>
        </PanelSection>
      ) : null}
      {hasPeriodWidget(layout) && !layout.includes("summary") ? (
        <PanelSection>
          <PanelSectionRow>
            <InlineDropdown options={PERIODS.map((p) => ({ data: p, label: t(`period_${p}`) }))} selected={period} onChange={setPeriod} />
          </PanelSectionRow>
        </PanelSection>
      ) : null}
      {layout.map((id, i) => {
        const content = body(id);
        if (!edit && content === null) return null;
        return (
          <PanelSection key={id}>
            {edit ? (
              <Focusable className="ms-qe" {...({ "flow-children": "horizontal" } as any)}>
                <span className="ms-qe-name">{blockName(id)}</span>
                <DialogButton className="ms-own ms-glow" aria-label={t("qam_up")} disabled={i === 0} style={BTN} onClick={() => save(moveQam(layout, i, -1))}>
                  ▲
                </DialogButton>
                <DialogButton className="ms-own ms-glow" aria-label={t("qam_down")} disabled={i === layout.length - 1} style={BTN} onClick={() => save(moveQam(layout, i, 1))}>
                  ▼
                </DialogButton>
                <DialogButton className="ms-own ms-glow" aria-label={t("w_remove")} style={BTN} onClick={() => save(removeQam(layout, i))}>
                  ✕
                </DialogButton>
              </Focusable>
            ) : null}
            {content}
          </PanelSection>
        );
      })}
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
    </div>
  );
}
