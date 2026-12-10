const test = require("node:test");
const assert = require("node:assert");
const fs = require("node:fs");
const path = require("node:path");
const { TRACKS, MUSICS, initialSrc, effectiveMusic, canMake, isTrack } = require("../src/music.ts");
const src = (f) => fs.readFileSync(path.join(__dirname, "../src", f), "utf8");

test("fonte da música: trilhas e MP3 separados e exclusivos", () => {
  assert.ok(!TRACKS.some((m) => m.id === "arquivo"));
  assert.strictEqual(TRACKS.length, MUSICS.length - 1);
  assert.strictEqual(initialSrc(undefined, "arquivo"), "mp3");
  assert.strictEqual(initialSrc(undefined, "faroeste"), "plugin");
  assert.strictEqual(initialSrc("mp3", "faroeste"), "mp3");
  assert.strictEqual(effectiveMusic("mp3", "faroeste"), "arquivo");
  assert.strictEqual(effectiveMusic("plugin", "faroeste"), "faroeste");
  assert.strictEqual(effectiveMusic("plugin", "arquivo"), "padrao");
  assert.strictEqual(canMake("mp3", false), false);
  assert.strictEqual(canMake("mp3", true), true);
  assert.strictEqual(canMake("plugin", false), true);
  assert.strictEqual(isTrack("arquivo"), false);
});

test("telas usam a fonte ativa e travam o vídeo sem MP3", () => {
  for (const f of ["VideoModal.tsx", "RecapModal.tsx"]) {
    const s = src(f);
    for (const k of ["switchSrc", "TRACKS.map", "effectiveMusic", "canMake", "music_src_plugin", "music_src_mp3", "music_need_file", 'src === "plugin" ?']) assert.ok(s.includes(k), `${f}: ${k}`);
    assert.ok(!s.includes("MUSICS.map"), f);
    assert.ok(s.includes('saveSetting("video_music_src"'), f);
  }
  const i18n = src("i18n.tsx");
  for (const k of ["music_src_plugin", "music_src_mp3", "music_need_file", "music_browse", "music_current"]) assert.strictEqual(i18n.split(`${k}: `).length - 1, 3, k);
});
