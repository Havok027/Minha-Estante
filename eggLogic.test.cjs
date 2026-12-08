const test = require("node:test");
const assert = require("node:assert");
const { tap } = require("../src/eggLogic.ts");

const run = (times) => {
  let s = { n: 0, at: 0 };
  return times.map((now) => {
    const r = tap(s, now);
    s = r.next;
    return r.open;
  });
};

test("abre no quinto toque seguido", () => {
  assert.deepStrictEqual(run([10000, 10200, 10400, 10600, 10800]), [false, false, false, false, true]);
});

test("pausa longa recomeça a contagem", () => {
  assert.ok(!run([10000, 10200, 10400, 10600, 13000]).includes(true));
});
