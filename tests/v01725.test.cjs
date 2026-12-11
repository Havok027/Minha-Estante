const test = require("node:test");
const assert = require("node:assert");
const fs = require("node:fs");
const path = require("node:path");
const src = (f) => fs.readFileSync(path.join(__dirname, "../src", f), "utf8");

test("regras do filtro automático em tópicos, separadas das sugestões", () => {
  const r = src("RulesModal.tsx");
  for (const k of ["AUTO_TOPICS", "ms-topic", "ms-rules-sep", "drop_play", "drop_queue", "rule_auto_drop_play_days", "rule_auto_drop_queue_days", "g_a_dropplay_h", "g_a_dropqueue_h", "g_a_new_h"]) assert.ok(r.includes(k), k);
  assert.ok(src("styles.ts").includes(".ms-topic-rule"));
  const i = src("i18n.tsx");
  for (const k of ["rule_newopen", "rule_drop_play", "rule_drop_queue", "rule_p_dropplay", "rule_d_dropplay", "rule_p_dropqueue", "rule_d_dropqueue", "rules_topic_playing", "rules_topic_queue", "rules_topic_drop", "g_a_new_w", "g_a_dropplay_w", "g_a_dropplay_r", "g_a_dropqueue_w", "g_a_dropqueue_r", "auto_dropped_one"]) assert.strictEqual(i.split(`${k}: `).length - 1, 3, k);
  assert.ok(!/Desisti nunca é automático/.test(i));
});

test("notificação de Desisti automático", () => {
  const s = src("store.ts");
  assert.ok(s.includes('g.status === "dropped"') && s.includes("auto_dropped_one") && s.includes("rule_auto_drop_play_days"));
});
