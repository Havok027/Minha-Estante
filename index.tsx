import { addEventListener, definePlugin, removeEventListener, routerHook, toaster } from "@decky/api";
import { Navigation, staticClasses } from "@decky/ui";
import { FaBookOpen } from "react-icons/fa";
import HoursPage from "./HoursPage";
import StylesPage from "./StylesPage";
import RecapPage from "./RecapModal";
import CoverPage from "./CoverModal";
import EstantePage from "./EstantePage";
import GameWindow from "./GameWindow";
import { getGameId } from "./GameMenu";
import QamPanel from "./QamPanel";
import { formatMoney } from "./dreamLogic";
import { watchWishlist } from "./dreamStore";
import { localeTag, t } from "./i18n";
import { initRunning } from "./running";
import { disposeStore, initStore, requestTab, scheduleSync } from "./store";
import { COVER_ROUTE, GAME_ROUTE, HOURS_ROUTE, RECAP_ROUTE, ROUTE, STYLES_ROUTE } from "./types";

interface DreamAlert {
  appid: number;
  name: string;
  price: number;
  currency: string | null;
  shop: string | null;
  cut: number;
}

/** Um aviso só por rodada: o jogo com preço e loja, ou a contagem quando são vários. */
function onDreamAlert(list: DreamAlert[] | undefined): void {
  if (!Array.isArray(list) || !list.length) return;
  const one = list[0];
  const body =
    list.length === 1
      ? `${one.name} · ${formatMoney(one.price, one.currency, localeTag())}${one.shop ? ` (${one.shop})` : ""}${one.cut > 0 ? ` · -${one.cut}%` : ""}`
      : t("dream_alert_many", { n: list.length, names: list.slice(0, 3).map((a) => a.name).join(", ") });
  toaster.toast({
    title: t("dream_alert_title"),
    body,
    onClick: () => {
      requestTab("dream");
      Navigation.Navigate(ROUTE);
    },
  });
}

export default definePlugin(() => {
  addEventListener<[DreamAlert[]]>("dream_alert", onDreamAlert);
  watchWishlist(); // confere a lista de desejos de tempos em tempos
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
      removeEventListener("dream_alert", onDreamAlert);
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
