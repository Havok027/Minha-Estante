import { DialogButton, Focusable, ModalRoot } from "@decky/ui";
import { useMemo, useState } from "react";
import { t, useLang } from "./i18n";
import { buildGroups, matching } from "./pick";
import type { Item } from "./pick";
import { CSS } from "./styles";
import { BTN, BTN_ON } from "./theme";

interface Props {
  items: Item[];
  onApply: (ids: number[]) => void;
  closeModal?: () => void;
}

/** Selecionar vários: marque critérios (horas, sugestão, conquistas, tags…) e o plugin seleciona os jogos que combinam. */
export default function SelectModal({ items, onApply, closeModal }: Props) {
  useLang();
  const groups = useMemo(() => buildGroups(items), [items]);
  const [picked, setPicked] = useState<Set<string>>(new Set());
  const found = useMemo(() => matching(items, groups, picked), [items, groups, picked]);

  const flip = (id: string) =>
    setPicked((p) => {
      const n = new Set(p);
      if (n.has(id)) n.delete(id);
      else n.add(id);
      return n;
    });

  return (
    <ModalRoot closeModal={closeModal} onCancel={closeModal}>
      <style>{CSS}</style>
      <div className="ms-rv">
        <div className="ms-rv-head">
          <div className="ms-rv-title">
            <b>{t("select_title")}</b>
            <span>{items.length}</span>
          </div>
          <Focusable className="ms-win-row" {...({ "flow-children": "horizontal" } as any)}>
            <DialogButton
              className="ms-own"
              disabled={!found.length}
              style={{ ...BTN_ON, flex: "none", opacity: found.length ? 1 : 0.5 }}
              onClick={() => {
                onApply(found.map((x) => x.g.id));
                closeModal?.();
              }}
            >
              {t("select_apply", { n: found.length })}
            </DialogButton>
            <DialogButton className="ms-own" style={BTN} onClick={() => setPicked(new Set())}>
              {t("select_clear")}
            </DialogButton>
            <DialogButton className="ms-own" style={BTN} onClick={() => closeModal?.()}>
              {t("select_cancel")}
            </DialogButton>
          </Focusable>
        </div>
        <div className="ms-rv-list">
          {groups.map((grp) => (
            <div key={grp.id} className="ms-rv-sec">
              <div className="ms-rv-sh">{grp.title}</div>
              <Focusable className="ms-chips" {...({ "flow-children": "grid" } as any)}>
                {grp.chips.map((c) => (
                  <DialogButton
                    key={c.id}
                    className="ms-own"
                    style={{ ...(picked.has(c.id) ? BTN_ON : BTN), fontSize: 13, padding: "6px 12px", flex: "none" }}
                    onClick={() => flip(c.id)}
                  >
                    {picked.has(c.id) ? "■ " : "□ "}
                    {c.label}
                  </DialogButton>
                ))}
              </Focusable>
            </div>
          ))}
        </div>
      </div>
    </ModalRoot>
  );
}
