const test = require("node:test");
const assert = require("node:assert");
const fs = require("node:fs");
const path = require("node:path");
const ts = require("typescript");

const src = (f) => fs.readFileSync(path.join(__dirname, "..", "src", f), "utf8");
const load = (f) => {
  const out = ts.transpileModule(src(f), { compilerOptions: { module: ts.ModuleKind.CommonJS } }).outputText;
  const m = { exports: {} };
  const react = { useEffect() {}, useRef: (v) => ({ current: v }), useCallback: (f) => f, useMemo: (f) => f() };
  new Function("module", "exports", "require", out)(m, m.exports, (n) => (n === "react" ? react : require(n)));
  return m.exports;
};

test("X ordena, Y filtra e R2 alterna Capas/Lombadas; R1 fica livre para trocar de aba", () => {
  const { shelfKeyOf, BTN_X, BTN_Y, BTN_R2 } = load("shelfKeys.ts");
  assert.equal(shelfKeyOf(BTN_X), "sort");
  assert.equal(shelfKeyOf(BTN_Y), "filter");
  assert.equal(shelfKeyOf(BTN_R2), "view");
  assert.equal(shelfKeyOf(31), null);
  assert.equal(shelfKeyOf(0), null);
});

test("os dois caminhos juntos disparam uma vez só (rodapé + leitura do controle)", () => {
  const { useShelfKeys } = load("shelfKeys.ts");
  let sorts = 0;
  const footer = useShelfKeys({ current: null }, {
    enabled: true, sort: () => sorts++, filter() {}, view() {}, sortLabel: "Ordem", filterLabel: "Filtro",
  });
  footer.onSecondaryButton();
  footer.onSecondaryButton(); // chegou também pelo outro caminho, na mesma pressão
  assert.equal(sorts, 1);
  assert.equal(footer.onSecondaryActionDescription, "Ordem");
  assert.equal(footer.onOptionsActionDescription, "Filtro");
});

test("fora de Minha coleção e do Baú nada dispara", () => {
  const { useShelfKeys } = load("shelfKeys.ts");
  let n = 0;
  const footer = useShelfKeys({ current: null }, {
    enabled: false, sort: () => n++, filter: () => n++, view: () => n++, sortLabel: "", filterLabel: "",
  });
  footer.onSecondaryButton();
  footer.onOptionsButton();
  assert.equal(n, 0);
});

test("o foco é reconhecido pela marca gpfocus do Steam, e janelas ficam de fora", () => {
  const k = src("shelfKeys.ts");
  assert.ok(k.includes('querySelector(".gpfocus, .gpfocuswithin")'));
  assert.ok(k.includes("RegisterForControllerInputMessages"));
  assert.ok(k.includes("!hasPadFocus(root.current)"));
});

test("a estante liga o rodapé nos cards, na grade, na busca, nas visualizações e nas ações", () => {
  const shelf = src("Shelf.tsx");
  assert.ok(shelf.includes("footer={footer}"));
  // v0.17.26: a grade recebe o rodapé com o B da seleção em lote (keys = footer + cancelar)
  assert.ok(shelf.includes('"flow-children": "grid" } as any)} {...(keys ?? {})}'));
  assert.ok(shelf.includes('"flow-children": "horizontal" } as any)} {...(footer ?? {})}'));
  assert.ok(shelf.includes("onClick={a.run} footer={footer}")); // v0.17.29: seguido de tone (ação principal e alerta)
  assert.ok(src("GameCard.tsx").includes("{...(footer ?? {})}"));
  const e = src("EstantePage.tsx");
  assert.ok(e.includes('enabled: active === "all" || active === "library"'));
  assert.ok(e.includes('saveSetting("shelf_view", nextOf(SHELF_VIEWS, shelfView))')); // v0.17.29: Capas, Lista e Lombadas
  assert.ok(e.includes("footer={footer}"));
});
