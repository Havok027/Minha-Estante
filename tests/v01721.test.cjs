const test = require("node:test");
const assert = require("node:assert");
const fs = require("node:fs");
const path = require("node:path");
const { DEFAULT_TABS, normalizeTabOrder, moveTab } = require("../src/tabOrder.ts");
const src = (f) => fs.readFileSync(path.join(__dirname, "../src", f), "utf8");

test("ordem das abas: validação e movimento", () => {
  assert.deepStrictEqual(normalizeTabOrder(undefined), DEFAULT_TABS);
  assert.deepStrictEqual(normalizeTabOrder("x{"), DEFAULT_TABS);
  assert.deepStrictEqual(normalizeTabOrder('["library","library","zz","overview"]'), ["library", "overview", "decide", "all", "dream"]);
  assert.deepStrictEqual(moveTab(DEFAULT_TABS, 0, 1), ["decide", "overview", "all", "library", "dream"]);
  assert.deepStrictEqual(moveTab(DEFAULT_TABS, 0, -1), DEFAULT_TABS);
  assert.deepStrictEqual(moveTab(DEFAULT_TABS, 4, 1), DEFAULT_TABS);
});

test("ordem das abas ligada na página, no QAM e no backend", () => {
  assert.ok(src("EstantePage.tsx").includes("normalizeTabOrder(settings.tab_order)"));
  assert.ok(src("QamPanel.tsx").includes("TabOrderModal"));
  assert.ok(src("store.ts").includes("saveTabOrder") && src("api.ts").includes('"set_tab_order"'));
  const i18n = src("i18n.tsx");
  for (const k of ["tabs_order", "tabs_order_hint", "tabs_order_up", "tabs_order_down", "tabs_order_reset"]) assert.strictEqual(i18n.split(`${k}: `).length - 1, 3, k);
});

test("topo do Painel: só classes e CSS", () => {
  const d = src("DashPanel.tsx");
  for (const k of ["ms-pseg", "ms-dp-actions", "ms-rc-hl", "RECAP_ROUTE", "RulesModal"]) assert.ok(d.includes(k), k);
  assert.ok(src("styles.ts").includes(".ms-dp-head .ms-pseg"));
});
