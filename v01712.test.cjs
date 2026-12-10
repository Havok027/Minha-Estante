const test = require("node:test");
const assert = require("node:assert");
const fs = require("node:fs");
const path = require("node:path");

// A v0.17.12 ligava X/Y nos cards pelo rodapé e não funcionou; a v0.17.13 trocou por leitura direta do controle
// (ver v01713.test.cjs). Este teste só garante que a ligação antiga não voltou.
test("o rodapé dos cards foi removido em favor de useShelfKeys", () => {
  const read = (f) => fs.readFileSync(path.join(__dirname, "..", "src", f), "utf8");
  assert.ok(!read("Shelf.tsx").includes("footer"));
  assert.ok(!read("GameCard.tsx").includes("footer"));
  assert.ok(read("EstantePage.tsx").includes("useShelfKeys"));
});
