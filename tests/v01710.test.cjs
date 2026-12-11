const test = require("node:test");
const assert = require("node:assert");
const fs = require("node:fs");
const src = (f) => fs.readFileSync(`${__dirname}/../src/${f}`, "utf8");
const count = (s, k) => (s.match(new RegExp(`\\b${k}:`, "g")) || []).length;

test("guia prático: botão amarelo, sem '?' e com valores atuais", () => {
  const r = src("RulesModal.tsx");
  assert.ok(r.includes('statusBtn("#fbbf24"'));
  assert.ok(!r.includes("? {t(\"rules_guide\")}"));
  assert.ok(r.includes("keys.length > 0 && keys.every"));
  assert.ok(r.includes("t(`rule_${r}`, vars)"));
});

test("HelpModal mostra subtítulos das regras", () => {
  const h = src("HelpModal.tsx");
  assert.ok(h.includes('l.startsWith("## ")'));
});

test("textos novos completos nos 3 idiomas", () => {
  const i = src("i18n.tsx");
  const keys = [
    "rule_d_play_h", "rule_d_play_days", "rule_d_new_days", "rule_d_dnew_days", "rule_d_min_min", "rule_d_drop_days", "rule_d_drop_h",
    "g_a_playing_w", "g_a_playing_r", "g_a_queue_w", "g_a_never_w", "g_d_new_w", "g_d_min_r", "g_d_fin_w", "g_d_drop_w", "g_d_play_r", "g_d_end",
    "guide_off", "rule_quick", "rule_dropped",
  ];
  for (const k of keys) assert.ok(count(i, k) >= 3, k);
  for (const k of ["rules_sec_auto", "rules_sec_decide", "guide_auto_title", "guide_decide_title"]) assert.ok(count(i, k) >= 3, k);
});

test("cada valor da tela tem descrição", () => {
  const r = src("RulesModal.tsx");
  assert.strictEqual((r.match(/desc: "rule_d_/g) || []).length, 10);
});
