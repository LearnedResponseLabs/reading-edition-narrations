/* Sitting 13: collision cells (S123, S091, S081, S124, S125, S130, S131, S087, S092, S118, S126, S127). One scene,
   s13-S124: its state, the exact panel's numbers and their drawing. Labels run from 0, as in Lean.

   The Lean definitions (CyclicPoint/Layer5/Defs.lean, CyclicPoint/Defs.lean, Layer1 and Layer3): an ordered partition
   D of the n columns into q consecutive blocks (block j is β(j)); X = collisionMatrix D Y w has column j equal to
   w_j times column β(j) of Y (k × q); a k-subset I is separated when its columns lie in k different blocks;
   CollisionCell D X: every separated minor > 0 and every other minor = 0. blockMean D w replaces each weight by its
   block's mean; blockWeights D = √|B|; unreduce D Z divides column β(j) of Z by √|B_β(j)|; weightedPart s Z =
   (Σ_J coefficient s J · Δ_J(Z))² / det(Z Zᵀ), with coefficient s J = ∏_{a ∈ J} s_a.

   The two partitions are adjacentBlocks 1 (n = 4, q = 3, columns 0 and 1 in one block) with k = 2, and adjacentBlocks
   2 (n = 5, q = 4) with k = 3, the Gr(3, 5) collision. Y is written with its free entries a, b (and c) on sliders:
   [[1, a, 0], [0, b, 1]] has minors (Δ₀₁, Δ₀₂, Δ₁₂) = (b, 1, a); [[1, 0, 0, a], [0, 1, 0, −b], [0, 0, 1, c]] has
   (Δ₀₁₂, Δ₀₁₃, Δ₀₂₃, Δ₁₂₃) = (1, c, b, a). Every positive point of Gr(k, q) with Δ₀₂ (resp. Δ₀₁₂) ≠ 0 is one of
   these up to a row change.

   The state's weights w are moved toward their block means by t: w_t = w + t · (blockMean w − w). The reduced point Z
   is the one whose un-reduction is the averaged X: Z_ia = Y_ia · √|B_a| · (block a's mean), so unreduce Z =
   collisionMatrix D Y (blockMean w), checked exactly here.

   What is exact: at grid values every number is in ℚ(√2), written a + b√2 (the block weights are 1 or √2 here).
   The bound det(QᵀMQ) (k = 2) or ‖s‖² det(QᵀKQ) (k = 3) is exact from the Gram matrix's characteristic polynomial
   (sitting10.js: λ^z · p(λ)², p linear here, m = 1), and checked against a computed top frame Q. Off the grid,
   decimals, which the page marks. */
(function (root) {
  'use strict';
  const {q} = root.SeriesExact || require('./common/exact.js');
  const core = root.BoundaryCore || require('./core.js');
  const visual = root.BoundaryVisual || require('./visual.js');
  const N = root.BoundaryNumbers || require('./numbers.js');
  const {jacobi} = root.BoundaryGeometry || require('./geometry.js');
  const S10 = root.BoundarySitting10 || require('./sitting10.js');
  const {txt, rect, cell, escape} = visual;
  const range = n => Array.from({length: n}, (_, i) => i);
  const SUBS = '₀₁₂₃₄₅₆₇₈₉';
  const sub = n => String(n).split('').map(d => SUBS[d]).join('');
  const minus = s => String(s).replace(/(^|[(\s,])-/g, '$1−');
  const region = (name, body) => `<g data-geometry-group="${name}" data-region="${name}">${body}</g>`;
  const ID = 's13-S124';
  const NOTE = 's13-note';

  // ---------------------------------------------------------------- the partitions
  const PARTS = {
    adj1: {name: 'adjacentBlocks 1', n: 4, q: 3, k: 2, block: [0, 0, 1, 2]},
    adj2: {name: 'adjacentBlocks 2', n: 5, q: 4, k: 3, block: [0, 0, 1, 2, 3]}
  };
  const partition = st => {
    const P = PARTS[st.blocks] || PARTS.adj1;
    return {...P, sizes: range(P.q).map(a => P.block.filter(b => b === a).length)};
  };
  const combos = (n, r) => {
    const out = [], pick = (start, acc) => {
      if (acc.length === r) { out.push(acc.slice()); return; }
      for (let i = start; i < n; i++) { acc.push(i); pick(i + 1, acc); acc.pop(); }
    };
    pick(0, []);
    return out;
  };
  // Separated D I: no two columns of I in one block
  const separated = (P, I) => new Set(I.map(j => P.block[j])).size === I.length;
  const setKey = I => I.join('');
  // a set's printed key, its columns in one block bracketed: (01)2
  const setText = (P, I) => {
    let out = '', k = 0;
    while (k < I.length) {
      let e = k;
      while (e + 1 < I.length && P.block[I[e + 1]] === P.block[I[k]]) e++;
      const run = I.slice(k, e + 1).join('');
      out += e > k ? '(' + run + ')' : run;
      k = e + 1;
    }
    return out;
  };
  const delta = I => 'Δ' + I.map(sub).join('');

  // ---------------------------------------------------------------- ℚ(√2) at grid values
  // a + b√2 over the exact rationals. In floating point the same code runs on decimals (numbers.js), √2 a decimal.
  const TWO = q(2);
  class R2 {
    constructor(a, b = q(0)) { this.a = a; this.b = b; }
    add(y) { return new R2(this.a.add(y.a), this.b.add(y.b)); }
    sub(y) { return new R2(this.a.sub(y.a), this.b.sub(y.b)); }
    mul(y) { return new R2(this.a.mul(y.a).add(this.b.mul(y.b).mul(TWO)), this.a.mul(y.b).add(this.b.mul(y.a))); }
    div(y) {
      const norm = y.a.mul(y.a).sub(y.b.mul(y.b).mul(TWO));
      if (norm.n === 0n) throw Error('Division by 0.');
      return this.mul(new R2(y.a.div(norm), y.b.mul(q(-1)).div(norm)));
    }
  }
  const qSign = x => x.n > 0n ? 1 : x.n < 0n ? -1 : 0;
  function r2Sign(x) {
    const sa = qSign(x.a), sb = qSign(x.b);
    if (!sb) return sa;
    if (!sa || sa === sb) return sb;
    return x.a.mul(x.a).sub(x.b.mul(x.b).mul(TWO)).n > 0n ? sa : sb;
  }
  function r2Text(x) {
    if (x.b.n === 0n) return x.a.toString();
    const m = x.b.abs(), top = (m.n === 1n ? '' : String(m.n)) + '√2', body = m.d === 1n ? top : top + '/' + m.d;
    if (x.a.n === 0n) return (x.b.n < 0n ? '-' : '') + body;
    return x.a.toString() + (x.b.n < 0n ? ' − ' : ' + ') + body;
  }
  const r2Num = x => x.a.screenNumber() + x.b.screenNumber() * Math.SQRT2;
  // the field of the exact panel's numbers: ℚ(√2) over the grid's rationals, or decimals
  function surdField(F) {
    if (!F.exact) {
      return {exact: false, int: F.int, base: x => x, root: d => d === 1 ? F.int(1) : new N.D(Math.sqrt(d)),
              isZero: F.isZero, sign: F.sign, str: F.str, num: F.num, surd: () => false};
    }
    return {exact: true, int: k => new R2(q(k)), base: x => new R2(x),
            root: d => { if (d === 1) return new R2(q(1)); if (d === 2) return new R2(q(0), q(1)); throw Error('Only √1 and √2.'); },
            isZero: x => x.a.n === 0n && x.b.n === 0n, sign: r2Sign, str: r2Text, num: r2Num, surd: x => x.b.n !== 0n};
  }
  const sumIn = (S, xs) => xs.reduce((a, b) => a.add(b), S.int(0));
  const prodIn = (S, xs) => xs.reduce((a, b) => a.mul(b), S.int(1));
  // a determinant by expansion along the first row (at most 4 × 4 here), in either field
  function detIn(S, A) {
    const n = A.length;
    if (!n) return S.int(1);
    if (n === 1) return A[0][0];
    let total = S.int(0);
    for (let j = 0; j < n; j++) {
      const minor = A.slice(1).map(r => r.filter((_, c) => c !== j));
      const term = A[0][j].mul(detIn(S, minor));
      total = j % 2 ? total.sub(term) : total.add(term);
    }
    return total;
  }
  const mulIn = (S, A, B) => A.map(row => B[0].map((_, j) => sumIn(S, row.map((v, k) => v.mul(B[k][j])))));
  const transpose = A => A[0].map((_, j) => A.map(row => row[j]));
  const columns = (A, I) => A.map(row => I.map(j => row[j]));
  // Part = (Σ Δ)² / Σ Δ², 0 when every minor vanishes (Lean's 0/0 = 0)
  function partIn(S, minors) {
    const total = sumIn(S, minors), squares = sumIn(S, minors.map(x => x.mul(x)));
    return S.isZero(squares) ? S.int(0) : total.mul(total).div(squares);
  }
  // border B b, the star first: [[0, bᵀ], [−b, B]]
  const border = (S, B, b) => [[S.int(0), ...b], ...B.map((row, i) => [b[i].mul(S.int(-1)), ...row])];
  // cofactor B v u = Σ_a Σ_b (−1)^(a+b) v_a u_b det(B without row a and column b) (Layer1)
  function cofactor(S, B, v, u) {
    const n = B.length, terms = [];
    range(n).forEach(a => range(n).forEach(b => {
      const minor = B.filter((_, i) => i !== a).map(row => row.filter((_, j) => j !== b));
      terms.push(v[a].mul(u[b]).mul(detIn(S, minor)).mul(S.int((a + b) % 2 ? -1 : 1)));
    }));
    return sumIn(S, terms);
  }

  // ---------------------------------------------------------------- the state's matrices
  function reduced(F, st, P) {
    const one = F.int(1), zero = F.int(0), a = F.of(st.a), b = F.of(st.b);
    if (P.k === 2) return [[one, a, zero], [zero, b, one]];
    return [[one, zero, zero, a], [zero, one, zero, b.mul(F.int(-1))], [zero, zero, one, F.of(st.c)]];
  }
  const collision = (P, Y, w) => Y.map(row => range(P.n).map(j => w[j].mul(row[P.block[j]])));

  // The bound of S126 (k = 2m) or S127 (k = 2m + 1) at s = √|B|, m = 1: exact from the Gram matrix's characteristic
  // polynomial λ^z (λ − σ²)², and the top frame Q computed in floating point (its Plücker vector, and det(QᵀAQ) as a
  // check of the exact value).
  function boundOf(S, P) {
    const qn = P.q, odd = P.k % 2 === 1, s = P.sizes.map(d => S.root(d));
    const M = range(qn).map(i => range(qn).map(j => i === j ? S.int(0) : s[i].mul(s[j]).mul(S.int(i < j ? 1 : -1))));
    let A = M, normSq = null;
    if (odd) {
      normSq = sumIn(S, s.map(x => x.mul(x)));
      const Pm = range(qn).map(i => range(qn).map(j => S.int(i === j ? 1 : 0).sub(s[i].mul(s[j]).div(normSq))));
      A = mulIn(S, mulIn(S, Pm, M), Pm);
    }
    const G = mulIn(S, transpose(A), A);
    const h = S10.pairCount(qn, odd ? 'odd' : 'even');
    if (h !== 1) throw Error('One pair expected.');
    const chi = S10.charpoly(S, G);
    if (S.exact && chi.slice(2 * h + 1).some(c => !S.isZero(c))) throw Error('The Gram matrix has more zeros than expected.');
    const p = S10.polySqrt(S, chi.slice(0, 2 * h + 1), h);
    const pair = p[1].mul(S.int(-1));
    const bound = odd ? normSq.mul(pair) : pair;
    // the frame, in floating point
    const g = G.map(row => row.map(S.num)), {values, vectors} = jacobi(g);
    const order = range(qn).sort((x, y) => values[y] - values[x]);
    const Q = order.slice(0, 2).map(i => vectors.map(row => row[i]));
    const a = A.map(row => row.map(S.num)), Aq = Q.map(u => a.map(row => row.reduce((acc, v, k) => acc + v * u[k], 0)));
    const QAQ = Q.map(u => Aq.map(v => u.reduce((acc, x, k) => acc + x * v[k], 0)));
    const detQAQ = QAQ[0][0] * QAQ[1][1] - QAQ[0][1] * QAQ[1][0];
    const sn = s.map(S.num), ns = Math.sqrt(sn.reduce((acc, x) => acc + x * x, 0));
    const frame = odd ? [sn.map(x => x / ns), ...Q] : Q;     // the rows of (lineFrame s Q)ᵀ, or Qᵀ
    if (Math.abs(detQAQ - S.num(pair)) > 1e-9 * Math.max(1, S.num(pair))) throw Error('det(QᵀAQ) is not the pair value.');
    const next = values[order[2]];
    return {M, A, G, s, normSq, pair, bound, frame, detQAQ, gap: values[order[1]] - next, odd};
  }

  // ---------------------------------------------------------------- the scene
  const weightSpec = i => ({key: 'w' + i, label: 'w' + sub(i), min: -3, max: 3, step: 0.5, fine: 0.01, group: 'weights'});
  const s124 = {
    initial: {blocks: 'adj1', minor: '', column: '', a: 1, b: 1, c: 1, w0: 0.5, w1: 1.5, w2: 1, w3: 1, w4: 1, t: 0},
    sliders: [
      {key: 'a', label: 'a · an entry of Y', name: 'a', min: -2, max: 3, step: 0.5, fine: 0.01},
      {key: 'b', label: 'b · an entry of Y', name: 'b', min: -2, max: 3, step: 0.5, fine: 0.01},
      {key: 'c', label: 'c · an entry of Y (k = 3)', name: 'c', min: -2, max: 3, step: 0.5, fine: 0.01}
    ],
    boxes: [
      {key: 'blocks', label: 'Blocks · the partition and k', error: 'No such partition.'},
      {key: 'minor', label: 'Minor · columns I', error: 'No such minor.'},
      {key: 'column', label: 'Column · j', error: 'No such column.'}
    ],
    choices(key, st) {
      const P = partition(st);
      if (key === 'blocks') return [['adj1', 'k = 2 · adjacentBlocks 1'], ['adj2', 'k = 3 · adjacentBlocks 2']];
      if (key === 'minor') return [['', 'none'], ...combos(P.n, P.k).map(I => [I.join(','), delta(I) + (separated(P, I) ? '' : ', one block')])];
      return [['', 'none'], ...range(P.n).map(j => [String(j), 'column ' + j + ', block ' + P.block[j]])];
    },
    accepts(key, value, st) {
      return typeof value === 'string' && this.choices(key, st).some(([v]) => v === value);
    },
    // the exact panel uses the weights in use (j < n), and c when k = 3
    uses: (key, st) => /^w\d$/.test(key) ? Number(key.slice(1)) < partition(st).n : key === 'c' ? partition(st).k === 3 : true,
    // one selection at a time: a minor set alone clears the column, a column set alone clears the minor, and a drive
    // setting both is refused (before any change: core.transition)
    adjust(next, changes) {
      if (changes.minor && changes.column) throw Error('Select a minor or a column, not both.');
      if (changes.minor && !Object.hasOwn(changes, 'column')) next.column = '';
      if (changes.column && !Object.hasOwn(changes, 'minor')) next.minor = '';
    },
    // the exact panel's slider c is dimmed when k = 2 (its Y has no c)
    used: (key, st) => key === 'c' ? partition(st).k === 3 : true,
    labelKeys: ['blocks', 'name', 'sets', 'ysets', 'keys', 'failing', 'selected.minor', 'selected.key', 'selected.blocks',
                'selected.yset', 'boundName'],
    calculate(st, F) {
      const P = partition(st), S = surdField(F), n = P.n, k = P.k;
      const Y = reduced(F, st, P);
      const w = range(n).map(j => F.of(st['w' + j]));
      const sums = range(P.q).map(a => w.reduce((acc, x, j) => P.block[j] === a ? acc.add(x) : acc, F.int(0)));
      const means = sums.map((x, a) => x.div(F.int(P.sizes[a])));
      const wbar = range(n).map(j => means[P.block[j]]);
      const t = F.of(st.t), wt = w.map((x, j) => x.add(t.mul(wbar[j].sub(x))));
      const X = collision(P, Y, wt), X0 = collision(P, Y, w), X1 = collision(P, Y, wbar);
      const sets = combos(n, k), ysets = combos(P.q, k);
      const minorsOf = A => sets.map(I => F.det(columns(A, I)));
      const ymin = ysets.map(J => F.det(columns(Y, J)));
      const yIndex = J => ysets.findIndex(K => setKey(K) === setKey(J));
      const minors = minorsOf(X), sep = sets.map(I => separated(P, I));
      // S091's right side: ∏ w(I_a) · Δ(Y) on the blocks of I, when I is separated; else 0
      const formula = sets.map((I, x) => sep[x] ? I.reduce((acc, j) => acc.mul(wt[j]), F.int(1)).mul(ymin[yIndex(I.map(j => P.block[j]))]) : F.int(0));
      const failing = sets.findIndex((I, x) => sep[x] ? F.sign(minors[x]) <= 0 : !F.isZero(minors[x]));
      const ypositive = ymin.every(x => F.sign(x) > 0);
      const before = core.participation(F, minorsOf(X0)), after = core.participation(F, minorsOf(X1));
      const now = core.participation(F, minors);
      const constant = range(n).every(j => F.isZero(w[j].sub(wbar[j])));
      const wpositive = w.every(x => F.sign(x) > 0), wtpositive = wt.every(x => F.sign(x) > 0);
      // the reduced point Z, its minors, the coefficients c_J = ∏ √|B|, weightedPart and Part of the un-reduction
      const root2 = P.sizes.map(d => S.root(d));
      const Z = Y.map(row => row.map((v, a) => S.base(v).mul(root2[a]).mul(S.base(means[a]))));
      const un = Z.map(row => range(n).map(j => row[P.block[j]].div(root2[P.block[j]])));
      const unIsMean = un.every((row, i) => row.every((v, j) => S.isZero(v.sub(S.base(X1[i][j])))));
      const zmin = ysets.map(J => detIn(S, columns(Z, J)));
      const coef = ysets.map(J => prodIn(S, J.map(a => root2[a])));
      const total = sumIn(S, zmin.map((p, x) => coef[x].mul(p)));
      const gram = detIn(S, mulIn(S, Z, transpose(Z)));
      const numerator = total.mul(total);
      const wpart = S.isZero(gram) ? S.int(0) : numerator.div(gram);
      const unPart = partIn(S, sets.map(I => detIn(S, columns(un, I))));
      const zpositive = zmin.every(x => S.sign(x) > 0);
      const B = boundOf(S, P);
      // S017 (k even): (Σ c_J Δ_J)² = det(Z M Zᵀ); S018 (k odd): = det(border(Z M Zᵀ, Z s)), which S118 writes as
      // Σ_I Σ_J Δ_I(Z) · contracted M s I J · Δ_J(Z)
      const ZMZ = mulIn(S, mulIn(S, Z, B.M), transpose(Z));
      const Zs = Z.map(row => sumIn(S, row.map((v, a) => v.mul(B.s[a]))));
      const detForm = detIn(S, B.odd ? border(S, ZMZ, Zs) : ZMZ);
      let s118 = null;
      if (B.odd) {
        const T = ysets.map(I => ysets.map(J => cofactor(S, I.map(i => J.map(j => B.M[i][j])), I.map(i => B.s[i]), J.map(j => B.s[j]))));
        s118 = sumIn(S, ysets.flatMap((I, x) => ysets.map((J, y) => zmin[x].mul(T[x][y]).mul(zmin[y]))));
      }
      const fullRank = !S.isZero(gram);
      const top = fullRank && S.isZero(wpart.sub(B.bound));
      const str = x => S.str(x), list = xs => xs.map(str);
      const out = {
        blocks: st.blocks, name: P.name, n, q: P.q, k, block: P.block.slice(), sizes: P.sizes.slice(),
        Y: Y.map(r => r.map(F.str)), ysets: ysets.map(setKey), yminors: ymin.map(F.str), ypositive,
        w: wt.map(F.str), start: w.map(F.str), mean: wbar.map(F.str), t: F.str(t), means: means.map(F.str),
        X: X.map(r => r.map(F.str)),
        sets: sets.map(setKey), keys: sets.map(I => setText(P, I)), separated: sep, minors: minors.map(F.str),
        formula: formula.map(F.str),
        cell: failing < 0, failing: failing < 0 ? null : setKey(sets[failing]),
        ...now, before: before.part, after: after.part,
        s124: {applies: ypositive && wpositive, constant, holds: null},
        wpositive, wtpositive,
        Z: Z.map(list), zminors: list(zmin), coefficients: list(coef), sum: str(total), gram: str(gram),
        numerator: str(numerator), weightedPart: str(wpart), unreduced: str(unPart), unIsMean, zpositive,
        detForm: str(detForm), s118: s118 === null ? null : str(s118),
        bound: str(B.bound), pair: str(B.pair), normSq: B.normSq === null ? null : str(B.normSq),
        boundName: B.odd ? '‖s‖² det(QᵀKQ)' : 'det(QᵀMQ)', fullRank, top
      };
      // S124's inequality, decided in the panel's field
      out.s124.holds = !(F.sign(partValue(F, after).sub(partValue(F, before))) < 0);
      // the selection: a minor (its columns and blocks, and S091's factors) or a column (its weight and block)
      const chosen = st.minor ? sets.findIndex(I => I.join(',') === st.minor) : -1;
      if (chosen >= 0) {
        const I = sets[chosen], blocksOf = I.map(j => P.block[j]);
        out.selected = {minor: setKey(I), key: out.keys[chosen], columns: I.slice(), blocks: blocksOf.join(''),
                        separated: sep[chosen], value: out.minors[chosen], formula: out.formula[chosen],
                        weights: I.map(j => F.str(wt[j])),
                        yset: sep[chosen] ? setKey(blocksOf) : null,
                        yminor: sep[chosen] ? F.str(ymin[yIndex(blocksOf)]) : null};
      } else if (st.column !== '') {
        const j = Number(st.column);
        out.selected = {column: j, weight: F.str(wt[j]), block: P.block[j], entries: Y.map(r => F.str(r[P.block[j]])),
                        vector: X.map(r => F.str(r[j]))};
      } else out.selected = null;
      // ℚ(√2) values print as a + b√2, which core.readable cannot read: their num. twins are given here
      const twin = (path, x) => { if (S.surd(x)) out['num.' + path] = S.num(x); };
      Z.forEach((r, i) => r.forEach((v, a) => twin(`Z.${i}.${a}`, v)));
      zmin.forEach((v, x) => twin(`zminors.${x}`, v));
      coef.forEach((v, x) => twin(`coefficients.${x}`, v));
      [['sum', total], ['gram', gram], ['numerator', numerator], ['weightedPart', wpart], ['unreduced', unPart],
       ['detForm', detForm], ['bound', B.bound], ['pair', B.pair]].forEach(([p, v]) => twin(p, v));
      if (s118 !== null) twin('s118', s118);
      return out;
    },
    // a bar selects its minor (its columns and their blocks); a weight selects its column
    click(st, select) {
      const [kind, value] = select.split(':'), P = partition(st);
      if (kind === 'minor') {
        if (!combos(P.n, P.k).some(I => I.join(',') === value)) return {refused: 'Refused: no such minor'};
        return {set: {minor: value, column: ''}, light: select};
      }
      if (kind === 'column') {
        const j = Number(value);
        if (!(Number.isInteger(j) && j >= 0 && j < P.n)) return {refused: 'Refused: no such column'};
        return {set: {column: value, minor: ''}, light: select};
      }
      return {refused: 'Refused: nothing to select'};
    },
    hint(st, select) {
      const [kind, value] = select.split(':'), P = partition(st);
      if (kind === 'minor') {
        const I = value.split(',').map(Number), blocks = [...new Set(I.map(j => P.block[j]))];
        if (value === st.minor) return delta(I) + ' is selected';
        return 'Click: select ' + delta(I) + ', columns ' + I.join(', ') +
          (separated(P, I) ? ' (blocks ' + blocks.join(', ') + ')' : ', two in block ' + P.block[I.find((j, x) => x && P.block[I[x - 1]] === P.block[j])]);
      }
      const j = Number(value);
      return value === st.column ? 'Column ' + j + ' is selected' : 'Click: select column ' + j + ', weight w' + sub(j) + ', block ' + P.block[j];
    },
    note: () => 'Click a bar for its minor, or a weight for its column'
  };
  // a participation's value back in the panel's field (core.participation reports strings)
  function partValue(F, p) {
    return F.exact ? q(p.part) : F.of(N.parse(p.part));
  }

  // ---------------------------------------------------------------- the exact drawing
  const pick = (select, tab) => ` data-select="${select}" role="button" aria-describedby="${NOTE}"` + (tab ? ' tabindex="0"' : '');
  const CHAR = 0.61 * 10.5, SMALL = 0.61 * 9.5;
  // one cell's number: inline when it fits (squeezed by at most a sixth), else stacked as a fraction on two lines;
  // `size` 'small' for the ten narrow bars of k = 3
  function entry(lid, cx, cy, v, room, size = 'compact') {
    const s = String(v), stack = /\//.test(s) && !/ [+−] /.test(s) && s.length * (size === 'small' ? SMALL : CHAR) > room * 1.1;
    if (!stack) return cell(lid, cx, cy, minus(s), room, size);
    const at = s.lastIndexOf('/'), a = minus(s.slice(0, at)), b = s.slice(at + 1), w = Math.max(a.length, b.length) * SMALL;
    const squeeze = x => x.length * SMALL > room ? ` textLength="${room}" lengthAdjust="spacingAndGlyphs"` : '';
    return txt(lid, cx, cy - 6.25, a, 'number small-number frac-top', 'middle', false, squeeze(a)) +
           `<line x1="${(cx - Math.min(w, room) / 2).toFixed(1)}" x2="${(cx + Math.min(w, room) / 2).toFixed(1)}" ` +
           `y1="${cy}" y2="${cy}" class="frac-rule" aria-hidden="true"/>` +
           txt(lid + '-den', cx, cy + 6.25, b, 'number small-number', 'middle', false, squeeze(b));
  }
  // a matrix's cells (no heading): rows at y0 + (i + 0.5)·dy, columns from x0, geometry names `${name}-${i}-${j}`
  function cells(name, values, x0, y0, dx, dy, link) {
    let svg = '';
    values.forEach((row, i) => row.forEach((v, j) => {
      const cx = x0 + (j + 0.5) * dx, cy = y0 + (i + 0.5) * dy, lid = `e13-${name}-cell-${i}-${j}`, l = link ? link(i, j) : '';
      svg += rect(cx - dx / 2 + 1, cy - dy / 2 + 1, dx - 2, dy - 2, lid, 'cell', `data-geometry="${name}-${i}-${j}"` + (l ? ` data-link="${l}"` : ''));
      svg += entry(lid, cx, cy, v, dx - 4);
    }));
    return svg;
  }
  const tuple = xs => '(' + xs.map(minus).join(', ') + ')';
  // Vertical spacing. In the page a text's box is taller than its font: 15.1 units for the 11 px lines, 12.4 for 9.5 px,
  // 14.2 for 10.5 px, 16.9 for the 12.5 px value line, 16 and 17.8 for the headings; browser58's layout rule wants no
  // two boxes overlapping by more than a pixel (browser13.py, its layout part). The page rounds a line's box to whole
  // pixels, so at the edition frame's scale (0.81 at 1188 wide) an 11 px line's box is 13 pixels, 16 units: two lines
  // are 15 apart (16 beside the value line), as the earlier scenes' are. A stacked fraction's two parts are 12.5 apart.
  const LINE = 15;
  // A text line drawn at its own width: squeeze13.py measures every line in the browser, each keeping inside 12 to 348
  // at every state it drives. `estimate` is a generous width (11 px text: 5.9 a character, 6.2 in bold, 7.1 for the
  // 12.5 px value line), used only to choose a shorter form of the note.
  const PER = cls => /det-line/.test(cls) ? 7.1 : /strong|warn/.test(cls) ? 6.2 : 5.9;
  const estimate = (text, cls) => [...text].length * PER(cls);
  const line = (id, x, y, text, cls, extra = '') => txt(id, x, y, text, cls, 'start', false, extra);

  function drawS124(o, st) {
    const P = partition(st), n = o.n, k = o.k, qn = o.q, chosen = o.selected;
    const inMinor = j => chosen && chosen.columns && chosen.columns.includes(j);
    const isColumn = j => chosen && chosen.column === j;
    const blockLit = a => chosen && ((chosen.columns && chosen.columns.some(j => P.block[j] === a)) || chosen.block === a);
    const dyM = k === 3 ? 15 : 17;   // k = 3 draws one row more in Y, Z and X
    let svg = '', y = 11;
    // ---- Y and Z side by side, k × q each, their columns the blocks; row keys once, at the left
    const dxY = qn === 3 ? 45 : 34, dxZ = qn === 3 ? 60 : 45, xY = 24, xZ = xY + qn * dxY + 10;
    svg += txt('e13-Y-heading', xY, y, 'Y, k × q', 'heading subheading');
    svg += txt('e13-Z-heading', xZ, y, 'Z = Y · diag(√|B| · mean)', 'heading subheading');
    y += 16;
    range(qn).forEach(a => {
      svg += txt(`e13-Y-col-${a}`, xY + (a + 0.5) * dxY, y, 'B' + sub(a), 'axis', 'middle');
      svg += txt(`e13-Z-col-${a}`, xZ + (a + 0.5) * dxZ, y, 'B' + sub(a), 'axis', 'middle');
    });
    y += 7;
    range(k).forEach(i => { svg += txt(`e13-row-${i}`, 15, y + (i + 0.5) * dyM, String(i), 'axis', 'middle'); });
    svg += region('Y', cells('Y', o.Y, xY, y, dxY, dyM, (i, a) => `Z-${i}-${a} block-${a}`));
    svg += region('Z', cells('Z', o.Z, xZ, y, dxZ, dyM, (i, a) => `Y-${i}-${a}` + (qn === 3 ? ` z-row-${i}` : '')));
    y += k * dyM + 9;
    // the minors of Y (S091's factors, red when not positive) and of Z (its Plücker vector)
    const m = o.ysets.length, wy = qn * dxY / m, wz = qn * dxZ / m;
    let ym = '', zm = '';
    o.ysets.forEach((J, x) => {
      const cy = xY + (x + 0.5) * wy, cz = xZ + (x + 0.5) * wz, name = 'Δ' + J.split('').map(sub).join('');
      const bad = !(N.parse(o.yminors[x]) > 0);
      const uses = o.sets.filter((I, z) => o.separated[z] && I.split('').map(j => P.block[j]).join('') === J).map(I => 'minor-' + I);
      ym += txt(`e13-ymin-key-${x}`, cy, y, name + '(Y)', 'tiny', 'middle');
      ym += rect(cy - wy / 2 + 1, y + 6, wy - 2, 25.5, `e13-ymin-key-${x}`, 'cell' + (bad ? ' warn-cell' : ''),
                 `data-geometry="ymin-${J}" data-link="${uses.join(' ')}"`);
      ym += entry(`e13-ymin-${x}`, cy, y + 18.75, o.yminors[x], wy - 4);
      zm += txt(`e13-zmin-key-${x}`, cz, y, name + '(Z)', 'tiny', 'middle');
      zm += rect(cz - wz / 2 + 1, y + 6, wz - 2, 25.5, `e13-zmin-key-${x}`, 'cell', `data-geometry="zmin-${J}"` + (qn === 4 ? ` data-link="plucker-${J}"` : ''));
      zm += entry(`e13-zmin-${x}`, cz, y + 18.75, o.zminors[x], wz - 4);
    });
    svg += region('y-minors', ym) + region('z-minors', zm);
    y += 39.5;
    // ---- X with its blocks, its weights at t (each selects its column) and its columns
    const dx = Math.min(56, 336 / (n + 1)), x0 = 12;
    const when = o.t === '0' ? 'at t = 0: w as set' : o.t === '1' ? 'at t = 1: the block means' : 'at t = ' + minus(o.t) + ', toward the means';
    svg += txt('e13-X-heading', x0, y, 'X = collisionMatrix(β, Y, w)', 'heading');
    svg += txt('e13-X-when', 348, y, when, 'tiny', 'end');
    y += 9;
    let band = '';
    range(qn).forEach(a => {
      const js = range(n).filter(j => P.block[j] === a), l = x0 + (js[0] + 1) * dx + 2, r = x0 + (js[js.length - 1] + 2) * dx - 2;
      band += rect(l, y, r - l, 13, `e13-block-${a}`, 'block-band' + (o.sizes[a] > 1 ? ' collided' : '') + (blockLit(a) ? ' picked' : ''),
                   `data-geometry="block-${a}" data-link="ray-${a}"`);
      band += txt(`e13-block-${a}`, (l + r) / 2, y + 6.5, 'B' + sub(a) + (o.sizes[a] > 1 ? ', |B| = ' + o.sizes[a] : ''), 'tiny block-key', 'middle');
    });
    svg += region('blocks', band);
    y += 21;
    range(n).forEach(j => { svg += txt(`e13-X-col-${j}`, x0 + (j + 1.5) * dx, y, String(j), 'axis', 'middle'); });
    y += 6.5;
    let wrow = txt('e13-w-row', x0 + dx * 0.5, y + 8.5, 'w', 'axis', 'middle');
    range(n).forEach(j => {
      const cx = x0 + (j + 1.5) * dx, lid = `e13-w-${j}`;
      wrow += rect(cx - dx / 2 + 1, y + 1, dx - 2, 15, lid, 'weight-cell' + (isColumn(j) ? ' picked' : ''),
                   `data-geometry="weight-${j}" data-link="vector-${j} column-${j}" data-part="weight-${j}"` + pick('column:' + j, true));
      wrow += cell(lid, cx, y + 8.5, minus(o.w[j]), dx - 5, 'compact');
    });
    svg += region('weights', wrow);
    y += 19;
    const Xg = [];
    o.X.forEach((row, i) => {
      const cy = y + (i + 0.5) * dyM;
      Xg.push(txt(`e13-X-row-${i}`, x0 + dx * 0.5, cy, String(i), 'axis', 'middle'));
      row.forEach((v, j) => {
        const cx = x0 + (j + 1.5) * dx, lid = `e13-X-cell-${i}-${j}`;
        Xg.push(rect(cx - dx / 2 + 1, cy - dyM / 2 + 1, dx - 2, dyM - 2, lid, 'cell' + (inMinor(j) || isColumn(j) ? ' chosen' : ''),
                     `data-geometry="X-${i}-${j}"`));
        Xg.push(entry(lid, cx, cy, v, dx - 4));
      });
    });
    // a column of X, boxed (the part a weight or a minor lights); drawn over its cells, it takes the pointer there
    // (sitting13.css), so a cell X-i-j is lit by a drive but has no link of its own
    range(n).forEach(j => {
      Xg.push(`<rect x="${x0 + (j + 1) * dx + 1}" y="${y - 1}" width="${dx - 2}" height="${k * dyM + 2}" rx="3" aria-labelledby="e13-X-col-${j}" ` +
              `class="col-box${inMinor(j) || isColumn(j) ? ' picked' : ''}" data-geometry="column-${j}" data-link="vector-${j}"/>`);
    });
    svg += region('X', Xg.join(''));
    y += k * dyM + 9;
    // ---- the minors of X: a bar each; under it its set I (two columns of one block bracketed), its value, and S091's
    // ∏ w · Δ(Y) on its blocks (0 for a bracketed set). The ten bars of k = 3 are narrow: their values are small, a long
    // fraction stacked on two lines (squeeze13.py), and one row stands for both, Δ_I(X) = ∏ w · Δ(Y) (S091, which needs
    // no hypothesis), its product written out in the note when the minor is selected; the six bars of k = 2 have both.
    const count = o.minors.length, bw = 336 / count, ten = count > 6, size = ten ? 'small' : 'compact';
    svg += txt('e13-bars-heading', 12, y, 'Minors of X', 'heading');
    svg += txt('e13-bars-legend', 348, y, ten ? 'rows: I, Δ_I(X) = ∏ w · Δ(Y) on its blocks (S091)' : 'rows: I, Δ_I(X), ∏ w · Δ(Y) on its blocks (S091)', 'tiny', 'end');
    const zero = y + (ten ? 23 : 26), tall = ten ? 12 : 15, [keyY, valueY, formulaY, after] = ten ? [20, 38.75, null, 61] : [24, 37.5, 51.5, 69];
    const most = Math.max(1e-12, ...o.minors.map(v => Math.abs(N.parse(v))));
    svg += `<line x1="12" x2="348" y1="${zero}" y2="${zero}" class="axis-line" aria-hidden="true"/>`;
    o.minors.forEach((v, x) => {
      const cx = 12 + bw * (x + 0.5), key = o.sets[x], I = key.split('').map(Number), lab = `e13-bar-key-${x}`;
      const value = N.parse(v), hgt = Math.max(1.5, tall * Math.abs(value) / most), sel = 'minor:' + I.join(',');
      const picked = st.minor === I.join(',');
      const links = [...I.map(j => 'column-' + j), ...I.map(j => 'vector-' + j)].join(' ');
      // its outline (drawn when selected) ends 8 above the next line, clear of that line's text
      svg += rect(cx - bw / 2 + 1, zero - tall - 2, bw - 2, after + tall - 6, lab, 'bar-hit' + (picked ? ' picked' : ''), pick(sel, true).trim() + ` data-part="minor-${key}"`);
      svg += `<rect x="${(cx - Math.min(10, bw * 0.3)).toFixed(2)}" y="${(value >= 0 ? zero - hgt : zero).toFixed(2)}" ` +
             `width="${(2 * Math.min(10, bw * 0.3)).toFixed(2)}" height="${hgt.toFixed(2)}" aria-labelledby="${lab}" ` +
             `class="${value > 0 ? 'pbar' : value < 0 ? 'nbar' : 'pbar ghost'}" data-bar="minor-${key}" data-link="${links}" data-number="${v}"/>`;
      svg += txt(lab, cx, zero + keyY, o.keys[x], 'tiny bar-key' + (o.separated[x] ? '' : ' warn'), 'middle');
      const product = `<g data-geometry="formula-${key}"${o.separated[x] ? ` data-link="ymin-${I.map(j => P.block[j]).join('')}"` : ''}>`;
      if (ten) svg += product + entry(`e13-bar-value-${x}`, cx, zero + valueY, v, bw - 1, size) + '</g>';
      else svg += entry(`e13-bar-value-${x}`, cx, zero + valueY, v, bw - 1, size) +
                  product + entry(`e13-formula-${x}`, cx, zero + formulaY, o.separated[x] ? o.formula[x] : '0', bw - 1, size) + '</g>';
    });
    y = zero + after;
    // ---- the cell (S081), averaging (S124), the reduced point (S125, S130), the numerator (S017, S018, S118) and the
    // bound (S126, S127)
    const fail = o.failing && o.minors[o.sets.indexOf(o.failing)];
    const cellText = o.cell
      ? (o.ypositive && o.wtpositive ? 'In the cell: separated minors > 0, the rest 0 (S081)'
                                     : 'In the cell by its minors; S081 gives it some positive Y and w')
      : 'Not in the cell: ' + delta(o.failing.split('')) + '(X) = ' + minus(fail) + ' is not > 0';
    svg += region('cell-test', line('e13-cell', 12, y, cellText, 'axis' + (o.cell ? '' : ' warn')));
    y += LINE;
    // Part before averaging, with Part at t at the right (t itself is in X's heading; the two keep apart at every
    // value: squeeze13.py's clash check); then S124's relation: < where w is not constant on its blocks, = where it is
    // (S124's equality case), and when S124's hypotheses fail the value at w̄ as computed, without the inequality
    const A = o.s124.applies, eqCase = A && o.s124.constant;
    const t1 = 'Part(w) = ' + minus(o.before), t3 = 'at t, Part = ' + minus(o.part);
    svg += `<g data-geometry-group="averaging" data-region="averaging">` +
      `<g data-geometry="part-before" data-link="split-start">${line('e13-before', 12, y, t1, 'axis strong')}</g>`;
    svg += `<g data-geometry="part-now" data-link="split-now">${txt('e13-now', 348, y, t3, 'axis', 'end')}</g>`;
    y += LINE;
    const t2 = !A ? 'Part(w̄) = ' + minus(o.after) + (o.ypositive ? ': S124 needs w > 0' : ': S124 needs Y positive')
             : eqCase ? '= Part(w̄) (S124: w constant on each block)' : '< Part(w̄) = ' + minus(o.after) + ' (S124)';
    svg += `<g data-geometry="part-after" data-link="split-mean">${line('e13-after', 12, y, t2, 'axis strong' + (A ? '' : ' warn'))}</g></g>`;
    y += LINE + 1;
    // weightedPart, S125, its numerator over its denominator (the definition: (Σ c·Δ(Z))² / det(ZZᵀ)), and the numerator
    // as a determinant (S017; or S018, and S118's double sum)
    svg += `<g data-geometry-group="reduced" data-region="reduced"><g data-geometry="weighted-part" data-link="gauge form-angle">` +
      line('e13-wpart', 12, y, 'weightedPart(√|B|, Z) = ' + minus(o.weightedPart), 'number det-line') + '</g></g>';
    y += LINE + 1;
    svg += region('unreduced', line('e13-unreduce', 12, y, '= Part(unreduce Z) (S125); c = ∏√|B| = ' + tuple(o.coefficients), 'axis'));
    y += LINE;
    svg += region('numerator', line('e13-gram', 12, y, '(Σ c·Δ(Z))² = ' + minus(o.numerator) + ' over det(ZZᵀ) = ' + minus(o.gram), 'axis') +
      (y += LINE, line('e13-numerator', 12, y, k % 2 === 0 ? '(Σ c·Δ(Z))² = det(ZMZᵀ) (S017), M = SÂS, s = √|B|'
                                                           : '(Σ c·Δ(Z))² = det border(ZMZᵀ, Zs) (S018), M = SÂS', 'axis')) +
      (k % 2 === 0 ? '' : (y += LINE, line('e13-s118', 12, y, '= Σ_I Σ_J Δ_I(Z) · contracted(M, s)_IJ · Δ_J(Z) (S118)', 'axis'))));
    y += LINE;
    // the equality cases: S126's SamePlane Z Qᵀ, Z the top plane; S127's SamePlane Z (lineFrame s Q)ᵀ, Z the plane of
    // the line frame's columns s/|s| and Q's two, span(s, Q) (Q's own plane, of dimension 2, cannot be Z). The line
    // frame's name does not fit this line at its longest ('below, Z is not the line frame’s plane' ends past 348)
    const plane = k % 2 ? 'span(s, Q)' : 'the top plane';
    const boundText = !o.fullRank ? 'Z has rank < k: S126 and S127 need independent rows'
      : o.boundName + ' = ' + minus(o.bound) + (k % 2 ? ' (S127)' : ' (S126)') + ': ' + (o.top ? 'equal, Z is ' + plane : 'below, Z is not ' + plane);
    svg += `<g data-geometry-group="bound" data-region="bound"><g data-geometry="bound-line" data-link="bound-mark top-plane top-direction gauge-bound">` +
      line('e13-bound', 12, y, boundText, 'axis' + (o.fullRank ? '' : ' warn')) + '</g></g>';
    y += LINE;
    const zText = o.zpositive ? 'Δ(Z) > 0: unreduce Z, the X at w̄, is in the cell (S130)' : 'Not every Δ(Z) > 0: S130 does not apply';
    svg += region('z-sign', line('e13-zsign', 12, y, zText, 'axis'));
    y += LINE;
    svg += selectLine(o, st, y);
    return svg;
  }
  // the scene's note: the selection written out (S091's factors, or the column), else what a click does
  function selectLine(o, st, y) {
    const c = o.selected;
    let text = s124.note(st);
    if (c && c.minor !== undefined) {
      const I = c.columns, ws = c.weights.map(v => /^-/.test(v) ? '(' + minus(v) + ')' : v).join(' · ');
      // (the note's text is replaced by the page's hints while a part is pointed at, so it is never fitted: a long
      // product drops its symbols, then its factors)
      const dy = 'Δ' + (c.yset || '').split('').map(sub).join('') + '(Y)';
      const ym = /^-/.test(c.yminor || '') ? '(' + minus(c.yminor) + ')' : minus(c.yminor);
      const forms = [`${delta(I)}(X) = ${I.map(j => 'w' + sub(j)).join('')} · ${dy} = ${ws} · ${ym} = ${minus(c.value)}`,
                     `${delta(I)}(X) = ${ws} · ${ym} = ${minus(c.value)}`,
                     `${delta(I)}(X) = ∏ w · ${dy} = ${minus(c.value)}`];
      text = c.separated ? forms.find(f => 12 + estimate(f, 'axis') <= 348) || forms[2]
                         : `${delta(I)}(X) = 0: two of its columns are in one block (S091)`;
    } else if (c && c.column !== undefined) {
      text = `Column ${c.column} = w${sub(c.column)} · column ${c.block} of Y = ${minus(c.weight)} · ${tuple(c.entries)}`;
    }
    return txt(NOTE, 12, y, text, 'axis select-note', 'start', false, ` data-default="${escape(text)}" aria-live="polite"`);
  }

  core.withField(s124);
  core.scenes[ID] = s124;
  visual.drawings[ID] = drawS124;
  const api = {PARTS, partition, combos, separated, setText, surdField, detIn, boundOf, reduced, collision, R2, r2Text};
  root.BoundarySitting13 = api;
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
})(globalThis);
