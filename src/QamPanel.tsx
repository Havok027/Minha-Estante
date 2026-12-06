import { ConfirmModal, Navigation, PanelSection, PanelSectionRow, showModal } from "@decky/ui";
import { useEffect, useState } from "react";
import AddGameModal from "./AddGameModal";
import Dashboard from "./Dashboard";
import GameDetail from "./GameDetail";
import HelpModal from "./HelpModal";
import VideosModal from "./VideosModal";
import { getLanguagePref, t, useT } from "./i18n";
import type { LangPref } from "./i18n";
import { useCandidates } from "./insights";
import { useRunningAppId } from "./running";
import {
  requestTab, resetAll, saveLanguage, saveSetting, scheduleSync, syncNow, useGames,
  useHltbProgress, useSettings,
} from "./store";
import InlineDropdown from "./dropdown";
import { CSS_ALL } from "./styles";
import { GButton } from "./ui";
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
  const progress = useHltbProgress();
  const candidates = useCandidates();
  const runningId = useRunningAppId();
  const [period, setPeriod] = useState<Period>("month");

  const running = runningId === null ? undefined : games.find((g) => g.appid === runningId);

  useEffect(() => {
    // jogo aberto que ainda não está na estante: sincroniza para ele aparecer
    if (runningId !== null && !running) scheduleSync(800);
  }, [runningId, running]);

  const langs = [
    { data: "auto", label: t("lang_auto") },
    { data: "pt", label: "Português" },
    { data: "en", label: "English" },
    { data: "es", label: "Español" },
  ];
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
            decideCount={candidates.length}
            onPick={(k) => {
              requestTab(k === "decide" ? "decide" : k === "dropped" ? "library:dropped" : `all:${k}`);
              Navigation.CloseSideMenus();
              Navigation.Navigate(ROUTE);
            }}
          />
        </PanelSectionRow>
      </PanelSection>
      <PanelSection>
        <PanelSectionRow>
          <GButton
            on
            onClick={() => {
              Navigation.CloseSideMenus();
              Navigation.Navigate(ROUTE);
            }}
          >
            {t("open_shelf")}
          </GButton>
        </PanelSectionRow>
        <PanelSectionRow>
          <GButton onClick={() => void syncNow()}>
            {progress ? `${t("sync")} · ${t("hltb_progress", { done: progress.done, total: progress.total })}` : t("sync")}
          </GButton>
        </PanelSectionRow>
        <PanelSectionRow>
          <GButton onClick={() => showModal(<AddGameModal />)}>{t("add_game")}</GButton>
        </PanelSectionRow>
        <PanelSectionRow>
          <GButton onClick={() => showModal(<VideosModal />)}>{t("videos_manage")}</GButton>
        </PanelSectionRow>
        <PanelSectionRow>
          <GButton
            onClick={() =>
              showModal(
                <ConfirmModal
                  strTitle={t("reset_title")}
                  strDescription={t("reset_desc")}
                  strOKButtonText={t("reset_ok")}
                  bDestructiveWarning
                  onOK={() => void resetAll()}
                />
              )
            }
          >
            {t("reset")}
          </GButton>
        </PanelSectionRow>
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
          <InlineDropdown
            label={t("language")}
            options={langs}
            selected={getLanguagePref()}
            onChange={(l) => void saveLanguage(l as LangPref)}
          />
        </PanelSectionRow>
      </PanelSection>
      <div className="ms-sign">{t("sign")}</div>
    </div>
  );
}
