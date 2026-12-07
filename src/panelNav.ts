import { Navigation } from "@decky/ui";
import { PANEL_ROUTE } from "./types";
import type { Period } from "./types";

let period: Period = "month";

/** Período com que o Painel abre (o mesmo que estava na Visão geral). */
export function getPanelPeriod(): Period {
  return period;
}

/** Abre o Painel em tela cheia; no menu rápido fecha o painel lateral antes. */
export function openPanel(p: Period, fromQam?: boolean) {
  period = p;
  if (fromQam) Navigation.CloseSideMenus();
  Navigation.Navigate(PANEL_ROUTE);
}
