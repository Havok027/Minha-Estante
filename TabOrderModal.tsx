import { DialogButton, Focusable, ModalRoot } from "@decky/ui";
import { useMemo } from "react";
import { t, useLang } from "./i18n";
import { saveTabOrder, useSettings } from "./store";
import { CSS_ALL } from "./styles";
import { DEFAULT_TABS, moveTab, normalizeTabOrder } from "./tabOrder";
import { BTN, BTN_ON } from "./theme";

const NAME: Record<string, string> = { overview: "overview", decide: "to_decide", all: "tab_shelf", library: "tab_library", dream: "tab_dream" };

/** Ordem das abas: ▲ ▼ move a aba; a ordem é salva no backend e vale na tela e em L1/R1. */
export default function TabOrderModal({ closeModal }: { closeModal?: () => void }) {
  useLang();
  const settings = useSettings();
  const order = useMemo(() => normalizeTabOrder(settings.tab_order), [settings.tab_order]);
  const isDefault = order.join() === DEFAULT_TABS.join();
  return (
    <ModalRoot closeModal={closeModal} onCancel={closeModal}>
      <style>{CSS_ALL}</style>
      <div className="ms-rv ms-glass-scope">
        <div className="ms-rv-title">
          <b>{t("tabs_order")}</b>
          <span>{t("tabs_order_hint")}</span>
        </div>
        <Focusable className="ms-tord" {...({ "flow-children": "vertical" } as any)}>
          {order.map((id, i) => (
            <Focusable key={id} className="ms-tord-row" {...({ "flow-children": "horizontal" } as any)}>
              <span className="ms-tord-n">{i + 1}</span>
              <DialogButton className="ms-own ms-glow" style={{ ...BTN, textAlign: "left", justifyContent: "flex-start" }} onClick={() => undefined}>
                {t(NAME[id])}
              </DialogButton>
              <DialogButton className="ms-own ms-glow" style={BTN} aria-label={t("tabs_order_up")} disabled={i === 0} onClick={() => void saveTabOrder(moveTab(order, i, -1))}>
                ▲
              </DialogButton>
              <DialogButton className="ms-own ms-glow" style={BTN} aria-label={t("tabs_order_down")} disabled={i === order.length - 1} onClick={() => void saveTabOrder(moveTab(order, i, 1))}>
                ▼
              </DialogButton>
            </Focusable>
          ))}
        </Focusable>
        <Focusable className="ms-win-row" style={{ marginTop: 12 }} {...({ "flow-children": "horizontal" } as any)}>
          <DialogButton className="ms-own ms-glow" style={BTN} disabled={isDefault} onClick={() => void saveTabOrder([...DEFAULT_TABS])}>
            {t("tabs_order_reset")}
          </DialogButton>
          <DialogButton className="ms-own ms-glow ms-on" style={BTN_ON} onClick={() => closeModal?.()}>
            {t("win_close")}
          </DialogButton>
        </Focusable>
      </div>
    </ModalRoot>
  );
}
