const test = require("node:test");
const assert = require("node:assert");
const fs = require("node:fs");
const path = require("node:path");

// Os atalhos X/Y da estante chegam pelo rodapé dos cards e pela leitura do controle (ver v01714.test.cjs).
test("a estante repassa o rodapé aos cards", () => {
  const read = (f) => fs.readFileSync(path.join(__dirname, "..", "src", f), "utf8");
  assert.ok(read("Shelf.tsx").includes("footer={footer}"));
  assert.ok(read("GameCard.tsx").includes("{...(footer ?? {})}"));
});
