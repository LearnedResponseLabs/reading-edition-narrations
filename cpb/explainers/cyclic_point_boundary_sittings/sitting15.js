/* Sitting 15: rank two, the weighted sign form's characteristic polynomial, R_d and the rank-two value (S139, S140,
   S132, S133, S141, S142, S134, S143, S135, S136, S137, S144, S146, S084, INT15, H12). One scene, s15-S136: its
   state, the exact panel's numbers and their drawing. Indices run from 0, as in Lean.

   The Lean definitions (CyclicPoint/Defs.lean, CyclicPoint/Layer7/Defs.lean): Â = signMatrix q (1 above the diagonal,
   −1 below); M = weightedSign s = SÂS; esymm d j = e_j(d), the sum over the j-subsets J of ∏_J d; evenCharpoly d =
   Σ_{j even} e_j X^{q−j}; rankTwoPoly d = R_d(t) = Σ_{j even} (−1)^{j/2} e_j t^{⌊(q−j)/2⌋}; squaredWeights s = s²;
   sizes D = the block sizes; oddCharpoly d = Σ_{i odd} (e_i/e_1) X^{q+1−i}; Mathlib's charpoly A = det(X·1 − A), the
   empty matrix's 1.

   The state: q blocks with sizes d₀, …, d₆ (the first q used; any positive numbers, the squared weights), an order σ
   of the blocks (the page uses d∘σ), and a point t on the plot's axis. The weights are s = √d, so M = SÂS has the
   entries ±√(dₐd_b). Its characteristic polynomial and its principal minors are computed from rational matrices with
   the same characteristic polynomial and determinants: charpoly(SÂS) = charpoly(Â·S²) (charpoly(XY) = charpoly(YX)),
   det((SÂS)_J) = det(Â_J·D_J) with D = S², the Gram matrix MᵀM = −SÂDÂS has the characteristic polynomial of −ÂDÂD,
   and the compression K = PₛMPₛ that of Â(D − ddᵀ/Σd). So every coefficient is exact at the sizes' exact steps, and
   between them too (every size is k/100: the coefficients are computed exactly and printed as decimals, v0.12 round 2);
   the Gram eigenvalues and the top frame are floating point, and R_d's roots are exact when they are rational or
   quadratic surds. */
(function (root) {
  'use strict';
  const {q, det: qdet} = root.SeriesExact || require('./common/exact.js');
  const core = root.BoundaryCore || require('./core.js');
  const visual = root.BoundaryVisual || require('./visual.js');
  const N = root.BoundaryNumbers || require('./numbers.js');
  const {jacobi} = root.BoundaryGeometry || require('./geometry.js');
  const {txt, rect, cell, escape} = visual;
  const ID = 's15-S136', NOTE = 's15-note', MAXQ = 7;
  const range = n => Array.from({length: n}, (_, i) => i);
  const SUBS = '₀₁₂₃₄₅₆₇₈₉', SUP = '⁰¹²³⁴⁵⁶⁷⁸⁹';
  const sub = n => String(n).split('').map(c => SUBS[c]).join('');
  const sup = n => String(n).split('').map(c => SUP[c]).join('');
  const minus = s => String(s).replace(/-/g, '−');
  const region = (name, body, link = '') =>
    `<g data-geometry-group="${name}" data-region="${name}"${link ? ` data-link="${link}"` : ''}>${body}</g>`;
  const setLabel = J => '{' + J.join(', ') + '}';
  const combos = (n, r) => {
    const out = [], pick = (start, acc) => {
      if (acc.length === r) { out.push(acc.slice()); return; }
      for (let i = start; i < n; i++) { acc.push(i); pick(i + 1, acc); acc.pop(); }
    };
    pick(0, []);
    return out;
  };
  const choose = (n, k) => k < 0 || k > n ? 0 : range(k).reduce((acc, i) => acc * (n - i) / (i + 1), 1);
  const signOf = (a, b) => a < b ? 1 : b < a ? -1 : 0;

  // ---------------------------------------------------------------- the state's variables
  // a block size (a squared weight): 1/4 to 9, exact at 1/4 and at the multiples of 1/2, on a lattice of 0.01
  const POINTS = [0.25, ...range(18).map(k => (k + 1) / 2)];
  const sizeSpec = i => ({key: 'd' + i, label: 'd' + sub(i), min: 0.25, max: 9, step: 0.5, fine: 0.01, points: POINTS,
                          group: 'weights'});
  const SIZES = range(MAXQ).map(sizeSpec);
  // the orders σ of the blocks: the page uses d∘σ, (d∘σ)ₐ = d_{σ(a)}
  const ORDERS = [['id', 'as set: d₀, d₁, …'], ['reverse', 'reversed'], ['turn', 'turned: d₁, …, d₀'],
                  ['swap', 'd₀ and d₁ swapped'], ['sort', 'sorted, largest first']];
  function permutation(order, qq, d) {
    const id = range(qq);
    if (order === 'reverse') return id.reverse();
    if (order === 'turn') return id.map(a => (a + 1) % qq);
    if (order === 'swap') return qq >= 2 ? [1, 0, ...id.slice(2)] : id;
    if (order === 'sort') return id.sort((a, b) => d[b] - d[a] || a - b);
    return id;
  }
  // examples: Table 1's rank-two cells, the paper's paragraph after Proposition 19, and the brief's weights
  const PRESETS = [
    ['ex17', 'Gr(2, 4), one pair: (2, 1, 1), EX17', [2, 1, 1]],
    ['t5', 'Gr(2, 5), one pair: (2, 1, 1, 1)', [2, 1, 1, 1]],
    ['t6a', 'Gr(2, 6), one pair: (2, 1, 1, 1, 1)', [2, 1, 1, 1, 1]],
    ['t6b', 'Gr(2, 6), two pairs: (2, 1, 1, 2)', [2, 1, 1, 2]],
    ['t6c', 'Gr(2, 6), a triple: (3, 1, 1, 1)', [3, 1, 1, 1]],
    ['p7', 'Gr(2, 7), one pair: (2, 1, 1, 1, 1, 1)', [2, 1, 1, 1, 1, 1]],
    ['p8', 'Gr(2, 8), one pair: (2, 1, 1, 1, 1, 1, 1)', [2, 1, 1, 1, 1, 1, 1]],
    ['two', 'Gr(2, 7), two pairs: (2, 2, 1, 1, 1)', [2, 2, 1, 1, 1]],
    ['q2', 'two blocks: (2, 3)', [2, 3]],
    ['w3', 's = (1, 2, 3): d = (1, 4, 9)', [1, 4, 9]],
    ['w5', 's = (1/2, 1, 2, 1, 3): d = (1/4, 1, 4, 1, 9)', [0.25, 1, 4, 1, 9]],
    ['ones', 'all single: d = 𝟙 at this q', null]
  ];
  const usedSizes = st => range(st.q).map(a => st['d' + a]);
  const matches = (st, values) => values.length === st.q && values.every((v, a) => Math.abs(st['d' + a] - v) < 1e-9);
  const presetOf = st => {
    const hit = PRESETS.find(([, , v]) => v && matches(st, v));
    return hit ? hit[0] : st.q >= 1 && usedSizes(st).every(v => Math.abs(v - 1) < 1e-9) ? 'ones' : '';
  };

  // ---------------------------------------------------------------- floating point
  const evalF = (p, x) => p.reduce((acc, c) => acc * x + c, 0);
  const derivF = p => p.slice(0, -1).map((c, k) => c * (p.length - 1 - k));
  // e₀, …, e_q of a list (the recurrence over its entries; the checks use the subset sums of the definition)
  function esymmF(d) {
    const e = [1, ...d.map(() => 0)];
    d.forEach((x, a) => { for (let j = a + 1; j >= 1; j--) e[j] += e[j - 1] * x; });
    return e;
  }
  // R_d's coefficients, highest power first: (−1)^k e_{2k} at t^{⌊q/2⌋−k}
  const rankTwoF = d => { const e = esymmF(d); return range(Math.floor(d.length / 2) + 1).map(k => (k % 2 ? -1 : 1) * e[2 * k]); };
  /* The real roots of a polynomial whose roots are all real (R_d for positive d: S143), largest first: the largest by
     Newton's method from Cauchy's bound (it decreases to the largest root), then the rest from the deflated
     polynomial, each polished on the polynomial itself. */
  function largestRoot(p) {
    if (p.length < 2) return null;
    let x = 1 + Math.max(...p.slice(1).map(c => Math.abs(c / p[0])));
    const dp = derivF(p);
    for (let it = 0; it < 400; it++) {
      const g = evalF(dp, x);
      if (!(g !== 0)) break;
      const nx = x - evalF(p, x) / g;
      if (!(nx < x) || x - nx <= 1e-16 * Math.max(1, Math.abs(x))) { if (nx < x) x = nx; break; }
      x = nx;
    }
    return x;
  }
  function realRoots(p) {
    const out = [], dp = derivF(p);
    let cur = p.slice();
    while (cur.length > 1) {
      let r = largestRoot(cur);
      for (let it = 0; it < 3; it++) {
        const g = evalF(dp, r), nr = g ? r - evalF(p, r) / g : r;
        if (Number.isFinite(nr) && Math.abs(nr - r) <= 1e-6 * Math.max(1, Math.abs(r))) r = nr;
      }
      out.push(r);
      const next = [cur[0]];
      for (let k = 1; k < cur.length - 1; k++) next.push(cur[k] + r * next[k - 1]);
      cur = next;
    }
    return out;
  }
  // the largest root of R for the state's sizes (the order does not change R: S134), and the t axis's end
  const topRoot = st => { const p = rankTwoF(usedSizes(st)); return p.length > 1 ? largestRoot(p) : null; };
  const tMax = st => { const r = topRoot(st); return Math.max(4, Math.ceil(1.25 * (r || 0))); };
  const tSpec = {key: 't', label: 't · a point on the axis', name: 't', min: 0, max: tMax, step: 1, fine: 0.01};

  // the matrices, in floating point, for the state's order: M = SÂS with s = √(d∘σ), its Gram matrix MᵀM
  const mulF = (A, B) => A.map(row => B[0].map((_, j) => row.reduce((acc, v, k) => acc + v * B[k][j], 0)));
  const transposeF = A => A.length ? A[0].map((_, j) => A.map(row => row[j])) : [];
  function spectral(st) {
    const base = usedSizes(st), perm = permutation(st.order, st.q, base), d = perm.map(a => base[a]);
    const s = d.map(Math.sqrt), qq = st.q;
    const M = range(qq).map(a => range(qq).map(b => signOf(a, b) * s[a] * s[b]));
    const G = qq ? mulF(transposeF(M), M) : [];
    const {values, vectors} = qq ? jacobi(G) : {values: [], vectors: []};
    const order = range(qq).sort((a, b) => values[b] - values[a]);
    const scale = Math.max(1e-300, ...values.map(Math.abs));
    const eig = order.map(i => Math.abs(values[i]) <= 1e-12 * scale ? 0 : values[i]);
    const vecs = order.map(i => vectors.map(row => row[i]));
    const R = rankTwoF(d), roots = R.length > 1 ? realRoots(R) : [];
    return {base, perm, d, s, M, G, eig, vecs, R, roots, scale};
  }

  // ---------------------------------------------------------------- exact helpers
  const gcdB = (a, b) => { a = a < 0n ? -a : a; b = b < 0n ? -b : b; while (b) [a, b] = [b, a % b]; return a; };
  const lcmB = (a, b) => a / gcdB(a, b) * b;
  const PRIMES = range(1000).filter(p => p >= 2 && range(p).every(r => r < 2 || p % r));
  const isqrt = n => {
    if (n < 2n) return n;
    let x = BigInt(Math.floor(Math.sqrt(Number(n))));
    while (x * x > n) x -= 1n;
    while ((x + 1n) * (x + 1n) <= n) x += 1n;
    return x;
  };
  // √x for a rational x ≥ 0 as k√m/r (BigInts; m free of the squares of the primes below 1000 and not a square)
  function surd(x) {
    let rest = x.n * x.d, k = 1n, m = 1n;
    for (const p of PRIMES.map(BigInt)) {
      if (p * p > rest) break;
      while (rest % (p * p) === 0n) { rest /= p * p; k *= p; }
      if (rest % p === 0n) { rest /= p; m *= p; }
    }
    const rt = isqrt(rest);
    if (rt * rt === rest) k *= rt; else m *= rest;
    const g = gcdB(k, x.d);
    return {k: k / g, m, r: x.d / g};
  }
  const surdText = ({k, m, r}) => m === 1n ? q(k + '/' + r).toString()
    : (k === 1n ? '' : String(k)) + '√' + m + (r === 1n ? '' : '/' + r);
  const surdValue = ({k, m, r}) => Number(k) * Math.sqrt(Number(m)) / Number(r);
  // the roots of t² + bt + c (rationals, real roots), larger first: rationals, or (A ± B√m)/L
  function quadForms(b, c) {
    const P = b.mul(-1).div(2), E = P.mul(P).sub(c);
    if (E.n < 0n) return null;
    const {k, m, r} = surd(E);
    if (m === 1n) {
      const w = q(k + '/' + r);
      return [P.add(w), P.sub(w)].map(x => ({text: x.toString(), value: x.screenNumber()}));
    }
    const L = lcmB(P.d, r), A = P.n * (L / P.d), B = k * (L / r), rad = (B === 1n ? '' : String(B)) + '√' + m;
    const form = sg => {
      const body = A === 0n ? (sg < 0 ? '−' : '') + rad : minus(String(A)) + (sg < 0 ? ' − ' : ' + ') + rad;
      return L === 1n ? body : A === 0n ? body + '/' + L : '(' + body + ')/' + L;
    };
    const v = sg => (Number(A) + sg * Number(B) * Math.sqrt(Number(m))) / Number(L);
    return [{text: form(1), value: v(1)}, {text: form(-1), value: v(-1)}];
  }
  const evalPoly = (F, p, x) => p.reduce((acc, c) => acc.mul(x).add(c), F.int(0));
  // the rational root of p equal to the float x, when there is one (denominator at most 10⁶): x's continued-fraction
  // convergents, each tried exactly only when it is x to 9 places (sitting 12's rationalNear)
  function rationalNear(F, p, x) {
    if (!F.exact || !Number.isFinite(x)) return null;
    const sign = x < 0 ? -1n : 1n, ax = Math.abs(x);
    let [h0, h1, k0, k1, y] = [0n, 1n, 1n, 0n, ax];
    for (let step = 0; step < 40; step++) {
      const a = BigInt(Math.floor(y));
      [h0, h1] = [h1, a * h1 + h0];
      [k0, k1] = [k1, a * k1 + k0];
      if (k1 > 1000000n) return null;
      if (Math.abs(Number(h1) / Number(k1) - ax) <= 1e-9 * Math.max(1, ax)) {
        const c = q((sign * h1) + '/' + k1);
        if (F.isZero(evalPoly(F, p, c))) return c;
      }
      const frac = y - Math.floor(y);
      if (frac < 1e-12) return null;
      y = 1 / frac;
    }
    return null;
  }
  // the exact form of each float root of the monic R (exact coefficients), or null: degree 1 and 2 always; degree 3
  // when it has a rational root (the rest then from the quadratic quotient)
  function exactRoots(F, R, floats) {
    if (!F.exact || !floats.length) return floats.map(() => null);
    let forms = null;
    if (R.length === 2) forms = [{text: R[1].mul(-1).toString(), value: F.num(R[1]) * -1}];
    else if (R.length === 3) forms = quadForms(R[1], R[2]);
    else if (R.length === 4) {
      const r0 = floats.map(x => rationalNear(F, R, x)).find(x => x !== null);
      if (r0) {
        const b1 = R[1].add(r0), b0 = R[2].add(r0.mul(b1));
        forms = [{text: r0.toString(), value: r0.screenNumber()}, ...(quadForms(b1, b0) || [])];
      }
    }
    if (!forms || forms.length !== floats.length) return floats.map(() => null);
    const left = forms.slice();
    return floats.map(x => {
      const i = left.reduce((best, f, k) => Math.abs(f.value - x) < Math.abs(left[best].value - x) ? k : best, 0);
      return left.splice(i, 1)[0].text;
    });
  }
  // exact linear algebra in the field F
  const sumF = (F, xs) => xs.reduce((a, b) => a.add(b), F.int(0));
  const mulM = (F, A, B) => A.map(row => B[0].map((_, j) => sumF(F, row.map((v, k) => v.mul(B[k][j])))));
  // the characteristic polynomial det(X·1 − A), highest power first (Faddeev–LeVerrier; the empty matrix's is 1)
  function charpoly(F, A) {
    const n = A.length, c = [F.int(1)];
    let Mk = range(n).map(() => range(n).map(() => F.int(0)));
    for (let k = 1; k <= n; k++) {
      Mk = mulM(F, A, Mk).map((row, i) => row.map((v, j) => i === j ? v.add(c[c.length - 1]) : v));
      const AM = mulM(F, A, Mk);
      c.push(sumF(F, range(n).map(i => AM[i][i])).div(F.int(k)).mul(F.int(-1)));
    }
    return c;
  }
  const polyMul = (F, a, b) => range(a.length + b.length - 1).map(k =>
    sumF(F, range(a.length).filter(i => k - i >= 0 && k - i < b.length).map(i => a[i].mul(b[k - i]))));
  const same = (F, a, b) => a.length === b.length && a.every((x, i) => F.isZero(x.sub(b[i])));
  // a polynomial as the page prints it, highest power first: X⁴ + 9X² + 2, t² − 267t/4 + 229/4, X³ + 18X/7
  function polyText(F, p, v) {
    const m = p.length - 1, terms = [];
    p.forEach((c, k) => {
      const e = m - k;
      if (F.isZero(c)) return;
      const neg = F.sign(c) < 0, text = F.str(neg ? c.mul(F.int(-1)) : c);
      terms.push([neg, monomial(text, e, v)]);
    });
    if (!terms.length) return '0';
    return terms.map(([neg, t], i) => i === 0 ? (neg ? '−' : '') + t : (neg ? ' − ' : ' + ') + t).join('');
  }
  function monomial(text, e, v) {
    const power = e === 0 ? '' : e === 1 ? v : v + sup(e);
    if (e === 0) return text;
    if (/^\d+\/\d+$/.test(text)) { const [a, b] = text.split('/'); return (a === '1' ? '' : a) + power + '/' + b; }
    return text === '1' ? power : text + (/×/.test(text) ? '·' : '') + power;
  }
  // one term of R_d, signed: t², −9t, +2 (the first without its +)
  function termText(F, c, e, first) {
    const neg = F.sign(c) < 0, body = monomial(F.str(neg ? c.mul(F.int(-1)) : c), e, 't');
    return (neg ? '−' : first ? '' : '+') + body;
  }

  // ---------------------------------------------------------------- decimals computed exactly (v0.12, round 2)
  /* Between the exact steps every size is still a rational k/100 (the sliders' fine lattice) and t too, so the
     panel computes every polynomial, determinant, e_j and product exactly and only prints decimals: each printed digit
     is the exact value's, rounded half away from zero. (In floating point, Faddeev–LeVerrier lost digits at q = 6
     and 7: 402371504.53 for e₆² = 402371504.64.) As in numbers.js's decimals, a whole-number constant, and +, −, ×
     (÷ when it divides) of whole numbers, prints as an integer, and a product with a constant 0 is that 0; any other
     value prints to 2 places, or as m.m×10ᵉ below 0.01. */
  const latticeQ = x => {
    const k = Math.round(x * 100);
    if (Math.abs(x * 100 - k) > 1e-6) throw Error('Not on the 0.01 lattice: ' + x);
    return q(k + '/100');
  };
  const SUPX = {'-': '⁻', 0: '⁰', 1: '¹', 2: '²', 3: '³', 4: '⁴', 5: '⁵', 6: '⁶', 7: '⁷', 8: '⁸', 9: '⁹'};
  const supE = e => String(e).split('').map(ch => SUPX[ch]).join('');
  // the rational x ≠ 0 as m.m×10ᵉ, the mantissa rounded half away from zero (exactly, in integers)
  function sciText(x) {
    x = q(x);
    if (x.n === 0n) return '0';
    const neg = x.n < 0n, n = neg ? -x.n : x.n, d = x.d;
    const atLeast = k => k >= 0 ? n >= d * 10n ** BigInt(k) : n * 10n ** BigInt(-k) >= d;   // |x| ≥ 10^k
    let e = n.toString().length - d.toString().length;
    while (!atLeast(e)) e--;
    while (atLeast(e + 1)) e++;
    const [a, b] = e <= 1 ? [n * 10n ** BigInt(1 - e), d] : [n, d * 10n ** BigInt(e - 1)];
    let r = (2n * a + b) / (2n * b);
    if (r >= 100n) { r = 10n; e++; }
    return (neg ? '-' : '') + (r / 10n) + '.' + (r % 10n) + '×10' + supE(e);
  }
  // the rational x as the page prints a decimal: 2 places from 0.01 up, half away from zero; m.m×10ᵉ below
  function decimalOf(x) {
    x = q(x);
    if (x.n === 0n) return '0';
    const neg = x.n < 0n, n = neg ? -x.n : x.n, d = x.d, sign = neg ? '-' : '';
    if (n * 100n >= d) {
      const r = (n * 200n + d) / (2n * d), s = r.toString().padStart(3, '0');
      return sign + s.slice(0, -2) + '.' + s.slice(-2);
    }
    return sciText(x);
  }
  // the integer nearest √z for a rational z ≥ 0 (half up; √z is a tie only when it is a half-integer)
  function roundSqrt(z) {
    const fl = z.n / z.d;
    let m = BigInt(Math.floor(Math.sqrt(Number(fl))));
    while (m > 0n && m * m > fl) m--;
    while ((m + 1n) * (m + 1n) <= fl) m++;
    return (2n * m + 1n) * (2n * m + 1n) * z.d <= 4n * z.n ? m + 1n : m;
  }
  // √x · y for rationals x ≥ 0 and y, printed as decimalOf prints a decimal, correctly rounded, from integer square
  // roots of v² = x·y² (no floating point)
  function sqrtTimesDecimal(x, y) {
    x = q(x); y = q(y);
    if (x.n === 0n || y.n === 0n) return '0';
    const v2 = x.mul(y).mul(y), sign = y.n < 0n ? '-' : '';
    if (v2.mul(10000).n >= v2.mul(10000).d) {
      const s = roundSqrt(v2.mul(10000)).toString().padStart(3, '0');
      return sign + s.slice(0, -2) + '.' + s.slice(-2);
    }
    let e = -3;
    while (v2.mul(q(10n ** BigInt(-2 * e))).n < v2.mul(q(10n ** BigInt(-2 * e))).d) e--;
    let r = roundSqrt(v2.mul(q(10n ** BigInt(2 - 2 * e))));
    if (r >= 100n) { r = 10n; e++; }
    return sign + (r / 10n) + '.' + (r % 10n) + '×10' + supE(e);
  }
  class XD {
    constructor(x, whole) { this.x = q(x); this.w = whole; }
    add(b) { b = xd(b); return new XD(this.x.add(b.x), this.w && b.w); }
    sub(b) { b = xd(b); return new XD(this.x.sub(b.x), this.w && b.w); }
    mul(b) {
      b = xd(b);
      const zero = (this.w && this.x.n === 0n) || (b.w && b.x.n === 0n);
      return new XD(this.x.mul(b.x), zero || (this.w && b.w));
    }
    div(b) { b = xd(b); const r = this.x.div(b.x); return new XD(r, this.w && b.w && r.d === 1n); }
    toString() { return this.w ? this.x.toString() : decimalOf(this.x); }
    screenNumber() { return this.x.screenNumber(); }
  }
  const xd = v => v instanceof XD ? v : new XD(q(v), true);
  const exactDecimalField = {
    exact: false, of: x => new XD(latticeQ(x), Number.isInteger(x)), int: k => new XD(q(k), true),
    det: rows => new XD(qdet(rows.map(r => r.map(v => xd(v).x))), rows.every(r => r.every(v => xd(v).w))),
    isZero: v => xd(v).x.n === 0n, sign: v => { const n = xd(v).x.n; return n > 0n ? 1 : n < 0n ? -1 : 0; },
    str: v => xd(v).toString(), num: v => xd(v).screenNumber()
  };
  // R_d's coefficients for the state's sizes, exact (highest power first), and R_d(t) at the state's t
  const rankTwoQ = st => {
    const d = usedSizes(st).map(latticeQ), e = [q(1), ...d.map(() => q(0))];
    d.forEach((x, a) => { for (let j = a + 1; j >= 1; j--) e[j] = e[j].add(e[j - 1].mul(x)); });
    return range(Math.floor(d.length / 2) + 1).map(k => e[2 * k].mul(k % 2 ? -1 : 1));
  };
  const rankTwoAtT = st => rankTwoQ(st).reduce((acc, c) => acc.mul(latticeQ(st.t)).add(c), q(0));

  // ---------------------------------------------------------------- the scene
  const s136 = {
    initial: {q: 4, d0: 2, d1: 1, d2: 1, d3: 1, d4: 1, d5: 1, d6: 1, t: 4, order: 'id', preset: 't5', j: '', J: '', root: ''},
    sliders: [{key: 'q', label: 'q · blocks', name: 'q', min: 0, max: MAXQ, step: 1}],
    boxes: [
      {key: 'preset', label: 'Example · sizes d', error: 'No such example.'},
      {key: 'order', label: 'Order · σ', error: 'No such order.'},
      {key: 'j', label: 'Term · e_j', error: 'No such term.'},
      {key: 'J', label: 'Subset · J', error: 'No such subset.'},
      {key: 'root', label: 'Root · t_k', error: 'No such root.'}
    ],
    choices(key, st) {
      if (key === 'preset') return [['', 'as set'], ...PRESETS.map(([id, label]) => [id, label])];
      if (key === 'order') return ORDERS;
      if (key === 'j') return [['', 'none'], ...range(st.q + 1).map(j => [String(j), 'e' + sub(j)])];
      if (key === 'J') return [['', 'none'], ...range(st.q).flatMap(k => combos(st.q, k + 1)).map(J => [J.join(','), setLabel(J)])];
      return [['', 'none'], ...range(Math.floor(st.q / 2)).map(k => [String(k), 't' + sub(k) + (k === 0 ? ', the largest' : '')])];
    },
    accepts(key, value, st) {
      return typeof value === 'string' && this.choices(key, st).some(([v]) => v === value);
    },
    // An example writes q and the sizes (a drive's own q or sizes win); the example box then shows the example the
    // sizes in use are, or "as set". The point t stays inside its axis, which ends past the largest root.
    adjust(next, changes, strict) {
      const pick = PRESETS.find(([id]) => id === changes.preset);
      if (pick) {
        const values = pick[2] || range(next.q).map(() => 1);
        if (!Object.hasOwn(changes, 'q')) next.q = values.length;
        range(MAXQ).forEach(a => { if (!Object.hasOwn(changes, 'd' + a)) next['d' + a] = a < values.length ? values[a] : 1; });
      }
      if (!Object.hasOwn(changes, 'preset') || pick) next.preset = presetOf(next);
      if (!strict || !Object.hasOwn(changes, 't')) next.t = Math.min(next.t, tMax(next));
    },
    // the exact panel uses q and the sizes in use; t is the plot's
    uses: (key, st) => /^d\d$/.test(key) ? Number(key.slice(1)) < st.q : key !== 't',
    labelKeys: ['order', 'orderName', 'preset', 'texts', 'Jsel.set', 'cellSizes'],
    calculate(st, F0) {
      // decimal mode computes exactly too, and prints decimals (above)
      const F = F0.exact ? F0 : exactDecimalField;
      const qq = st.q, sp = spectral(st), perm = sp.perm;
      const base = range(qq).map(a => F.of(st['d' + a])), d = perm.map(a => base[a]);
      const out = {q: qq, order: st.order, orderName: ORDERS.find(([id]) => id === st.order)[1], preset: st.preset,
                   base: base.map(F.str), d: d.map(F.str), perm: perm.map(String)};
      // the weights s = √d and M = SÂS: exact where dₐd_b is a square, else a surd (k√m/r) at exact steps
      const root2 = x => F.exact ? surdText(surd(x)) : sqrtTimesDecimal(xd(x).x, 1);
      out.s = d.map(root2);
      out.M = range(qq).map(a => range(qq).map(b => a === b ? '0' : (a > b ? '−' : '') + root2(d[a].mul(d[b]))));
      out.Mf = sp.M.map(row => row.map(x => Number(x.toFixed(12))));
      // e_j(d) for j = 0, …, q: the sum over the j-subsets (the definition)
      const subsets = range(qq + 1).map(j => combos(qq, j));
      const prodOf = J => J.reduce((acc, a) => acc.mul(d[a]), F.int(1));
      const e = subsets.map(Js => sumF(F, Js.map(prodOf)));
      out.e = e.map(F.str);
      // S139: det Â_j, j = 0, …, q (the sign matrix's own determinant)
      const sign = j => range(j).map(a => range(j).map(b => F.int(signOf(a, b))));
      const detA = range(qq + 1).map(j => F.det(sign(j)));
      out.detA = detA.map(F.str);
      // S140: every principal minor det((SÂS)_J) = det(Â_J·D_J), and their sums by size
      const minorOf = J => F.det(J.map(a => J.map(b => F.int(signOf(a, b)).mul(d[b]))));
      const minors = subsets.map(Js => Js.map(minorOf));
      const minorSum = minors.map(ms => sumF(F, ms));
      out.minorSum = minorSum.map(F.str);
      // S132: charpoly(SÂS) = charpoly(Â·D) and evenCharpoly(d)
      const AD = range(qq).map(a => range(qq).map(b => F.int(signOf(a, b)).mul(d[b])));
      const chi = charpoly(F, AD), even = range(qq + 1).map(j => j % 2 ? F.int(0) : e[j]);
      out.charpoly = chi.map(F.str);
      out.even = even.map(F.str);
      out.s132 = same(F, chi, even);
      // INT15: R_d, highest power first: (−1)^k e_{2k} at t^{⌊q/2⌋−k}
      const deg = Math.floor(qq / 2), R = range(deg + 1).map(k => e[2 * k].mul(F.int(k % 2 ? -1 : 1)));
      out.deg = deg;
      out.R = R.map(F.str);
      out.terms = range(qq + 1).map(j => j % 2 ? null : {j, coef: F.str(R[j / 2]), power: Math.floor((qq - j) / 2),
                                                          text: termText(F, R[j / 2], Math.floor((qq - j) / 2), j === 0)});
      // a table entry too long for its column is drawn as m.m×10ᵉ: from the exact value, not from its printed text
      const exactOf = v => F.exact ? v : xd(v).x, sciOf = v => sciText(exactOf(v));
      out.sci = {e: e.map(sciOf), detA: detA.map(sciOf), minor: minorSum.map(sciOf), coef: chi.map(sciOf),
                 term: range(qq + 1).map(j => j % 2 ? null : sciOf(R[j / 2]))};
      // S141: C((−1)^⌊q/2⌋) · X^(q mod 2) · R_d(−X²), expanded
      const lead = F.int(Math.floor(qq / 2) % 2 ? -1 : 1), rhs = range(qq + 1).map(() => F.int(0));
      R.forEach((c, k) => {
        const e2 = 2 * (deg - k) + qq % 2;   // the power of X
        rhs[qq - e2] = c.mul(F.int((deg - k) % 2 ? -1 : 1)).mul(lead);
      });
      out.sub141 = rhs.map(F.str);
      out.s141 = same(F, chi, rhs);
      out.lead141 = F.str(lead);
      // S142: charpoly(MᵀM) = charpoly(−ÂDÂD) and X^(q mod 2)·R_d(X)²
      const G = mulM(F, AD, AD).map(row => row.map(x => x.mul(F.int(-1))));
      const gram = charpoly(F, G), rsq = [...polyMul(F, R, R), ...(qq % 2 ? [F.int(0)] : [])];
      out.gram = gram.map(F.str);
      out.rsq = rsq.map(F.str);
      out.s142 = same(F, gram, rsq);
      // S134: R_{d∘σ} = R_d, from the sizes as set
      const eBase = subsets.map(Js => sumF(F, Js.map(J => J.reduce((acc, a) => acc.mul(base[a]), F.int(1)))));
      const Rbase = range(deg + 1).map(k => eBase[2 * k].mul(F.int(k % 2 ? -1 : 1)));
      out.Rbase = Rbase.map(F.str);
      out.s134 = same(F, R, Rbase);
      // S143: R_d's roots (floating point, exact forms where they exist) and the Gram eigenvalues (floating point)
      const dec = x => N.dec(x).toString();
      const forms = exactRoots(F, R, sp.roots);
      out.roots = sp.roots.map((x, k) => ({exact: forms[k], value: dec(x), sigma: dec(Math.sqrt(Math.max(0, x)))}));
      out.gramEig = sp.eig.map(dec);
      // each root against the nearest Gram eigenvalue, and the positive eigenvalues against the nearest root
      const near = (x, list) => list.reduce((best, y) => Math.min(best, Math.abs(x - y)), Infinity);
      const positive = sp.eig.filter(x => x > 1e-9 * sp.scale);
      const gap = Math.max(0, ...sp.roots.map(x => near(x, sp.eig)), ...positive.map(x => near(x, sp.roots)));
      out.rootsMatch = gap <= 1e-7 * Math.max(1, sp.scale);
      out.positiveEig = positive.length;
      out.zeroEig = sp.eig.length - positive.length;
      // S135: the top frame of MᵀM (its top two eigenvectors), strict when the third eigenvalue is below the top pair
      if (qq >= 2) {
        const Q = range(qq).map(a => [sp.vecs[0][a], sp.vecs[1][a]]);
        const B = mulF(mulF(transposeF(Q), sp.M), Q), detB = B[0][0] * B[1][1] - B[0][1] * B[1][0];
        const third = qq > 2 ? sp.eig[2] : null, strict = qq === 2 || sp.eig[1] - third > 1e-9 * sp.scale;
        // at q = 2, Q is an orthonormal basis of ℝ², so det(QᵀMQ) = det M = d₀d₁, exact
        out.top = {det: dec(detB), third: third === null ? null : dec(third), strict, full: qq === 2,
                   detM: qq === 2 ? F.str(d[0].mul(d[1])) : null,
                   isRoot: Math.abs(detB - sp.roots[0]) <= 1e-7 * Math.max(1, sp.scale)};
      } else out.top = null;
      // S136: the value of the cell, when the sizes are block sizes (positive integers) and 2 ≤ q (H12)
      const integer = usedSizes(st).every(x => Number.isInteger(x)) && F.exact;
      const n = integer ? usedSizes(st).reduce((a, b) => a + b, 0) : null;
      out.cell = {applies: integer && qq >= 2, integer, n, hq: qq >= 2};
      out.cellSizes = '(' + out.d.join(', ') + ')';
      out.value = out.roots.length ? {exact: forms[0], value: out.roots[0].value} : null;
      // S144: the all-ones vector of length q, n = q; and, for a cell, all single at its n
      const cot2 = m => 1 / Math.tan(Math.PI / (2 * m)) ** 2;
      const ones = qq >= 1 && usedSizes(st).every(x => x === 1);
      out.ones = {all: ones, q: qq, cotQ: qq >= 2 ? dec(cot2(qq)) : null,
                  cotN: n !== null && n >= 2 ? dec(cot2(n)) : null};
      // S146 (recorded false at q = 0): charpoly(K) = charpoly(Â(D − ddᵀ/Σd)) against oddCharpoly(d)
      const total = sumF(F, d);
      const odd = range(qq + 1).map(k => {
        const i = k + 1;   // X^(q−k) = X^(q+1−i)
        return i % 2 === 1 && i <= qq && i >= 1 ? e[i].div(e[1]) : F.int(0);
      });
      const kp = qq ? charpoly(F, range(qq).map(a => range(qq).map(b => {
        const col = sumF(F, range(qq).map(c => F.int(signOf(a, c)).mul(d[c])));
        return F.int(signOf(a, b)).mul(d[b]).sub(col.mul(d[b]).div(total));
      }))) : [F.int(1)];
      // oddCharpoly at q = 0 is the empty sum, the zero polynomial
      out.Kpoly = kp.map(F.str);
      out.odd146 = qq ? odd.map(F.str) : [];
      out.s146 = qq ? same(F, kp, odd) : false;
      out.texts = {charpoly: polyText(F, chi, 'X'), R: polyText(F, R, 't'), sub141: polyText(F, rhs, 'X'),
                   gram: polyText(F, gram, 'X'), rsq: polyText(F, rsq, 'X'), K: polyText(F, kp, 'X'),
                   odd: qq ? polyText(F, odd, 'X') : '0', Rbase: polyText(F, Rbase, 't')};
      // the selection: a term e_j, a subset J, a root
      const j = st.j === '' ? null : Number(st.j);
      out.jsel = j === null ? null : {j, count: subsets[j].length, e: out.e[j], detA: out.detA[j], sum: out.minorSum[j],
                                      products: subsets[j].length <= 6 ? subsets[j].map(J => F.str(prodOf(J))) : null};
      if (st.J) {
        const J = st.J.split(',').map(Number), minor = minorOf(J);
        out.Jsel = {set: setLabel(J), size: J.length, minor: F.str(minor), product: F.str(prodOf(J)),
                    detA: out.detA[J.length]};
      } else out.Jsel = null;
      out.rootSel = st.root === '' ? null : Number(st.root);
      return out;
    },
    // a column selects its e_j, a 0 on the diagonal adds its index to J or takes it out, a chip selects its root
    click(st, select) {
      const [kind, value] = select.split(':');
      if (kind === 'term' && Number(value) <= st.q) return {set: {j: value, J: ''}, light: select};
      if (kind === 'minor' && Number(value) < st.q) {
        const J = st.J ? st.J.split(',').map(Number) : [], a = Number(value);
        const next = J.includes(a) ? J.filter(b => b !== a) : [...J, a].sort((x, y) => x - y);
        return {set: next.length ? {J: next.join(','), j: String(next.length)} : {J: '', j: ''}, light: select};
      }
      if (kind === 'root' && Number(value) < Math.floor(st.q / 2)) return {set: {root: value}, light: select};
      return {refused: 'Refused: nothing to select'};
    },
    hint(st, select) {
      const [kind, value] = select.split(':');
      if (kind === 'term') return st.j === value && !st.J ? 'e' + sub(value) + ' is selected' : 'Click: select e' + sub(value) + ' and its subsets';
      if (kind === 'minor') {
        const J = st.J ? st.J.split(',') : [];
        return J.includes(value) ? 'Click: take ' + value + ' out of J' : 'Click: put ' + value + ' into J';
      }
      return st.root === value ? 'Root t' + sub(value) + ' is selected' : 'Click: select the root t' + sub(value) + ' and its eigenvalues';
    },
    note: () => 'Click a column j, a 0 on the diagonal (J) or a root'
  };

  // ---------------------------------------------------------------- the exact drawing
  const W = 360, H = 470, LINE = 15.5;
  const pick = (select, tab) => ` data-select="${select}" role="button" aria-describedby="${NOTE}"` + (tab ? ' tabindex="0"' : '');
  // a text's width, estimated per character (sitting 12's estimate): digits 0.58 em, spaces and light punctuation
  // 0.28, capitals 0.64, the rest 0.52; a text estimated wider than its room is drawn in a smaller font, not squeezed.
  // The estimate runs up to 2 per cent short (measured: the heading's ∘, √ and subscripts), so a line is fitted with
  // a margin of 3 per cent.
  const textWidth = (text, size) => size * [...text].reduce((acc, c) =>
    acc + (/\d/.test(c) ? 0.58 : ' ,.;:·’'.includes(c) ? 0.28 : c !== c.toLowerCase() ? 0.64 : 0.52), 0);
  const scaledFont = (estimate, size, room) => estimate > room ? ` style="font-size: ${(size * room / estimate).toFixed(2)}px"` : '';
  const fitted = (id, x, y, text, cls, size, room = 336, extra = '') =>
    txt(id, x, y, text, cls, 'start', false, scaledFont(1.03 * textWidth(text, size), size, room) + extra);
  // the first of some wordings that fits a line in 0.86 of its font or more, else the last
  const fitsAt = (size, ...texts) => texts.find(t => 1.03 * textWidth(t, size) * 0.86 <= 336) || texts[texts.length - 1];
  const fits = (...texts) => fitsAt(11, ...texts);
  /* A number in a cell: as visual.cell draws it when that squeezes it by at most 0.86, else in a smaller font (not
     under 6) that fits its room (sitting 12's fitCell), and squeezed to its room only when even that font is too wide.
     A table entry that would still be drawn at under 0.6 of its own width (seven digits and more in a column at q = 7)
     is drawn as its decimal m.m×10ᵉ instead (`alt`) when that is narrower, the exact value kept in the cell's
     data-exact and in the numbers. */
  function fitCell(id, cx, cy, v, room, size, alt = null) {
    const s = String(v), exp = /×10/.test(s), px = exp ? 9 : {number: 12, compact: 10.5, small: 9.5}[size];
    const per = 0.61 * px - (exp ? 0.4 : 0), width = s.length * per;
    if (alt && room < 0.6 * width && alt.length * (0.61 * 9 - 0.4) < width)
      return fitCell(id, cx, cy, alt, room, size).replace('<text ', `<text data-exact="${escape(s)}" `);
    if (width * 0.86 <= room) return cell(id, cx, cy, v, room, size);
    const cls = 'number' + (size === 'compact' ? ' compact-number' : size === 'small' ? ' small-number' : '') +
                (/\.\d|×10/.test(s) ? ' decimal' : '') + (exp ? ' exp-number' : '');
    const font = Math.max(6, px * room / width), squeeze = width * font / px > room + 0.01;
    return txt(id, cx, cy, s, cls, 'middle', /^-?\d+$/.test(s), ` style="font-size: ${font.toFixed(2)}px"` +
               (squeeze ? ` textLength="${room.toFixed(2)}" lengthAdjust="spacingAndGlyphs"` : ''));
  }
  const big = s => minus(s);
  // a table entry too long for its column, as m.m×10ᵉ (calculate's o.sci, rounded from the exact value); R_d's term
  // with its sign and power of t
  const sciTerm = (sciCoef, power, first) => {
    const neg = /^[-−]/.test(sciCoef), body = minus(sciCoef.replace(/^[-−]/, '')) + (power === 0 ? '' : power === 1 ? 't' : 't' + sup(power));
    return (neg ? '−' : first ? '' : '+') + body;
  };

  function drawS136(o, st) {
    const qq = o.q;
    let svg = '';
    // the heading: q, the sizes in use (d∘σ) and the order
    const dText = '(' + o.d.map(big).join(', ') + ')';
    const head = st.order === 'id' || qq < 2
      ? fitsAt(13, `q = ${qq}, d = ${dText}, M = SÂS with s = √d`, `q = ${qq}, d = ${dText}`)
      : fitsAt(13, `q = ${qq}, d∘σ = ${dText} (σ: ${o.orderName}), s = √(d∘σ)`, `q = ${qq}, d∘σ = ${dText} (${o.orderName})`, `d∘σ = ${dText}`);
    svg += region('heading', fitted('e15-heading', 12, 17, head, 'heading', 13, 336, ' data-geometry="heading"'));

    // ---- the matrix M = SÂS (a fixed band: rows 14 to 20 units tall), the subset J's rows and columns marked
    const J = st.J ? st.J.split(',').map(Number) : [];
    const top = 26, band = 98, dy = qq ? Math.min(20, band / qq) : 20, dx = qq ? Math.min(44, 320 / qq) : 44, x0 = 30;
    let mat = '';
    if (!qq) mat += txt('e15-M-empty', 12, top + 24, 'q = 0: M is the 0 × 0 matrix, det = 1, charpoly = 1', 'axis');
    range(qq).forEach(b => { mat += txt(`e15-M-col-${b}`, x0 + (b + 0.5) * dx, top + 9, String(b), 'axis small-head', 'middle'); });
    range(qq).forEach(a => {
      const cy = top + 14 + (a + 0.5) * dy;
      mat += txt(`e15-M-row-${a}`, 20, cy, String(a), 'axis small-head', 'middle');
      range(qq).forEach(b => {
        const cx = x0 + (b + 0.5) * dx, lid = `e15-M-cell-${a}-${b}`, inJ = J.includes(a) && J.includes(b);
        const cls = 'cell' + (inJ ? ' chosen' : a === b ? '' : a < b ? ' related' : ' alternate');
        const diag = a === b;
        mat += rect((cx - dx / 2 + 1).toFixed(2), (cy - dy / 2 + 1).toFixed(2), (dx - 2).toFixed(2), (dy - 2).toFixed(2), lid,
                    cls + (diag ? ' diag-hit' : '') + (diag && J.includes(a) ? ' picked' : ''),
                    `data-geometry="M-${a}-${b}"` + (diag ? pick('minor:' + a, true) : ''));
        mat += fitCell(lid, cx, cy, big(o.M[a][b]), dx - 4, dy < 16 ? 'small' : 'compact');
      });
    });
    svg += region('matrix', mat);

    // ---- the table: for j = 0, …, q, e_j, det Â_j (S139), the sum of the principal j-minors (S140), the
    // coefficient of X^(q−j) in charpoly(SÂS) (S132) and R_d's term (INT15); a column selects its e_j
    // at q ≥ 6 the labels leave out their statements' names, so that the eight columns are wider
    const wide = qq >= 6, ty = top + 14 + band + 8, LW = wide ? 58 : 92, cw = Math.min(48, (348 - 12 - LW) / (qq + 1)), rh = 14;
    const rows = [['j', 'j'], ['e', 'e_j(d)'], ['detA', wide ? 'det Â_j' : 'det Â_j · S139'], ['minor', wide ? 'Σ det M_J' : 'Σ det M_J · S140'],
                  ['coef', wide ? 'charpoly' : 'charpoly · S132'], ['term', wide ? 'R_d term' : 'R_d term · INT15']];
    let table = '';
    rows.forEach(([key, label], r) => {
      table += txt(`e15-t-label-${key}`, 12, ty + rh * r + 10, label, 'axis table-label' + (r ? '' : ' heading-cell'));
    });
    const selJ = o.jsel ? o.jsel.j : null;
    range(qq + 1).forEach(j => {
      const cx = 12 + LW + (j + 0.5) * cw, odd = j % 2 === 1, lid = `e15-t-col-${j}`;
      const values = {j: String(j), e: o.e[j], detA: o.detA[j], minor: o.minorSum[j], coef: o.charpoly[j],
                      term: odd ? '·' : o.terms[j].text};
      rows.forEach(([key], r) => {
        const cy = ty + rh * r + 7, id = r ? `e15-t-${key}-${j}` : lid;
        if (r) table += rect((cx - cw / 2 + 1).toFixed(2), (cy - rh / 2 + 0.5).toFixed(2), (cw - 2).toFixed(2), (rh - 1).toFixed(2),
                             id, 'cell' + (odd ? ' odd-cell' : key === 'term' || key === 'e' ? ' chosen' : ''),
                             `data-geometry="${key}-${j}"`);
        table += key === 'term' && !odd
          ? fitCell(id, cx, cy + 3.5, values[key].replace(/-/g, '−'), cw - 4, 'small', sciTerm(o.sci.term[j], o.terms[j].power, j === 0))
          : r ? fitCell(id, cx, cy + 3.5, big(values[key]), cw - 4, 'small', values[key] === '·' ? null : minus(o.sci[key][j]))
          : txt(id, cx, cy + 3, values[key], 'axis', 'middle');
      });
      const links = ['e', 'detA', 'minor', 'coef', 'term'].map(k => `${k}-${j}`).join(' ');
      table += rect((cx - cw / 2).toFixed(2), ty - 1, cw.toFixed(2), (rh * rows.length + 1).toFixed(2), lid,
                    'col-hit' + (selJ === j ? ' picked' : ''), `data-geometry="col-${j}" data-link="${links}"` + pick('term:' + j, true));
    });
    svg += region('table', table);

    // ---- the lines
    let y = ty + rh * rows.length + 14;
    const lines = [];
    const sym = o.cell.integer ? 'S133' : 'S132', of = o.cell.integer ? 'evenCharpoly(sizes)' : 'evenCharpoly(s²)';
    // the selection
    let selText;
    if (o.Jsel) {
      const Js = o.Jsel;
      selText = Js.size % 2
        ? fits(`S140: J = ${Js.set}, |J| = ${Js.size} odd: det M_J = ${big(Js.minor)} (det Â${sub(Js.size)} = 0)`,
               `S140: J = ${Js.set}, |J| odd: det M_J = ${big(Js.minor)}`)
        : fits(`S140: J = ${Js.set}: det M_J = ∏_J s² · det Â${sub(Js.size)} = ${big(Js.product)} · 1 = ${big(Js.minor)}`,
               `S140: J = ${Js.set}: det M_J = ∏_J d = ${big(Js.minor)}`, `S140: det M_J = ${big(Js.minor)}`);
    } else if (o.jsel) {
      const js = o.jsel, jj = js.j, E = 'e' + sub(jj);
      const listed = js.products && js.products.length > 1 ? ' = ' + js.products.map(big).join(' + ') : '';
      selText = jj % 2
        ? fits(`${E} = ${big(js.e)}, but det Â${sub(jj)} = 0: an odd j gives no term of charpoly or R_d`,
               `${E} = ${big(js.e)}; odd j: det Â${sub(jj)} = 0, no term`)
        : jj === 0 ? `e₀ = 1, the empty product: the leading term of charpoly and of R_d`
        : fits(`${E} = Σ of ∏_J d over the ${js.count} subsets J with |J| = ${jj}${listed} = ${big(js.e)}`,
               `${E} = Σ of ∏_J d over the ${js.count} subsets J with |J| = ${jj} = ${big(js.e)}`,
               `${E} = ${big(js.e)}, over ${js.count} subsets J`);
    } else selText = 'Click a column for e_j, a 0 on the diagonal for a principal minor';
    lines.push(['sel-line', selText, '']);
    lines.push(['charpoly-line', fits(`${sym}: charpoly(SÂS) = ${o.texts.charpoly} ${o.s132 ? '=' : '≠'} ${of}`,
                                      `${sym}: charpoly(SÂS) = ${o.texts.charpoly}${o.s132 ? ' = evenCharpoly' : ' ≠ evenCharpoly'}`,
                                      `charpoly(SÂS) = ${o.texts.charpoly}`), range(qq + 1).map(j => 'coef-' + j).join(' ')]);
    lines.push(['R-line', fits(`INT15: R_d(t) = ${o.texts.R}, of degree ⌊q/2⌋ = ${o.deg}`, `INT15: R_d(t) = ${o.texts.R}`,
                               `R_d(t) = ${o.texts.R}`), ['plot-curve', ...range(qq + 1).filter(j => j % 2 === 0).map(j => 'term-' + j)].join(' ')]);
    const left141 = (o.lead141 === '-1' ? '−' : '') + (qq % 2 ? 'X·' : '') + 'R_d(−X²)';
    lines.push(['S141-line', fits(`S141: ${left141} = ${o.texts.sub141} ${o.s141 ? '= charpoly ✓' : '≠ charpoly ✗'}`,
                                  `S141: ${left141} ${o.s141 ? '= charpoly(SÂS) ✓' : '≠ charpoly(SÂS) ✗'}`), 'plot-sub']);
    // S142 on two lines: the statement, then the polynomial; a polynomial too long for its line starts on the first
    const right142 = (qq % 2 ? 'X·' : '') + 'R_d(X)²', mark142 = o.s142 ? ' ✓' : ' ✗ ≠ ' + o.texts.rsq;
    const room = t => textWidth(t, 11) * 0.9 <= 336;
    if (room(`= ${o.texts.gram}${mark142}`)) {
      lines.push(['S142-line', `S142: charpoly(MᵀM) = ${right142}, for any real weights:`, 'plot-eigs']);
      lines.push(['S142-poly', `= ${o.texts.gram}${mark142}`, 'plot-eigs']);
    } else {
      const terms = o.texts.gram.split(/(?= [+−] )/);
      let first = `S142: charpoly(MᵀM) = ${right142} = ` + terms[0], k = 1;
      while (k < terms.length - 1 && room(first + terms[k])) first += terms[k++];
      // what is left must fit its line in 0.86 of its font, else its middle terms are left out, marked … (at q = 7
      // with large sizes; the numbers' texts.gram keeps them all)
      const line86 = t => 1.03 * textWidth(t, 11) * 0.86 <= 336;
      let rest = terms.slice(k).join('').trim() + mark142;
      if (!line86(rest)) {
        let m = terms.length;
        while (m - 1 > k && line86('… ' + terms.slice(m - 1).join('').trim() + mark142)) m--;
        rest = '… ' + terms.slice(m).join('').trim() + mark142;
      }
      lines.push(['S142-line', first, 'plot-eigs']);
      lines.push(['S142-poly', rest, 'plot-eigs']);
    }
    lines.push(['roots', null, '']);
    const eigText = o.gramEig.length ? o.gramEig.map(big).join(', ') : 'none';
    lines.push(['gram-line', qq < 2
      ? `MᵀM's eigenvalues: ${eigText}; R_d = ${o.texts.R} has no roots`
      : fits(`S142, S143: MᵀM's eigenvalues ${eigText}: ${o.rootsMatch ? 'each root twice' : 'not the roots ✗'}${o.zeroEig ? ', and 0' : ''}`,
             `S142, S143: MᵀM's eigenvalues: each root twice${o.zeroEig ? ', and 0' : ''}`), 'plot-eigs']);
    let rootText;
    if (!o.roots.length) rootText = 'R_d has degree 0: no roots, and no value (S136 needs 2 ≤ q)';
    else if (o.rootSel !== null && o.roots[o.rootSel]) {
      const r = o.roots[o.rootSel], k = o.rootSel, T = 't' + sub(k);
      const ex = r.exact && /√/.test(r.exact) ? `${T} = ${big(r.exact)} ≈ ${r.value}` : `${T} = ${big(r.exact || r.value)}`;
      rootText = fits(`${ex} = σ², σ = ${r.sigma}: SÂS has ±${r.sigma}i, MᵀM has ${r.value} twice`,
                      `${ex}: SÂS has ±${r.sigma}i, MᵀM ${r.value} twice`, ex);
    } else {
      const all = o.roots.map((r, k) => `t${sub(k)} = ${big(r.exact || r.value)}`).join(', ');
      rootText = fits(o.roots.every(r => r.exact) ? all : all + ' (decimals)', all, 'Roots: ' + o.roots.map(r => r.value).join(', '));
    }
    lines.push(['root-line', rootText, o.rootSel !== null ? `plot-root-${o.rootSel} plot-eig-${o.rootSel}` : '']);
    const largest = o.top && o.top.isRoot ? ', the largest root' : ' ✗';
    lines.push(['S135-line', !o.top ? 'S135 needs a frame of two columns: here q < 2'
      : o.top.full ? fits(`S135: q = 2, Q spans ℝ²: det(QᵀMQ) = det M = ${big(o.top.detM)}${largest}`,
                          `S135: q = 2: det(QᵀMQ) = det M = ${big(o.top.detM)}${largest}`)
      : fits(`S135: the top frame Q of MᵀM: det(QᵀMQ) = ${o.top.det}${largest}`, `S135: det(QᵀMQ) = ${o.top.det}${largest}`),
               o.roots.length ? 'plot-root-0' : '']);
    const val = o.value ? (o.value.exact && /√/.test(o.value.exact) ? `${big(o.value.exact)} ≈ ${o.value.value}` : big(o.value.exact || o.value.value)) : '';
    lines.push(['value-line', o.cell.applies
      ? fits(`S136: on the cell ${o.cellSizes} of Gr(2, ${o.cell.n}), max Part = ${val}`, `S136: the cell's max Part = ${val}`)
      : !o.cell.hq ? 'S136 needs 2 ≤ q (H12)' + (qq === 1 ? ': one block, R_d = 1' : ': no blocks')
      : fits(`S136 needs block sizes (whole numbers); here the largest root is ${val}`, `S136 needs whole sizes; largest root ${val}`),
                 o.roots.length ? 'plot-value plot-root-0' : '']);
    lines.push(['S137-line', qq < 2 ? 'S134: reordering d leaves R_d as it is (one order here)'
      : st.order === 'id' && o.cell.applies
        ? fits('S134: reordering d leaves R_d as it is; S137: every order of the sizes, one value', 'S134, S137: every order of d, one R_d and one value')
      : st.order === 'id' ? fits('S134: reordering d leaves R_d as it is, for any real d (S137 is for cells)', 'S134: reordering d leaves R_d as it is (S137 is for cells)')
        : fits(`S134: d∘σ has the polynomial ${o.texts.R}, ${o.s134 ? 'R_d ✓' : 'not R_d ✗'}` + (o.cell.applies ? '; S137: one value' : ''),
               `S134: d∘σ has ${o.s134 ? 'the same R_d ✓' : 'another R ✗'}`), '']);
    lines.push(['S144-line', o.ones.all && qq >= 2
      ? fits(`S144: d = 𝟙, n = ${qq}: largest root ${val} = cot²(π/${2 * qq}) ≈ ${o.ones.cotQ}`, `S144: largest root = cot²(π/${2 * qq}) ≈ ${o.ones.cotQ}`)
      : o.ones.all ? 'S144 needs 2 ≤ n: here n = 1'
      : o.cell.applies && o.ones.cotN ? fits(`S144: all single at n = ${o.cell.n}: cot²(π/${2 * o.cell.n}) ≈ ${o.ones.cotN}; this cell ${o.value.value}`,
                                             `S144 at n = ${o.cell.n}: cot²(π/${2 * o.cell.n}) ≈ ${o.ones.cotN}`)
      : qq >= 2 ? `S144: for d = 𝟙 with n = ${qq}, R_𝟙's largest root is cot²(π/${2 * qq}) ≈ ${o.ones.cotQ}` : 'S144 is for n ≥ 2 single blocks', 'plot-ones']);
    lines.push(['S146-line', qq === 0
      ? fits('S146 (optional) is recorded false: at q = 0, charpoly(K) = 1 but oddCharpoly = 0', 'S146 is recorded false: here 1 ≠ 0')
      : fits(`S146 (false only at q = 0), S147 (q ≥ 1): charpoly(K) = ${o.texts.K} ${o.s146 ? '=' : '≠'} oddCharpoly`,
             `S147: charpoly(K) = ${o.texts.K} ${o.s146 ? '=' : '≠'} oddCharpoly; S146 false at q = 0`,
             `S147 (q ≥ 1; S146 false at q = 0): charpoly(K) ${o.s146 ? '=' : '≠'} oddCharpoly here`), '']);
    lines.forEach(([name, text, link], i) => {
      const yy = y + LINE * i;
      if (name === 'roots') { svg += rootChips(o, st, yy); return; }
      svg += region(name, fitted(`e15-line-${i}`, 12, yy, text, 'axis line-text', 11, 336,
                                 ` data-geometry="${name}"` + (link ? ` data-link="${link}"` : '')));
    });
    y += LINE * lines.length;
    svg += txt(NOTE, 12, y, s136.note(st), 'axis select-note', 'start', false, ` data-default="${escape(s136.note(st))}" aria-live="polite"`);
    return svg;
  }

  // the roots of R_d as chips, largest first; a chip selects its root (and lights its eigenvalues in the plot)
  function rootChips(o, st, y) {
    let chips = txt('e15-roots-label', 12, y, o.roots.length ? 'S143, roots of R_d:' : 'S143: R_d has no roots', 'axis line-text', 'start', false,
                    ' data-geometry="roots-label"' + (o.roots.length ? ' data-link="plot-roots"' : ''));
    const n = o.roots.length, x0 = 118, cw = n ? Math.min(78, (348 - x0) / n) : 0;
    o.roots.forEach((r, k) => {
      const x = x0 + k * cw, lab = `e15-root-${k}`, text = 't' + sub(k) + ' ≈ ' + r.value;
      chips += rect((x + 1).toFixed(2), y - 8, (cw - 3).toFixed(2), 14, lab, 'cell root-chip' + (o.rootSel === k ? ' picked' : '') + (k === 0 ? ' top-chip' : ''),
                    `data-geometry="root-${k}" data-link="plot-root-${k} plot-eig-${k} plot-arc-${k}"` + pick('root:' + k, true));
      chips += txt(lab, x + cw / 2, y, text, 'axis chip-text', 'middle', false, scaledFont(textWidth(text, 10.5), 10.5, cw - 7));
    });
    return region('roots', chips);
  }

  core.withField(s136);
  core.scenes[ID] = s136;
  visual.drawings[ID] = drawS136;
  const api = {spectral, esymmF, rankTwoF, realRoots, largestRoot, tMax, tSpec, SIZES, sizeSpec, POINTS, PRESETS, ORDERS,
               permutation, presetOf, usedSizes, surd, quadForms, exactRoots, charpoly, polyText, W, H, MAXQ, combos, choose,
               decimalOf, sciText, sqrtTimesDecimal, rankTwoQ, rankTwoAtT, latticeQ};
  root.BoundarySitting15 = api;
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
})(globalThis);
