import { DialogButton } from "@decky/ui";
import type { CSSProperties, ReactNode } from "react";
import { CSS_ALL } from "./styles";
import { BTN, BTN_ON } from "./theme";

/** Atalhos do rodapé da estante: X troca a ordem, Y troca o filtro. */
export interface FooterKeys {
  onSecondaryButton: () => void;
  onSecondaryActionDescription: string;
  onOptionsButton: () => void;
  onOptionsActionDescription: string;
}

interface BtnProps {
  children: ReactNode;
  onClick?: () => void;
  disabled?: boolean;
  on?: boolean;
  autoFocus?: boolean;
  style?: CSSProperties;
  label?: string;
  /** Texto longo: altura livre, alinhado à esquerda e com quebra de linha (listas de resultados). */
  wide?: boolean;
  /** Ícone discreto antes do texto. */
  icon?: ReactNode;
  /** Botões X/Y do rodapé (ordem e filtro) para valerem também com o foco neste botão. */
  footer?: FooterKeys;
}

/** Botão padrão (vidro + foco luminoso) para QAM e modais: no lugar do ButtonItem, que não recebe o estilo de foco. */
export function GButton({ children, onClick, disabled, on, autoFocus, style, label, wide, icon, footer }: BtnProps) {
  return (
    <DialogButton
      className={`ms-own ms-glow${wide ? " ms-opt" : ""}${on ? " ms-on" : ""}`}
      {...(autoFocus ? ({ autoFocus: true } as any) : {})}
      disabled={disabled}
      aria-label={label}
      style={{ ...(on ? BTN_ON : BTN), opacity: disabled ? 0.5 : 1, ...style }}
      onClick={onClick}
      {...(footer ?? {})}
    >
      {icon}
      {children}
    </DialogButton>
  );
}

/** Aplica o visual do plugin dentro de um modal. */
export function Skin({ children }: { children: ReactNode }) {
  return (
    <div className="ms-glass-scope ms-modal">
      <style>{CSS_ALL}</style>
      {children}
    </div>
  );
}
