const test = require("node:test");
const assert = require("node:assert");
const fs = require("node:fs");
const path = require("node:path");

const src = (f) => fs.readFileSync(path.join(__dirname, "..", "src", f), "utf8");

test("a legenda X/Y está em todos os pontos de foco da estante", () => {
  const shelf = src("Shelf.tsx");
  assert.ok(shelf.includes("icon={<FaSortAmountDown />} footer={footer}"));
  assert.ok(shelf.includes("icon={<FaFilter />} footer={footer}"));
  // v0.17.29: os três modos (Capas, Lista, Lombadas) saem de VIEW_BTNS e cada botão leva o rodapé
  assert.ok(shelf.includes("onClick={() => onView(v)}"));
  assert.ok(/onClick=\{\(\) => onView\(v\)\}\s*\{\.\.\.\(footer \?\? \{\}\)\}/.test(shelf));
  const d = src("dropdown.tsx");
  assert.equal((d.match(/\{\.\.\.\(footer \?\? \{\}\)\}/g) || []).length, 2); // cabeçalho e lista aberta
});
