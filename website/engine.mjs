export function add(a, b, q) {
  return q === 4 ? a ^ b : (a + b) % q;
}
export function mul(a, b, q) {
  if (q !== 4) return (a * b) % q;
  let z = 0;
  while (b) {
    if (b & 1) z ^= a;
    b >>= 1;
    a <<= 1;
    if (a & 4) a ^= 7;
  }
  return z;
}
export function sum(a, b, q) {
  return a.map((r, i) => r.map((v, j) => add(v, b[i][j], q)));
}
export function product(a, b, q) {
  return a.map((r) =>
    b[0].map((_, j) => r.reduce((s, v, k) => add(s, mul(v, b[k][j], q), q), 0)),
  );
}
export function rank(a, q) {
  const b = a.map((r) => r.slice());
  let p = 0;
  for (let c = 0; c < b[0].length && p < b.length; c++) {
    const i = b.findIndex((r, j) => j >= p && r[c] !== 0);
    if (i < 0) continue;
    [b[p], b[i]] = [b[i], b[p]];
    const inv = Array.from({ length: q }, (_, x) => x).find(
      (x) => mul(x, b[p][c], q) === 1,
    );
    b[p] = b[p].map((v) => mul(v, inv, q));
    for (let j = 0; j < b.length; j++) {
      if (j === p) continue;
      const v = b[j][c];
      b[j] = b[j].map((x, h) =>
        add(x, mul(q === 4 ? v : (q - v) % q, b[p][h], q), q),
      );
    }
    p++;
  }
  return p;
}
export function sketch(a, x, y, q) {
  return product(product(x, a, q), y, q);
}
export function randomMatrix(q, rows, cols) {
  const limit = Math.floor(2 ** 32 / q) * q;
  return Array.from({ length: rows }, () =>
    Array.from({ length: cols }, () => {
      let x;
      do {
        x = crypto.getRandomValues(new Uint32Array(1))[0];
      } while (x >= limit);
      return x % q;
    }),
  );
}
