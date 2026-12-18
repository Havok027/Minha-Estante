import { useEffect, useState } from "react";

/** Modo de edição do menu rápido, fora do componente: sobrevive a re-renderizações e só acaba em Concluir ou B. */
let editing = false;
const subs = new Set<() => void>();

export const isQamEditing = (): boolean => editing;

export function setQamEditing(on: boolean): void {
  if (editing === on) return;
  editing = on;
  subs.forEach((f) => f());
}

export function useQamEditing(): [boolean, (on: boolean) => void] {
  const [, bump] = useState(0);
  useEffect(() => {
    const f = () => bump((n) => n + 1);
    subs.add(f);
    return () => {
      subs.delete(f);
    };
  }, []);
  return [editing, setQamEditing];
}
