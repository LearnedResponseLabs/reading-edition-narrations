/* The plots: each scene's plot sliders and the floating-point numbers its plot draws. A plot reads the scene's one
   state (core.js): the variables it shares with the exact panel are the same variables, so the picture is drawn from
   the numbers in view. */
(function (root) {
  'use strict';
  const core = root.BoundaryCore || require('./core.js');
  const {pairs, labels, shownColumns, weight} = core;
  const {FLOOR} = root.BoundaryNumbers || require('./numbers.js');
  // A computed value below 10⁻¹² of its scale is rounding noise where the exact value is 0.
  const clean = (x, scale) => Math.abs(x) <= FLOOR * scale ? 0 : x;

  // ---- small dense linear algebra (n is at most 6) ----
  const zeros = n => Array.from({length: n}, () => Array(n).fill(0));
  const eye = n => zeros(n).map((row, i) => row.map((_, j) => i === j ? 1 : 0));
  const mul = (A, B) => A.map(row => B[0].map((_, j) => row.reduce((acc, v, k) => acc + v * B[k][j], 0)));
  const transpose = A => A[0].map((_, j) => A.map(row => row[j]));
  const sign = n => labels(n).map(i => labels(n).map(j => Math.sign(j - i)));
  const weightedSign = s => sign(s.length).map((row, i) => row.map((v, j) => s[i] * v * s[j]));
  function det(A) {
    const n = A.length, a = A.map(r => r.slice());
    let d = 1;
    for (let i = 0; i < n; i++) {
      let p = i;
      for (let r = i + 1; r < n; r++) if (Math.abs(a[r][i]) > Math.abs(a[p][i])) p = r;
      if (a[p][i] === 0) return 0;
      if (p !== i) { [a[p], a[i]] = [a[i], a[p]]; d = -d; }
      d *= a[i][i];
      for (let r = i + 1; r < n; r++) {
        const f = a[r][i] / a[i][i];
        for (let c = i; c < n; c++) a[r][c] -= f * a[i][c];
      }
    }
    return d;
  }
  const sub = (A, rows, cols) => rows.map(i => cols.map(j => A[i][j]));
  const triples = n => labels(n).flatMap(i => labels(n).slice(i).flatMap(j => labels(n).slice(j).map(k => [i, j, k])));

  // Cyclic Jacobi rotations for a symmetric matrix: eigenvalues and orthonormal eigenvectors (the columns of V).
  function jacobi(S) {
    const n = S.length, a = S.map(r => r.slice()), V = eye(n);
    for (let sweep = 0; sweep < 80; sweep++) {
      let off = 0, all = 0;
      for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) { all += a[i][j] ** 2; if (i !== j) off += a[i][j] ** 2; }
      if (off <= 1e-28 * all) break;
      for (let p = 0; p < n - 1; p++) for (let r = p + 1; r < n; r++) {
        if (a[p][r] === 0) continue;
        const theta = (a[r][r] - a[p][p]) / (2 * a[p][r]);
        const t = (theta >= 0 ? 1 : -1) / (Math.abs(theta) + Math.sqrt(theta * theta + 1));
        const c = 1 / Math.sqrt(t * t + 1), s = t * c;
        for (let k = 0; k < n; k++) { const x = a[k][p], y = a[k][r]; a[k][p] = c * x - s * y; a[k][r] = s * x + c * y; }
        for (let k = 0; k < n; k++) { const x = a[p][k], y = a[r][k]; a[p][k] = c * x - s * y; a[r][k] = s * x + c * y; }
        for (let k = 0; k < n; k++) { const x = V[k][p], y = V[k][r]; V[k][p] = c * x - s * y; V[k][r] = s * x + c * y; }
      }
    }
    return {values: a.map((row, i) => row[i]), vectors: V};
  }

  // The top two-dimensional invariant plane of a real skew matrix M: the top eigenspace of MᵀM (= −M²), whose
  // eigenvalues come in equal pairs σ². The pair is separated when the next value is clearly below it; a state
  // where it is not has no single top plane, and the panel says so instead of drawing one.
  const SEPARATION = 1e-6;
  function topPlane(M) {
    const n = M.length, {values, vectors} = jacobi(mul(transpose(M), M));
    const order = labels(n).map(i => i - 1).sort((x, y) => values[y] - values[x]);
    const v = order.map(i => values[i]), top = Math.max(v[0], 1e-300);
    const next = v.length > 2 ? v[2] : 0;
    const gap = (v[1] - next) / top;
    return {
      sigma: Math.sqrt(Math.max(v[0], 0)), values: v, gap,
      separated: v[0] > 0 && Math.abs(v[0] - v[1]) <= 1e-9 * top && gap > SEPARATION,
      u: vectors.map(row => row[order[0]]), v: vectors.map(row => row[order[1]])
    };
  }
  // Turn the basis (u, v) of the plane so that point 1, (u₁, v₁), lies on the positive first axis.
  function turned(u, v) {
    const a = Math.atan2(v[0], u[0]), c = Math.cos(a), s = Math.sin(a);
    return [u.map((x, i) => c * x + s * v[i]), u.map((x, i) => -s * x + c * v[i])];
  }
  const commonSign = xs => xs.every(x => x > 0) ? 1 : xs.every(x => x < 0) ? -1 : 0;

  // Participation of a list of minors, with Lean's value 0 when they all vanish.
  function part(minors) {
    const total = minors.reduce((a, b) => a + b, 0), squares = minors.reduce((a, b) => a + b * b, 0);
    return squares > 0 ? total * total / squares : 0;
  }
  const minors2 = cols => pairs(cols.length).map(([i, j]) =>
    cols[i - 1][0] * cols[j - 1][1] - cols[j - 1][0] * cols[i - 1][1]);

  // Plot weights sit on the 0.01 lattice, so in hundredths SÂS is an integer matrix: its small minors are computed
  // exactly in BigInt (an entry that is 0 prints as 0, not as a rounding residue) and divided once at the end.
  const hundredths = s => s.map(x => BigInt(Math.round(x * 100)));
  const intMinor2 = (H, A, P, Q) => {
    const m = (i, j) => H[i - 1] * BigInt(A[i - 1][j - 1]) * H[j - 1];
    return m(P[0], Q[0]) * m(P[1], Q[1]) - m(P[0], Q[1]) * m(P[1], Q[0]);
  };


  const plots = {
    // S009: the columns of the matrix in view, X = [[1, 1, a, 0], [0, 0, s, s]], as vectors, and Part against a at
    // this s (Cauchy–Schwarz: Part ≤ 5 on the five surviving minors, with equality only when they are equal).
    's01-S009': {
      viewBox: [360, 190],
      label: 'The columns of the matrix as vectors in the plane, and Part against the entry a',
      sliders: [{key: 'entry', label: 'a · column 3, row 1', name: 'a', min: 0, max: 3, step: 0.5, fine: 0.01}],
      calculate({entry: a, scale: s}) {
        const of = x => [[1, 0], [1, 0], [x, s], [0, s]];
        const columns = of(a), scale = Math.max(1, a) * Math.max(1, s);
        const minors = minors2(columns).map(x => clean(x, scale));
        const curve = s === 0 ? [] : labels(121).map(i => { const x = 3 * (i - 1) / 120; return [x, part(minors2(of(x)))]; });
        return {a, s, columns, minors, part: part(minors), support: minors.filter(x => x !== 0).length, zero: s === 0,
                bound: 5, curve, clean: s === 0 ? null : [0, part(minors2(of(0)))]};
      }
    },
    // S056: the columns of the matrix in view as unit vectors. t spreads the endpoint's columns towards the cyclic
    // columns (cos(jπ/n), sin(jπ/n)), φ turns them clockwise, and a column turned past angle 0 is shown negated at the
    // end (core.shownColumns, which the exact panel lists too).
    's02-S056': {
      viewBox: [360, 190],
      label: 'The columns as unit vectors spreading from the endpoint, turned through a half-turn, and Part along the path',
      sliders: [
        {key: 't', label: 't · spread', name: 't', min: 0, max: 1, step: 1, fine: 0.01, points: [0]},
        {key: 'phi', label: 'φ · turn in degrees', name: 'φ', min: 0, max: 180, step: 90, fine: 0.25, points: [0, 90, 180]}
      ],
      calculate(st) {
        const {t, phi, n, left} = st;
        const angles = x => labels(n).map(j => (1 - x) * (j <= left ? 0 : Math.PI / 2) + x * (j - 1) * Math.PI / n);
        const unit = a => [Math.cos(a), Math.sin(a)];
        const theta = angles(t), minors = minors2(theta.map(unit)).map(x => clean(x, 1));
        const shown = shownColumns(st);
        const shownMinors = minors2(shown.map(c => unit(c.angle))).map(x => clean(x, 1));
        const curve = labels(101).map(i => { const x = (i - 1) / 100; return [x, part(minors2(angles(x).map(unit)))]; });
        return {t, phi, n, left, sizes: [left, n - left], product: left * (n - left), theta, minors,
                part: part(minors), shown, shifts: shown.filter(c => c.passed).length,
                shownColumns: shown.map(c => unit(c.angle)), shownMinors,
                shownPart: part(shownMinors), shownLeast: Math.min(...shownMinors), curve,
                endpoint: curve[0][1], cyclic: curve[100][1]};
      }
    },
    // S025: the top singular pair of SÂS, the matrix in view, as points (uᵢ, vᵢ) joined in label order (Theorem 2.1
    // with m = 1).
    's03-S025': {
      viewBox: [360, 190],
      label: 'The top singular pair of the weighted sign matrix as points in the plane, and its two-by-two minors',
      sliders: labels(5).map(i => weight(i)),
      used: (key, state) => Number(key.slice(1)) <= state.n,
      calculate(state) {
        const {n, rows, cols} = state;
        const s = labels(n).map(i => state['s' + i]), M = weightedSign(s), top = topPlane(M);
        // I and J in increasing order (a label set is kept older first; the order says only which label goes next)
        const up = xs => xs.split(',').map(Number).sort((x, y) => x - y);
        const I = up(rows), J = up(cols);
        const A = sign(n), at = xs => xs.map(i => i - 1), H = hundredths(s);
        const signMinor = Math.round(det(sub(A, at(I), at(J)))), direct = Number(intMinor2(H, A, I, J)) / 1e8;
        const product = [...I, ...J].reduce((acc, i) => acc * s[i - 1], 1);
        const compound = pairs(n).flatMap(P => pairs(n).map(Q => Number(intMinor2(H, A, P, Q)) / 1e8));
        const base = {n, weights: s, sigma: top.sigma, gap: top.gap, separated: top.separated, matrix: M,
                      entry: {rows: I, cols: J, sign: signMinor, product, weighted: product * signMinor, direct},
                      least: Math.min(...compound), compoundCount: compound.length};
        if (!top.separated) return {...base, degenerate: true};
        const raw = pairs(n).map(([i, j]) => top.u[i - 1] * top.v[j - 1] - top.u[j - 1] * top.v[i - 1]);
        let [u, v] = turned(top.u, top.v);
        if (u[0] * v[1] - u[1] * v[0] < 0) v = v.map(x => -x);
        const minors = pairs(n).map(([i, j]) => clean(u[i - 1] * v[j - 1] - u[j - 1] * v[i - 1], 1));
        const angles = labels(n).map(i => Math.atan2(v[i - 1], u[i - 1]));
        return {...base, degenerate: false, points: labels(n).map(i => [u[i - 1], v[i - 1]]), minors,
                rawSign: commonSign(raw), sign: commonSign(minors), angles,
                spread: angles[n - 1] - angles[0], increasing: angles.every((x, i) => i === 0 || x > angles[i - 1])};
      }
    },
    // S047: g = S1, the compression of SÂS to g⊥ and its top pair; the chart (uᵢ/gᵢ, vᵢ/gᵢ) (Theorem 2.2, m = 1;
    // Proposition 13), and S047's two sides for I = J = {1, 2, 3}, the exact panel's, at the same weights.
    's04-S047': {
      viewBox: [360, 190],
      label: 'The chart of g and the top pair of the compressed weighted sign matrix as a polygon, and its three-by-three minors',
      sliders: labels(6).map(i => weight(i)),
      used: (key, state) => Number(key.slice(1)) <= state.n,
      calculate(state) {
        const n = state.n, s = labels(n).map(i => state['s' + i]), g = s, M = weightedSign(s);
        const norm = g.reduce((a, x) => a + x * x, 0);
        const P = g.map((x, i) => g.map((y, j) => (i === j ? 1 : 0) - x * y / norm));
        const K = mul(mul(P, M), P), top = topPlane(K);
        // S047 for I = J = {1, 2, 3}: the contracted entry (a cofactor sum of SÂS against g) and the factored side,
        // both in exact integers (hundredths), so the two printed values agree exactly when S047 holds.
        const I = [1, 2, 3], drop = (xs, a) => xs.filter((_, b) => b !== a), A = sign(n), H = hundredths(s);
        let sum = 0n;
        for (let a = 0; a < 3; a++) for (let b = 0; b < 3; b++) {
          const term = H[I[a] - 1] * H[I[b] - 1] * intMinor2(H, A, drop(I, a), drop(I, b));
          sum += (a + b) % 2 ? -term : term;
        }
        const star = [[0, 1, 1, 1], ...I.map(i => [-1, ...I.map(j => A[i - 1][j - 1])])];
        const starDet = Math.round(det(star)), scale = H[0] * H[1] * H[2];
        const base = {n, weights: s, tau: top.sigma, gap: top.gap, separated: top.separated,
                      contracted: Number(sum) / 1e12, starDet, factored: Number(scale * scale * BigInt(starDet)) / 1e12,
                      agree: sum === scale * scale * BigInt(starDet)};
        if (!top.separated) return {...base, degenerate: true};
        const rows = [g, top.u, top.v];
        const raw = triples(n).map(T => det(T.map(i => rows.map(r => r[i - 1]))));
        let [u, v] = turned(top.u, top.v);
        const minor = (U, V, T) => det(T.map(i => [g[i - 1], U[i - 1], V[i - 1]]));
        if (minor(u, v, [1, 2, 3]) < 0) v = v.map(x => -x);
        const minors = triples(n).map(T => clean(minor(u, v, T), Math.max(...g) ** 3));
        const points = labels(n).map(i => [u[i - 1] / g[i - 1], v[i - 1] / g[i - 1]]);
        const turns = labels(n).map(i => {
          const [a, b, c] = [points[i - 1], points[i % n], points[(i + 1) % n]];
          return (b[0] - a[0]) * (c[1] - b[1]) - (b[1] - a[1]) * (c[0] - b[0]);
        });
        return {...base, degenerate: false, points, minors, triples: triples(n), rawSign: commonSign(raw),
                sign: commonSign(minors), turns, convex: turns.every(x => x > 0)};
      }
    }
  };
  for (const [id, plot] of Object.entries(plots)) core.scenes[id].plot = plot;

  const api = {plots, jacobi, topPlane, det, weightedSign, part, minors2, clean, SEPARATION};
  root.BoundaryGeometry = api;
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
})(globalThis);
