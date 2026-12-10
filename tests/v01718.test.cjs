const test = require("node:test");
const assert = require("node:assert");
const fs = require("node:fs");
const path = require("node:path");
const src = (f) => fs.readFileSync(path.join(__dirname, "../src", f), "utf8");

test("recap: Live service antes de Jogando (Jogando por último)", () => {
  const r = src("recap.ts");
  assert.ok(r.indexOf('[t("st_live")') < r.indexOf('[t("st_playing")'));
  assert.ok(r.indexOf('[t("st_finished")') < r.indexOf('[t("st_live")'));
});

test("lista de MP3 achados nas telas de vídeo e recap", () => {
  assert.ok(src("customMusic.ts").includes("list_music_files"));
  for (const f of ["VideoModal.tsx", "RecapModal.tsx"]) {
    const s = src(f);
    assert.ok(s.includes("listMusicFiles") && s.includes("pickMusicPath") && s.includes("music_files_empty"), f);
  }
  const i18n = src("i18n.tsx");
  for (const k of ["music_files", "music_files_empty", "music_files_pick"]) assert.strictEqual(i18n.split(`${k}: `).length - 1, 3, k);
});
