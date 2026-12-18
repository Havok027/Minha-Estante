const test = require("node:test");
const assert = require("node:assert");
const fs = require("node:fs");
const path = require("node:path");
const Q = require("../src/qamLayout.ts");
const src = (f) => fs.readFileSync(path.join(__dirname, "../src", f), "utf8");

test("QAM: padrão é a tela atual e sem salvo usa o padrão", () => {
  assert.deepStrictEqual(Q.DEFAULT_QAM, ["running", "summary", "actions"]);
  assert.deepStrictEqual(Q.loadQam(undefined), Q.DEFAULT_QAM);
  assert.deepStrictEqual(Q.loadQam("{ruim"), Q.DEFAULT_QAM);
});

test("QAM: carrega, ignora desconhecidos e repetidos, respeita o limite e aceita lista vazia", () => {
  const raw = JSON.stringify({ v: 1, items: [{ id: "goal" }, { id: "nada" }, { id: "goal" }, { id: "dream" }] });
  assert.deepStrictEqual(Q.loadQam(raw), ["goal", "dream"]);
  assert.deepStrictEqual(Q.loadQam(Q.saveQam([])), []);
  const many = Q.QAM_ALL.map((id) => ({ id }));
  assert.equal(Q.loadQam(JSON.stringify({ items: many })).length, Q.MAX_QAM);
});

test("QAM: mover, remover e adicionar", () => {
  const a = ["running", "summary", "actions"];
  assert.deepStrictEqual(Q.moveQam(a, 0, 1), ["summary", "running", "actions"]);
  assert.strictEqual(Q.moveQam(a, 0, -1), a);
  assert.deepStrictEqual(Q.removeQam(a, 1), ["running", "actions"]);
  assert.deepStrictEqual(Q.addQam(a, "goal"), [...a, "goal"]);
  assert.strictEqual(Q.addQam(a, "goal2"), a);
  assert.strictEqual(Q.addQam(a, "summary"), a);
  const full = Q.QAM_ALL.slice(0, Q.MAX_QAM);
  assert.strictEqual(Q.addQam(full, Q.QAM_ALL[Q.MAX_QAM]), full);
  assert.ok(Q.missingQam(a).includes("goal") && !Q.missingQam(a).includes("summary"));
});

test("QAM: todos os widgets da tela cheia entram e têm tamanho", () => {
  const dash = src("DashPanel.tsx");
  const ids = [...dash.match(/const SIZES: Record<WId, string\[\]> = \{([\s\S]*?)\n\};/)[1].matchAll(/^\s+(\w+):/gm)].map((m) => m[1]);
  assert.deepStrictEqual([...ids].sort(), [...Q.QAM_WIDGETS].sort());
  for (const id of Q.QAM_WIDGETS) assert.ok(Q.QAM_SIZES[id], id);
  assert.equal(Q.qamHeight("2x1"), 116);
  assert.equal(Q.qamHeight("2x3"), 3 * 116 + 2 * 10);
});

test("QAM: edição ligada ao painel, Ajustes fixo e configuração liberada", () => {
  const p = src("QamPanel.tsx");
  assert.ok(p.includes("loadQam(settings.qam_layout)") && p.includes("renderWidget(id as WId"));
  assert.ok(p.includes("moveQam(layout, i, -1)") && p.includes("removeQam(layout, i)") && p.includes("addQam(layout, id)"));
  assert.ok(p.includes("save(DEFAULT_QAM)"));
  // Ajustes não é item do layout (sempre sobra um caminho para voltar a editar)
  assert.ok(!Q.QAM_ALL.includes("settings"));
  assert.ok(p.includes('t("qam_edit")'));
  const i = src("i18n.tsx");
  for (const k of ["qam_edit", "qam_b_running", "qam_b_summary", "qam_running_hint", "qam_full", "qam_up", "qam_down", "qam_none"]) {
    assert.equal((i.match(new RegExp(`${k}:`, "g")) || []).length, 3, k);
  }
  assert.ok(fs.readFileSync(path.join(__dirname, "..", "db.py"), "utf8").includes('"qam_layout"'));
  const d = src("DashPanel.tsx");
  assert.ok(d.includes("export function renderWidget") && d.includes("export const wName"));
});

test("Meu Sonho: botão Abrir na Steam, comprados saem da aba e selo da loja ligado", () => {
  const page = src("DreamPage.tsx");
  assert.ok(page.includes("https://store.steampowered.com/app/${it.appid}/") && page.includes('t("dream_open_steam")'));
  const store = src("dreamStore.ts");
  assert.ok(store.includes('g.platform === "steam" && g.appid') && store.includes("owned.has(i.appid)"));
  const root = path.join(__dirname, "..");
  const main = fs.readFileSync(path.join(root, "main.py"), "utf8");
  assert.ok(main.includes("storetag.StoreTagger(self._store_data)") && main.includes('"store_tag", "1"'));
  assert.ok(fs.readFileSync(path.join(root, "db.py"), "utf8").includes('"store_tag"'));
  const i = src("i18n.tsx");
  for (const k of ["dream_open_steam", "store_tag_on", "store_tag_off"]) assert.equal((i.match(new RegExp(`${k}:`, "g")) || []).length, 3, k);
  assert.ok(src("QamPanel.tsx").includes('saveSetting("store_tag"'));
});
