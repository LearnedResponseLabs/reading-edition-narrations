/* Integer and rational arithmetic. Screen placement is handled separately. */
(function (root) {
  'use strict';
  const gcd = (a, b) => { a = a < 0n ? -a : a; b = b < 0n ? -b : b; while (b) [a, b] = [b, a % b]; return a; };
  class Q {
    constructor(n, d = 1n) {
      if (n instanceof Q) { this.n = n.n; this.d = n.d; return; }
      if (typeof n === 'number' && !Number.isSafeInteger(n)) throw new Error('Expected an exact integer');
      if (typeof n === 'string') {
        if (!/^[+-]?\d+(\/[+-]?\d+)?$/.test(n)) throw new Error('Expected an integer or fraction');
        if (n.includes('/')) [n, d] = n.split('/');
      }
      n = BigInt(n); d = BigInt(d);
      if (!d) throw new Error('Zero denominator');
      if (d < 0n) { n = -n; d = -d; }
      const g = gcd(n, d); this.n = n / g; this.d = d / g;
    }
    add(b) { b = q(b); return new Q(this.n * b.d + b.n * this.d, this.d * b.d); }
    sub(b) { b = q(b); return this.add(new Q(-b.n, b.d)); }
    mul(b) { b = q(b); return new Q(this.n * b.n, this.d * b.d); }
    div(b) { b = q(b); return new Q(this.n * b.d, this.d * b.n); }
    abs() { return new Q(this.n < 0n ? -this.n : this.n, this.d); }
    eq(b) { b = q(b); return this.n === b.n && this.d === b.d; }
    toString() { return this.d === 1n ? String(this.n) : `${this.n}/${this.d}`; }
    screenNumber() { return Number(this.n) / Number(this.d); }
  }
  const q = x => x instanceof Q ? x : new Q(x);
  const sum = xs => xs.reduce((a, b) => a.add(b), q(0));
  function det(rows) {
    if (!rows.length) return q(1);
    if (rows.some(r => r.length !== rows.length)) throw new Error('Expected a square matrix');
    const a = rows.map(r => r.map(q)); let result = q(1);
    for (let i = 0; i < a.length; i++) {
      let j = i; while (j < a.length && a[j][i].n === 0n) j++;
      if (j === a.length) return q(0);
      if (j !== i) { [a[i], a[j]] = [a[j], a[i]]; result = result.mul(-1); }
      const pivot = a[i][i]; result = result.mul(pivot);
      for (j = i + 1; j < a.length; j++) {
        const factor = a[j][i].div(pivot);
        for (let k = i + 1; k < a.length; k++) a[j][k] = a[j][k].sub(factor.mul(a[i][k]));
        a[j][i] = q(0);
      }
    }
    return result;
  }
  function simplex(points, ids) {
    const base = points[ids[0]], dim = base.length;
    if (ids.length !== dim + 1) throw new Error('Wrong simplex dimension');
    const rows = ids.slice(1).map(id => points[id].map((v, k) => q(v).sub(base[k])));
    let factorial = 1n; for (let i = 2n; i <= BigInt(dim); i++) factorial *= i;
    return det(rows).abs().div(factorial);
  }
  const api = {Q, q, sum, det, simplex};
  root.SeriesExact = api;
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
})(globalThis);
