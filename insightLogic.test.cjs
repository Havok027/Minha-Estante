const test = require("node:test");
const assert = require("node:assert");
const { barValues, gamesIn, sortGenres } = require("../src/insightLogic.ts");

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
