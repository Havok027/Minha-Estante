import { DialogButton, Focusable } from "@decky/ui";
import { localeTag, t } from "./i18n";
import { BTN, BTN_ON } from "./theme";
import type { Period } from "./types";

interface Props {
  period: Period;
  offset: number;
  onChange: (period: Period, offset: number) => void;
}

/** Mês / Ano / Tudo com setas para períodos anteriores. */
export default function PeriodBar({ period, offset, onChange }: Props) {
  const now = new Date();
  const label =
    period === "year"
      ? String(now.getFullYear() + offset)
      : new Date(now.getFullYear(), now.getMonth() + offset, 1).toLocaleDateString(localeTag(), { month: "long", year: "numeric" });
  return (
    <Focusable className="ms-row" {...({ "flow-children": "horizontal" } as any)}>
      {(["month", "year", "all"] as Period[]).map((p) => (
        <DialogButton key={p} className="ms-own" style={p === period ? BTN_ON : BTN} onClick={() => onChange(p, 0)}>
          {t(`period_${p}`)}
        </DialogButton>
      ))}
      {period !== "all" ? (
        <>
          <DialogButton className="ms-own" style={BTN} onClick={() => onChange(period, offset - 1)}>
            ‹
          </DialogButton>
          <span>{label}</span>
          <DialogButton className="ms-own" style={BTN} disabled={offset >= 0} onClick={() => onChange(period, offset + 1)}>
            ›
          </DialogButton>
        </>
      ) : null}
    </Focusable>
  );
}
