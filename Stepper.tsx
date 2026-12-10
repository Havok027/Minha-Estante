import { DialogButton, Focusable } from "@decky/ui";
import { t } from "./i18n";
import { BTN } from "./theme";

/** Linha seletora compacta: ‹ opção ativa (posição/total) ›. Usada no Recap e no vídeo de créditos. */
export default function Stepper<T>({ options, value, onChange }: { options: { data: T; label: string }[]; value: T; onChange: (v: T) => void }) {
  const at = options.findIndex((o) => o.data === value);
  const step = (n: number) => onChange(options[(at + n + options.length) % options.length].data);
  const btn = (n: number, text: string, label?: string) => (
    <DialogButton className="ms-own ms-glow" style={BTN} aria-label={label} onClick={() => step(n)}>
      {text}
    </DialogButton>
  );
  return (
    <Focusable className="ms-rc-step" {...({ "flow-children": "horizontal" } as any)}>
      {btn(-1, "‹", t("prev_period"))}
      {btn(1, `${options[at]?.label} · ${at + 1}/${options.length}`)}
      {btn(1, "›", t("next_period"))}
    </Focusable>
  );
}
