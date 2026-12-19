const test = require("node:test");
const assert = require("node:assert");
const fs = require("node:fs");
const path = require("node:path");
const Q = require("../src/qamLayout.ts");
const src = (f) => fs.readFileSync(path.join(__dirname, "../src", f), "utf8");

const ids = (l) => l.map((x) => x.id);

test("QAM: padrão é a tela atual, em widgets separados, e sem salvo usa o padrão", () => {
  assert.deepStrictEqual(ids(Q.DEFAULT_QAM), ["running", "goal", "hours", "streak", "current", "next", "status", "actions"]);
  assert.deepStrictEqual(Q.loadQam(undefined), Q.DEFAULT_QAM);
  assert.deepStrictEqual(Q.loadQam("{ruim"), Q.DEFAULT_QAM);
});

test("QAM: carrega com tamanhos, ignora desconhecidos e repetidos, respeita o limite e aceita lista vazia", () => {
  const raw = JSON.stringify({ v: 2, items: [{ id: "goal", size: "2x1" }, { id: "nada" }, { id: "goal" }, { id: "hours", size: "9x9" }, { id: "dreamspark" }] });
  assert.deepStrictEqual(Q.loadQam(raw), [{ id: "goal", size: "2x1" }, { id: "hours" }, { id: "dreamspark" }]);
  assert.deepStrictEqual(Q.loadQam(Q.saveQam([])), []);
  const many = Q.QAM_ALL.map((id) => ({ id }));
  assert.equal(Q.loadQam(JSON.stringify({ items: many })).length, Q.MAX_QAM);
});

test("QAM: layout antigo com o bloco Resumo vira os widgets que ele mostrava", () => {
  const l = Q.loadQam(JSON.stringify({ v: 1, items: [{ id: "running" }, { id: "summary" }, { id: "actions" }] }));
  assert.deepStrictEqual(ids(l), ["running", "goal", "hours", "streak", "current", "next", "status", "actions"]);
});

test("QAM: mover, remover, adicionar e trocar tamanho", () => {
  const a = [{ id: "running" }, { id: "goal" }, { id: "hours" }];
  assert.deepStrictEqual(ids(Q.moveQam(a, 1, 1)), ["running", "hours", "goal"]);
  assert.strictEqual(Q.moveQam(a, 0, -1), a);
  assert.deepStrictEqual(ids(Q.removeQam(a, 1)), ["running", "hours"]);
  assert.deepStrictEqual(ids(Q.addQam(a, "dreamspark")), ["running", "goal", "hours", "dreamspark"]);
  assert.strictEqual(Q.addQam(a, "goal"), a);
  assert.strictEqual(Q.addQam(a, "nada"), a);
  const full = Q.QAM_ALL.slice(0, Q.MAX_QAM).map((id) => ({ id }));
  assert.strictEqual(Q.addQam(full, Q.QAM_ALL[Q.MAX_QAM]), full);
  assert.deepStrictEqual(Q.resizeQam(a, 2)[2], { id: "hours", size: "2x1" });
  assert.deepStrictEqual(Q.resizeQam(Q.resizeQam(a, 2), 2)[2], { id: "hours", size: "1x1" });
  assert.strictEqual(Q.resizeQam(a, 0), a); // bloco não tem tamanho
  assert.ok(Q.missingQam(a).includes("ratio") && !Q.missingQam(a).includes("goal"));
});

test("QAM: grade de 2 colunas, 1x1 ocupa metade e o resto a largura toda", () => {
  assert.equal(Q.colsOf({ id: "hours" }), 1);
  assert.equal(Q.colsOf({ id: "hours", size: "2x1" }), 2);
  assert.equal(Q.colsOf({ id: "actions" }), 2);
  assert.equal(Q.colsOf({ id: "next" }), 2);
  assert.equal(Q.qamHeight("2x1"), 116);
  assert.equal(Q.qamHeight("2x3"), 3 * 116 + 2 * 10); // lista do Meu Sonho cabe inteira
  // texto e botões nunca cortados: estes crescem conforme o conteúdo
  for (const id of ["goal", "hours", "streak", "current", "next", "status"]) assert.ok(Q.isAuto(id), id);
  assert.ok(!Q.isAuto("chart") && !Q.isAuto("dreamspark"));
  assert.equal(Q.sizeOf({ id: "goal" }), "2x1");
});

test("QAM: widgets da tela cheia (menos o de 4 colunas) e tamanhos só com até 2 colunas", () => {
  const dash = src("DashPanel.tsx");
  const full = [...dash.match(/const SIZES: Record<WId, string\[\]> = \{([\s\S]*?)\n\};/)[1].matchAll(/^\s+(\w+):/gm)].map((m) => m[1]);
  assert.deepStrictEqual([...Q.QAM_WIDGETS].sort(), [...full.filter((x) => x !== "strip"), "dreamspark"].sort());
  for (const id of Q.QAM_WIDGETS) {
    assert.ok(Q.QAM_SIZES[id]?.length, id);
    for (const sz of Q.QAM_SIZES[id]) assert.ok(Number(sz.split("x")[0]) <= 2, `${id} ${sz}`);
  }
});

test("QAM: edição ligada ao painel, Ajustes fixo e configuração liberada", () => {
  const p = src("QamPanel.tsx");
  assert.ok(p.includes("loadQam(settings.qam_layout)") && p.includes("renderWidget(it.id as WId") && p.includes("<DreamSpark"));
  assert.ok(p.includes("moveQam(layout, i, -1)") && p.includes("removeQam(layout, i)") && p.includes("addQam(layout, id)") && p.includes("resizeQam(layout, i)"));
  assert.ok(p.includes("ms-qgrid") && !p.includes("<Dashboard"));
  assert.ok(p.includes("save(DEFAULT_QAM)"));
  // Ajustes não é item do layout (sempre sobra um caminho para voltar a editar)
  assert.ok(!Q.QAM_ALL.includes("settings"));
  assert.ok(p.includes('t("qam_edit")'));
  const i = src("i18n.tsx");
  for (const k of ["qam_edit", "qam_size", "qam_w_dreamspark", "dream_short", "store_check", "store_chk_port", "store_chk_none", "store_chk_ok", "store_chk_error", "store_chk_nogenre", "store_chk_off", "qam_b_running", "qam_running_hint", "qam_full", "qam_up", "qam_down", "qam_none"]) {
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
  assert.ok(main.includes("storetag.StoreTagger(self._store_data") && main.includes("async def store_tag_check") && main.includes('"store_tag", "1"'));
  assert.ok(fs.readFileSync(path.join(root, "db.py"), "utf8").includes('"store_tag"'));
  const i = src("i18n.tsx");
  for (const k of ["dream_open_steam", "store_tag_on", "store_tag_off"]) assert.equal((i.match(new RegExp(`${k}:`, "g")) || []).length, 3, k);
  assert.ok(src("QamPanel.tsx").includes('saveSetting("store_tag"'));
});

test("QAM: edição só acaba em Concluir ou B e os botões dos widgets ficam inertes", () => {
  const edit = src("qamEdit.ts");
  assert.ok(edit.includes("let editing = false") && edit.includes("export function setQamEditing"));
  const p = src("QamPanel.tsx");
  assert.ok(p.includes("useQamEditing()") && !p.includes("const [edit, setEdit] = useState"));
  assert.ok(p.includes("onCancel: () => setQamEditing(false)"));
  assert.ok(p.includes('inert: ""') && p.includes("ms-qinert"));
  // nenhuma ação de layout (mover, remover, adicionar, tamanho, restaurar) encerra a edição
  const saveFn = p.match(/const save = [^\n]+/)[0];
  assert.ok(!saveFn.includes("setQamEditing") && !saveFn.includes("setEdit"));
  assert.equal((p.match(/setQamEditing\(false\)/g) || []).length, 2); // Concluir e B
});
