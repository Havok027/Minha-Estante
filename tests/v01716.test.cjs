const test = require("node:test");
const assert = require("node:assert");
const fs = require("node:fs");
const path = require("node:path");
const { MUSICS, scheduleMusic, setCustomMusicLoader, prepareMusic, clearCustomMusic } = require("../src/music.ts");

const src = (f) => fs.readFileSync(path.join(__dirname, "../src", f), "utf8");
const param = { setValueAtTime() {}, linearRampToValueAtTime() {}, exponentialRampToValueAtTime() {} };
const NEW_THEMES = ["galaxia", "fundo", "faroeste", "tropneon", "costa", "noir", "tatico", "sombrio", "glitch"];
const NEW_MUSICS = ["faroeste", "pradaria", "costaoeste", "noiteneon", "trap", "perseguicao", "mundoaberto"];

function fakeAc(log) {
  const node = () => ({ gain: param, frequency: { ...param }, connect: (n) => n, start() {}, stop() {} });
  return {
    currentTime: 0, sampleRate: 8000, createGain: node, createBiquadFilter: node,
    createOscillator: () => (log.notes++, node()),
    createBufferSource: () => (log.sources++, node()),
    createBuffer: (_c, n) => ({ getChannelData: () => new Float32Array(n) }),
    decodeAudioData: async () => ({ duration: 30 }),
  };
}

test("temas novos: lista, aparência, efeito e nome nos três idiomas", () => {
  const credits = src("credits.ts");
  const fx = src("fxGames.ts");
  const i18n = src("i18n.tsx");
  for (const id of NEW_THEMES) {
    assert.ok(credits.match(/export const THEMES[^\n]*/)[0].includes(`"${id}"`), id);
    assert.ok(credits.includes(`  ${id}: {`), `look ${id}`);
    assert.ok(fx.includes(`theme === "${id}"`), `efeito ${id}`);
    assert.strictEqual(i18n.split(`th_${id}: `).length - 1, 3, `i18n ${id}`);
  }
  assert.ok(credits.includes("drawGameFx(ctx, theme, t, W, H)"));
  assert.ok(credits.includes("look.deep"), "crawl profundo");
});

test("músicas novas agendam notas", () => {
  for (const id of NEW_MUSICS) {
    assert.ok(MUSICS.some((m) => m.id === id), id);
    const log = { notes: 0, sources: 0 };
    scheduleMusic(fakeAc(log), { connect: (n) => n }, id, 12);
    assert.ok(log.notes > 8, id);
  }
});

test("MP3 do usuário: sem arquivo toca Padrão; com arquivo usa o buffer", async () => {
  clearCustomMusic();
  setCustomMusicLoader(async () => null);
  let log = { notes: 0, sources: 0 };
  let ac = fakeAc(log);
  await prepareMusic(ac, "arquivo");
  scheduleMusic(ac, { connect: (n) => n }, "arquivo", 12);
  assert.ok(log.notes > 4, "fallback Padrão");

  clearCustomMusic();
  setCustomMusicLoader(async () => new ArrayBuffer(16));
  log = { notes: 0, sources: 0 };
  ac = fakeAc(log);
  await prepareMusic(ac, "arquivo");
  scheduleMusic(ac, { connect: (n) => n }, "arquivo", 12);
  assert.strictEqual(log.notes, 0);
  assert.strictEqual(log.sources, 1);
  clearCustomMusic();
});

test("seletor de MP3 ligado nas telas de vídeo e recap", () => {
  assert.ok(src("credits.ts").includes("await prepareMusic(ac, music)"));
  assert.ok(src("customMusic.ts").includes("openFilePicker"));
  for (const f of ["VideoModal.tsx", "RecapModal.tsx"]) {
    const s = src(f);
    assert.ok(s.includes("chooseMusicFile") && s.includes("music_file_pick"), f);
  }
  assert.strictEqual(src("i18n.tsx").split("music_file_err: ").length - 1, 3);
});

test("recap: horas por categoria e selo nas capas (v0.17.17)", () => {
  const recap = src("recap.ts");
  assert.ok(recap.includes("recap_split") && recap.includes("data.hours?.platinum") && recap.includes("gameMin(c.g)"));
  assert.strictEqual(src("i18n.tsx").split("recap_split: ").length - 1, 3);
  assert.ok(src("RecapModal.tsx").includes("recap_split"));
});
