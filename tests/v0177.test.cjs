const test = require("node:test");
const assert = require("node:assert");
const fs = require("node:fs");
const src = (f) => fs.readFileSync(`${__dirname}/../src/${f}`, "utf8");

test("Para decidir: mesmo contador pendente no QAM, na Visão geral e na aba", () => {
  assert.ok(src("insights.ts").includes("export function usePendingCount"));
  for (const f of ["QamPanel.tsx", "DashPanel.tsx", "EstantePage.tsx"]) {
    const s = src(f);
    assert.ok(s.includes("usePendingCount"), f);
    assert.ok(!s.includes("candidates.length"), f);
  }
});

test("candidatos compartilhados em uma busca só", () => {
  const s = src("insights.ts");
  assert.ok(s.includes("function loadCandidates") && s.includes("candCache"));
});

test("cards Zerados/Platinados do menu rápido usam o total da estante", () => {
  const d = src("Dashboard.tsx");
  assert.ok(d.includes("d.finished_all") && d.includes("d.platinum_all"));
});

test("Restaurar ignorados e aviso dos automáticos, nos 3 idiomas", () => {
  const c = src("ConfirmList.tsx");
  assert.ok(c.includes("restoreIgnored") && c.includes("decide_auto_extra"));
  const i = src("i18n.tsx");
  assert.strictEqual((i.match(/restore_ignored:/g) || []).length, 3);
  assert.strictEqual((i.match(/decide_auto_extra:/g) || []).length, 3);
});
