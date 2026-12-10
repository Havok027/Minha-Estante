const test = require("node:test");
const assert = require("node:assert");
const fs = require("node:fs");
const path = require("node:path");

// Substituído na v0.17.14: os atalhos da estante agora têm dois caminhos (ver v01714.test.cjs).
test("os atalhos da estante usam useShelfKeys", () => {
  const e = fs.readFileSync(path.join(__dirname, "..", "src", "EstantePage.tsx"), "utf8");
  assert.ok(e.includes("useShelfKeys(pageRef"));
});
