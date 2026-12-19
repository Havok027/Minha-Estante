const test = require("node:test");
const assert = require("node:assert");
const fs = require("node:fs");
const src = (f) => fs.readFileSync(`${__dirname}/../src/${f}`, "utf8");

test("Configurar regras: seções separadas e escopo por tela", () => {
  const r = src("RulesModal.tsx");
  assert.ok(r.includes('scope !== "decide"') && r.includes('scope !== "auto"'));
  assert.ok(r.includes("AUTO_RULES") && r.includes("DECIDE_RULES"));
  assert.ok(r.includes("rule_decide_new_days") && r.includes("rules_guide"));
  assert.ok(src("ConfirmList.tsx").includes('<RulesModal scope="decide" />'));
  assert.ok(!src("ConfirmList.tsx").includes("<RulesModal />"));
  assert.ok(src("DashPanel.tsx").includes('<RulesModal scope="all" />'));
});

test("cada regra liga/desliga em uma seção só", () => {
  const r = src("RulesModal.tsx");
  assert.ok(r.includes('AUTO_RULES = ["playing", "newopen", "ignored", "queue", "drop_play", "drop_queue", "live_idle", "uninstalled"]'));
  assert.ok(r.includes('DECIDE_RULES = ["finished", "ach", "dropped", "quick"]'));
});

test("títulos e guia prático nos 3 idiomas", () => {
  const i = src("i18n.tsx");
  for (const k of ["rules_sec_auto", "rules_sec_decide", "rules_guide", "guide_auto_1", "guide_decide_3", "rule_p_dnew_days"]) {
    assert.ok((i.match(new RegExp(`${k}:`, "g")) || []).length >= 3, k);
  }
});
