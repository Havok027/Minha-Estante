const test = require("node:test");
const assert = require("node:assert");
const fs = require("node:fs");
const path = require("node:path");
const { toggleId, pruneIds, allSelected, buildOp, cleanIds, BATCH_STATUSES, BATCH_HOLD_MS, DRAG_ARM_MS } = require("../src/batchLogic.ts");
const src = (f) => fs.readFileSync(path.join(__dirname, "../src", f), "utf8");

test("lote: lógica pura", () => {
  assert.deepStrictEqual(toggleId([1, 2], 3), [1, 2, 3]);
  assert.deepStrictEqual(toggleId([1, 2, 3], 2), [1, 3]);
  const sel = [1, 2];
  assert.strictEqual(pruneIds(sel, [1, 2, 5]), sel); // nada saiu: mesma referência
  assert.deepStrictEqual(pruneIds([1, 2, 9], [2, 1]), [1, 2]);
  assert.ok(allSelected([2, 1], [1, 2]));
  assert.ok(!allSelected([], []));
  assert.ok(!allSelected([1], [1, 2]));
  assert.strictEqual(buildOp(null, null), null);
  assert.deepStrictEqual(buildOp("queue", null), { status: "queue" });
  assert.deepStrictEqual(buildOp("live", "switch"), { status: "live", platform: "switch" });
  assert.deepStrictEqual(cleanIds([3, 3, -1, 0, 1.5, 4]), [3, 4]);
  assert.deepStrictEqual(BATCH_STATUSES, ["playing", "finished", "platinum", "queue", "live", "dropped"]);
  assert.ok(BATCH_HOLD_MS >= 600 && BATCH_HOLD_MS <= 800 && DRAG_ARM_MS < BATCH_HOLD_MS);
});

test("lote: mesmo componente na Coleção e no Baú", () => {
  const shelf = src("Shelf.tsx");
  for (const k of ["useBatch(ids)", "usePadHold(main", "<BatchBar", "<BatchPanel", "selecting={batch.active}", "BATCH_HOLD_MS", "cancelKeys(batch)"]) assert.ok(shelf.includes(k), k);
  assert.ok(!src("EstantePage.tsx").includes("BatchPanel")); // a página não duplica nada
  const card = src("GameCard.tsx");
  assert.ok(card.includes("ms-bcheck") && card.includes("a.selected === b.selected"));
  const panel = src("BatchPanel.tsx");
  for (const k of ["batch_off_confirm", "applyBatch", "InlineDropdown", "batch_cancel", "BATCH_STATUSES"]) assert.ok(panel.includes(k), k);
  const press = src("batchPress.ts");
  assert.ok(press.includes("RegisterForControllerInputMessages") && press.includes("BTN_A = 0"));
  assert.ok(src("api.ts").includes('"batch_update"') && src("store.ts").includes("export async function applyBatch"));
  assert.ok(src("styles.ts").includes("CSS_V01711 + CSS_BATCH"));
  const i18n = src("i18n.tsx");
  for (const k of ["batch_title", "batch_bar", "batch_all", "batch_none", "batch_state", "batch_platform", "batch_keep", "batch_off", "batch_off_confirm", "batch_apply", "batch_cancel", "batch_toggle", "batch_hint", "batch_pick", "batch_done", "batch_off_done", "batch_fail"]) {
    assert.strictEqual(i18n.split(`${k}: `).length - 1, 3, k);
  }
});
