const test = require("node:test");
const assert = require("node:assert");
const fs = require("node:fs");
const src = (f) => fs.readFileSync(`${__dirname}/../src/${f}`, "utf8");

test("Para decidir: estado vazio com atalhos e aba sempre visível", () => {
  const c = src("ConfirmList.tsx");
  assert.ok(c.includes("ms-empty-rich") && c.includes("syncNow()") && c.includes("<RulesModal scope=\"decide\" />"));
  assert.ok(c.includes("disabled={!ids.length}"));
  assert.ok(src("EstantePage.tsx").includes("normalizeTabOrder(settings.tab_order)"));
});

test("Ignorar vai só para o Baú e Live service é um estado", () => {
  const c = src("ConfirmList.tsx");
  assert.ok(c.includes('ignoreCandidate(g.id)') && !c.includes("changeLive") && c.includes('"live", "dropped"'));
});

test("modo Editar: controles na barra superior, sem cobrir o conteúdo", () => {
  const s = src("styles.ts");
  assert.ok(s.includes(".ms-w.editing > .ms-panel, .ms-w.editing > .ms-tiles { padding-top: 46px"));
  assert.ok(s.includes("inset: 0 0 auto 0"));
});

test("Horas jogadas: média e pico em campos separados", () => {
  const h = src("HoursPage.tsx");
  assert.ok(!h.includes("` · ${t(\"chart_peak\")}"));
  assert.ok(h.includes('<span>{t("chart_avg")}'));
});

test("novos temas e músicas completos (efeito, aparência, nome nos 3 idiomas)", () => {
  const cr = src("credits.ts"), mu = src("music.ts"), i = src("i18n.tsx");
  for (const id of ["fogos", "relampago", "grade"]) {
    assert.ok(cr.includes(`theme === "${id}"`) && cr.includes(`  ${id}: {`));
    assert.strictEqual((i.match(new RegExp(`th_${id}:`, "g")) || []).length, 3);
  }
  for (const id of ["eletro", "folk", "espacial"]) assert.ok(mu.includes(`id === "${id}"`) && mu.includes(`id: "${id}"`));
  assert.strictEqual((i.match(/decide_empty_sub:/g) || []).length, 3);
  assert.strictEqual((i.match(/sync_btn:/g) || []).length, 3);
});
