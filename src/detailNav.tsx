import { DialogButton, Navigation } from "@decky/ui";
import { t } from "./i18n";
import { BTN } from "./theme";
import type { Period } from "./types";

let current: { period: Period; offset: number } = { period: "month", offset: 0 };

export const detailState = () => current;

export function openDetail(route: string, period: Period, offset: number) {
  current = { period, offset };
  Navigation.Navigate(route);
}

/** Botão discreto de expandir, no canto do widget. */
export function Expand({ onClick }: { onClick: () => void }) {
  return (
    <DialogButton className="ms-own ms-expand" style={BTN} aria-label={t("expand")} onClick={onClick}>
      ⤢
    </DialogButton>
  );
}
