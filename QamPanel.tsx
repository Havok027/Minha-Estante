import {
  ButtonItem, ConfirmModal, DropdownItem, Navigation, PanelSection, PanelSectionRow, showModal,
} from "@decky/ui";
import { useEffect, useState } from "react";
import AddGameModal from "./AddGameModal";
import Dashboard from "./Dashboard";
import GameDetail from "./GameDetail";
import { getLanguagePref, t, useT } from "./i18n";
import type { LangPref } from "./i18n";
import { useCandidates } from "./insights";
import { useRunningAppId } from "./running";
import {
  requestTab, resetAll, saveLanguage, saveSetting, scheduleSync, syncNow, useGames,
  useHltbProgress, useSettings,
} from "./store";
import { ddOptions } from "./dropdown";
import { CSS, CSS_DASH, CSS_FOCUS, CSS_GLASS } from "./styles";
import { ROUTE } from "./types";
import type { Period } from "./types";

const THRESHOLDS = [50, 60, 70, 80, 90];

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
    <div className="ms-glass-scope">
      <style>{CSS + CSS_DASH + CSS_GLASS + CSS_FOCUS}</style>
      <div className="ms-accentbar" />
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
          <ButtonItem
            layout="below"
            onClick={() => {
              Navigation.CloseSideMenus();
              Navigation.Navigate(ROUTE);
            }}
          >
            {t("open_shelf")}
          </ButtonItem>
        </PanelSectionRow>
        <PanelSectionRow>
          <ButtonItem
            layout="below"
            description={progress ? t("hltb_progress", { done: progress.done, total: progress.total }) : undefined}
            onClick={() => void syncNow()}
          >
            {t("sync")}
          </ButtonItem>
        </PanelSectionRow>
        <PanelSectionRow>
          <ButtonItem layout="below" onClick={() => showModal(<AddGameModal />)}>
            {t("add_game")}
          </ButtonItem>
        </PanelSectionRow>
        <PanelSectionRow>
          <ButtonItem
            layout="below"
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
          </ButtonItem>
        </PanelSectionRow>
        <PanelSectionRow>
          <DropdownItem
            label={t("confirm_threshold")}
            rgOptions={ddOptions(thresholds, Number(settings.confirm_threshold ?? 60))}
            selectedOption={Number(settings.confirm_threshold ?? 60)}
            onChange={(o) => void saveSetting("confirm_threshold", String(o.data))}
          />
        </PanelSectionRow>
        <PanelSectionRow>
          <DropdownItem
            label={t("language")}
            rgOptions={ddOptions(langs, getLanguagePref())}
            selectedOption={getLanguagePref()}
            onChange={(o) => void saveLanguage(o.data as LangPref)}
          />
        </PanelSectionRow>
      </PanelSection>
      <div className="ms-sign">{t("sign")}</div>
    </div>
  );
}
