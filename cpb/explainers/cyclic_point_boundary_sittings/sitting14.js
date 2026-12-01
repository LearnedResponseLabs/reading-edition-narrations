/* Sitting 14: the collision theorems, the clean endpoint, the signed cyclic shift and the seam (S122, S128, S129, S082,
   S093, S097, S089, S090, S088, S083, INT14, H13). One scene, s14-S082: its state, the exact panel's numbers and their
   drawing. Labels run from 0 to n − 1, as in Lean.

   The Lean definitions (CyclicPoint/Defs.lean, Layer5/Defs.lean): D : OrderedBlocks n q puts the columns 0, …, n − 1 in
   q consecutive blocks; Δ_I(X) = det of the columns I of X (plucker); Part = (Σ_I Δ_I)² / Σ_I Δ_I², 0 when every Δ_I
   is 0 (part); I is separated when no two of its columns lie in one block, and CollisionCell D X says Δ_I(X) > 0 for
   every separated I and Δ_I(X) = 0 for every other; collisionMatrix D Y w has column j equal to w_j times column
   block(j) of Y (C(D, Y, w) here); blockWeights D = (√|Bₐ|) = s; unreduce D Z has column j equal to column block(j)
   of Z divided by s_block(j); twistedShift X has column j equal to column j + 1 of X, and its last column is column 0
   times (−1)^(k−1) (shift here); SeamCell D r X is CollisionCell D (shift^r X); SamePlane X Y says the rows span the
   same space; adjacentBlocks n puts columns 0 and 1 of n + 3 in block 0 and every other column in a block of its own.

   The maximizer X₀ (Layer5/Assembly statements): at q = k the endpoint matrix, row a the indicator of block a (S122);
   for k = 2m < q, unreduce D Qᵀ with Q a strict top eigenspace of the Gram matrix of M = SÂS, S = diag(s), and value
   det(QᵀMQ) (S128); for k = 2m + 1 < q, unreduce D [s/‖s‖, Q]ᵀ with Q a strict top eigenspace of the Gram matrix of
   K = PₛMPₛ, Pₛ = 1 − ssᵀ/‖s‖², and value n · det(QᵀKQ) (S129). Q comes from cyclic Jacobi rotations in floating point,
   so X₀ and the value at q > k are computed decimals; X₀ gets a row sign when its separated minors are negative. The
   point in view P = C(D, Y, w) takes Y = Pascal's Yᵢₐ = C(a, i) (integers: P is exact at grid weights) or Y = Z, the
   reduced X₀ (X₀ = C(D, Z, w₀) with w₀ⱼ = 1/s_block(j); at q = k, Z = 1 and w₀ = 𝟙, both exact). A point built
   from Z at q > k is shown with its rows reduced (the identity on the first column of blocks 0 to k − 1), which
   changes no plane, no sign of a minor and no Part.

   The shift r runs over 0 to n with a fine lattice, so the necklace (plots14.js) can turn between whole shifts; the
   exact panel takes the nearest whole shift, r' = ⌊r + ½⌋, which is where every column then stands. X is the matrix with
   shift^r' X = P: P's column j stands at place j + r' mod n, times (−1)^(k−1) once for every pass across the cut
   between place n − 1 and place 0. T = shift^a ∘ R: R reverses the columns and negates row 0 when k(k − 1)/2 is odd,
   so that Δ_I(RX) = Δ_rev(I)(X) for every I, rev(I) = {n − 1 − i}; a is the first shift for which
   σ(j) = n − 1 − ((j + a) mod n) takes each block onto a block (Table 1's residual reflection), 0 when none does (T
   then does not keep the cell and S097 is not applied). Δ_I(TX) = Δ_σ(I)(X) for every real X. */
(function (root) {
  'use strict';
  const core = root.BoundaryCore || require('./core.js');
  const visual = root.BoundaryVisual || require('./visual.js');
  const N = root.BoundaryNumbers || require('./numbers.js');
  const {jacobi, det} = root.BoundaryGeometry || require('./geometry.js');
  const {txt, rect, cell, escape} = visual;
  const range = n => Array.from({length: n}, (_, i) => i);
  const sub = n => String(n).split('').map(d => '₀₁₂₃₄₅₆₇₈₉'[d]).join('');
  const sup = n => String(n).split('').map(d => d === '-' ? '⁻' : '⁰¹²³⁴⁵⁶⁷⁸⁹'[d]).join('');
  const minus = s => String(s).replace(/-/g, '−');
  const region = (name, body) => `<g data-geometry-group="${name}" data-region="${name}">${body}</g>`;
  const ID = 's14-S082';
  const NOTE = 's14-note';
  const TOL = 1e-9;

  // ---------------------------------------------------------------- blocks, sets, Table 1
  const combos = (n, r) => {
    const out = [], pick = (start, acc) => {
      if (acc.length === r) { out.push(acc.slice()); return; }
      for (let i = start; i < n; i++) { acc.push(i); pick(i + 1, acc); acc.pop(); }
    };
    pick(0, []);
    return out;
  };
  // the block patterns of n columns with 2 ≤ q < n blocks (at least one collision): fewest collisions first, and within
  // one q the larger first blocks first
  function compositions(n) {
    const out = [], build = (left, acc) => {
      if (!left) { out.push(acc.slice()); return; }
      for (let s = left; s >= 1; s--) { acc.push(s); build(left - s, acc); acc.pop(); }
    };
    build(n, []);
    return out.filter(c => c.length >= 2 && c.length < n).sort((a, b) => b.length - a.length);
  }
  const sizesOf = st => st.blocks.split(',').map(Number);
  const blockOf = sizes => sizes.flatMap((size, a) => Array(size).fill(a));
  const defaultBlocks = n => [2, ...Array(n - 2).fill(1)].join(',');
  const isAdjacent = sizes => sizes[0] === 2 && sizes.slice(1).every(x => x === 1);
  const palindrome = sizes => sizes.every((x, a) => x === sizes[sizes.length - 1 - a]);
  const separated = (I, block) => new Set(I.map(j => block[j])).size === I.length;
  const setText = I => I.join('');
  const setOf = text => text.split('').map(Number);
  // where P's columns I stand in X (r' places on, mod n), and their reversal
  const moved = (I, r, n) => I.map(j => (j + r) % n).sort((a, b) => a - b);
  const reversed = (I, n) => I.map(j => n - 1 - j).sort((a, b) => a - b);
  // The reflection T = shift^a ∘ R (R reverses the columns, below): column j of TX is ± column σ(j) of X with
  // σ(j) = n − 1 − ((j + a) mod n), an involution. a is the first shift in 0, …, n − 1 for which σ takes every block of
  // D onto a block (then T maps Cell(D) to itself), and 0 when there is none. Table 1's "residual reflection" column
  // names such a σ for each of its cells, counting columns from 1.
  function reflection(sizes) {
    const n = sizes.reduce((x, y) => x + y, 0), block = blockOf(sizes);
    const starts = sizes.map((_, b) => sizes.slice(0, b).reduce((x, y) => x + y, 0));
    for (let a = 0; a < n; a++) {
      const sigma = range(n).map(j => n - 1 - ((j + a) % n));
      const keeps = sizes.every((size, b) => {
        const image = new Set(range(size).map(t => block[sigma[starts[b] + t]]));
        return image.size === 1 && sizes[[...image][0]] === size;
      });
      if (keeps) return {a, sigma, keeps: true};
    }
    return {a: 0, sigma: range(n).map(j => n - 1 - j), keeps: false};
  }
  const sigmaSet = (I, sigma) => I.map(j => sigma[j]).sort((a, b) => a - b);
  // σ's cycles of length 2: (0 1)(2 3) here, and (12)(34) counting from 1 as Table 1 does
  const cycles = (sigma, base) => sigma.map((t, j) => j < t ? '(' + (j + base) + (base ? '' : ' ') + (t + base) + ')' : '').join('') || 'the identity';
  const wholeShift = st => Math.floor(st.r + 0.5);
  // k runs from 2 to q, and to at most 4, so that the panel's two matrices fit its height
  const K_MAX = 4;
  // k's range at a state: up to q (and 4); while the blocks are not a pattern of n (a drive being refused), up to 4, so
  // the refusal names the blocks
  const validBlocks = st => Number.isInteger(st.n) && typeof st.blocks === 'string' &&
    compositions(st.n).some(c => c.join(',') === st.blocks);
  const maxK = st => validBlocks(st) ? Math.min(K_MAX, sizesOf(st).length) : K_MAX;
  // Table 1 of the paper (its labels count columns from 1): the seven cells with at most 6 columns, and its value column
  const TABLE = [
    {blocks: '2,1,1', k: 2, label: 'Gr(2,4) Δ₁₂=0', value: '5', sigma: '(12)(34)'},
    {blocks: '2,1,1,1', k: 2, label: 'Gr(2,5) Δ₁₂=0', value: '(9+√73)/2', sigma: '(12)(35)'},
    {blocks: '2,1,1,1,1', k: 2, label: 'Gr(2,6) Δ₁₂=0', value: '7+2√10', sigma: '(12)(36)(45)'},
    {blocks: '2,1,1,2', k: 2, label: 'Gr(2,6) Δ₁₂=Δ₅₆=0', value: '(13+3√17)/2', sigma: 'w₀'},
    {blocks: '3,1,1,1', k: 2, label: 'Gr(2,6) {1,2,3}', value: '6+√33', sigma: '(13)(46)'},
    {blocks: '2,1,1,1,1', k: 3, label: 'Gr(3,6) cols 1,2', value: '8+2√13', sigma: '(12)(36)(45)'},
    {blocks: '3,1,1,1', k: 3, label: 'Gr(3,6) {1,2,3}', value: '10', sigma: '(13)(46)'}
  ].map(c => ({...c, n: c.blocks.split(',').reduce((a, b) => a + Number(b), 0), code: c.blocks + '/' + c.k}));
  const tableRow = st => TABLE.findIndex(c => c.blocks === st.blocks && c.k === st.k);

  // ---------------------------------------------------------------- floating point: the maximizer
  const fmul = (A, B) => A.map(row => B[0].map((_, j) => row.reduce((acc, v, k) => acc + v * B[k][j], 0)));
  const ftr = A => A[0].map((_, j) => A.map(row => row[j]));
  const binom = (a, i) => { let c = 1; for (let t = 0; t < i; t++) c = c * (a - t) / (t + 1); return Math.round(c); };
  const pascal = (k, q) => range(k).map(i => range(q).map(a => binom(a, i)));
  const fminors = (X, sets) => sets.map(I => det(X.map(row => I.map(j => row[j]))));
  const fpart = m => { const s2 = m.reduce((a, x) => a + x * x, 0); return s2 === 0 ? 0 : m.reduce((a, x) => a + x, 0) ** 2 / s2; };
  // The statement's frame and value for blocks `sizes` and k: Z (k × q, rows the frame, signed so that its first k
  // columns have a positive determinant), w₀, the value and the spectral gap below the frame.
  function maximizer(sizes, k) {
    const q = sizes.length, n = sizes.reduce((a, b) => a + b, 0), block = blockOf(sizes);
    if (q === k) {
      return {clean: true, statement: 'S122', Z: range(k).map(i => range(q).map(a => i === a ? 1 : 0)),
              w0: Array(n).fill(1), value: sizes.reduce((a, b) => a * b, 1), gap: null};
    }
    const s = sizes.map(Math.sqrt), ss = sizes.reduce((a, b) => a + b, 0);
    const Mw = s.map((x, a) => s.map((y, b) => a === b ? 0 : x * y * Math.sign(b - a)));
    const odd = k % 2 === 1;
    const Ps = s.map((x, a) => s.map((y, b) => (a === b ? 1 : 0) - x * y / ss));
    const M = odd ? fmul(fmul(Ps, Mw), Ps) : Mw;
    const {values, vectors} = jacobi(fmul(ftr(M), M));
    const order = values.map((_, i) => i).sort((a, b) => values[b] - values[a]);
    const width = odd ? k - 1 : k;
    const Q = order.slice(0, width).map(i => vectors.map(row => row[i]));
    const gap = values[order[width - 1]] - (width < q ? values[order[width]] : 0);
    const QMQ = Q.map(u => Q.map(v => u.reduce((acc, ua, a) => acc + ua * M[a].reduce((t, m, b) => t + m * v[b], 0), 0)));
    const value = (odd ? n : 1) * det(QMQ);
    const Z = odd ? [s.map(x => x / Math.sqrt(ss)), ...Q] : Q;
    if (det(Z.map(row => row.slice(0, k))) < 0) Z[0] = Z[0].map(x => -x);
    return {clean: false, statement: odd ? 'S129' : 'S128', Z, w0: block.map(a => 1 / s[a]), value, gap,
            eigenvalues: order.map(i => values[i])};
  }
  const collision = (block, Y, w) => Y.map(row => block.map((a, j) => w[j] * row[a]));
  // the first column of each of the blocks 0 to k − 1: a separated set
  const leads = (sizes, k) => range(k).map(a => sizes.slice(0, a).reduce((x, y) => x + y, 0));
  function reduceRows(X, cols) {
    const k = X.length, A = X.map(row => cols.map(j => row[j]));
    // Gauss–Jordan: inv(A) X
    const aug = A.map((row, i) => [...row, ...X[i]]);
    for (let c = 0; c < k; c++) {
      let p = c;
      for (let r = c + 1; r < k; r++) if (Math.abs(aug[r][c]) > Math.abs(aug[p][c])) p = r;
      [aug[p], aug[c]] = [aug[c], aug[p]];
      const d = aug[c][c];
      aug[c] = aug[c].map(x => x / d);
      for (let r = 0; r < k; r++) if (r !== c) { const f = aug[r][c]; aug[r] = aug[r].map((x, t) => x - f * aug[c][t]); }
    }
    return aug.map(row => row.slice(k));
  }

  // ---------------------------------------------------------------- the field's matrices
  const neg = (G, x) => G.int(0).sub(x);
  const twist = k => (k - 1) % 2 === 1;  // (−1)^(k−1) = −1
  const shift = (G, X, k) => X.map(row => row.map((_, j) => j + 1 === row.length ? (twist(k) ? neg(G, row[0]) : row[0]) : row[j + 1]));
  const unshift = (G, X, k) => X.map(row => row.map((_, j) => j === 0 ? (twist(k) ? neg(G, row[row.length - 1]) : row[row.length - 1]) : row[j - 1]));
  const iterate = (f, X, r) => { for (let t = 0; t < r; t++) X = f(X); return X; };
  const tNegates = k => (k * (k - 1) / 2) % 2 === 1;
  const reverseMap = (G, X, k) => X.map((row, a) => row.slice().reverse().map(x => a === 0 && tNegates(k) ? neg(G, x) : x));
  const reflect = (G, X, k, a) => iterate(Y => shift(G, Y, k), reverseMap(G, X, k), a);
  const minorsOf = (G, X, sets) => sets.map(I => G.det(X.map(row => I.map(j => row[j]))));
  const sameMatrix = (G, A, B) => A.every((row, i) => row.every((x, j) => G.isZero(x.sub(B[i][j]))));
  function inCell(G, minors, sets, block) {
    const bad = sets.findIndex((I, t) => separated(I, block) ? G.sign(minors[t]) <= 0 : !G.isZero(minors[t]));
    return {ok: bad < 0, bad};
  }
  // two Plücker vectors of rank-k matrices: the same plane when one is a nonzero multiple of the other
  function samePlane(G, a, b) {
    if (G.exact) {
      const i0 = a.findIndex(x => !G.isZero(x));
      if (i0 < 0 || G.isZero(b[i0])) return false;
      return a.every((x, i) => G.isZero(b[i].mul(a[i0]).sub(b[i0].mul(x))));
    }
    const u = a.map(x => G.num(x)), v = b.map(x => G.num(x));
    const dot = u.reduce((acc, x, i) => acc + x * v[i], 0), nu = Math.hypot(...u), nv = Math.hypot(...v);
    return nu > 0 && nv > 0 && Math.abs(Math.abs(dot) / (nu * nv) - 1) < TOL;
  }
  const strs = (G, xs) => xs.map(x => G.str(x));
  // a floating-point matrix as decimals: each entry carries the matrix's largest entry as its magnitude, so an entry
  // that is 0 up to rounding (a reduced row's 0, computed) prints and tests as 0
  const decimals = X => { const big = Math.max(...X.flat().map(Math.abs)); return X.map(row => row.map(x => new N.D(x, Math.max(Math.abs(x), big)))); };
  const mstrs = (G, X) => X.map(row => strs(G, row));

  // The point in view and the maximizer, in the field the panel uses: exact for Pascal's Y (at grid weights) and at
  // q = k; computed decimals (numbers.js's decimal field) for anything built from Z at q > k.
  function points(st, F) {
    const sizes = sizesOf(st), n = st.n, k = st.k, q = sizes.length, block = blockOf(sizes);
    const mx = maximizer(sizes, k);
    const w = range(n).map(j => st['w' + j]);
    const fromZ = st.point !== 'pascal', decimal = fromZ && !mx.clean;
    const G = decimal ? N.decimalField : F;
    let P, Pf;
    if (!fromZ) {
      const Y = pascal(k, q);
      P = Y.map(row => block.map((a, j) => F.of(w[j]).mul(F.int(row[a]))));
      Pf = collision(block, Y, w);
    } else if (mx.clean) {
      const ww = st.point === 'max' ? mx.w0 : w;
      P = mx.Z.map(row => block.map((a, j) => F.of(ww[j]).mul(F.int(row[a]))));
      Pf = collision(block, mx.Z, ww);
    } else {
      Pf = collision(block, mx.Z, st.point === 'max' ? mx.w0 : w);
      P = decimals(reduceRows(Pf, leads(sizes, k)));
    }
    const X0f = collision(block, mx.Z, mx.w0);
    return {sizes, n, k, q, block, mx, w, G, P, Pf, X0f, decimal};
  }

  // ---------------------------------------------------------------- the scene
  const weightKeys = range(6).map(j => 'w' + j);
  const s082 = {
    initial: {n: 4, blocks: '2,1,1', k: 2, r: 0, point: 'pascal', pick: '', ...Object.fromEntries(weightKeys.map(key => [key, 1]))},
    sliders: [
      {key: 'n', label: 'n · columns', name: 'n', min: 3, max: 6, step: 1},
      {key: 'k', label: 'k · rows', name: 'k', min: 2, max: st => maxK(st), step: 1},
      {key: 'r', label: 'r · signed shifts', name: 'r', min: 0, max: st => st.n, step: 1, fine: 0.01}
    ],
    boxes: [
      {key: 'blocks', label: 'Blocks · D', error: 'No such block pattern.'},
      {key: 'point', label: 'Point · P in view', error: 'No such point.'},
      {key: 'pick', label: 'Selected · block or minor', error: 'No such block or minor.'}
    ],
    choices(key, st) {
      if (key === 'blocks') return compositions(st.n).map(c => [c.join(','), '(' + c.join(', ') + ') · q = ' + c.length]);
      if (key === 'point') return [['pascal', 'C(D, Y, w), Y = Pascal’s C(a, i)'], ['Z', 'C(D, Z, w), Z = X₀’s reduced point'],
                                   ['max', 'X₀, the maximizer']];
      const sizes = sizesOf(st);
      return [['', 'none'], ...sizes.map((_, a) => ['block:' + a, 'block ' + a]),
              ...combos(st.n, st.k).map(I => ['minor:' + setText(I), 'Δ' + I.map(sub).join('')])];
    },
    accepts(key, value, st) {
      if (key === 'blocks') return typeof value === 'string' && compositions(st.n).some(c => c.join(',') === value);
      return typeof value === 'string' && this.choices(key, st).some(([v]) => v === value);
    },
    adjust(next, changes, strict) {
      if (Number.isInteger(next.n) && next.n >= 3 && next.n <= 6 && !Object.hasOwn(changes, 'blocks') &&
          !compositions(next.n).some(c => c.join(',') === next.blocks)) next.blocks = defaultBlocks(next.n);
      if (validBlocks(next) && (!strict || !Object.hasOwn(changes, 'k'))) next.k = Math.min(next.k, sizesOf(next).length, K_MAX);
      if (!strict || !Object.hasOwn(changes, 'r')) next.r = Math.min(next.r, next.n);
    },
    // the weights of the columns in use, when the point is built from them; r moves only the necklace between whole
    // shifts (the panel takes the nearest whole shift), so it never makes the panel's numbers decimals
    uses: (key, st) => /^w\d$/.test(key) ? Number(key.slice(1)) < st.n && st.point !== 'max' : key !== 'r',
    labelKeys: ['blocks', 'case', 'statement', 'point', 'pick', 'sets', 'xHeads', 'T.sigma', 'T.paper', 'table.label', 'table.sigma',
                'table.value', 'adjacent'],
    calculate(st, F) {
      const pt = points(st, F), {sizes, n, k, q, block, mx, G, P} = pt;
      const sets = combos(n, k), r = wholeShift(st);
      const mP = minorsOf(G, P, sets), cellP = inCell(G, mP, sets, block);
      const partP = core.participation(G, mP);
      const X = iterate(Y => unshift(G, Y, k), P, r);
      const mX = minorsOf(G, X, sets), partX = core.participation(G, mX);
      const back = iterate(Y => shift(G, Y, k), X, r);
      const seam = inCell(G, minorsOf(G, back, sets), sets, block);
      const cellX = inCell(G, mX, sets, block);
      const full = iterate(Y => shift(G, Y, k), P, n);
      const signed = twist(k) ? P.map(row => row.map(x => neg(G, x))) : P;
      // S090 at this point: GP with G = [[2, 1], [1, 1]] on rows 0 and 1, and one shift of each
      const GP = P.map((row, i) => i === 0 ? row.map((x, j) => x.add(x).add(P[1][j])) : i === 1 ? row.map((x, j) => x.add(P[0][j])) : row);
      const plane = {before: samePlane(G, mP, minorsOf(G, GP, sets)),
                     after: samePlane(G, minorsOf(G, shift(G, P, k), sets), minorsOf(G, shift(G, GP, k), sets))};
      const refl = reflection(sizes);
      const TP = reflect(G, P, k, refl.a), mT = minorsOf(G, TP, sets), partT = core.participation(G, mT);
      const cellT = inCell(G, mT, sets, block);
      // the maximizer, in floating point at q > k (exact at q = k)
      const X0 = mx.clean ? mx.Z.map(row => block.map(a => F.int(row[a]))) : decimals(pt.X0f);
      const G0 = mx.clean ? F : N.decimalField;
      const m0 = minorsOf(G0, X0, sets), part0 = core.participation(G0, m0);
      const cell0 = inCell(G0, m0, sets, block);
      const fixed = samePlane(G0, m0, minorsOf(G0, reflect(G0, X0, k, refl.a), sets));
      // P has X₀'s plane: exactly at q = k, in floating point (the unreduced matrices) at q > k
      const atMax = mx.clean ? samePlane(F, mP, m0)
        : samePlane(N.decimalField, fminors(pt.Pf, sets).map(x => N.decimalField.of(x)), fminors(pt.X0f, sets).map(x => N.decimalField.of(x)));
      const valueText = mx.clean ? String(mx.value) : N.fixed(mx.value, 5);
      const part0Text = mx.clean ? part0.part : N.fixed(fpartOf(pt.X0f, sets), 5);
      const row = tableRow(st);
      const xHeads = range(n).map(p => {
        const j = (p - r % n + n) % n, passes = Math.floor((j + r) / n), negated = twist(k) && passes % 2 === 1;
        return (negated ? '−' : '') + 'c' + sub(j);
      });
      return {
        n: String(n), k: String(k), q: String(q), blocks: st.blocks, sizes: sizes.map(String),
        case: mx.clean ? 'clean' : k % 2 ? 'odd' : 'even', statement: mx.statement, adjacent: isAdjacent(sizes) ? 'yes' : 'no',
        value: valueText, gap: mx.gap === null ? null : N.fixed(mx.gap, 5),
        point: st.point, decimal: pt.decimal, P: mstrs(G, P), part: partP.part, zero: partP.zero, inCell: cellP.ok,
        separatedCount: String(sets.filter(I => separated(I, block)).length), atMax,
        r: String(r), turning: Math.abs(st.r - r) > 1e-9, X: mstrs(G, X), xHeads, partX: partX.part, xInCell: cellX.ok,
        xInSeam: seam.ok, backIsP: sameMatrix(G, back, P),
        fullShift: {holds: sameMatrix(G, full, signed), sign: twist(k) ? '-1' : '1'},
        plane,
        sets: sets.map(setText), minors: {P: strs(G, mP), X: strs(G, mX), T: strs(G, mT)},
        T: {negates: tNegates(k), a: String(refl.a), sigma: cycles(refl.sigma, 0), paper: cycles(refl.sigma, 1), maps: refl.keeps,
            part: partT.part, inCell: cellT.ok, fixed: refl.keeps ? fixed : null, X0image: fixed},
        X0: {matrix: mstrs(G0, mx.clean ? X0 : decimals(reduceRows(pt.X0f, leads(sizes, k)))),
             part: part0Text, inCell: cell0.ok},
        table: row < 0 ? null : {row: String(row + 1), label: TABLE[row].label, value: TABLE[row].value, sigma: TABLE[row].sigma},
        pick: st.pick
      };
    },
    click(st, select) {
      const [kind, value] = select.split(':');
      if (kind === 'cell') {
        const c = TABLE.find(t => t.code === value);
        if (!c) return {refused: 'Refused: no such cell of Table 1'};
        return {set: {n: c.n, blocks: c.blocks, k: c.k, pick: ''}, light: select};
      }
      if (kind === 'block' || kind === 'minor') {
        const pick = kind + ':' + value;
        if (!this.accepts('pick', pick, st)) return {refused: 'Refused: no such ' + kind};
        return {set: {pick: st.pick === pick ? '' : pick}, light: select};
      }
      return {refused: 'Refused: nothing to select'};
    },
    hint(st, select) {
      const [kind, value] = select.split(':');
      if (kind === 'cell') {
        const c = TABLE.find(t => t.code === value);
        if (!c) return 'No such cell';
        const here = c.blocks === st.blocks && c.k === st.k;
        return (here ? 'In view: ' : 'Click: ') + c.label + ', D = (' + c.blocks.split(',').join(', ') + '), value ' + c.value;
      }
      const pick = kind + ':' + value;
      if (kind === 'block') {
        const sizes = sizesOf(st), a = Number(value), first = sizes.slice(0, a).reduce((x, y) => x + y, 0);
        const cols = range(sizes[a]).map(t => first + t);
        return (st.pick === pick ? 'Click: clear block ' : 'Click: select block ') + a + ' (column' + (cols.length > 1 ? 's ' : ' ') +
               cols.join(', ') + ')';
      }
      const I = setOf(value), r = wholeShift(st), J = moved(I, r % st.n, st.n);
      return (st.pick === pick ? 'Click: clear Δ' : 'Click: select Δ') + I.map(sub).join('') + ' of P; in X it is Δ' +
             J.map(sub).join('') + ', in TP Δ' + sigmaSet(I, reflection(sizesOf(st)).sigma).map(sub).join('');
    },
    note: () => 'Click a cell of Table 1, a block, or a minor’s sign'
  };
  function fpartOf(X, sets) { return fpart(fminors(X, sets)); }

  // ---------------------------------------------------------------- the exact drawing
  const W = 360, H = 588, LINE = 15.5;
  // a text's width, estimated per character as in sitting 12 (checks/squeeze14.py measures each line drawn)
  const textWidth = (text, size) => size * [...text].reduce((acc, c) =>
    acc + (/\d/.test(c) ? 0.58 : ' ,.;:·’'.includes(c) ? 0.28 : c !== c.toLowerCase() ? 0.64 : 0.52), 0);
  const scaledFont = (estimate, size, room) => estimate > room ? ` style="font-size: ${(size * room / estimate).toFixed(2)}px"` : '';
  // A text with subscripts written _{…} (Δ_{I}, Δ_{σ(I)}): each drawn as a lowered, smaller tspan. Its width is
  // estimated on the text without the braces.
  const plain = text => text.replace(/_\{([^}]*)\}/g, '$1');
  const typeset = text => escape(text).replace(/_\{([^}]*)\}/g, '<tspan class="subscript" dy="2.5">$1</tspan><tspan dy="-2.5">\u200b</tspan>');
  const typesetText = (id, x, y, text, cls, align = 'start', extra = '') =>
    `<text id="${id}" x="${x}" y="${y}" text-anchor="${align}" class="${cls}"${extra}>${typeset(text)}</text>`;
  const fitted = (id, x, y, text, cls, size, room = 336, extra = '') =>
    typesetText(id, x, y, text, cls, 'start', scaledFont(textWidth(plain(text), size), size, room) + extra);
  const pick = (select, tab) => ` data-select="${select}" role="button" aria-describedby="${NOTE}"` + (tab ? ' tabindex="0"' : '');
  const yes = b => b ? 'yes' : 'no';

  // A k × n matrix of printed entries: column headers (heads), cells named prefix-i-j, a box per column named
  // prefix-col-j (lit or picked with its column), linked to links(j) in the plot.
  function matrixAt(prefix, x, y, M, {dx, dy, heads, links, picked, related, label}) {
    let svg = '';
    const n = M[0].length;
    heads.forEach((h, j) => { svg += txt(`e14-${prefix}-head-${j}`, x + (j + 0.5) * dx + 18, y, h, 'axis', 'middle'); });
    M.forEach((row, i) => {
      const cy = y + 13 + (i + 0.5) * dy;
      svg += txt(`e14-${prefix}-row-${i}`, x + 7, cy, String(i), 'tiny', 'middle');
      row.forEach((v, j) => {
        const cx = x + (j + 0.5) * dx + 18, lid = `e14-${prefix}-cell-${i}-${j}`;
        svg += rect(cx - dx / 2 + 1, cy - dy / 2 + 1, dx - 2, dy - 2, lid, 'cell' + (related(j) ? ' related' : ''),
                    `data-geometry="${prefix}-${i}-${j}"`);
        svg += cell(lid, cx, cy, minus(v), dx - 4, 'compact');
      });
    });
    range(n).forEach(j => {
      svg += `<rect x="${x + j * dx + 18 + 1}" y="${y + 11}" width="${dx - 2}" height="${4 + M.length * dy}" rx="3" ` +
             `aria-labelledby="e14-${prefix}-head-${j}" class="col-box${picked(j) ? ' picked' : ''}" data-geometry="${prefix}-col-${j}"` +
             ` data-link="${links(j)}"/>`;
    });
    return {svg, bottom: y + 13 + M.length * dy, label};
  }

  function drawS082(o, st) {
    const n = Number(o.n), k = Number(o.k), sizes = o.sizes.map(Number), block = blockOf(sizes);
    const r = Number(o.r), sets = o.sets.map(setOf);
    const [pickKind, pickValue] = st.pick ? st.pick.split(':') : ['', ''];
    const pickedBlock = pickKind === 'block' ? Number(pickValue) : null;
    const pickedI = pickKind === 'minor' ? setOf(pickValue) : null;
    const line = (id, y, text, cls = 'axis', size = 11, extra = '') => fitted(id, 12, y, text, cls, size, 336, extra);
    let y = 16, svg = '';
    // ---- the cell and the statement that gives its maximizer
    const D = `D = (${sizes.join(', ')})`;
    let head = line('e14-heading', y, o.adjacent === 'yes' ? `${D}, adjacentBlocks ${n - 3} (S093), k = ${k}`
                                                           : `${D}: n = ${n}, q = ${o.q}, k = ${k}`, 'heading', 13);
    y += LINE + 2;
    const caseText = o.case === 'clean' ? `q = k, the clean endpoint (S122): value ∏|Bₐ| = ${o.value}`
      : o.case === 'even' ? `k = ${k} even, k < q (S128): value det(QᵀMQ) = ${o.value}`
      : `k = ${k} odd, k < q (S129): value n · det(QᵀKQ) = ${o.value}`;
    head += line('e14-case', y, caseText, 'value', 11.5, ' data-geometry="case-line" data-link="value-line"');
    y += LINE;
    head += line('e14-x0', y, `S082: X₀ in Cell(D): ${yes(o.X0.inCell)}; Part ${minus(o.X0.part)} only on X₀’s plane`, 'axis', 11,
                 ' data-geometry="maximizer-line"');
    svg += region('case', head);
    // ---- Table 1's cells
    y += 14.5;
    let table = txt('e14-table-heading', 12, y, 'Table 1’s cells, columns from 1 (Gr(3,7) and Gr(4,8) have over 6)', 'tiny');
    y += 6;
    let x = 12;
    const chipH = 15;
    TABLE.forEach((c, t) => {
      const w = textWidth(c.label, 8.5) + 8;
      if (t === 4) { x = 12; y += chipH + 3; }
      const on = c.blocks === st.blocks && c.k === st.k, lid = `e14-chip-${t}`;
      table += `<rect x="${x}" y="${y}" width="${w.toFixed(1)}" height="${chipH}" rx="4" aria-labelledby="${lid}" ` +
               `class="cell-chip${on ? ' picked' : ''}" data-geometry="chip-${t}"${pick('cell:' + c.code, true)}/>`;
      table += txt(lid, x + w / 2, y + 10.5, c.label, 'chip-text', 'middle');
      x += w + 5;
    });
    y += chipH;
    svg += region('table', table);
    // ---- P
    y += 15;
    const pointText = st.point === 'pascal' ? 'P = C(D, Y, w), Y = Pascal’s Yᵢₐ = C(a, i)'
      : st.point === 'Z' ? `P = C(D, Z, w), Z from X₀${o.decimal ? ' (rows reduced)' : ''}` : `P = X₀ = C(D, Z, w₀)${o.decimal ? ' (rows reduced)' : ''}`;
    let pp = line('e14-p-heading', y, pointText, 'heading', 13);
    y += 17;
    const dx = Math.min(44, (336 - 18) / n), dy = k === 4 ? 14 : 15;
    const pm = matrixAt('p', 12, y, o.P, {dx, dy, heads: range(n).map(String), links: j => `bead-${j}`,
                                          picked: j => pickedBlock !== null && block[j] === pickedBlock,
                                          related: j => pickedI ? pickedI.includes(j) : false});
    pp += pm.svg;
    y = pm.bottom + 3;
    // the blocks under P's columns: one box per block, a click selects it
    sizes.forEach((size, a) => {
      const first = sizes.slice(0, a).reduce((s, t) => s + t, 0), bx = 12 + first * dx + 18 + 1, bw = size * dx - 2;
      const lid = `e14-block-${a}`;
      pp += `<rect x="${bx}" y="${y}" width="${bw}" height="14" rx="3" aria-labelledby="${lid}" ` +
            `class="block-chip b${a % 2}${pickedBlock === a ? ' picked' : ''}" data-geometry="block-${a}" data-link="arc-${a}"${pick('block:' + a, true)}/>`;
      pp += txt(lid, bx + bw / 2, y + 10.5, 'block ' + a, 'tiny', 'middle');
    });
    y += 14 + LINE;
    pp += line('e14-p-part', y, `Part(P) = ${minus(o.part)}` + (o.atMax ? ' = the value' : ` < ${o.value}`) +
               ` · P in Cell(D): ${yes(o.inCell)}`, 'axis', 11, ' data-geometry="part-line" data-link="current-point"');
    svg += region('point', pp);
    // ---- X, with shift^r X = P
    y += LINE + 2;
    let xs = line('e14-x-heading', y, `X: shift${sup(r)} X = P, r = ${r}` + (o.turning ? ` (turning at ${N.fixed(st.r, 2)})` : ''), 'heading', 13);
    y += 17;
    const home = p => (p - r % n + n) % n;
    // X's columns are headed by the column of P each one is (signed); they stand at places 0 to n − 1, under P's
    const xm = matrixAt('x', 12, y, o.X, {dx, dy, heads: o.xHeads, links: p => `bead-${home(p)}`,
      picked: p => pickedBlock !== null && block[home(p)] === pickedBlock,
      related: p => pickedI ? moved(pickedI, r % n, n).includes(p) : false});
    xs += xm.svg;
    y = xm.bottom;
    svg += region('shift', xs);
    y += LINE;
    let sm = line('e14-x-part', y, `Part(X) = ${minus(o.partX)} = Part(P) (S089, any real matrix)`, 'axis', 11, ' data-geometry="shift-part-line"');
    y += LINE;
    sm += line('e14-seam', y, `X in Cell(D): ${yes(o.xInCell)} · in SeamCell(D, ${r}): ${yes(o.xInSeam)} (S083)`, 'axis', 11,
               ' data-geometry="seam-line" data-link="cut"');
    y += LINE;
    sm += line('e14-seam-max', y, `Its one best plane: the X with shift${sup(r)} X = X₀, Part ${o.value}`, 'axis', 11);
    y += LINE;
    sm += line('e14-full', y, `shift${sup(n)} P = (−1)${sup(k - 1)} P = ${o.fullShift.sign === '-1' ? '−P' : 'P'} (S088): ${yes(o.fullShift.holds)}`,
               'axis', 11, ' data-geometry="iterate-line"');
    y += LINE;
    sm += line('e14-plane', y, `GP has P’s plane, and shift GP has shift P’s (S090): ${yes(o.plane.before && o.plane.after)}`, 'axis', 11,
               ' data-geometry="plane-line"');
    svg += region('seam', sm);
    // ---- the signs of the minors: P, X and TP, one column per set I of P
    y += 14.5;
    let strip = typesetText('e14-strip-heading', 12, y, 'Signs of Δ_{I}, by I, for P, X and TP (click one of P’s)', 'tiny');
    y += 6;
    const cw = Math.min(40, 308 / sets.length), sx = 40, sigma = reflection(sizes).sigma;
    const rows = [['P', o.minors.P, I => I], ['X', o.minors.X, I => moved(I, r % n, n)], ['TP', o.minors.T, I => sigmaSet(I, sigma)]];
    rows.forEach(([name, values, image], row) => {
      const cy = y + row * 14;
      strip += txt(`e14-strip-${name}`, 14, cy + 10, name, 'tiny');
      sets.forEach((I, t) => {
        const v = N.parse(values[t]), sgn = Math.abs(v) < 1e-12 ? 0 : Math.sign(v), lid = `e14-sign-${name}-${t}`;
        const label = setText(I), here = pickedI && image(pickedI).join('') === label;
        const attrs = `data-geometry="sign-${name}-${label}" data-link="bar-${name}-${label}"` +
                      (row === 0 ? pick('minor:' + label, true) : '');
        strip += rect(sx + t * cw + 0.5, cy, cw - 1, 13, lid, 'sign-cell ' + (sgn > 0 ? 'plus' : sgn < 0 ? 'minus' : 'zero') +
                      (here ? ' picked' : ''), attrs);
        strip += txt(lid, sx + (t + 0.5) * cw, cy + 10, sgn > 0 ? '+' : sgn < 0 ? '−' : '0', 'sign-text', 'middle');
      });
    });
    y += 3 * 14 + 9;
    // the sets' labels, in two staggered rows when one row would run them together
    const stagger = k * 4.8 + 3 > cw;
    sets.forEach((I, t) => { strip += txt(`e14-set-${t}`, sx + (t + 0.5) * cw, stagger && t % 2 ? y + 12 : y, setText(I), 'set-label', 'middle'); });
    if (stagger) y += 12;
    svg += region('strip', strip);
    // ---- T
    y += LINE;
    const a = Number(o.T.a);
    let tt = line('e14-t-def', y, `T = shift${sup(a)} ∘ R, R: columns reversed` + (o.T.negates ? ', row 0 negated' : ''), 'axis', 11,
                  ' data-geometry="t-line"');
    y += LINE;
    tt += line('e14-t-sigma', y, `Δ_{I}(TX) = Δ_{σ(I)}(X), σ = ${o.T.sigma}` + (o.T.maps ? `; from 1: ${o.T.paper}` : ''), 'axis', 11);
    y += LINE;
    tt += line('e14-t-cell', y, (o.T.maps ? 'σ keeps D’s blocks: ' : 'No shift of R keeps D’s blocks: ') +
               `TP in Cell(D): ${yes(o.T.inCell)}, Part ${minus(o.T.part)}`, 'axis', 11);
    y += LINE;
    tt += line('e14-t-fixed', y, o.T.maps ? `S097 (T keeps Cell(D) and Part): TX₀ has X₀’s plane: ${yes(o.T.fixed)}`
                                          : 'S097 needs T to keep Cell(D): not this T', 'axis', 11,
               ' data-geometry="fixed-line"');
    svg += region('fixed', tt);
    y += LINE;
    svg += txt(NOTE, 12, y, s082.note(st), 'axis select-note', 'start', false, ` data-default="${escape(s082.note(st))}" aria-live="polite"`);
    return svg;
  }

  core.withField(s082);
  core.scenes[ID] = s082;
  visual.drawings[ID] = drawS082;
  const api = {compositions, sizesOf, blockOf, defaultBlocks, isAdjacent, palindrome, separated, combos, setText, setOf,
               moved, reversed, reflection, sigmaSet, cycles, wholeShift, TABLE, tableRow, maximizer, collision, leads, reduceRows, pascal, fminors, fpart,
               twist, tNegates, points, W, H, textWidth, typesetText, plain};
  root.BoundarySitting14 = api;
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
})(globalThis);
