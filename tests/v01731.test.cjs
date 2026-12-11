const test = require("node:test");
const assert = require("node:assert");
const fs = require("node:fs");
const path = require("node:path");

const src = (f) => fs.readFileSync(path.join(__dirname, "..", "src", f), "utf8");

test("Meu Sonho: grade e card não reaproveitam classes do Painel e da Sala de decisão", () => {
  const page = src("DreamPage.tsx");
  assert.ok(!page.includes("ms-dgrid") && !page.includes("ms-dcard"));
  assert.ok(page.includes("ms-dmgrid") && page.includes("ms-dmcard"));
});

test("widget do Painel: 4x3 por padrão, toque nos itens e botões, e seleção que segue o jogo", () => {
  const dash = src("DashPanel.tsx");
  assert.ok(dash.includes('dream: ["4x3", "2x3"]'));
  assert.ok(!dash.includes('{ id: "dream", size: "4x2" }'));
  const w = src("DreamWidget.tsx");
  assert.ok(w.includes("onActivate={() => pick(it.appid)}") && w.includes("onClick={() => pick(it.appid)}"));
  assert.ok(w.includes("onGamepadFocus"));
  assert.ok(/ms-dw-btn[\s\S]*onClick=\{open\}/.test(w));
  assert.ok(w.includes("showModal(<DreamDetail"));
});

test("capas do Meu Sonho tentam o endereço real e os servidores de reserva", () => {
  const c = src("DreamCover.tsx");
  assert.ok(c.includes("it.cover") && c.includes("it.header"));
  assert.ok(c.includes("onError"));
  assert.ok(c.includes("shared.akamai.steamstatic.com"));
});

test("gráfico compacto mantém a proporção", () => {
  const p = src("PriceChart.tsx");
  assert.ok(p.includes('"xMidYMid meet"'));
});
