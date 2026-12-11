import { Navigation, PanelSection, PanelSectionRow, showModal } from "@decky/ui";
import { useEffect, useState } from "react";
import { FaBookOpen, FaCog, FaListOl } from "react-icons/fa";
import { LanguagePicker, useActions } from "./Actions";
import Dashboard from "./Dashboard";
import GameDetail from "./GameDetail";
import Signature from "./EasterEgg";
import HelpModal from "./HelpModal";
import { t, useT } from "./i18n";
import { usePendingCount } from "./insights";
import { useRunningAppId } from "./running";
import { requestTab, saveSetting, scheduleSync, useGames, useSettings } from "./store";
import InlineDropdown from "./dropdown";
import { CSS_ALL } from "./styles";
import { GButton } from "./ui";
import TabOrderModal from "./TabOrderModal";
import { ROUTE } from "./types";
import type { Period } from "./types";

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

  const running = runningId === null ? undefined : games.find((g) => g.appid === runningId);

  useEffect(() => {
    // jogo aberto que ainda não está na estante: sincroniza para ele aparecer
    if (runningId !== null && !running) scheduleSync(800);
  }, [runningId, running]);

  const thresholds = THRESHOLDS.map((n) => ({ data: n, label: `${n}%` }));

  return (
    <div className="ms-glass-scope ms-qam">
      <style>{CSS_ALL}</style>
      {running ? (
        <PanelSection>
          <PanelSectionRow>
            <GameDetail game={running} />
          </PanelSectionRow>
        </PanelSection>
      ) : null}
      <PanelSection>
        <PanelSectionRow>
          <Dashboard
            compact
            period={period}
            onPeriod={setPeriod}
            decideCount={pending}
            onPick={(k) => {
              requestTab(k === "decide" ? "decide" : k === "dropped" ? "library:dropped" : `all:${k}`);
              Navigation.CloseSideMenus();
              Navigation.Navigate(ROUTE);
            }}
          />
        </PanelSectionRow>
      </PanelSection>
      <PanelSection>
        <div className="ms-topic">{t("actions_title")}</div>
        <PanelSectionRow>
          <GButton
            on
            icon={<FaBookOpen />}
            onClick={() => {
              Navigation.CloseSideMenus();
              Navigation.Navigate(ROUTE);
            }}
          >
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
      </PanelSection>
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
