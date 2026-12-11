const test = require("node:test");
const assert = require("node:assert");
const fs = require("node:fs");
const path = require("node:path");
const src = (f) => fs.readFileSync(path.join(__dirname, "../src", f), "utf8");

test("estante: toque longo não trava a rolagem", () => {
  const shelf = src("Shelf.tsx");
  assert.ok(shelf.includes("onScroll={onScroll}"), "rolar cancela o toque longo");
  assert.ok(shelf.includes("onPointerCancel={() => finish(false)}"));
  assert.ok(shelf.includes("onContextMenu="));
  assert.ok(src("styles.ts").includes("touch-action: pan-y"));
});

test("estante: layout aprovado no painel lateral", () => {
  const shelf = src("Shelf.tsx");
  for (const k of ['className="ms-gring"', "gauge_meta", "filter_sort", 'className="ms-tools"', "ms-sidecard", "<BatchPanel", "<BatchBar"]) {
    assert.ok(shelf.includes(k), k);
  }
  assert.ok(!shelf.includes('className="ms-filterbar"'), "Filtrar / Ordenar saiu do topo");
  assert.ok(src("styles.ts").includes("+ CSS_BATCH + CSS_SHELF_LOOK"));
  const i18n = src("i18n.tsx");
  for (const k of ["filter_sort", "gauge_meta"]) assert.strictEqual(i18n.split(`${k}: `).length - 1, 3, k);
});
