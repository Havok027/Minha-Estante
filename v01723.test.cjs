const test = require("node:test");
const assert = require("node:assert");
const fs = require("node:fs");
const path = require("node:path");
const src = (f) => fs.readFileSync(path.join(__dirname, "../src", f), "utf8");

test("estados do menu rápido em 2x2", () => {
  assert.ok(src("GameDetail.tsx").includes("<StatusButtons game={game} list={list} grid2 />"));
  assert.ok(src("StatusButtons.tsx").includes('"ms-btnrow g2"'));
  assert.ok(src("styles.ts").includes(".ms-detail .ms-btnrow.g2 .ms-own"));
  assert.ok(src("GameWindow.tsx").includes("<StatusButtons game={game} list={ALL} wrap autoFocus />"));
});
