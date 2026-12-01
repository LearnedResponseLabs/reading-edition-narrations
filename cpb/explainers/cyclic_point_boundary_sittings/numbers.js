/* One state per scene, and its numbers. Every variable of a scene has one range and a set of exact steps (its grid).
   When every variable a panel uses is at an exact step, the exact panel computes in exact rationals
   (common/exact.js); otherwise it computes the same quantities in floating point and shows them as decimals.

   A decimal number carries its value and a magnitude: the sum of the absolute values of the terms it was built from.
   A value below 10⁻¹² of its magnitude is rounding noise where the exact value is 0, and counts and prints as 0. */
(function (root) {
  'use strict';
  const {q, Q, det: exactDet} = root.SeriesExact || require('./common/exact.js');
  const FLOOR = 1e-12;
  const SUP = {'-': '⁻', 0: '⁰', 1: '¹', 2: '²', 3: '³', 4: '⁴', 5: '⁵', 6: '⁶', 7: '⁷', 8: '⁸', 9: '⁹'};

  class D {
    constructor(v, m = Math.abs(v), k = null) { this.v = v; this.m = m; this.k = k; }
    // whole-number constants stay whole through +, −, × (and ÷ when it divides), and a product with a constant 0 is
    // the constant 0: such numbers print as integers
    add(b) { b = dec(b); return new D(this.v + b.v, this.m + b.m, whole(this, b, this.k + b.k)); }
    sub(b) { b = dec(b); return new D(this.v - b.v, this.m + b.m, whole(this, b, this.k - b.k)); }
    mul(b) { b = dec(b); return this.k === 0 || b.k === 0 ? constant(0) : new D(this.v * b.v, this.m * b.m, whole(this, b, this.k * b.k)); }
    div(b) { b = dec(b); return new D(this.v / b.v, this.m / Math.abs(b.v), whole(this, b, this.k / b.k)); }
    abs() { return new D(Math.abs(this.v), this.m, this.k === null ? null : Math.abs(this.k)); }
    isZero() { return Math.abs(this.v) <= FLOOR * this.m; }
    eq(b) { return this.sub(b).isZero(); }
    screenNumber() { return this.isZero() ? 0 : this.v; }
    toString() { return this.k !== null ? String(this.k + 0) : decimal(this.isZero() ? 0 : this.v); }
  }
  const whole = (a, b, k) => a.k !== null && b.k !== null && Number.isSafeInteger(k) ? k : null;
  // A whole number used as a constant (a diagonal 1, a sign) prints as itself.
  const constant = k => new D(k, Math.abs(k), k);
  const dec = x => x instanceof D ? x : x instanceof Q ? new D(x.screenNumber()) : new D(Number(x));

  // A decimal to d places, half away from zero, decided on the value's first 12 significant digits: two values equal
  // to 12 digits (a product and the Pfaffian that equals it, computed by different routes) print alike, and 3.515
  // prints 3.52 whether its binary neighbour lies above or below it.
  const fixed = (x, d = 2) => {
    const y = Math.abs(Number(x.toPrecision(12))), k = 10 ** d, r = Math.round(y * k * (1 + 1e-12)) / k;
    const s = (x < 0 && r !== 0 ? '-' : '') + r.toFixed(d);
    return s;
  };
  // An exact 0 prints as 0, and a small nonzero value keeps its first digits.
  function decimal(x) {
    if (x === 0) return '0';
    if (Math.abs(x) >= 0.01) return fixed(x);
    const [m, e] = x.toExponential(1).split('e');
    return m + '×10' + String(Number(e)).split('').map(ch => SUP[ch]).join('');
  }

  // The rational a grid value stands for (its denominator divides 4 here; 100 covers every lattice used).
  function rational(x) {
    for (const d of [1, 2, 4, 100]) {
      const k = Math.round(x * d);
      if (Math.abs(x * d - k) < 1e-9) return q(k + '/' + d);
    }
    throw Error('Not a grid value');
  }

  // Laplace expansion along the first row: at most 6 × 6 here, and every product's magnitude is kept.
  function decimalDet(rows) {
    const n = rows.length;
    if (!n) return constant(1);
    if (n === 1) return dec(rows[0][0]);
    let total = constant(0);
    for (let j = 0; j < n; j++) {
      const minor = rows.slice(1).map(r => r.filter((_, c) => c !== j));
      const term = dec(rows[0][j]).mul(decimalDet(minor));
      total = j % 2 ? total.sub(term) : total.add(term);
    }
    return total;
  }

  const exactField = {
    exact: true, of: rational, int: k => q(k), det: exactDet,
    isZero: x => x.n === 0n, sign: x => x.n > 0n ? 1 : x.n < 0n ? -1 : 0, str: x => x.toString(), num: x => x.screenNumber()
  };
  const decimalField = {
    exact: false, of: x => Number.isInteger(x) ? constant(x) : new D(x), int: constant, det: decimalDet,
    isZero: x => dec(x).isZero(), sign: x => dec(x).isZero() ? 0 : Math.sign(dec(x).v), str: x => dec(x).toString(),
    num: x => dec(x).screenNumber()
  };
  const sum = (F, xs) => xs.reduce((a, b) => a.add(b), F.int(0));

  // ---- variables: one range each, a grid of exact steps, and for a continuous variable a fine lattice ----
  // spec: {key, min, max, step, fine?, points?}. A discrete variable (no `fine`) takes only grid values
  // min, min + step, …; a continuous one takes the lattice min + k·fine, and its grid is `points` when given, else the
  // multiples of `step` inside the range.
  const near = (x, y) => Math.abs(x - y) < 1e-9;
  const maxOf = (spec, state) => typeof spec.max === 'function' ? spec.max(state) : spec.max;
  function gridPoints(spec, state) {
    const max = maxOf(spec, state);
    if (spec.points) return spec.points.filter(p => p >= spec.min - 1e-9 && p <= max + 1e-9);
    const start = spec.fine ? Math.ceil(spec.min / spec.step - 1e-9) * spec.step : spec.min;
    const out = [];
    for (let k = 0; start + k * spec.step <= max + 1e-9; k++) out.push(Number((start + k * spec.step).toFixed(6)));
    return out;
  }
  const onGrid = (spec, value, state) => !spec.fine || gridPoints(spec, state).some(p => near(p, value));
  // A drive's value: on the variable's lattice (within rounding) and inside its range, stored on the lattice.
  function onLattice(spec, value, state) {
    if (typeof value !== 'number' || !Number.isFinite(value)) return null;
    const max = maxOf(spec, state), step = spec.fine || spec.step, k = (value - spec.min) / step;
    if (value < spec.min - 1e-9 || value > max + 1e-9 || Math.abs(k - Math.round(k)) > 1e-6) return null;
    return Number((spec.min + Math.round(k) * step).toFixed(6));
  }
  // A value as the page prints it: exact at a grid value, else a decimal to the lattice's places.
  function show(spec, value, state) {
    if (onGrid(spec, value, state)) return rational(value).toString();
    return fixed(value, (String(spec.fine).split('.')[1] || '').length);
  }

  // A printed number back to a JS number: "3/2", "-1.37", "7.5×10⁻³", "−2".
  function parse(text) {
    const t = String(text).replace(/−/g, '-').trim();
    const sup = t.match(/^(-?[\d.]+)×10([⁻⁰¹²³⁴⁵⁶⁷⁸⁹]+)$/);
    if (sup) return Number(sup[1]) * 10 ** Number([...sup[2]].map(ch => '-0123456789'['⁻⁰¹²³⁴⁵⁶⁷⁸⁹'.indexOf(ch)]).join(''));
    if (t.includes('/')) { const [a, b] = t.split('/'); return Number(a) / Number(b); }
    return Number(t);
  }

  const api = {D, parse, constant, dec, decimal, fixed, rational, decimalDet, exactField, decimalField, sum, FLOOR,
               gridPoints, onGrid, onLattice, show, maxOf, near};
  root.BoundaryNumbers = api;
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
})(globalThis);
