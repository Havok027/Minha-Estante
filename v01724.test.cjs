const test = require("node:test");
const assert = require("node:assert");
const fs = require("node:fs");
const path = require("node:path");
const src = (f) => fs.readFileSync(path.join(__dirname, "../src", f), "utf8");

test("regra Ignorado → Jogando na tela de regras", () => {
  const r = src("RulesModal.tsx");
  assert.ok(r.includes('"rule_ignored_h"') && r.includes('"ignored"') && r.includes("g_a_ign_h"));
  const i = src("i18n.tsx");
  for (const k of ["rule_ignored", "rule_p_ign_h", "rule_d_ign_h", "g_a_ign_h", "g_a_ign_w", "g_a_ign_r", "auto_moved_title", "auto_moved_one", "auto_moved_ignored", "auto_moved_many"]) assert.strictEqual(i.split(`${k}: `).length - 1, 3, k);
});

test("notificação da Steam quando o filtro muda o estado", () => {
  const s = src("store.ts");
  for (const k of ["notifyAutoMoves(before, games)", "g.auto_status", "auto_moved_many", "auto_moved_ignored", "moved.length > 3"]) assert.ok(s.includes(k), k);
  assert.ok(s.includes("const before = loaded ? games : null")); // primeira carga não notifica
});
