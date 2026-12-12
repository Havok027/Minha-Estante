const test = require("node:test");
const assert = require("node:assert");
const fs = require("node:fs");
const path = require("node:path");
const L = require("../src/dreamLogic.ts");

const src = (f) => fs.readFileSync(path.join(__dirname, "..", "src", f), "utf8");

test("link do Discord: [texto](link) com proteção de colchetes e parênteses", () => {
  assert.strictEqual(L.discordLink("ELDEN RING por R$ 134,50 (-33%) na Eneba", "https://isthereanydeal.com/game/elden-ring/info/"),
    "[ELDEN RING por R$ 134,50 (-33%) na Eneba](https://isthereanydeal.com/game/elden-ring/info/)");
  assert.strictEqual(L.discordLink("Jogo [Beta]", "https://x.com/a_(b)"), "[Jogo \\[Beta\\]](https://x.com/a_%28b%29)");
  assert.strictEqual(L.discordLink("A", "https://x.com/a b"), "[A](https://x.com/a%20b)");
});

test("endereço para compartilhar: IsThereAnyDeal ou, sem ele, a loja da Steam", () => {
  const base = { appid: 1245620, name: "J", added_at: 0, retail: 1, low_retail: null, low6_retail: null, steam_initial: null, steam_final: null, steam_discount: null, currency: "BRL", checked_at: 0, error: null };
  assert.strictEqual(L.shareUrl({ ...base, url: "https://isthereanydeal.com/game/x/info/" }), "https://isthereanydeal.com/game/x/info/");
  assert.strictEqual(L.shareUrl({ ...base, url: null }), "https://store.steampowered.com/app/1245620/");
});

test("botão de copiar ligado na janela de preços", () => {
  const page = src("DreamPage.tsx");
  assert.ok(page.includes("copyText(discordLink(") && page.includes("dream_copy_discord") && page.includes("shareUrl(g)"));
  assert.ok(src("i18n.tsx").split("dream_copy_discord").length === 4); // PT, EN e ES
});

const M = require("../src/chartMath.ts");

test("gráfico: eixo Y acompanha os preços da janela visível", () => {
  const prices = [300, 280, null, 250, 200, 190, 150, 140, 135, 134.5, 134.5, 134.5];
  const all = M.domainFor(prices, 0);
  const half = M.domainFor(prices, 6);
  assert.ok(all.hi > 300 && all.lo < 134.5 && all.lo >= 0);
  assert.ok(half.hi < 160 && half.hi > 150 && half.lo < 134.5); // só os últimos 6 meses
  const flat = M.domainFor([null, 100, 100], 0); // preço sempre igual: ainda sobra folga
  assert.ok(flat.lo < 100 && flat.hi > 100);
  assert.deepStrictEqual(M.domainFor([null, null], 0), { lo: 0, hi: 1 });
  const mid = M.lerpDomain({ lo: 0, hi: 10 }, { lo: 10, hi: 30 }, 0.5);
  assert.deepStrictEqual(mid, { lo: 5, hi: 20 });
});

test("gráfico: marcas do eixo redondas e dentro da faixa", () => {
  const { ticks, step } = M.niceTicks(120, 200, 4);
  assert.strictEqual(step, 20);
  assert.deepStrictEqual(ticks, [120, 140, 160, 180, 200]);
  const fine = M.niceTicks(9.2, 10.4, 4);
  assert.ok(fine.step < 1 && fine.ticks.every((v) => v >= 9.2 && v <= 10.4));
  assert.ok(M.niceTicks(5, 5, 4).ticks.length >= 1);
});

test("gráfico: o toque escolhe o ponto com preço mais perto", () => {
  const xs = [0, 10, 20, 30];
  const prices = [5, null, 7, 9];
  assert.strictEqual(M.nearestIndex(xs, prices, 0, 9), 0); // o mês 1 não tem preço: vai para o 0 (9 do 0, 11 do 2)
  assert.strictEqual(M.nearestIndex(xs, prices, 0, 14), 2);
  assert.strictEqual(M.nearestIndex(xs, prices, 2, 1), 2); // meses fora da janela visível são ignorados
  assert.strictEqual(M.nearestIndex(xs, [null, null, null, null], 0, 5), -1);
});

test("gráfico: meses certos em cada idioma, com o ano", () => {
  assert.deepStrictEqual(M.monthLabel("2026-09", "pt"), { name: "set", year: "2026" });
  assert.deepStrictEqual(M.monthLabel("2026-12", "en"), { name: "Dec", year: "2026" });
  assert.deepStrictEqual(M.monthLabel("2027-01", "es"), { name: "ene", year: "2027" });
  assert.strictEqual(M.monthLabel("", "pt"), null);
  assert.strictEqual(M.MONTH_NAMES.pt.length, 12);
});

test("gráfico: balão ao tocar, some ao soltar, e eixos próprios", () => {
  const c = src("PriceChart.tsx");
  assert.ok(c.includes("onPointerDown") && c.includes("onPointerUp") && c.includes("onPointerCancel") && c.includes("setSel(null)"));
  assert.ok(c.includes("nearestIndex") && c.includes("niceTicks") && c.includes("domainFor") && c.includes("monthLabel"));
  assert.ok(c.includes('preserveAspectRatio="xMidYMid meet"'));
  assert.ok(src("styles.ts").includes("touch-action: none"));
});
