const test = require("node:test");
const assert = require("node:assert");
const fs = require("node:fs");
const src = (f) => fs.readFileSync(`${__dirname}/../src/${f}`, "utf8");

test("recap: dropdown de ano, seletores, preview e progresso", () => {
  const r = src("RecapModal.tsx");
  for (const k of ["<InlineDropdown", "<Stepper", "PreviewModal", "onSecondaryButton={preview}", "recap_making"]) assert.ok(r.includes(k), k);
  assert.ok(!r.includes("ms-chip"));
  assert.strictEqual(src("i18n.tsx").match(/recap_making:/g).length, 3);
});

test("efeitos novos nos temas e nas músicas", () => {
  assert.ok(src("credits.ts").includes("drawSparks(ctx, theme, t)"));
  assert.ok(src("music.ts").includes("addEcho(ac, master, dest, id)"));
});
