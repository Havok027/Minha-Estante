/** Opções de menu suspenso com "✓" à esquerda do item selecionado (o ✓ some no botão fechado, via CSS). */
export function ddOptions<T>(list: { data: T; label: string }[], selected: T) {
  return list.map((o) => {
    const on = o.data === selected;
    return {
      data: o.data,
      label: (
        <span>
          <span className={on ? "ms-ddcheck" : "ms-ddsp"}>{on ? "✓" : ""}</span>
          {o.label}
        </span>
      ),
    };
  });
}
