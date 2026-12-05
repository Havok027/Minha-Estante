import {
  ButtonItem, DropdownItem, Navigation, PanelSection, PanelSectionRow, showModal,
} from "@decky/ui";
import { useMemo } from "react";
import AddGameModal from "./AddGameModal";
import { getLanguagePref, useT } from "./i18n";
import type { LangPref } from "./i18n";
import { formatHours } from "./logic";
import { saveLanguage, syncNow, useGames } from "./store";
import { CSS } from "./styles";
import { ROUTE, STATUSES } from "./types";

export default function QamPanel() {
  const t = useT();
  const games = useGames();

  const stats = useMemo(() => {
    const counts: Record<string, number> = {};
    let minutes = 0;
    let current = null as (typeof games)[number] | null;
    for (const g of games) {
      minutes += g.playtime_min;
      if (g.status) counts[g.status] = (counts[g.status] ?? 0) + 1;
      if (g.status === "playing" && (!current || g.last_played > current.last_played)) current = g;
    }
    return { counts, minutes, current };
  }, [games]);

  const langs = [
    { data: "auto", label: t("lang_auto") },
    { data: "pt", label: "Português" },
    { data: "en", label: "English" },
    { data: "es", label: "Español" },
  ];

  return (
    <>
      <style>{CSS}</style>
      <PanelSection title={t("summary")}>
        <PanelSectionRow>
          <div className="ms-stats">
            <div className="ms-stat"><b>{games.length}</b><span>{t("total")}</span></div>
            <div className="ms-stat"><b>{formatHours(stats.minutes)}</b><span>{t("hours_total")}</span></div>
            {STATUSES.map((s) => (
              <div className="ms-stat" key={s}>
                <b>{stats.counts[s] ?? 0}</b>
                <span>{t(`st_${s}`)}</span>
              </div>
            ))}
          </div>
        </PanelSectionRow>
        <PanelSectionRow>
          <div className="ms-now">
            {stats.current ? (
              <>
                {t("playing_now")}
                <b>{stats.current.name}</b>
                {formatHours(stats.current.playtime_min)}
              </>
            ) : (
              t("none_playing")
            )}
          </div>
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
          <ButtonItem layout="below" onClick={() => void syncNow()}>
            {t("sync")}
          </ButtonItem>
        </PanelSectionRow>
        <PanelSectionRow>
          <ButtonItem layout="below" onClick={() => showModal(<AddGameModal />)}>
            {t("add_game")}
          </ButtonItem>
        </PanelSectionRow>
        <PanelSectionRow>
          <DropdownItem
            label={t("language")}
            rgOptions={langs}
            selectedOption={getLanguagePref()}
            onChange={(o) => void saveLanguage(o.data as LangPref)}
          />
        </PanelSectionRow>
      </PanelSection>
    </>
  );
}
