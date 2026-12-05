import { definePlugin, routerHook } from "@decky/api";
import { staticClasses } from "@decky/ui";
import { FaBookOpen } from "react-icons/fa";
import EstantePage from "./EstantePage";
import QamPanel from "./QamPanel";
import { t } from "./i18n";
import { cancelSync, initStore, scheduleSync } from "./store";
import { ROUTE } from "./types";

export default definePlugin(() => {
  routerHook.addRoute(ROUTE, () => <EstantePage />, { exact: true });
  void initStore();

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
      cancelSync();
      routerHook.removeRoute(ROUTE);
    },
  };
});
