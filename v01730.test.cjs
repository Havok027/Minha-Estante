const test = require("node:test");
const assert = require("node:assert");
const fs = require("node:fs");
const path = require("node:path");
const src = (f) => fs.readFileSync(path.join(__dirname, "../src", f), "utf8");

test("Meu Sonho: confirmação da API e importação da lista de desejos", () => {
  const page = src("DreamPage.tsx");
  for (const k of ["dream_st_ok", "dream_st_nokey", "importWishlist(true)", "dreamTest(", "dream_test_ok", "ms-dstatus"]) assert.ok(page.includes(k), k);
  const store = src("dreamStore.ts");
  assert.ok(store.includes("importWishlist(false)") && store.includes("watchWishlist") && store.includes("strSteamID"));
  assert.ok(src("api.ts").includes('"dream_import"') && src("api.ts").includes('"dream_test"') && src("api.ts").includes("last_ok"));
  const i18n = src("i18n.tsx");
  for (const k of ["dream_st_ok", "dream_st_nokey", "dream_st_wait", "dream_wl_running", "dream_wl_added", "dream_wl_synced", "dream_wl_wishlist_empty", "dream_wl_no_steamid", "dream_wl_network", "dream_import", "dream_test", "dream_testing", "dream_test_ok", "dream_test_no_key", "dream_err_no_key"]) {
    assert.strictEqual(i18n.split(`${k}: `).length - 1, 3, k);
  }
});

test("estante: filtros do painel com o visual do botão pai", () => {
  const css = src("styles.ts");
  for (const k of [".ms-sidecard .ms-tools .ms-idd-head", ".ms-sidecard .ms-tools .ms-own.ms-glow", ".ms-sidecard .ms-tools { padding: 0; background: transparent"]) assert.ok(css.includes(k), k);
});
