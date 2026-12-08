const test = require("node:test");
const assert = require("node:assert");
const { buildTiles, selectedTile, STATUS_TEXT } = require("../src/coverLogic.ts");

const grids = Array.from({ length: 12 }, (_, i) => ({ id: i, url: `u${i}`, thumb: i ? `t${i}` : "" }));

test("capa da Steam vem primeiro e o SteamGridDB é limitado a 10", () => {
  const tiles = buildTiles("cdn", grids, "Steam");
  assert.strictEqual(tiles.length, 11);
  assert.strictEqual(tiles[0].url, null);
  assert.strictEqual(tiles[1].thumb, "u0"); // sem thumb usa url
  assert.strictEqual(tiles[2].thumb, "t1");
});

test("seleção: escolha, depois capa em uso, depois a primeira", () => {
  const tiles = buildTiles(null, grids, "Steam");
  assert.strictEqual(selectedTile(tiles, "u3", "u2").url, "u3");
  assert.strictEqual(selectedTile(tiles, null, "u2").url, "u2");
  assert.strictEqual(selectedTile(tiles, null, null).url, "u0");
  assert.strictEqual(selectedTile([], null, null), null);
});

test("todo status tem mensagem", () => {
  for (const s of ["ok", "no_key", "bad_key", "not_found", "network", "error", "short"]) assert.ok(STATUS_TEXT[s]);
});
