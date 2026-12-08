const test = require("node:test");
const assert = require("node:assert");
const fs = require("node:fs");
const path = require("node:path");
const { MUSICS, scheduleMusic } = require("../src/music.ts");

const src = (f) => fs.readFileSync(path.join(__dirname, "../src", f), "utf8");
const param = { setValueAtTime() {}, linearRampToValueAtTime() {}, exponentialRampToValueAtTime() {} };
const node = () => ({ gain: param, frequency: { ...param }, connect: (n) => n, start() {}, stop() {} });

test("toda música agenda notas", () => {
  for (const m of MUSICS.filter((x) => x.id !== "mudo")) {
    let notes = 0;
    const ac = {
      currentTime: 0, sampleRate: 8000, createGain: node, createBiquadFilter: node, createBufferSource: node,
      createOscillator: () => (notes++, node()),
      createBuffer: (_c, n) => ({ getChannelData: () => new Float32Array(n) }),
    };
    scheduleMusic(ac, node(), m.id, 12);
    assert.ok(notes > 4, m.id);
  }
});

test("todo tema tem visual e nome nos três idiomas", () => {
  const credits = src("credits.ts");
  const ids = JSON.parse(credits.match(/THEMES: ThemeId\[\] = (\[.*?\]);/)[1]);
  assert.ok(ids.length >= 12);
  const i18n = src("i18n.tsx");
  for (const id of ids) {
    assert.ok(credits.includes(`  ${id}: {`), id);
    assert.strictEqual(i18n.split(`th_${id}: `).length - 1, 3, id);
  }
});
