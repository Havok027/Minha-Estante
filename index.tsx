import { definePlugin, routerHook } from "@decky/api";
import { staticClasses } from "@decky/ui";
import { FaBookOpen } from "react-icons/fa";
import HoursPage from "./HoursPage";
import StylesPage from "./StylesPage";
import RecapPage from "./RecapModal";
import CoverPage from "./CoverModal";
import EstantePage from "./EstantePage";
import GameWindow from "./GameWindow";
import { getGameId } from "./GameMenu";
import QamPanel from "./QamPanel";
import { t } from "./i18n";
import { initRunning } from "./running";
import { disposeStore, initStore, scheduleSync } from "./store";
import { COVER_ROUTE, GAME_ROUTE, HOURS_ROUTE, RECAP_ROUTE, ROUTE, STYLES_ROUTE } from "./types";

export default definePlugin(() => {
  routerHook.addRoute(ROUTE, () => <EstantePage />, { exact: true });
  routerHook.addRoute(GAME_ROUTE, () => <GameWindow id={getGameId() ?? -1} />, { exact: true });
  routerHook.addRoute(COVER_ROUTE, () => <CoverPage gameId={getGameId() ?? -1} />, { exact: true });
  routerHook.addRoute(HOURS_ROUTE, () => <HoursPage />, { exact: true });
  routerHook.addRoute(STYLES_ROUTE, () => <StylesPage />, { exact: true });
  routerHook.addRoute(RECAP_ROUTE, () => <RecapPage />, { exact: true });
  void initStore();
  const stopRunning = initRunning();

  // Sincronização por evento (sem polling), com debounce.
  let reg: { unregister?: () => void } | undefined;
  try {
    reg = (window as any).SteamClient?.Apps?.RegisterForAppOverviewChanges?.(() => scheduleSync(8000));
  } catch (e) {
    console.warn("[Minha Estante] não foi possível registrar o evento da Steam", e);
  }

  return {
    name: "Minha Estante",
    titleView: <div className={staticClasses.Title}>{t("app")}</div>,
    content: <QamPanel />,
    icon: <FaBookOpen />,
    onDismount() {
      reg?.unregister?.();
      stopRunning();
      disposeStore();
      routerHook.removeRoute(ROUTE);
      routerHook.removeRoute(GAME_ROUTE);
      routerHook.removeRoute(COVER_ROUTE);
      routerHook.removeRoute(HOURS_ROUTE);
      routerHook.removeRoute(STYLES_ROUTE);
      routerHook.removeRoute(RECAP_ROUTE);
    },
  };
});
