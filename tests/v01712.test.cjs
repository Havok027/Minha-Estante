const test = require("node:test");
const assert = require("node:assert");
const fs = require("node:fs");
const path = require("node:path");

const src = (f) => fs.readFileSync(path.join(__dirname, "..", "src", f), "utf8");

test("X e Y do rodapé chegam aos cards, à grade, ao painel lateral e à busca", () => {
  const shelf = src("Shelf.tsx");
  assert.ok(shelf.includes("footer={footer}"));
  assert.ok(shelf.includes('"flow-children": "grid" } as any)} {...(footer ?? {})}'));
  assert.ok(shelf.includes('"flow-children": "horizontal" } as any)} {...(footer ?? {})}'));
  assert.ok(shelf.includes("onClick={a.run} footer={footer}"));
  assert.ok(src("GameCard.tsx").includes("{...(footer ?? {})}"));
  assert.ok(src("ui.tsx").includes("{...(footer ?? {})}"));
});

test("o objeto do rodapé só muda quando os rótulos mudam", () => {
  const e = src("EstantePage.tsx");
  assert.ok(e.includes("[sortLabel, filterLabel]"));
  assert.ok(e.includes("nav.current.nextSort()") && e.includes("nav.current.nextFilter()"));
  assert.ok(e.includes("footer={footer}"));
});
