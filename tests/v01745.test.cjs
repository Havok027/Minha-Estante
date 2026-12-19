const test = require("node:test");
const assert = require("node:assert");
const fs = require("node:fs");
const path = require("node:path");
const root = path.join(__dirname, "..");
const src = (f) => fs.readFileSync(path.join(root, "src", f), "utf8");

test("leitura da Steam informa instalado, e o resultado traz removidos", () => {
  const api = src("api.ts");
  assert.ok(api.includes("installed: installedOf(o)") && api.includes("local_per_client_data?.installed"));
  assert.ok(src("types.ts").includes("installed?: number") && src("types.ts").includes("removed?: number"));
  assert.ok(src("store.ts").includes("r.removed"));
});

test("Meu Sonho recarrega quando algo sai da lista de desejos", () => {
  assert.ok(src("dreamStore.ts").includes("(wishlist.removed ?? 0) > 0"));
  const main = fs.readFileSync(path.join(root, "main.py"), "utf8");
  assert.ok(main.includes("dream.sync_wishlist") && main.includes('"removed": removed'));
});

test("regra Jogando desinstalado na tela de regras, nos 3 idiomas", () => {
  const r = src("RulesModal.tsx");
  assert.ok(r.includes('"uninstalled"') && r.includes('"rule_uninstall_drop_days"') && r.includes('t("g_a_uninst_w", vars)'));
  const i = src("i18n.tsx");
  for (const k of ["rules_topic_uninst", "rule_uninstalled", "rule_p_uninst", "rule_d_uninst", "g_a_uninst_h", "g_a_uninst_w", "g_a_uninst_r"]) {
    assert.equal((i.match(new RegExp(`${k}:`, "g")) || []).length, 3, k);
  }
});
