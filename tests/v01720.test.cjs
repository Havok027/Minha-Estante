const test = require("node:test");
const assert = require("node:assert");
const fs = require("node:fs");
const path = require("node:path");
const src = (f) => fs.readFileSync(path.join(__dirname, "../src", f), "utf8");

test("Meu MP3 com o mesmo tamanho no Recap (v0.17.20)", () => {
  const r = src("RecapModal.tsx");
  assert.ok(r.includes('className="ms-rc-src"'));
  assert.ok(src("styles.ts").includes(".ms-rc-src { display: grid"));
});

test("vídeo do jogo com o layout do Recap", () => {
  const v = src("VideoModal.tsx");
  for (const k of ["<Stepper", "ms-rc-src", "ms-rc-act", "ms-rc-pvbox", "ms-rvx", "InlineDropdown", "switchSrc", "TRACKS.map", "canMake"]) assert.ok(v.includes(k), k);
  assert.ok(!v.includes("ms-vp"));
  const st = src("Stepper.tsx");
  assert.ok(st.includes("ms-rc-step"));
  assert.ok(!src("RecapModal.tsx").includes("function Stepper"));
});
