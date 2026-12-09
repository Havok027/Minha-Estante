const test = require("node:test");
const assert = require("node:assert");
const fs = require("node:fs");
const { libraryGroups, groupCounts, applyView, FILTERS } = require("../src/logic.ts");
const src = (f) => fs.readFileSync(`${__dirname}/../src/${f}`, "utf8");

const g = (id, status, extra = {}) => ({ id, name: `J${id}`, platform: "steam", status, playtime_min: 0, last_played: 0, sort_order: id, hltb_dismissed: 0, ...extra });

test("grupos da Biblioteca somam o total, um grupo por jogo", () => {
  const games = [
    g(1, "playing"), g(2, "platinum"), g(3, "dropped"), g(4, null, { playtime_min: 90 }),
    g(5, null), g(6, null, { hltb_dismissed: 1, playtime_min: 90 }), g(7, null, { playtime_min: 5 }), g(8, null),
  ];
  const cands = [{ id: 4, auto: false }, { id: 5, auto: true }];
  const groups = libraryGroups(games, cands);
  const n = groupCounts(groups);
  assert.deepStrictEqual(n, { shelf: 2, dropped: 1, decide: 1, auto: 1, ignored: 1, low: 1, never: 1 });
  assert.strictEqual(Object.values(n).reduce((a, b) => a + b, 0), games.length);
});

test("filtros por grupo na Biblioteca", () => {
  const games = [g(1, null, { playtime_min: 5 }), g(2, null), g(3, "playing")];
  const groups = libraryGroups(games, []);
  assert.deepStrictEqual(applyView(games, "all", "g_low", "manual", groups).map((x) => x.id), [1]);
  assert.deepStrictEqual(applyView(games, "all", "g_never", "manual", groups).map((x) => x.id), [2]);
  assert.ok(FILTERS.includes("g_decide") && FILTERS.includes("g_ignored"));
});

test("Configurar regras: valores ajustáveis, restaurar padrões e ignorados", () => {
  const r = src("RulesModal.tsx");
  for (const k of ["rule_auto_play_h", "rule_auto_play_days", "rule_new_days", "rule_min_min", "rule_drop_days", "rule_drop_h"]) {
    assert.ok(r.includes(k), k);
  }
  assert.ok(r.includes("rules_defaults") && r.includes("restoreIgnored"));
});

test("textos novos nos 3 idiomas", () => {
  const i = src("i18n.tsx");
  for (const k of ["lib_breakdown", "grp_low", "grp_never", "grp_auto", "grp_ignored", "grp_decide", "rules_values", "rule_p_play_h", "rule_p_drop_h"]) {
    assert.strictEqual((i.match(new RegExp(`${k}:`, "g")) || []).length, 3, k);
  }
});

test("leitura da Steam traz o tempo das últimas duas semanas", () => {
  assert.ok(src("api.ts").includes("minutes_playtime_last_two_weeks"));
});
