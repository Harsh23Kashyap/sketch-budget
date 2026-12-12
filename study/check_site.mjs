import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { add, mul, rank, sum, sketch } from "../website/engine.mjs";
const data = JSON.parse(readFileSync("website/data.json")),
  plans = JSON.parse(readFileSync("results/planning.json")),
  widths = JSON.parse(readFileSync("results/rank-distributions.json"));
assert.deepEqual(data.plans, plans);
assert.deepEqual(
  data.widths,
  widths.map(({ by_rank, ...r }) => r),
);
function spanRank(rows, q) {
  let span = [[0, 0]],
    r = 0;
  for (const row of rows) {
    const next = new Map();
    for (const v of span)
      for (let c = 0; c < q; c++) {
        const w = row.map((x, j) => add(v[j], mul(c, x, q), q));
        next.set(w.join(","), w);
      }
    if (next.size > span.length) r++;
    span = [...next.values()];
  }
  return r;
}
let checked = 0;
for (const q of [2, 3, 4, 5, 7]) {
  for (let code = 0; code < q ** 4; code++) {
    let v = code;
    const cells = Array.from({ length: 4 }, () => {
      const z = v % q;
      v = Math.floor(v / q);
      return z;
    });
    const A = [cells.slice(0, 2), cells.slice(2)],
      B = [
        [1, 0],
        [1, 1],
      ],
      X = [
        [1, 1],
        [0, 1],
      ],
      Y = [
        [1, 0],
        [1, 1],
      ];
    assert.equal(rank(A, q), spanRank(A, q));
    assert.deepEqual(
      sum(sketch(A, X, Y, q), sketch(B, X, Y, q), q),
      sketch(sum(A, B, q), X, Y, q),
    );
    checked++;
  }
}
assert.equal(mul(2, 2, 4), 3);
assert.equal(mul(2, 3, 4), 1);
console.log(
  JSON.stringify({
    publicProjection: "pass",
    matrixRanksAndTwoPartyLinearity: checked,
    status: "pass",
  }),
);
