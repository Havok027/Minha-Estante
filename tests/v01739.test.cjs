const test = require("node:test");
const assert = require("node:assert");
const fs = require("node:fs");
const path = require("node:path");
const L = require("../src/dreamLogic.ts");
const src = (f) => fs.readFileSync(path.join(__dirname, "../src", f), "utf8");

const item = (o) => ({ appid: 1, name: "J", added_at: 0, retail: null, retail_shop: null, regular: null, cut: null, low_1y: null, low_retail: null,
  low6_retail: null, low12: null, steam_initial: null, steam_final: null, steam_discount: null, currency: "BRL", url: null, checked_at: 0, error: null, ...o });

const LIST = [
  item({ appid: 1, name: "Zelda", retail: 100, cut: 10 }),
  item({ appid: 2, name: "árvore", retail: 40, cut: 60 }),
  item({ appid: 3, name: "Barony" }), // sem preço
  item({ appid: 4, name: "Absolum", retail: 40, cut: 30 }),
];

test("Meu Sonho: ordem Recentes, Menor preço, Maior desconto e A–Z", () => {
  assert.deepStrictEqual(L.DREAM_SORTS, ["recent", "price", "cut", "az"]);
  const ids = (s) => L.sortDream(LIST, s).map((x) => x.appid);
  assert.deepStrictEqual(ids("recent"), [1, 2, 3, 4]); // ordem recebida (mais recentes primeiro)
  assert.deepStrictEqual(ids("price"), [4, 2, 1, 3]); // empate de preço por nome; sem preço no fim
  assert.deepStrictEqual(ids("cut"), [2, 4, 1, 3]); // 60%, 30%, 10%; sem preço no fim
  assert.deepStrictEqual(ids("az"), [4, 2, 3, 1]); // sem diferenciar acento/caixa
  assert.deepStrictEqual(LIST.map((x) => x.appid), [1, 2, 3, 4]); // não altera a lista original
});

test("Meu Sonho: menus de ordem e filtro e atalhos X/Y ligados à aba", () => {
  const page = src("DreamPage.tsx");
  assert.ok(page.includes("DREAM_SORTS.map") && page.includes("FaSortAmountDown") && page.includes("FaFilter"));
  assert.ok(page.includes("sortDream(applyDreamFilter(d.items, filter), sort)"));
  const e = src("EstantePage.tsx");
  assert.ok(e.includes('active === "all" || active === "library" || isDream'));
  assert.ok(e.includes("setDreamSort((s) => nextOf(DREAM_SORTS, s))") && e.includes("setDreamFilter((f) => nextOf(DREAM_FILTERS, f))"));
  assert.ok(!e.includes('id === "dream" ? undefined'));
  const i = src("i18n.tsx");
  assert.equal((i.match(/dream_s_price:/g) || []).length, 3);
  assert.equal((i.match(/dream_s_cut:/g) || []).length, 3);
});
