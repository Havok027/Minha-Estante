const test = require("node:test");
const assert = require("node:assert");
const fs = require("node:fs");
const path = require("node:path");
const L = require("../src/dreamLogic.ts");
const src = (f) => fs.readFileSync(path.join(__dirname, "../src", f), "utf8");

const item = (o) => ({ appid: 1, name: "J", added_at: 0, retail: null, retail_shop: null, regular: null, cut: null, low_1y: null, low_retail: null,
  low6_retail: null, low12: null, steam_initial: null, steam_final: null, steam_discount: null, currency: "BRL", url: null, checked_at: 0, error: null, ...o });

test("Meu Sonho: preço único, desconto e filtros", () => {
  const a = item({ appid: 1, retail: 134.5, regular: 199.9, cut: 33, retail_shop: "Eneba" });
  assert.strictEqual(L.bestCut(a), 33);
  assert.strictEqual(L.bestCut(item({ steam_discount: 20 })), 20);
  assert.strictEqual(L.bestCut(item({})), 0);
  assert.ok(L.onSale(a) && !L.onSale(item({ retail: 50 })));
  assert.ok(L.atLow(item({ retail: 100, low_1y: 99 })));
  assert.ok(L.atLow(item({ retail: 100, low12: 99 })));
  assert.ok(!L.atLow(item({ retail: 150, low_1y: 99 })));
  assert.ok(!L.atLow(item({ retail: 100 })));
  const list = [a, item({ appid: 2, retail: 50, cut: 30 }), item({ appid: 3, retail: 100, low_1y: 100 })];
  assert.strictEqual(L.applyDreamFilter(list, "all").length, 3);
  assert.deepStrictEqual(L.applyDreamFilter(list, "sale").map((x) => x.appid), [1, 2]);
  assert.deepStrictEqual(L.applyDreamFilter(list, "low").map((x) => x.appid), [3]);
  assert.deepStrictEqual(L.topDeals([item({ appid: 2, retail: 50, cut: 30 }), a, item({ appid: 9 })], 2).map((x) => x.appid), [1, 2]); // maior desconto primeiro, sem preço fica de fora
  assert.strictEqual(L.topDeals([a, item({ appid: 2, retail: 50, cut: 90 }), item({ appid: 4, retail: 60, cut: 5, promo: 1 })], 1)[0].appid, 4); // alerta ativo na frente
});

test("Meu Sonho: série mensal de 6 e 12 meses com lacunas e mês atual", () => {
  const now = new Date(2026, 11, 11); // 11/12/2026
  const pts = [
    { day: "2026-07-03", price: 199 },
    { day: "2026-07-20", price: 180 },
    { day: "2026-09-01", price: 128 },
    { day: "2025-01-01", price: 1 }, // fora da janela
  ];
  const s12 = L.monthlySeries(pts, now, 134.5);
  assert.strictEqual(s12.length, 12);
  assert.strictEqual(s12[0].key, "2026-01");
  assert.strictEqual(s12[11].key, "2026-12");
  assert.strictEqual(s12[11].price, 134.5);
  const s = s12.slice(-6);
  assert.deepStrictEqual(s.map((m) => m.key), ["2026-07", "2026-08", "2026-09", "2026-10", "2026-11", "2026-12"]);
  assert.deepStrictEqual([s[0].price, s[1].price, s[2].price], [180, null, 128]);
  assert.strictEqual(L.lowOf(s), 128);
  assert.strictEqual(L.filledMonths(s), 3); // jul, set e dez
  assert.strictEqual(L.monthlySeries(pts, now, null, 6).length, 6);
  assert.strictEqual(L.lowOf(L.monthlySeries([], now)), null);
  assert.ok(L.formatMoney(134.5, "BRL").includes("134,50"));
  assert.strictEqual(L.formatMoney(null, "BRL"), "—");
});

test("Meu Sonho: ligado na aba, no Painel, no jogo e no painel lateral", () => {
  assert.ok(src("tabOrder.ts").includes('"dream"'));
  const page = src("EstantePage.tsx");
  assert.ok(page.includes("<DreamPage />") && page.includes('"tab_dream"'));
  const dash = src("DashPanel.tsx");
  assert.ok(dash.includes("<DreamWidget") && dash.includes("v: 4") && dash.includes('dream: ["4x3"'));
  assert.ok(src("GameWindow.tsx").includes("<DreamDetail"));
  const w = src("DreamWidget.tsx");
  assert.ok(w.includes('requestTab("dream")') && w.includes("DreamPriceBlock"));
  const d = src("DreamPage.tsx");
  for (const k of ["dream_add", "dream_refresh", "dream_f_${f}", "dream_attrib_itad", "removeDream", "dream_cache_note", "dream_building"]) {
    assert.ok(d.includes(k), k);
  }
  assert.ok(!d.toLowerCase().includes("gg.deals"));
  assert.ok(src("PriceChart.tsx").includes("C_PRICE") && !src("PriceChart.tsx").includes("C_KEYSHOP"));
  assert.ok(src("api.ts").includes('"dream_refresh"') && src("dreamStore.ts").includes('"dream_updated"'));
  assert.ok(src("store.ts").includes("disposeDream()"));
  assert.ok(src("styles.ts").includes("CSS_SHELF_LOOK + CSS_DREAM"));
});

test("estante: painel lateral aprovado com os três modos e tons de ação", () => {
  const s = src("Shelf.tsx");
  for (const k of ["VIEW_BTNS", '"list"', 'tone={a.id === "sync" ? "primary" : a.id === "reset_hours" ? "warn" : undefined}', "ms-grid-list"]) assert.ok(s.includes(k), k);
  assert.ok(src("types.ts").includes('"covers" | "list" | "spines"'));
  assert.ok(src("GameCard.tsx").includes('view === "list"'));
  assert.ok(src("ui.tsx").includes("ms-tone-"));
  const css = src("styles.ts");
  for (const k of [".ms-tone-primary", ".ms-tone-warn", ".ms-seg3", ".ms-lrow"]) assert.ok(css.includes(k), k);
});

test("i18n: chaves do Meu Sonho nos três idiomas", () => {
  const i18n = src("i18n.tsx");
  const used = new Set();
  for (const f of ["DreamPage.tsx", "DreamWidget.tsx", "PriceChart.tsx", "GameWindow.tsx"]) {
    for (const m of src(f).matchAll(/t\("((?:dream|tab_dream|view_list)[a-z_0-9]*)"/g)) used.add(m[1]);
  }
  for (const k of ["dream_err_bad_key", "dream_err_rate_limit", "dream_err_network", "dream_f_all", "dream_f_sale", "dream_f_low", "view_list"]) used.add(k);
  assert.ok(used.size > 30);
  for (const k of used) assert.strictEqual(i18n.split(`${k}: `).length - 1, 3, k);
});
