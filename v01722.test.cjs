const test = require("node:test");
const assert = require("node:assert");
const fs = require("node:fs");
const path = require("node:path");
const { SECTIONS, displayOrder, buildText } = require("../src/review.ts");
const src = (f) => fs.readFileSync(path.join(__dirname, "../src", f), "utf8");

test("opções do maior para o menor, sem mexer nos índices salvos", () => {
  const by = (id) => SECTIONS.find((s) => s.id === id);
  const first = (id) => by(id).options[displayOrder(by(id))[0]];
  assert.strictEqual(first("graficos"), "Parece a vida real");
  assert.strictEqual(first("historia"), "Esse jogo mudou minha vida");
  assert.strictEqual(first("dificuldade"), "Nível Dark Souls");
  assert.strictEqual(first("nota"), "10");
  assert.strictEqual(first("tamanho"), "Hora de comprar um buraco negro");
  for (const s of SECTIONS) assert.deepStrictEqual([...displayOrder(s)].sort((a, b) => a - b), s.options.map((_, i) => i), s.id);
  assert.strictEqual(by("nota").options[0], "1"); // armazenamento intacto
  const txt = buildText({ nota: [9] });
  assert.ok(txt.includes("Nota Final: 10/10") && txt.indexOf("■ 10") < txt.indexOf("□ 9"));
});

test("hardware só no texto postado, nunca no vídeo", () => {
  assert.ok(buildText({}, "", "AMD X · 16GB RAM · Y").startsWith("Hardware: AMD X · 16GB RAM · Y\n\n"));
  assert.ok(!buildText({}).includes("Hardware"));
  for (const f of ["videoJob.ts", "VideoModal.tsx", "credits.ts"]) assert.ok(!/hardware/i.test(src(f)), f);
  assert.ok(src("post.ts").includes("buildText(review.answers, review.note, hardware)"));
  assert.ok(src("api.ts").includes('"get_hardware"'));
});

test("avaliação: coluna fixa, reset e estados", () => {
  const r = src("ReviewModal.tsx");
  for (const k of ["ms-rvm-side", "ms-rvb-post", "ms-rvb-save", "ms-rvb-reset", "ms-rvb-close", "review_reset_confirm", "change({})", "displayOrder(sec)"]) assert.ok(r.includes(k), k);
  assert.ok(src("styles.ts").includes(".ms-rvm .ms-rv-list { max-height"));
  const i18n = src("i18n.tsx");
  for (const k of ["review_reset", "review_reset_confirm"]) assert.strictEqual(i18n.split(`${k}: `).length - 1, 3, k);
});
