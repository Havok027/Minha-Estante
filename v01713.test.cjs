const test = require("node:test");
const assert = require("node:assert");
const fs = require("node:fs");
const path = require("node:path");
const ts = require("typescript");

const src = (f) => fs.readFileSync(path.join(__dirname, "..", "src", f), "utf8");
const load = (f) => {
  const out = ts.transpileModule(src(f), { compilerOptions: { module: ts.ModuleKind.CommonJS } }).outputText;
  const m = { exports: {} };
  new Function("module", "exports", "require", out)(m, m.exports, (n) => (n === "react" ? { useEffect() {}, useRef: (v) => ({ current: v }) } : require(n)));
  return m.exports;
};

test("X ordena, Y filtra e R2 alterna Capas/Lombadas; R1 fica livre para trocar de aba", () => {
  const { shelfKeyOf, BTN_X, BTN_Y, BTN_R2 } = load("shelfKeys.ts");
  assert.equal(shelfKeyOf(BTN_X), "sort");
  assert.equal(shelfKeyOf(BTN_Y), "filter");
  assert.equal(shelfKeyOf(BTN_R2), "view");
  assert.equal(shelfKeyOf(31), null); // R1 (ombro direito) continua trocando de aba
  assert.equal(shelfKeyOf(0), null);
});

test("a estante lê os botões com o foco em qualquer ponto da página", () => {
  const e = src("EstantePage.tsx");
  assert.ok(e.includes("useShelfKeys(pageRef"));
  assert.ok(e.includes('enabled: active === "all" || active === "library"'));
  assert.ok(e.includes('saveSetting("shelf_view", shelfView === "covers" ? "spines" : "covers")'));
  assert.ok(e.includes('<div ref={pageRef} className="ms-page'));
  const k = src("shelfKeys.ts");
  assert.ok(k.includes("RegisterForControllerInputMessages") && k.includes("el.contains(active)"));
});

test("o rodapé do Tabs só mostra a legenda, sem agir (evita trocar duas vezes)", () => {
  const e = src("EstantePage.tsx");
  assert.ok(e.includes("onSecondaryButton: () => undefined"));
  assert.ok(e.includes("onOptionsButton: () => undefined"));
  assert.ok(!src("Shelf.tsx").includes("footer"));
});
