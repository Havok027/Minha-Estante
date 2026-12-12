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

test("v0.17.33: um botão no widget, preço único com loja, alertas configuráveis e gráfico 6m/1 ano animado", () => {
  const w = src("DreamWidget.tsx");
  assert.ok(!w.includes("keyshop") && w.includes("topDeals(d.items, 4)") && w.includes("retail_shop"));
  const page = src("DreamPage.tsx");
  assert.ok(!page.includes("ms-gring") && page.includes("ms-dfeat-price") && page.includes("dream_featured"));
  assert.ok(!page.includes("keyshop") && !page.includes("Keyshop"));
  assert.ok(/closeModal\?\.\(\);[\s\S]{0,80}openWeb\(it\.url/.test(page)); // fecha a janela antes de abrir o site
  assert.ok(page.includes("DreamAlertsModal") && page.includes("dream_alerts") && page.includes("alert_min_cut") && page.includes("alert_low1y"));
  assert.ok(page.includes("RangeToggle") && page.includes("dream_r${r}") && page.includes("TargetRow"));
  const chart = src("PriceChart.tsx");
  assert.ok(chart.includes("requestAnimationFrame") && chart.includes("clipPath"));
  const idx = src("index.tsx");
  assert.ok(idx.includes('"dream_alert"') && idx.includes("toaster.toast") && idx.includes('removeEventListener("dream_alert"'));
});
