const test = require("node:test");
const assert = require("node:assert");
const fs = require("node:fs");
const path = require("node:path");

const src = (f) => fs.readFileSync(path.join(__dirname, "..", "src", f), "utf8");

test("L1/R1 e L2/R2 usam os códigos do controle e só valem na tela Estilos", () => {
  const k = src("stylesKeys.ts");
  for (const [n, v] of [["BTN_L2", 28], ["BTN_R2", 29], ["BTN_L1", 30], ["BTN_R1", 31]]) {
    assert.ok(new RegExp(`export const ${n} = ${v};`).test(k), n);
  }
  assert.ok(k.includes("hasPadFocus(root.current)"));
  assert.ok(k.includes("Math.min(0, v.offset"));
  const page = src("StylesPage.tsx");
  assert.ok(page.includes("useStylesKeys(root"));
  assert.ok(page.includes("ref={root}"));
  // X (por horas) e a navegação padrão seguem como estavam
  assert.ok(page.includes("onSecondaryButton={() => setByHours(!byHours)}"));
});

test("a lógica de período e mês", () => {
  const k = src("stylesKeys.ts")
    .replace(/import[^;]+;/g, "")
    .replace(/export type[^;]+;|export interface StylesView \{[^}]+\}/g, "")
    .replace(/: (StylesKey|StylesView|Period\[\]|number|Record<string, number>)( \| null)?/g, "")
    .replace(/export function useStylesKeys[\s\S]*$/, "")
    .replace(/export /g, "")
    .replace(/<[A-Za-z, ]+>\(/g, "(");
  const m = new Function(`${k}; return { applyStylesKey, stylesKeyOf };`)();
  assert.equal(m.stylesKeyOf(31), "nextPeriod");
  assert.equal(m.stylesKeyOf(0), null);
  assert.deepEqual(m.applyStylesKey({ period: "month", offset: -2 }, "nextPeriod"), { period: "year", offset: 0 });
  assert.deepEqual(m.applyStylesKey({ period: "month", offset: 0 }, "prevPeriod"), { period: "all", offset: 0 });
  const same = { period: "month", offset: 0 };
  assert.equal(m.applyStylesKey(same, "nextMonth"), same); // nunca o futuro
  assert.deepEqual(m.applyStylesKey(same, "prevMonth"), { period: "month", offset: -1 });
  const all = { period: "all", offset: 0 };
  assert.equal(m.applyStylesKey(all, "prevMonth"), all);
});

test("nota explica o 0 h em Mês e Ano (PT/EN/ES)", () => {
  const i = src("i18n.tsx");
  assert.equal((i.match(/styles_note:/g) || []).length, 3);
  assert.ok(src("StylesPage.tsx").includes('view.period !== "all" ? <span className="ms-hint">{t("styles_note")}'));
});
