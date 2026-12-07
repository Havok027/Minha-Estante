import { Navigation } from "@decky/ui";
import { requestTab } from "./store";
import { ROUTE } from "./types";
import type { Period } from "./types";

let pending: Period | null = null;

/** Período pedido por quem abriu a Visão geral (consumido uma vez pela página). */
export function takePanelPeriod(): Period | null {
  const p = pending;
  pending = null;
  return p;
}

/** Abre a Visão geral (versão completa) em tela cheia no período dado; no menu rápido fecha o painel lateral antes. */
export function openPanel(p: Period, fromQam?: boolean) {
  pending = p;
  requestTab("overview");
  if (fromQam) Navigation.CloseSideMenus();
  Navigation.Navigate(ROUTE);
}
