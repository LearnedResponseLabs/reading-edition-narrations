/* Sitting 16: the all-rank value (S147, S148, S153, S151, S152, S085, S154, S155, and the not-claimed S149, S150,
   S086; INT16). One scene, s16-S085: its state, the exact panel's numbers and their drawing. Blocks and labels run from
   0, as in Lean.

   The Lean definitions (CyclicPoint/Defs.lean, Layer3/Defs.lean, Layer7/Defs.lean, AllRank/Defs.lean, Layer6/Defs.lean):
   D : OrderedBlocks n q puts the columns in q consecutive blocks with sizes d = sizes D; esymm d j = e_j, the sum over
   the j-sets J of ∏_{a ∈ J} d_a; signMatrix q = Â (1 above the diagonal, −1 below); weightedSign s = SÂS, S = diag(s);
   compressed s = K = PₛMPₛ with Pₛ = 1 − ssᵀ/‖s‖²; gram A = AᵀA; s = √d (blockWeights), so squaredWeights s = d and
   ‖s‖² = e₁ = n.
     evenCharpoly d  = Σ_{j even ≤ q} e_j X^(q−j);
     rankTwoPoly d   = R_d = Σ_{j even ≤ q} (−1)^(j/2) e_j X^((q−j)/2);
     oddCharpoly d   = Σ_{i odd ≤ q} (e_i/e₁) X^(q+1−i);
     oddRootPoly d   = Σ_{h even < q} (−1)^(h/2) (e_(h+1)/e₁) X^((q−1−h)/2);
     theta d x       = Σ_b arctan(d_b/x);
     cyclicValue 3 n = n · cot²(π/n).
   Every exponent is a natural-number quotient (floor).

   The characteristic polynomials are computed exactly from rational matrices with the same characteristic
   polynomials: S⁻¹MS = Â·diag(d), so M has the polynomial of Â·diag(d); K = PₛMPₛ has that of MPₛ (AB and BA have one
   characteristic polynomial, and Pₛ² = Pₛ), and S⁻¹MPₛS = Â(diag(d) − ddᵀ/e₁) = B; the Gram matrices are MᵀM = −M² and
   KᵀK = −K², with the polynomials of −(Â·diag(d))² and −B². The pair values, the top frames and their values come from
   cyclic Jacobi rotations of the floating-point Gram matrices (geometry.js), and the roots of R_d and oddRootPoly from
   bisection between the roots of their derivatives (both have real, positive roots here): computed decimals, printed
   exactly when a root is a rational root of its polynomial and at k ≥ q − 1, where the value is e_k.

   D′ is a second order of D's sizes. The order in view moves from D to D′ by adjacent swaps (a bubble sort of D's
   blocks into their places in D′, the j-th block of a size going to the j-th place of that size); u runs over 0 to the
   number of swaps with a fine lattice, so the plot's bar can move between whole swaps, and the panel takes the nearest
   whole swap, ⌊u + ½⌋. x > 0 is the angle's probe; nothing exact depends on it. */
(function (root) {
  'use strict';
  const core = root.BoundaryCore || require('./core.js');
  const visual = root.BoundaryVisual || require('./visual.js');
  const N = root.BoundaryNumbers || require('./numbers.js');
  const {q: Qr} = root.SeriesExact || require('./common/exact.js');
  const {jacobi, det} = root.BoundaryGeometry || require('./geometry.js');
  const {txt, rect, cell, escape} = visual;
  const range = n => Array.from({length: n}, (_, i) => i);
  const SUBS = '₀₁₂₃₄₅₆₇₈₉', SUPS = '⁰¹²³⁴⁵⁶⁷⁸⁹';
  const sub = n => String(n).split('').map(d => SUBS[d]).join('');
  const sup = n => String(n).split('').map(d => SUPS[d]).join('');
  const minus = s => String(s).replace(/-/g, '−');
  const region = (name, body) => `<g data-geometry-group="${name}" data-region="${name}">${body}</g>`;
  const ID = 's16-S085';
  const NOTE = 's16-note';
  const N_MIN = 3, N_MAX = 8;

  // ---------------------------------------------------------------- blocks and their orders
  // the block patterns of n columns with q ≥ 2 blocks (all single blocks included: the totally positive cell): most
  // blocks first, and within one q the larger first blocks first
  function compositions(n) {
    const out = [], build = (left, acc) => {
      if (!left) { out.push(acc.slice()); return; }
      for (let s = left; s >= 1; s--) { acc.push(s); build(left - s, acc); acc.pop(); }
    };
    build(n, []);
    return out.filter(c => c.length >= 2).sort((a, b) => b.length - a.length);
  }
  const sizesOf = text => text.split(',').map(Number);
  const key = sizes => sizes.join(',');
  const sorted = sizes => sizes.slice().sort((a, b) => b - a);
  const sameSizes = (a, b) => a.length === b.length && key(sorted(a)) === key(sorted(b));
  // the orders of D's sizes, in the box's order
  const arrangements = sizes => compositions(sizes.reduce((a, b) => a + b, 0)).filter(c => sameSizes(c, sizes));
  // the turns and reflections of D's cyclic order
  function dihedral(sizes) {
    const q = sizes.length, out = new Set();
    for (let r = 0; r < q; r++) {
      const turned = range(q).map(i => sizes[(i + r) % q]);
      out.add(key(turned));
      out.add(key(turned.slice().reverse()));
    }
    return out;
  }
  // the turns of D's cyclic order alone (D itself among them)
  const turnsOf = sizes => new Set(range(sizes.length).map(r => key(range(sizes.length).map(i => sizes[(i + r) % sizes.length]))));
  // D′ by default: the first order of D's sizes that is not a turn or reflection of D, else the first other order,
  // else D (all sizes equal)
  function defaultOther(sizes) {
    const all = arrangements(sizes), turns = dihedral(sizes);
    return key(all.find(c => !turns.has(key(c))) || all.find(c => key(c) !== key(sizes)) || sizes);
  }
  const defaultBlocks = n => key([2, ...Array(n - 2).fill(1)]);
  const validBlocks = st => Number.isInteger(st.n) && typeof st.blocks === 'string' &&
    compositions(st.n).some(c => key(c) === st.blocks);
  const validOther = st => validBlocks(st) && typeof st.other === 'string' &&
    arrangements(sizesOf(st.blocks)).some(c => key(c) === st.other);
  // Adjacent swaps from D to D′: D's blocks (named by their place in D) go to their places in D′, the j-th block of a
  // size to the j-th place of that size; a bubble sort swaps the first adjacent pair out of order, one swap a step.
  // orders[r] lists the blocks of D at the places of the order after r swaps; at[r] is the place swapped at step r.
  function swapPath(sizes, other) {
    const q = sizes.length, seen = {}, target = [];
    const places = {};
    other.forEach((s, p) => { (places[s] = places[s] || []).push(p); });
    sizes.forEach((s, a) => { seen[s] = (seen[s] || 0) + 1; target[a] = places[s][seen[s] - 1]; });
    let order = range(q);
    const orders = [order.slice()], at = [];
    for (;;) {
      const p = range(q - 1).find(i => target[order[i]] > target[order[i + 1]]);
      if (p === undefined) break;
      order = order.slice();
      [order[p], order[p + 1]] = [order[p + 1], order[p]];
      orders.push(order);
      at.push(p);
    }
    return {orders, at, target, swaps: at.length};
  }
  const swapsOf = st => validOther(st) ? swapPath(sizesOf(st.blocks), sizesOf(st.other)).swaps : 0;
  const wholeSwap = st => Math.min(Math.floor(st.u + 0.5), swapsOf(st));

  // ---------------------------------------------------------------- exact polynomials (highest power first)
  const zero = F => F.int(0);
  // e_0, …, e_q of d: the coefficients of ∏(1 + d_a t)
  function esymm(F, d) {
    let e = [F.int(1)];
    d.forEach(x => { const X = F.int(x); e = [...e, zero(F)].map((c, j) => j ? c.add(e[j - 1].mul(X)) : c); });
    return e;
  }
  const evenCharpoly = (F, e, q) => range(q + 1).map(j => j % 2 ? zero(F) : e[j]);
  const rankTwoPoly = (F, e, q) => range(Math.floor(q / 2) + 1).map(i => i % 2 ? zero(F).sub(e[2 * i]) : e[2 * i]);
  const oddCharpoly = (F, e, q) => range(q + 1).map(c => (c + 1) % 2 === 1 && c + 1 <= q ? e[c + 1].div(e[1]) : zero(F));
  const oddRootPoly = (F, e, q) => range(Math.floor((q - 1) / 2) + 1).map(i => {
    const c = e[2 * i + 1].div(e[1]);
    return i % 2 ? zero(F).sub(c) : c;
  });
  const polyMul = (F, a, b) => {
    const out = range(a.length + b.length - 1).map(() => zero(F));
    a.forEach((x, i) => b.forEach((y, j) => { out[i + j] = out[i + j].add(x.mul(y)); }));
    return out;
  };
  const shiftUp = (F, p, z) => [...p, ...range(z).map(() => zero(F))];   // X^z · p
  const polyEq = (F, a, b) => a.length === b.length && a.every((x, i) => F.isZero(x.sub(b[i])));
  const sumF = (F, xs) => xs.reduce((a, b) => a.add(b), zero(F));
  const mulF = (F, A, B) => A.map(row => B[0].map((_, j) => sumF(F, row.map((v, k) => v.mul(B[k][j])))));
  // det(X·1 − A) by Faddeev–LeVerrier: [1, c₁, …, c_q]
  function charpoly(F, A) {
    const n = A.length, c = [F.int(1)];
    let Mk = range(n).map(() => range(n).map(() => zero(F)));
    for (let k = 1; k <= n; k++) {
      Mk = mulF(F, A, Mk).map((row, i) => row.map((v, j) => i === j ? v.add(c[c.length - 1]) : v));
      const AM = mulF(F, A, Mk);
      c.push(sumF(F, range(n).map(i => AM[i][i])).div(F.int(k)).mul(F.int(-1)));
    }
    return c;
  }
  const sign = (i, j) => i < j ? 1 : i > j ? -1 : 0;
  // Â·diag(d), similar to M = SÂS; B = Â(diag(d) − ddᵀ/e₁), which has K's characteristic polynomial
  const AD = (F, d) => d.map((_, i) => d.map((dj, j) => F.int(sign(i, j) * dj)));
  function Bmatrix(F, d, e1) {
    const A = AD(F, d), row = d.map((_, i) => sumF(F, d.map((dk, k) => F.int(sign(i, k) * dk))));
    return A.map((r, i) => r.map((v, j) => v.sub(row[i].mul(F.int(d[j])).div(e1))));
  }
  const negSquare = (F, A) => mulF(F, A, A).map(r => r.map(v => zero(F).sub(v)));
  // a polynomial as the page prints it: v's powers as superscripts, a fraction's coefficient as p/q·v
  function polyText(F, p, v) {
    const h = p.length - 1, terms = [];
    p.forEach((c, i) => {
      const e = h - i;
      if (F.isZero(c)) return;
      const neg = F.sign(c) < 0, text = F.str(neg ? zero(F).sub(c) : c);
      const power = e === 0 ? '' : e === 1 ? v : v + sup(e);
      const coef = text === '1' && e > 0 ? '' : text + (power && /[/.×]/.test(text) ? '·' : '');
      terms.push([neg, coef + power]);
    });
    if (!terms.length) return '0';
    return terms.map(([neg, t], i) => i === 0 ? (neg ? '−' : '') + t : (neg ? ' − ' : ' + ') + t).join('');
  }
  const powerText = (z, v) => z === 0 ? '' : z === 1 ? v + '·' : v + sup(z) + '·';

  // ---------------------------------------------------------------- floating point
  const evalF = (p, x) => p.reduce((acc, c) => acc * x + c, 0);
  // the real roots of a polynomial whose roots are real and simple, largest first: bisection between consecutive
  // roots of its derivative (and a bound on every root)
  function realRoots(p) {
    while (p.length > 1 && p[0] === 0) p = p.slice(1);
    const deg = p.length - 1;
    if (deg < 1) return [];
    if (deg === 1) return [-p[1] / p[0]];
    const dp = p.slice(0, -1).map((c, i) => c * (deg - i));
    const crit = realRoots(dp).sort((a, b) => a - b);
    const bound = 1 + Math.max(...p.slice(1).map(c => Math.abs(c / p[0])));
    const pts = [-bound, ...crit, bound], out = [];
    for (let i = 0; i + 1 < pts.length; i++) {
      let a = pts[i], b = pts[i + 1], fa = evalF(p, a), fb = evalF(p, b);
      if (fa === 0) { out.push(a); continue; }
      if (fa * fb > 0) continue;
      for (let t = 0; t < 200 && b - a > 0; t++) {
        const m = (a + b) / 2, fm = evalF(p, m);
        if (m === a || m === b) break;
        if (fm === 0) { a = b = m; break; }
        if (fa * fm < 0) { b = m; fb = fm; } else { a = m; fa = fm; }
      }
      out.push((a + b) / 2);
    }
    return [...new Set(out)].sort((x, y) => y - x);
  }
  // the rational root of p equal to the float x, when there is one (denominator at most 10⁶): a continued-fraction
  // convergent within 10⁻⁹ of x that is a root (sitting 12's rationalNear)
  function rationalNear(F, p, x) {
    if (!F.exact || !Number.isFinite(x)) return null;
    const s = x < 0 ? -1n : 1n, ax = Math.abs(x);
    let [h0, h1, k0, k1, y] = [0n, 1n, 1n, 0n, ax];
    for (let step = 0; step < 40; step++) {
      const a = BigInt(Math.floor(y));
      [h0, h1] = [h1, a * h1 + h0];
      [k0, k1] = [k1, a * k1 + k0];
      if (k1 > 1000000n) return null;
      if (Math.abs(Number(h1) / Number(k1) - ax) <= 1e-9 * Math.max(1, ax)) {
        const c = Qr((s * h1) + '/' + k1);
        if (F.isZero(p.reduce((acc, co) => acc.mul(c).add(co), zero(F)))) return c;
      }
      const frac = y - Math.floor(y);
      if (frac < 1e-12) return null;
      y = 1 / frac;
    }
    return null;
  }
  const fmul = (A, B) => A.map(row => B[0].map((_, j) => row.reduce((acc, v, k) => acc + v * B[k][j], 0)));
  const ftr = A => A[0].map((_, j) => A.map(row => row[j]));
  // M = SÂS and K = PₛMPₛ of the sizes in one order, in floating point
  function forms(sizes) {
    const s = sizes.map(Math.sqrt), ss = sizes.reduce((a, b) => a + b, 0);
    const M = s.map((x, a) => s.map((y, b) => x * y * sign(a, b)));
    const P = s.map((x, a) => s.map((y, b) => (a === b ? 1 : 0) - x * y / ss));
    return {M, K: fmul(fmul(P, M), P)};
  }
  // the strict top frame of width w of AᵀA: Q (q × w), det(QᵀAQ), det(Qᵀ(AᵀA)Q) and the gap below the frame
  function topFrame(A, w) {
    const q = A.length, G = fmul(ftr(A), A), {values, vectors} = jacobi(G);
    const order = range(q).sort((i, j) => values[j] - values[i]);
    const Q = range(q).map(a => order.slice(0, w).map(i => vectors[a][i]));
    const QAQ = ftr(Q).map(u => ftr(Q).map(v => u.reduce((acc, ua, a) => acc + ua * A[a].reduce((t, x, b) => t + x * v[b], 0), 0)));
    const gram = order.slice(0, w).reduce((acc, i) => acc * values[i], 1);
    const gap = w === 0 ? null : values[order[w - 1]] - (w < q ? values[order[w]] : 0);
    return {value: w === 0 ? 1 : det(QAQ), gram, gap, eigenvalues: order.map(i => values[i])};
  }
  const theta = (d, x) => d.reduce((acc, b) => acc + Math.atan(b / x), 0);
  // the level points θ_d(x_α) = απ/2, α = 1, …, q − 1, by bisection: θ_d decreases from qπ/2 to 0
  function levelPoints(d) {
    const q = d.length, n = d.reduce((a, b) => a + b, 0);
    return range(q - 1).map(i => {
      const target = (i + 1) * Math.PI / 2;
      let lo = 1e-9, hi = 2 * n + 1;
      for (let t = 0; t < 200; t++) {
        const m = (lo + hi) / 2;
        if (m === lo || m === hi) break;
        if (theta(d, m) > target) lo = m; else hi = m;
      }
      return (lo + hi) / 2;
    });
  }
  const levelMax = sizes => levelPoints(sizes)[0];
  // the probe's range: to a quarter past the largest level point, in whole units, at least 2
  const xMax = st => Math.max(2, Math.ceil(1.25 * (validBlocks(st) && sizesOf(st.blocks).length > 1 ? levelMax(sizesOf(st.blocks)) : 1)));
  const fixed = (x, d = 5) => N.fixed(x, d);
  // a decimal with 6 significant digits, as numbers.js prints small values (m×10ᵉ) when it is large or small; from
  // 10⁵ up six digits would leave no decimal point and read as an exact integer, so the ×10 form starts there
  function sig(x) {
    if (x === 0) return '0';
    const a = Math.abs(x);
    if (a >= 1e5 || a < 1e-3) {
      const [m, e] = x.toExponential(4).split('e');
      return m.replace(/0+$/, '').replace(/\.$/, '') + '×10' + String(Number(e)).split('').map(ch => ch === '-' ? '⁻' : SUPS[ch]).join('');
    }
    const places = Math.max(0, 5 - Math.floor(Math.log10(a)));
    return fixed(x, places);
  }
  const sig0 = (x, scale) => Math.abs(x) <= 1e-12 * scale ? '0' : sig(x);
  // √(ab) as the page prints it: c√f with f square-free
  function rootText(m) {
    let c = 1, f = m;
    for (let p = 2; p * p <= f; p++) while (f % (p * p) === 0) { f /= p * p; c *= p; }
    return f === 1 ? String(c) : (c === 1 ? '' : String(c)) + '√' + f;
  }
  const formEntries = sizes => sizes.map((x, a) => sizes.map((y, b) => a === b ? '0' : (a > b ? '-' : '') + rootText(x * y)));

  // Table 1 of the paper (main.tex, tab:univ): its cells' block sizes, rank and value column. Table 1 lists one cell a
  // row; another order of its sizes has the same value by S085, and the page says which relation holds: the cell
  // itself, a turn of it, a reflection of it (one that is no turn), or another order of its sizes.
  const TABLE = [
    {sizes: '2,1,1', k: 2, label: 'Gr(2,4) Δ₁₂=0', value: '5'},
    {sizes: '2,1,1,1', k: 2, label: 'Gr(2,5) Δ₁₂=0', value: '(9+√73)/2'},
    {sizes: '2,1,1,1,1', k: 2, label: 'Gr(2,6) Δ₁₂=0', value: '7+2√10'},
    {sizes: '2,1,1,2', k: 2, label: 'Gr(2,6) Δ₁₂=Δ₅₆=0', value: '(13+3√17)/2'},
    {sizes: '3,1,1,1', k: 2, label: 'Gr(2,6) {1,2,3}', value: '6+√33'},
    {sizes: '2,1,1,1,1', k: 3, label: 'Gr(3,6) cols 1,2', value: '8+2√13'},
    {sizes: '3,1,1,1', k: 3, label: 'Gr(3,6) {1,2,3}', value: '10'},
    {sizes: '2,1,1,1,2', k: 3, label: 'Gr(3,7) {1,2},{6,7}', value: '(25+3√57)/2'},
    {sizes: '2,1,1,1,1,1,1', k: 4, label: 'Gr(4,8) cols 1,2', value: '47.71860'}
  ];
  const tableRow = (sizes, k) => TABLE.findIndex(c => sameSizes(sizesOf(c.sizes), sizes) && c.k === k);
  const tableRelation = (sizes, row) => {
    const cell = sizesOf(TABLE[row].sizes);
    return key(sizes) === TABLE[row].sizes ? 'cell' : turnsOf(cell).has(key(sizes)) ? 'turned'
      : dihedral(cell).has(key(sizes)) ? 'reflected' : 'reordered';
  };

  // ---------------------------------------------------------------- one order's numbers
  // the forms of one order and their top values at rank k: the frame of width k of MᵀM (k even), or of width k − 1 of
  // KᵀK (k odd)
  function order(sizes, k) {
    const {M, K} = forms(sizes), odd = k % 2 === 1, w = odd ? k - 1 : k;
    const top = topFrame(odd ? K : M, w);
    return {M, K, top, value: (odd ? sizes.reduce((a, b) => a + b, 0) : 1) * top.value};
  }
  const memo = new Map();
  function polynomials(F, d) {
    const id = (F.exact ? 'q' : 'd') + key(d);
    if (memo.has(id)) return memo.get(id);
    const out = computePolynomials(F, d);
    if (memo.size > 400) memo.clear();
    memo.set(id, out);
    return out;
  }
  function computePolynomials(F, d) {
    const q = d.length, e = esymm(F, d);
    const ad = AD(F, d), B = Bmatrix(F, d, e[1]);
    return {e, q, even: evenCharpoly(F, e, q), R: rankTwoPoly(F, e, q), oddChar: oddCharpoly(F, e, q), oddRoot: oddRootPoly(F, e, q),
            charM: charpoly(F, ad), charK: charpoly(F, B), gramM: charpoly(F, negSquare(F, ad)), gramK: charpoly(F, negSquare(F, B))};
  }
  // the identities of S147, S148, S132 and S142 for one order's computed polynomials
  function identities(F, P) {
    const q = P.q;
    return {charK: polyEq(F, P.charK, P.oddChar), gramK: polyEq(F, P.gramK, shiftUp(F, polyMul(F, P.oddRoot, P.oddRoot), 2 - q % 2)),
            charM: polyEq(F, P.charM, P.even), gramM: polyEq(F, P.gramM, shiftUp(F, polyMul(F, P.R, P.R), q % 2))};
  }

  // ---------------------------------------------------------------- the scene
  const s085 = {
    initial: {n: 7, blocks: '2,1,1,1,2', other: '1,2,1,2,1', k: 3, u: 0, x: 2, pick: ''},
    sliders: [
      {key: 'n', label: 'n · columns', name: 'n', min: N_MIN, max: N_MAX, step: 1},
      {key: 'k', label: 'k · rows', name: 'k', min: 2, max: st => validBlocks(st) ? sizesOf(st.blocks).length : N_MAX, step: 1}
    ],
    boxes: [
      {key: 'blocks', label: 'Blocks · D', error: 'No such block pattern.'},
      {key: 'other', label: 'Reordered · D′', error: 'No such order of D’s sizes.'},
      {key: 'pick', label: 'Selected · block, root or level', error: 'No such block, root or level.'}
    ],
    choices(name, st) {
      if (name === 'blocks') return compositions(st.n).map(c => [key(c), '(' + c.join(', ') + ') · q = ' + c.length]);
      const sizes = sizesOf(st.blocks);
      if (name === 'other') {
        // D itself, a turn of D, a reflection of D (one that is no turn), or no mark; short, so the closed box shows it
        const turns = turnsOf(sizes), all = dihedral(sizes);
        const mark = c => key(c) === st.blocks ? ' · D itself' : turns.has(key(c)) ? ' · D turned' : all.has(key(c)) ? ' · D reflected' : '';
        return arrangements(sizes).map(c => [key(c), '(' + c.join(', ') + ')' + mark(c)]);
      }
      const q = sizes.length, nR = Math.floor(q / 2), nS = Math.floor((q - 1) / 2);
      return [['', 'none'], ...sizes.map((x, a) => ['block:' + a, 'block ' + a + ' of D (size ' + x + ')']),
              ...range(nR).map(i => ['root:R:' + i, 'root ' + i + ' of R_d']), ...range(nS).map(i => ['root:S:' + i, 'root ' + i + ' of oddRootPoly']),
              ...range(q - 1).map(i => ['level:' + (i + 1), 'level θ = ' + levelName(i + 1) + ' (not claimed)'])];
    },
    accepts(name, value, st) {
      if (name === 'blocks') return typeof value === 'string' && compositions(st.n).some(c => key(c) === value);
      if (name === 'other') return validBlocks(st) && typeof value === 'string' && arrangements(sizesOf(st.blocks)).some(c => key(c) === value);
      return validBlocks(st) && typeof value === 'string' && this.choices(name, st).some(([v]) => v === value);
    },
    adjust(next, changes, strict) {
      if (Number.isInteger(next.n) && next.n >= N_MIN && next.n <= N_MAX && !Object.hasOwn(changes, 'blocks') &&
          !compositions(next.n).some(c => key(c) === next.blocks)) next.blocks = defaultBlocks(next.n);
      if (validBlocks(next) && !Object.hasOwn(changes, 'other') && !validOther(next)) next.other = defaultOther(sizesOf(next.blocks));
      if (validBlocks(next) && (!strict || !Object.hasOwn(changes, 'k'))) next.k = Math.min(next.k, sizesOf(next.blocks).length);
      if (!strict || !Object.hasOwn(changes, 'u')) next.u = Math.min(next.u, swapsOf(next));
      if (!strict || !Object.hasOwn(changes, 'x')) next.x = Math.min(next.x, xMax(next));
      if (!Object.hasOwn(changes, 'pick') && validBlocks(next) && !this.choices('pick', next).some(([v]) => v === next.pick)) next.pick = '';
    },
    // u moves only the plot's bar between whole swaps (the panel takes the nearest whole swap) and x is the angle's
    // probe, printed as a decimal: neither makes the panel's exact numbers decimals
    uses: name => name !== 'u' && name !== 'x',
    labelKeys: ['blocks', 'other', 'view', 'case', 'statement', 'form', 'pick', 'poly.oddChar.text', 'poly.oddRoot.text', 'poly.R.text',
                'poly.even.text', 'M', 'Mother', 'table.label', 'table.value', 'table.relation'],
    calculate(st, F) {
      const n = st.n, k = st.k, sizes = sizesOf(st.blocks), other = sizesOf(st.other), q = sizes.length;
      const path = swapPath(sizes, other), r = wholeSwap(st), view = path.orders[r].map(a => sizes[a]);
      const odd = k % 2 === 1, m = Math.floor(k / 2), w = odd ? k - 1 : k;
      // the polynomials, from each order's matrices, and from d's e_j
      const P = polynomials(F, sizes), Po = polynomials(F, other), Pv = polynomials(F, view);
      const id = identities(F, P), ido = identities(F, Po), idv = identities(F, Pv);
      // S153 (oddRootPoly) and S134 (R_d) for every order of the sizes, each from its own e_j
      const everyOrder = arrangements(sizes).every(c => {
        const ec = esymm(F, c);
        return polyEq(F, oddRootPoly(F, ec, q), P.oddRoot) && polyEq(F, rankTwoPoly(F, ec, q), P.R);
      });
      const strs = p => p.map(c => F.str(c));
      // the roots, largest first, exact when rational
      const rootsOf = p => realRoots(p.map(c => F.num(c))).map(x => ({x, exact: rationalNear(F, p, x)}));
      const rR = rootsOf(P.R), rS = rootsOf(P.oddRoot);
      const rootStr = r0 => r0.exact ? r0.exact.toString() : fixed(r0.x);
      // the value at rank k: the top ⌊k/2⌋ roots of R_d (k even) or n times those of oddRootPoly (k odd); at k ≥ q − 1
      // every pair is taken and the product is e_k
      const used = (odd ? rS : rR).slice(0, m), factor = odd ? n : 1;
      let valueText, valueNum, valueExact = null;
      if (k >= q - 1) { valueExact = P.e[k]; valueText = F.str(P.e[k]); valueNum = F.num(P.e[k]); }
      else if (used.every(r0 => r0.exact)) {
        const v = used.reduce((acc, r0) => acc.mul(r0.exact), F.int(factor));
        valueExact = v; valueText = F.str(v); valueNum = F.num(v);
      } else { valueNum = factor * used.reduce((acc, r0) => acc * r0.x, 1); valueText = fixed(valueNum); }
      // the forms' top values for D, D′ and the order in view
      const oD = order(sizes, k), oO = order(other, k), oV = order(view, k);
      // where the value is exact (k ≥ q − 1, or rational roots), the top value is value/factor and the Gram value its
      // square: printed exactly when the order's frame agrees with them, as a decimal otherwise
      const exactTop = valueExact ? valueExact.div(F.int(factor)) : null;
      const near = (a, b) => Math.abs(a - b) <= 1e-9 * Math.max(1, Math.abs(b));
      const topStr = o => {
        const ok = exactTop && near(o.top.value, F.num(exactTop)) && near(o.top.gram, F.num(exactTop.mul(exactTop))) && near(o.value, valueNum);
        return {top: ok ? F.str(exactTop) : fixed(o.top.value), gram: ok ? F.str(exactTop.mul(exactTop)) : fixed(o.top.gram),
                value: ok ? valueText : fixed(o.value), gap: o.top.gap === null ? null : fixed(o.top.gap)};
      };
      // entries of M of D and of D′ that differ (the diagonal is 0 in both)
      const differ = range(q).reduce((acc, a) => acc + range(q).filter(b => a !== b && sizes[a] * sizes[b] !== other[a] * other[b]).length, 0);
      // rank three (S154) and the single blocks (S155)
      const t1 = rS.length ? rS[0] : null;
      const ones = sizes.every(x => x === 1);
      const cot2 = 1 / Math.tan(Math.PI / n) ** 2;
      // not claimed: the angle at the probe, the polar forms, the level points
      const x = st.x, th = theta(sizes, x), rho = sizes.reduce((acc, b) => acc * Math.sqrt(x * x + b * b), 1);
      const Rf = P.R.map(c => F.num(c)), Sf = P.oddRoot.map(c => F.num(c)), e1 = F.num(P.e[1]);
      const levels = levelPoints(sizes);
      const usedAlpha = range(m).map(a => 2 * a + 1 + (odd ? 1 : 0));
      const arctanValue = factor * usedAlpha.reduce((acc, al) => acc * levels[al - 1] ** 2, 1);
      const row = tableRow(sizes, k);
      return {
        n: String(n), q: String(q), k: String(k), m: String(m), width: String(w), form: odd ? 'K' : 'M',
        blocks: st.blocks, other: st.other, view: key(view), sizes: sizes.map(String), otherSizes: other.map(String),
        viewSizes: view.map(String), dihedral: dihedral(sizes).has(st.other), sameOrder: st.other === st.blocks,
        swaps: String(path.swaps), r: String(r), turning: Math.abs(st.u - r) > 1e-9,
        e: P.e.slice(1).map(c => F.str(c)),
        M: formEntries(sizes), Mother: formEntries(other), differ: String(differ),
        poly: {
          oddChar: {coeffs: strs(P.oddChar), text: polyText(F, P.oddChar, 'X')},
          oddRoot: {coeffs: strs(P.oddRoot), text: polyText(F, P.oddRoot, 't')},
          R: {coeffs: strs(P.R), text: polyText(F, P.R, 't')},
          even: {coeffs: strs(P.even), text: polyText(F, P.even, 'X')},
          charK: {coeffs: strs(P.charK), holds: id.charK && ido.charK && idv.charK},
          gramK: {z: String(2 - q % 2), coeffs: strs(P.gramK), holds: id.gramK && ido.gramK && idv.gramK},
          charM: {holds: id.charM && ido.charM && idv.charM},
          gramM: {z: String(q % 2), coeffs: strs(P.gramM), holds: id.gramM && ido.gramM && idv.gramM},
          same: everyOrder
        },
        roots: {R: rR.map(rootStr), S: rS.map(rootStr)},
        case: k === q ? 'clean' : odd ? 'odd' : 'even', statement: k === q ? 'S122' : odd ? 'S129' : 'S128',
        value: valueText, exactValue: !/\./.test(valueText),
        factor: String(factor), used: used.map(rootStr),
        top: {D: topStr(oD), other: topStr(oO), view: topStr(oV)},
        multiset: Math.abs(oD.value - oO.value) <= 1e-9 * Math.max(1, oD.value) && Math.abs(oD.value - oV.value) <= 1e-9 * Math.max(1, oD.value) &&
                  Math.abs(oD.value - valueNum) <= 1e-9 * Math.max(1, valueNum),
        rank3: q >= 3 ? {top: rootStr(t1), value: t1.exact ? F.str(t1.exact.mul(F.int(n))) : fixed(n * t1.x)} : null,
        ones: {applies: ones, cot2: fixed(cot2), top: ones && t1 ? rootStr(t1) : null, holds: ones && t1 ? Math.abs(t1.x - cot2) <= 1e-9 * Math.max(1, cot2) : null},
        // the polar forms' sides are at most ρ in size: below 10⁻¹² ρ a side is rounding noise around 0 and prints 0
        angle: {x: N.show({min: 0.05, step: 1, fine: 0.01, max: 100}, x, {}), theta: fixed(th), rho: sig(rho),
                cosSide: sig0(x ** (q % 2) * evalF(Rf, x * x), rho), cosForm: sig0(rho * Math.cos(th), rho),
                sinSide: sig0(x ** ((q + 1) % 2) * e1 * evalF(Sf, x * x), rho), sinForm: sig0(rho * Math.sin(th), rho)},
        levels: levels.map((xa, i) => ({alpha: String(i + 1), x: fixed(xa), used: usedAlpha.includes(i + 1)})),
        arctan: {alphas: usedAlpha.map(String), value: fixed(arctanValue)},
        table: row < 0 ? null : {label: TABLE[row].label, value: TABLE[row].value, relation: tableRelation(sizes, row)},
        pick: st.pick
      };
    },
    click(st, select) {
      const pick = select;
      if (!/^(block|root|level):/.test(select)) return {refused: 'Refused: nothing to select'};
      if (!this.accepts('pick', pick, st)) return {refused: 'Refused: no such ' + select.split(':')[0] + ' here'};
      return {set: {pick: st.pick === pick ? '' : pick}, light: select};
    },
    hint(st, select) {
      const parts = select.split(':'), kind = parts[0];
      const sizes = sizesOf(st.blocks), clear = st.pick === select;
      if (kind === 'block') {
        const a = Number(parts[1]), path = swapPath(sizes, sizesOf(st.other));
        if (!(a >= 0 && a < sizes.length)) return 'No such block';
        return (clear ? 'Click: clear block ' : 'Click: select block ') + a + ' of D (size ' + sizes[a] + '), place ' + path.target[a] + ' in D′';
      }
      if (kind === 'root') {
        const F = N.exactField, P = polynomials(F, sizes), p = parts[1] === 'R' ? P.R : P.oddRoot, i = Number(parts[2]);
        const list = realRoots(p.map(c => F.num(c))).map(x => { const r0 = rationalNear(F, p, x); return r0 ? r0.toString() : fixed(x); });
        if (!(i >= 0 && i < list.length)) return 'No such root';
        const whose = parts[1] === 'R' ? 'R_d’s root ' + i + ', σ² of M' : 'oddRootPoly’s root ' + i + ', σ² of K';
        return (clear ? 'Click: clear ' : 'Click: select ') + whose + ': t = ' + minus(list[i]);
      }
      if (kind === 'level') {
        const al = Number(parts[1]), lv = levelPoints(sizes);
        if (!(al >= 1 && al < sizes.length)) return 'No such level';
        return (clear ? 'Click: clear ' : 'Click: select ') + 'θ = ' + levelName(al) + ' at x' + sub(al) + ' = ' + fixed(lv[al - 1]) + ' (not claimed)';
      }
      return 'Nothing to select';
    },
    note: () => 'Click a block, a root or a level point'
  };
  const levelName = al => al === 1 ? 'π/2' : al === 2 ? 'π' : al % 2 ? al + 'π/2' : (al / 2) + 'π';

  // ---------------------------------------------------------------- the exact drawing
  const W = 360, H = 634, LINE = 15.5;
  // a text's width, estimated per character as in sittings 12 and 14 (checks/squeeze16.py measures each line drawn)
  const textWidth = (text, size) => size * [...text].reduce((acc, c) =>
    acc + (/\d/.test(c) ? 0.58 : ' ,.;:·’'.includes(c) ? 0.28 : c !== c.toLowerCase() ? 0.64 : 0.52), 0);
  const scaledFont = (estimate, size, room) => estimate > room ? ` style="font-size: ${(size * room / estimate).toFixed(2)}px"` : '';
  // subscripts written _{…} (R_{d}, d_{b}): each drawn as a lowered, smaller tspan; the width is estimated without braces
  const plain = text => text.replace(/_\{([^}]*)\}/g, '$1');
  const typeset = text => escape(text).replace(/_\{([^}]*)\}/g, '<tspan class="subscript" dy="2.5">$1</tspan><tspan dy="-2.5">\u200b</tspan>');
  const typesetText = (id, x, y, text, cls, align = 'start', extra = '') =>
    `<text id="${id}" x="${x}" y="${y}" text-anchor="${align}" class="${cls}"${extra}>${typeset(text)}</text>`;
  const fitted = (id, x, y, text, cls, size, room = 336, extra = '') =>
    typesetText(id, x, y, text, cls, 'start', scaledFont(textWidth(plain(text), size), size, room) + extra);
  const pickAttrs = (select, tab) => ` data-select="${select}" role="button" aria-describedby="${NOTE}"` + (tab ? ' tabindex="0"' : '');
  const yes = b => b ? 'yes' : 'no';
  const tuple = xs => '(' + xs.join(', ') + ')';

  // chips in rows from x0: [{id, text, cls, attrs}] — wraps to a new row when the next chip would pass 348
  function chips(list, x0, y, size = 9, h = 15) {
    let svg = '', x = x0;
    list.forEach(c => {
      const w = textWidth(c.text, size) + 10;
      if (x + w > 348 && x > x0) { x = x0; y += h + 3; }
      svg += `<rect x="${x.toFixed(1)}" y="${y}" width="${w.toFixed(1)}" height="${h}" rx="4" aria-labelledby="${c.id}" class="${c.cls}" ${c.attrs}/>`;
      svg += typesetText(c.id, (x + w / 2).toFixed(1), y + h / 2 + 0.5, c.text, 'chip-text', 'middle');
      x += w + 4;
    });
    return {svg, bottom: y + h};
  }

  // A q × q matrix of printed entries (a form's), cells named prefix-i-j; `shade(i, j)` marks an entry
  function formMatrix(prefix, x, y, M, width, shade) {
    const q = M.length, dx = width / q, dy = q > 6 ? 13 : q > 4 ? 14 : 16;
    let svg = '';
    M.forEach((row, i) => row.forEach((v, j) => {
      const cx = x + (j + 0.5) * dx, cy = y + (i + 0.5) * dy, lid = `e16-${prefix}-cell-${i}-${j}`;
      svg += rect((cx - dx / 2 + 0.5).toFixed(1), (cy - dy / 2 + 0.5).toFixed(1), (dx - 1).toFixed(1), (dy - 1).toFixed(1), lid,
                  'cell' + (shade(i, j) ? ' related' : ''), `data-geometry="${prefix}-${i}-${j}"`);
      // past six rows the rows are 13 apart: the smaller face keeps neighbouring entries apart
      svg += cell(lid, cx.toFixed(1), cy.toFixed(1), minus(v), dx - 3, q > 6 ? 'small' : 'compact');
    }));
    return {svg, bottom: y + q * dy};
  }

  function drawS085(o, st) {
    const n = Number(o.n), k = Number(o.k), q = Number(o.q), sizes = o.sizes.map(Number), other = o.otherSizes.map(Number);
    const parts = st.pick ? st.pick.split(':') : [];
    const pickedBlock = parts[0] === 'block' ? Number(parts[1]) : null;
    const pickedRoot = parts[0] === 'root' ? parts[1] + ':' + parts[2] : null;
    const pickedLevel = parts[0] === 'level' ? Number(parts[1]) : null;
    const path = swapPath(sizes, other);
    const line = (id, y, text, cls = 'axis', size = 11, extra = '') => fitted(id, 12, y, text, cls, size, 336, extra);
    let y = 16, svg = '';
    // ---- the blocks and their two orders
    let head = line('e16-heading', y, `D = ${tuple(sizes)}: n = ${n}, q = ${q}, k = ${k}`, 'heading', 13);
    y += LINE + 1;
    head += line('e16-other', y, o.sameOrder ? (new Set(sizes).size === 1 ? 'D′ = D: every order of these sizes is D' : 'D′ = D: the same order')
                 : `D′ = ${tuple(other)}: D’s sizes reordered` + (o.dihedral ? ' (a turn or reflection of D)' : ', not a turn or reflection of D'),
                 'axis', 11, ' data-geometry="other-line" data-link="reorder"');
    y += 8;
    // the two orders as bars of n columns: each block a chip as wide as its size; a click selects a block of D
    const bx = 34, unit = (348 - bx) / n;
    const bar = (name, list, places, yy, tab) => {
      let s = txt(`e16-${name}-label`, 14, yy + 7.5, name === 'D' ? 'D' : 'D′', 'axis');
      list.forEach((size, a) => {
        const block = places ? places[a] : a, first = list.slice(0, a).reduce((u, v) => u + v, 0), lid = `e16-${name}-chip-${a}`;
        s += `<rect x="${(bx + first * unit + 1).toFixed(1)}" y="${yy}" width="${(size * unit - 2).toFixed(1)}" height="14" rx="3" ` +
             `aria-labelledby="${lid}" class="block-chip b${block % 3}${pickedBlock === block ? ' picked' : ''}" ` +
             `data-geometry="${name === 'D' ? 'block' : 'image'}-${block}" data-link="slot-${block}"` +
             (tab ? pickAttrs('block:' + block, true) : pickAttrs('block:' + block, false)) + '/>';
        s += txt(lid, (bx + (first + size / 2) * unit).toFixed(1), yy + 7.5, `B${sub(block)} ${size}`, 'chip-text', 'middle');
      });
      return s;
    };
    // D′'s chips name the block of D that goes to each place (the bubble sort's matching)
    const inverse = range(q).map(p => path.target.indexOf(p));
    let orders = bar('D', sizes, null, y, true) + bar('Dp', other, inverse, y + 17, false);
    y += 17 + 14 + 14;
    svg += region('cell', head) + region('orders', orders);
    // ---- e_j
    // past five blocks the e_j are listed after one name, so the line keeps its face
    const eText = q <= 5 ? o.e.map((v, j) => `e${sub(j + 1)} = ${v}`).join(', ') : `e₁, …, e${sub(q)} = ${o.e.join(', ')}`;
    svg += region('symmetric', line('e16-e', y, `${eText} (of d, in either order)`, 'axis', 11, ' data-geometry="e-line"'));
    // ---- the two forms
    y += 15;
    let fm = txt('e16-M-heading', 12, y, 'M = SÂS of D, s = √d', 'tiny') +
             fitted('e16-Mo-heading', 186, y, o.sameOrder ? 'of D′ = D' : `of D′: ${o.differ} entries differ (shaded)`, 'tiny', 9.5, 162);
    y += 7;
    const diff = (i, j) => i !== j && sizes[i] * sizes[j] !== other[i] * other[j];
    const left = formMatrix('M', 12, y, o.M, 166, () => false), right = formMatrix('Mo', 186, y, o.Mother, 162, diff);
    fm += left.svg + right.svg;
    y = left.bottom + 15;
    svg += region('forms', fm);
    // ---- the odd polynomial and R_d, for D, D′ and the order in view
    const z = Number(o.poly.gramK.z), zm = Number(o.poly.gramM.z);
    let odd = line('e16-odd-heading', y, o.sameOrder ? 'For D, s = √d > 0, q ≥ 1: from the matrices, and from the e_{j}'
                   : 'For D, D′ and the order in view, s = √d > 0, q ≥ 1: from the matrices, and from the e_{j}', 'tiny', 9.5);
    y += LINE;
    odd += line('e16-charK', y, `S147: charpoly(K) = oddCharpoly(d) = ${o.poly.oddChar.text}: ${yes(o.poly.charK.holds)}`, 'value', 11.5,
                ' data-geometry="charK-line"');
    y += LINE;
    odd += line('e16-gramK', y, `S148: charpoly(KᵀK) = ${powerText(z, 'X')}oddRootPoly(d)(X)²: ${yes(o.poly.gramK.holds)}, with`, 'axis', 11,
                ' data-geometry="gramK-line"');
    y += LINE;
    odd += line('e16-oddRoot', y, `oddRootPoly(d) = ${o.poly.oddRoot.text}`, 'value', 11.5, ' data-geometry="oddRoot-line" data-link="strip-S"');
    y += LINE;
    odd += line('e16-R', y, `R_{d} = ${o.poly.R.text}; S142: charpoly(MᵀM) = ${powerText(zm, 'X')}R_{d}(X)²: ${yes(o.poly.gramM.holds)}`, 'value', 11.5,
                ' data-geometry="R-line" data-link="strip-R"');
    y += LINE + 1.5;   // R_d's subscript drops the line's box: a little more room
    odd += line('e16-perm', y, `S153, S134: every order σ of the sizes gives the same oddRootPoly, R_{d}: ${yes(o.poly.same)}`, 'axis', 11,
                ' data-geometry="perm-line" data-link="reorder"');
    svg += region('odd', odd);
    // ---- the roots: two rows of chips, R_d's (M's squared pair values) and oddRootPoly's (K's)
    y += 15;
    let rt = line('e16-roots-heading', y, 'Roots t = σ², largest first; the value takes the top ⌊k/2⌋ (click one)', 'tiny', 9.5);
    y += 6;
    const usesR = k % 2 === 0, m = Number(o.m);
    const rootRow = (strip, list, label, yy) => {
      let s = typesetText(`e16-strip-${strip}`, 12, yy + 7.5, label, 'tiny');
      if (!list.length) return {svg: s + txt(`e16-strip-${strip}-none`, 112, yy + 7.5, 'none: no pairs', 'tiny'), bottom: yy + 15};
      const c = chips(list.map((v, i) => ({
        id: `e16-root-${strip}-${i}`, text: minus(v),
        cls: `root-chip strip-${strip}${pickedRoot === strip + ':' + i ? ' picked' : ''}${(strip === 'R') === usesR && i < m ? ' top' : ''}`,
        attrs: `data-geometry="root-${strip}-${i}" data-link="mark-${strip}-${i}"${pickAttrs('root:' + strip + ':' + i, true)}`
      })), 112, yy);
      return {svg: s + c.svg, bottom: c.bottom};
    };
    const rowR = rootRow('R', o.roots.R, 'R_{d}, M’s pairs:', y);
    const rowS = rootRow('S', o.roots.S, 'oddRootPoly, K’s:', rowR.bottom + 3);
    rt += rowR.svg + rowS.svg;
    y = rowS.bottom;
    svg += region('roots', rt);
    // ---- the value at rank k, and the two forms' top values
    y += LINE;
    const valueLine = o.case === 'clean' ? `q = k (S122): value ∏|Bₐ| = e${sub(k)} = ${o.value}`
      : o.case === 'even' ? `k = ${k} even (S128): value det(QᵀMQ) = ${minus(o.value)}`
      : `k = ${k} odd (S129): value n·det(QᵀKQ) = ${minus(o.value)}`;
    let val = line('e16-value', y, valueLine, 'value', 11.5, ' data-geometry="value-line" data-link="value-mark"');
    y += LINE;
    const lead = k % 2 ? `${n} · ` : '';
    val += line('e16-product', y, `= ${lead}${o.used.map(minus).join(' · ')}: the top ${m} root${m > 1 ? 's' : ''} of ${k % 2 ? 'oddRootPoly' : 'R_{d}'}`,
                'axis', 11, ' data-geometry="product-line"');
    y += LINE;
    // Table 1 names one cell a row: D is that cell, the cell turned or reflected, or another order of its sizes (S085)
    if (o.table) {
      const t = o.table;
      val += line('e16-table', y, t.relation === 'cell' ? `Table 1, ${t.label}, this cell: ${t.value}`
                  : `Table 1, ${t.label}, ${t.relation === 'reordered' ? 'its sizes reordered' : 'its cell ' + t.relation}; by S085: ${t.value}`,
                  'axis', 11, ' data-geometry="table-line" data-link="value-mark"');
      y += LINE;
    }
    const fr = o.form, wd = o.width;
    val += line('e16-top', y, `S152: det(Qᵀ${fr}Q), Q ${fr}ᵀ${fr}’s top ${wd}-frame: ${o.top.D.top} for D, ${o.top.other.top} for D′`, 'axis', 11,
                ' data-geometry="top-line"');
    y += LINE;
    val += line('e16-gram', y, `S151, A = ${fr}ᵀ${fr}: det(QᵀAQ) = ${o.top.D.gram} for D, ${o.top.other.gram} for D′`, 'axis', 11,
                ' data-geometry="gram-line"');
    y += LINE;
    val += line('e16-multiset', y, `S085, both maximizers given: max Part on Cell(D) = on Cell(D′): ${yes(o.multiset)}`, 'axis', 11,
                ' data-geometry="multiset-line" data-link="reorder"');
    y += LINE;
    val += line('e16-view', y, `In view after ${o.r} of ${o.swaps} swap${o.swaps === '1' ? '' : 's'}: ${tuple(o.viewSizes)}, value ${o.top.view.value}` +
                (o.turning ? ', turning' : ''),
                'axis', 11, ' data-geometry="view-line" data-link="bar-now"');
    svg += region('value', val);
    // ---- rank three and single blocks
    y += LINE + 2;
    let r3 = line('e16-rank3', y, o.rank3 ? `S154 (q ≥ 3), k = 3: Part(X₀)/n = t₁ = ${minus(o.rank3.top)}, Part(X₀) = ${minus(o.rank3.value)}`
                                          : 'S154 (k = 3) needs q ≥ 3 blocks', 'axis', 11, ' data-geometry="rank3-line"' + (o.rank3 ? ' data-link="mark-S-0"' : ''));
    y += LINE;
    r3 += line('e16-ones', y, o.ones.applies ? `S155 (single blocks, n ≥ 3): t₁ = ${o.ones.top} = cot²(π/${n}) = ${o.ones.cot2}: ${yes(o.ones.holds)}`
                                             : `S155 is for single blocks: there t₁ = cot²(π/n); here cot²(π/${n}) = ${o.ones.cot2}`, 'axis', 11,
               ' data-geometry="ones-line"');
    svg += region('rank3', r3);
    // ---- not claimed: the angle, the polar forms and the level points
    y += LINE + 3;
    let an = line('e16-nc', y, 'Not claimed (stated without proof): θ_{d}(x) = Σ arctan(d_{b}/x)', 'heading', 12, ' data-geometry="notclaimed-line" data-link="theta-curve"');
    y += LINE;
    an += line('e16-theta', y, `At x = ${o.angle.x}: θ_{d}(x) = ${o.angle.theta}, ρ = ∏√(x² + d_{b}²) = ${o.angle.rho}`, 'axis', 11,
               ' data-geometry="theta-line" data-link="probe"');
    y += LINE;
    an += line('e16-cos', y, `S149: x${sup(q % 2)}·R_{d}(x²) = ${minus(o.angle.cosSide)} and ρ cos θ = ${minus(o.angle.cosForm)}`, 'axis', 11,
               ' data-geometry="cos-line"');
    y += LINE;
    an += line('e16-sin', y, `S150: x${sup((q + 1) % 2)}·e₁·oddRootPoly(x²) = ${minus(o.angle.sinSide)} and ρ sin θ = ${minus(o.angle.sinForm)}`, 'axis', 11,
               ' data-geometry="sin-line"');
    y += LINE;
    const al = o.arctan.alphas.map(Number);
    an += line('e16-arctan', y, `S086, k = ${k}: θ = ${al.map(levelName).join(', ')} at ${al.map(a => 'x' + sub(a)).join(', ')}; ` +
               `${k % 2 ? 'n·' : ''}∏x² = ${o.arctan.value}`, 'axis', 11, ` data-geometry="arctan-line" data-link="${al.map(a => 'point-' + a).join(' ')}"`);
    y += 9;
    const lc = chips(o.levels.map((lv, i) => ({
      id: `e16-level-${i + 1}`, text: `x${sub(i + 1)} ${lv.x}`,
      cls: `level-chip${lv.used ? ' used' : ''}${pickedLevel === i + 1 ? ' picked' : ''}`,
      attrs: `data-geometry="level-${i + 1}" data-link="point-${i + 1} line-${i + 1}"${pickAttrs('level:' + (i + 1), true)}`
    })), 12, y);
    an += lc.svg;
    y = lc.bottom;
    svg += region('angle', an);
    y += LINE;
    svg += txt(NOTE, 12, y, s085.note(st), 'axis select-note', 'start', false, ` data-default="${escape(s085.note(st))}" aria-live="polite"`);
    return svg;
  }

  core.withField(s085);
  core.scenes[ID] = s085;
  visual.drawings[ID] = drawS085;
  const api = {compositions, sizesOf, key, arrangements, dihedral, defaultOther, defaultBlocks, swapPath, wholeSwap, swapsOf,
               esymm, evenCharpoly, rankTwoPoly, oddCharpoly, oddRootPoly, charpoly, AD, Bmatrix, negSquare, polyText,
               realRoots, rationalNear, forms, topFrame, theta, levelPoints, xMax, sig, rootText, TABLE, tableRow, levelName,
               W, H, textWidth, typesetText, plain, fitted};
  root.BoundarySitting16 = api;
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
})(globalThis);
