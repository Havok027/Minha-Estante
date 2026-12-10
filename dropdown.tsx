import { Focusable } from "@decky/ui";
import { useState } from "react";
import type { ReactNode } from "react";
import { t } from "./i18n";
import type { FooterKeys } from "./shelfKeys";

interface Props<T> {
  label?: string;
  options: { data: T; label: string }[];
  selected: T;
  onChange: (value: T) => void;
  /** Mostra um botão "?" ao lado do rótulo (acessível por controle) que chama esta função. */
  onHelp?: () => void;
  /** Ícone no cabeçalho, texto fixo antes do valor e centralização (estilo dos botões do menu). */
  icon?: ReactNode;
  headPrefix?: string;
  center?: boolean;
  /** Legenda e atalhos X/Y do rodapé da estante também com o foco neste menu. */
  footer?: FooterKeys;
}

/**
 * Menu suspenso embutido (abre na própria tela, como "Geração de quadros" do Panel de Control):
 * cabeçalho com seta e, aberto, uma lista com ✓ à esquerda da opção marcada. B fecha a lista.
 */
export default function InlineDropdown<T>({ label, options, selected, onChange, onHelp, icon, headPrefix, center, footer }: Props<T>) {
  const [open, setOpen] = useState(false);
  const current = options.find((o) => o.data === selected);
  const close = open ? () => setOpen(false) : undefined;
  return (
    <div className="ms-idd">
      {label ? (
        <div className="ms-idd-labelrow">
          <span className="ms-idd-label">{label}</span>
          {onHelp ? (
            <Focusable
              className="ms-help"
              onActivate={onHelp}
              onClick={onHelp}
              onOKActionDescription={t("help")}
              {...({ "aria-label": t("help") } as any)}
            >
              ?
            </Focusable>
          ) : null}
        </div>
      ) : null}
      <Focusable
        className={`ms-idd-head${open ? " open" : ""}${center ? " center" : ""}`}
        onActivate={() => setOpen(!open)}
        {...({ onCancel: close, onCancelButton: close } as any)}
        {...(footer ?? {})}
      >
        <span className="ms-idd-val">
          {icon}
          <span>{headPrefix ? `${headPrefix} ${current?.label ?? ""}` : current?.label}</span>
          {center ? icon : null}
        </span>
        <span className="ms-idd-chev">{open ? "⌃" : "⌄"}</span>
      </Focusable>
      {open ? (
        <Focusable
          className="ms-idd-list"
          {...({ "flow-children": "vertical", onCancel: close, onCancelButton: close } as any)}
          {...(footer ?? {})}
        >
          {options.map((o) => {
            const on = o.data === selected;
            return (
              <Focusable
                key={String(o.data)}
                className={on ? "ms-idd-item on" : "ms-idd-item"}
                onActivate={() => {
                  onChange(o.data);
                  setOpen(false);
                }}
              >
                <span className="ms-idd-ck">{on ? "✓" : ""}</span>
                <span>{o.label}</span>
              </Focusable>
            );
          })}
        </Focusable>
      ) : null}
    </div>
  );
}
