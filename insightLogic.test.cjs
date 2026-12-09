const test = require("node:test");
const assert = require("node:assert");
const { barValues, gamesIn, sortGenres, highlights, risk, advice, genreCount, recapTotals, goalPct, hoursStats, legendStates, completionBadge, miniRows } = require("../src/insightLogic.ts");

const d = { unit: "day", points: [
  { k: "a", min: 30, games: [{ id: 1, min: 30 }] },
  { k: "b", min: 90, games: [{ id: 2, min: 60 }, { id: 1, min: 30 }] },
] };

test("filtra barras por jogo e soma jogos do período", () => {
  assert.deepStrictEqual(barValues(d, null), [30, 90]);
  assert.deepStrictEqual(barValues(d, 2), [0, 60]);
  assert.deepStrictEqual(gamesIn(d, null), [{ id: 1, min: 60 }, { id: 2, min: 60 }]);
  assert.deepStrictEqual(gamesIn(d, "a"), [{ id: 1, min: 30 }]);
});

test("estilos filtrados por estado e métrica", () => {
  const g = (name, finished, dropped, minutes) => ({ name, finished, dropped, playing: 0, played: 0, minutes });
  const list = [g("A", 1, 0, 10), g("B", 0, 3, 500)];
  assert.deepStrictEqual(sortGenres(list, "finished", false).map((x) => x.name), ["A"]);
  assert.deepStrictEqual(sortGenres(list, null, true).map((x) => x.name), ["B", "A"]);
});

const gen = (name, o = {}) => ({ name, minutes: 0, finished: 0, playing: 0, dropped: 0, played: 0, queue: 0, rate: null, ...o });

test("filtro Quero zerar conta só a fila e ignora campo ausente", () => {
  const list = [gen("A", { queue: 2 }), gen("B", { finished: 1 }), { name: "C", minutes: 5, finished: 1, dropped: 0, playing: 0, played: 0 }];
  assert.deepStrictEqual(sortGenres(list, "queue", false).map((x) => x.name), ["A"]);
  assert.strictEqual(genreCount(list[2]), 1);
});

test("3 destaques: mais jogado, maior conclusão e mais desistidos", () => {
  const list = [
    gen("Ação", { minutes: 6000, finished: 3, dropped: 6, rate: 33 }),
    gen("Aventura", { minutes: 4200, finished: 7, dropped: 2, rate: 78 }),
    gen("RPG", { minutes: 2700, finished: 1, dropped: 12, rate: 8 }),
  ];
  const h = highlights(list);
  assert.deepStrictEqual([h.played.name, h.completion.name, h.dropped.name], ["Ação", "Aventura", "RPG"]);
  assert.deepStrictEqual(highlights([]), { played: null, completion: null, dropped: null });
});

test("risco de abandono e ajuda na compra", () => {
  assert.deepStrictEqual(risk(gen("x")), { level: "none", drop: null });
  assert.deepStrictEqual(risk(gen("x", { finished: 3, dropped: 6 })), { level: "high", drop: 67 });
  assert.strictEqual(risk(gen("x", { finished: 7, dropped: 3 })).level, "mid");
  assert.strictEqual(risk(gen("x", { finished: 9, dropped: 1 })).level, "low");
  assert.strictEqual(advice(gen("x", { finished: 1, dropped: 5 })), "avoid");
  assert.strictEqual(advice(gen("x", { finished: 7, dropped: 3 })), "careful");
  assert.strictEqual(advice(gen("x", { finished: 9, dropped: 1 })), "good");
  assert.strictEqual(advice(gen("x", { queue: 4 })), "neutral");
});

test("recap: platinado conta como zerado e meta em %", () => {
  assert.deepStrictEqual(recapTotals({ platinum: [1, 2], finished: [3] }), { platinum: 2, finished: 3 });
  assert.strictEqual(goalPct(23, 25), 92);
  assert.strictEqual(goalPct(30, 25), 100);
  assert.strictEqual(goalPct(3, 0), null);
});

test("horas: total, média até a barra atual e pico", () => {
  const s = hoursStats([0, 60, 180, 0, 0], 2);
  assert.deepStrictEqual([s.total, s.avg, s.peak, s.peakAt], [240, 80, 180, 2]);
  assert.strictEqual(hoursStats([60, 60], -1).avg, 60);
  assert.strictEqual(hoursStats([0, 0], 0).peakAt, -1);
});

test("card resumido: legenda só com estados presentes, selo de conclusão e limite de linhas", () => {
  const list = [gen("A", { finished: 3, dropped: 1, rate: 75 }), gen("B", { queue: 2 }), gen("C", { dropped: 4 })];
  assert.deepStrictEqual(legendStates(list), ["finished", "queue", "dropped"]);
  assert.deepStrictEqual(legendStates([]), []);
  assert.deepStrictEqual(completionBadge(list[0]), { level: "good", pct: 75 });
  assert.deepStrictEqual(completionBadge(list[1]), { level: "none", pct: null });
  assert.deepStrictEqual(completionBadge(list[2]), { level: "high", pct: 0 });
  assert.deepStrictEqual(completionBadge(gen("D", { finished: 7, dropped: 3 })), { level: "mid", pct: 70 });
  assert.deepStrictEqual(miniRows(list, 2).map((g) => g.name), ["A", "B"]);
  assert.strictEqual(miniRows(list, 0).length, 0);
});
