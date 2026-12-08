import { DialogButton, Focusable, ModalRoot } from "@decky/ui";
import { useMemo, useState } from "react";
import { t, useLang } from "./i18n";
import { buildGroups, matching } from "./pick";
import type { Item } from "./pick";
import { CSS_ALL } from "./styles";
import { BTN, BTN_ON } from "./theme";

interface Props {
  items: Item[];
  onApply: (ids: number[]) => void;
  suggested: { id: string; label: string; count: number }[];
  activeSuggested: string | null;
  onSuggested: (id: string | null) => void;
  closeModal?: () => void;
}

/** Filtro no estilo de sites: grupos recolhíveis, opções em lista com caixa de marcação e contagem. */
export default function SelectModal({ items, onApply, suggested, activeSuggested, onSuggested, closeModal }: Props) {
  useLang();
  const groups = useMemo(() => buildGroups(items), [items]);
  const [picked, setPicked] = useState<Set<string>>(new Set());
  const [open, setOpen] = useState<string | null>(groups[0]?.id ?? null);
  const found = useMemo(() => matching(items, groups, picked), [items, groups, picked]);
  const counts = useMemo(
    () => new Map(groups.flatMap((g) => g.chips.map((c) => [c.id, items.filter(c.test).length] as const))),
    [groups, items]
  );

  const flip = (id: string) =>
    setPicked((p) => {
      const n = new Set(p);
      if (n.has(id)) n.delete(id);
      else n.add(id);
      return n;
    });

  return (
    <ModalRoot closeModal={closeModal} onCancel={closeModal}>
      <style>{CSS_ALL}</style>
      <div className="ms-rv ms-glass-scope">
        <div className="ms-rv-head">
          <div className="ms-rv-title">
            <b>{t("select_title")}</b>
            <span>
              {picked.size ? `${t("filter_active")}: ${picked.size}` : t("filter_none_active")}
            </span>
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
        <Focusable className="ms-rv-list" {...({ "flow-children": "vertical" } as any)}>
          <div className="ms-rv-sh">{t("suggested")}</div>
          {suggested.map((s) => (
            <DialogButton
              key={s.id}
              className="ms-own ms-frow"
              style={{ ...(activeSuggested === s.id ? BTN_ON : BTN), width: "100%", display: "flex", justifyContent: "space-between" }}
              onClick={() => {
                onSuggested(activeSuggested === s.id ? null : s.id); // tocar de novo desmarca
                closeModal?.();
              }}
            >
              <span>
                {activeSuggested === s.id ? "■ " : "□ "}
                {s.label}
              </span>
              <span style={{ opacity: 0.7 }}>{s.count}</span>
            </DialogButton>
          ))}
          {groups.map((grp) => {
            const n = grp.chips.filter((c) => picked.has(c.id)).length;
            const isOpen = open === grp.id;
            return (
              <div key={grp.id} className={n ? "ms-fgroup on" : "ms-fgroup"}>
                <DialogButton
                  className="ms-own ms-fhead"
                  style={{ ...BTN, width: "100%", justifyContent: "space-between", display: "flex" }}
                  onClick={() => setOpen(isOpen ? null : grp.id)}
                >
                  <span>
                    {grp.title}
                    {n ? ` (${n})` : ""}
                  </span>
                  <span>{isOpen ? "▾" : "▸"}</span>
                </DialogButton>
                {isOpen ? (
                  <Focusable className="ms-opts" {...({ "flow-children": "vertical" } as any)}>
                    {grp.chips.map((c) => {
                      const on = picked.has(c.id);
                      const count = counts.get(c.id) ?? 0;
                      return (
                        <DialogButton
                          key={c.id}
                          className="ms-own ms-frow"
                          disabled={count === 0 && !on}
                          style={{
                            ...(on ? BTN_ON : BTN), width: "100%", fontSize: 14, padding: "8px 14px",
                            display: "flex", justifyContent: "space-between", opacity: count === 0 && !on ? 0.45 : 1,
                          }}
                          onClick={() => flip(c.id)}
                        >
                          <span>
                            {on ? "■ " : "□ "}
                            {c.label}
                          </span>
                          <span style={{ opacity: 0.7 }}>{count}</span>
                        </DialogButton>
                      );
                    })}
                  </Focusable>
                ) : null}
              </div>
            );
          })}
        </Focusable>
      </div>
    </ModalRoot>
  );
}
