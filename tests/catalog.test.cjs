const test = require("node:test");
const assert = require("node:assert");
const fs = require("node:fs");
const path = require("node:path");

const src = (f) => fs.readFileSync(path.join(__dirname, "..", "src", f), "utf8");
const ids = (text, re) => [...text.matchAll(re)].map((m) => m[1]);

const OLD_THEMES = ["classico", "espaco", "neon", "matrix", "aurora", "pixels", "brasas", "ondas", "neve", "vagalumes", "hiper", "confete"];
const NEW_THEMES = ["sakura", "chuva", "bolhas", "pulso", "cometas", "fogos", "relampago", "grade"];
const OLD_MUSICS = ["padrao", "vitoria", "calmaria", "epico", "synthwave", "aventura", "lofi", "misterio", "chefao", "nostalgia", "festa", "zen", "mudo"];
const NEW_MUSICS = ["arcade", "cinematico", "jazz", "chuva", "tropical", "eletro", "folk", "espacial"];

test("nenhum tema nem música antigos foram removidos; os novos entraram", () => {
  const credits = src("credits.ts");
  const list = ids(credits.match(/export const THEMES[^\n]*/)[0], /"(\w+)"/g);
  for (const id of [...OLD_THEMES, ...NEW_THEMES]) assert.ok(list.includes(id), `tema ${id}`);
  const music = src("music.ts");
  const mus = ids(music, /\{ id: "(\w+)", label/g);
  for (const id of [...OLD_MUSICS, ...NEW_MUSICS]) assert.ok(mus.includes(id), `música ${id}`);
});

test("cada tema tem visual, nome nos 3 idiomas e efeito desenhado", () => {
  const credits = src("credits.ts");
  const i18n = src("i18n.tsx");
  for (const id of [...OLD_THEMES, ...NEW_THEMES]) {
    assert.ok(new RegExp(`\\n  ${id}: \\{ title`).test(credits), `LOOKS.${id}`);
    assert.strictEqual((i18n.match(new RegExp(`th_${id}:`, "g")) || []).length >= 3, true, `i18n th_${id}`);
  }
  for (const id of NEW_THEMES) assert.ok(credits.includes(`theme === "${id}"`), `efeito ${id}`);
});

test("cada música nova tem ramo no sintetizador", () => {
  const music = src("music.ts");
  for (const id of NEW_MUSICS) assert.ok(music.includes(`id === "${id}"`), `música ${id}`);
});

test("telas novas usam as chaves de texto nos 3 idiomas", () => {
  const i18n = src("i18n.tsx");
  const used = new Set();
  for (const f of ["RecapModal.tsx", "StylesPage.tsx", "HoursPage.tsx", "StylesWidget.tsx", "GamesStrip.tsx", "VideosWidget.tsx", "recap.ts"])
    for (const k of ids(src(f), /\bt\("(\w+)"/g)) used.add(k);
  for (const k of ["recap_preview", "recap_goal", "recap_year_of", "gs_queue", "empty_in", "adv_avoid", "risk_line", "hl_played", "n_game_one", "n_game_many", "day_word"]) used.add(k);
  for (const k of used) assert.ok((i18n.match(new RegExp(`\\b${k}:`, "g")) || []).length >= 3, `i18n ${k}`);
});

test("telas: Recap com preview e botões, Estilos com 3 destaques, Horas com dica; widgets seguem o período", () => {
  const recap = src("RecapModal.tsx") + src("RecapPreview.tsx");
  for (const k of ["recap_create", "videos_manage", "win_close", "playScene", "THEMES.map", "TRACKS.map", "onSecondaryButton", "Navigation.NavigateBack", "ms-full", "ms-rc-pv"]) assert.ok(recap.includes(k), k);
  const styles = src("StylesPage.tsx");
  for (const k of ["hl_played", "hl_done", "hl_drop", "advice(", "risk(", "styles_interest", "STATES.map"]) assert.ok(styles.includes(k), k);
  const hours = src("HoursPage.tsx");
  for (const k of ["hoursStats", "ms-hbar-tip", "hours_hint", "PeriodBar", "strip_title"]) assert.ok(hours.includes(k), k);
  assert.ok(src("VideosWidget.tsx").includes("period"));
  assert.ok(src("GamesStrip.tsx").includes("empty_in"));
  assert.ok(src("DashPanel.tsx").includes("<StylesWidget period={period} offset={c.offset} size={size}"));
});

test("CSS novo está ligado ao conjunto geral", () => {
  const css = src("styles.ts");
  assert.ok(css.includes("CSS_V016"));
  assert.ok(/\.ms-w \.ms-chartp-head \.ms-expand\.ms-own \{[^}]*position: static/.test(css));
  assert.ok(css.includes(".ms-rc-pv canvas"));
});

test("Recap é tela cheia com rota própria e o botão do painel navega até ela", () => {
  assert.ok(src("types.ts").includes('RECAP_ROUTE = "/minha-estante/recap"'));
  const idx = src("index.tsx");
  assert.ok(idx.includes("addRoute(RECAP_ROUTE") && idx.includes("removeRoute(RECAP_ROUTE"));
  const dash = src("DashPanel.tsx");
  assert.ok(dash.includes("Navigation.Navigate(RECAP_ROUTE)") && !dash.includes("<RecapModal"));
  assert.strictEqual((dash.match(/ms-chartp-head/g) || []).length, 2);
  assert.ok(!src("RecapModal.tsx").includes("ModalRoot"));
});

test("Horas: média tracejada, dicas e capas largas", () => {
  const h = src("HoursPage.tsx");
  for (const k of ["ms-avgline", "wideUrls", "st.peakAt"]) assert.ok(h.includes(k), k);
  assert.ok(src("cover.ts").includes("export function wideUrls"));
});
