/* Sitting 11: the bridge statements (S104, S145, S105, S095, S138, S099, S100, S079, S106, S116, S117). One scene,
   s11-S104: its state, the exact panel's numbers and their drawing. Labels run from 0 to n − 1, as in Lean.

   These are lemmas about arbitrary matrices: no weights and no positivity. The scene's matrix is M = SÂS (the case the
   headlines use), or M = SÂS + w·F with F a fixed skew matrix of mixed signs (still skew: the skew lemmas still hold),
   or M = SÂS + w·N with N a fixed matrix that is not skew (skew only at w = 0: the skew lemmas fail, the others do
   not). The Lean definitions (CyclicPoint/Defs.lean, Layer1/Defs.lean, Layer3/Defs.lean): gram M = MᵀM; Orthonormal Q
   is QᵀQ = 1; pluckerOf Q I = det of Q's rows I; IsTopEigenspace A Q; compound M I J = det M_IJ; cofactor B v u =
   Σ_{a,b} (−1)^{a+b} v_a u_b det B_{âb̂}; contracted M g I J = cofactor M_IJ g_I g_J; normSq, projection; lineFrame g Q
   = [g/‖g‖, Q]; columnsPerp g Q.

   Four parts, one state: `plane` (S145, S104, S105, S138, S095; and at r = n, S099 and S100), `bound` (S106),
   `update` (S116, S117), `ends` (S079, and S099 and S100 at the square line frame). What is exact: M, its Gram matrix,
   det M, the compounds, the cofactor terms and their sums at grid values. Eigenvectors are not rational in general, so
   the frame Q, B = QᵀMQ, the residual, the determinants of the frame and its minors are computed in floating point and
   printed as decimals, which the page marks. The frame drawn is one frame of the top space, chosen to be
   reproducible (frames(), below); the statements hold for every frame. */
(function (root) {
  'use strict';
  const core = root.BoundaryCore || require('./core.js');
  const visual = root.BoundaryVisual || require('./visual.js');
  const N = root.BoundaryNumbers || require('./numbers.js');
  const {jacobi, det} = root.BoundaryGeometry || require('./geometry.js');
  const {txt, rect, cell, escape} = visual;
  const range = n => Array.from({length: n}, (_, i) => i);
  const sub = n => String(n).split('').map(d => '₀₁₂₃₄₅₆₇₈₉'[d]).join('');
  const minus = s => String(s).replace(/^-/, '−');
  const region = (name, body) => `<g data-geometry-group="${name}" data-region="${name}">${body}</g>`;
  const ID = 's11-S104';
  const NOTE = 's11-note';
  const W = 360;

  // ---------------------------------------------------------------- the two fixed added matrices (5 × 5; their leading
  // n × n blocks are used). F is skew with entries of both signs. N is not skew; Â₃ + N₃ is the brief's
  // [[1, 2, 0], [0, 1, −1], [2, 0, 1]], so s = 𝟙, w = 1, n = 3 shows it.
  const F5 = [[0, -2, 1, 0, -1], [2, 0, 1, -2, 1], [-1, -1, 0, -1, 0], [0, 2, 1, 0, -2], [1, -1, 0, 2, 0]];
  const N5 = [[1, 1, -1, 0, 1], [1, 1, -2, 1, 0], [3, 1, 1, 0, -1], [0, -1, 2, 1, 1], [1, 0, -1, 2, 1]];
  const ADDED = {skew: F5, any: N5};
  const sgn = (i, j) => i < j ? 1 : i > j ? -1 : 0;

  // ---------------------------------------------------------------- the state's ranges
  const combos = (n, r) => {
    const out = [], pick = (start, acc) => {
      if (acc.length === r) { out.push(acc.slice()); return; }
      for (let i = start; i < n; i++) { acc.push(i); pick(i + 1, acc); acc.pop(); }
    };
    pick(0, []);
    return out;
  };
  const setLabel = I => '{' + I.join(', ') + '}';
  // m: r = 2m columns of the frame; at `ends` the line frame has 2m + 1 ≤ n columns
  const maxM = st => Math.max(1, st.part === 'ends' ? Math.floor((st.n - 1) / 2) : Math.floor(st.n / 2));
  const MAXK = 2;   // minors of size k + 1 from 1 to 3 in `update` (the drawing's room; S117 holds at every size)
  const maxK = st => Math.min(MAXK, st.n - 1);
  // the size of the minors the bars show: Q's (2m) or the line frame's (2m + 1); in `update`, the compound's (k + 1)
  const barRank = st => st.part === 'ends' ? 2 * st.m + 1 : st.part === 'update' ? st.k + 1 : 2 * st.m;
  const isSkew = st => st.matrix !== 'any' || st.w === 0;
  const subsetText = I => I.join(',');
  const firstSet = (n, r) => range(r).join(',');
  const shownSet = (st, key) => st[key] || firstSet(st.n, st.k + 1);   // in `update`, '' is the first subset

  // ---------------------------------------------------------------- floating point
  const mul = (A, B) => A.map(row => B[0].map((_, j) => row.reduce((acc, v, k) => acc + v * B[k][j], 0)));
  const transpose = A => A[0].map((_, j) => A.map(row => row[j]));
  const dot = (a, b) => a.reduce((acc, x, i) => acc + x * b[i], 0);
  const norm = v => Math.sqrt(dot(v, v));
  const apply = (A, v) => A.map(row => dot(row, v));
  const clean = (x, scale = 1) => Math.abs(x) <= 1e-12 * scale ? 0 : x;
  const TOL = 1e-9, PICK = 0.05;
  const e = (n, i) => range(n).map(j => i === j ? 1 : 0);
  const fro = A => Math.sqrt(A.flat().reduce((acc, x) => acc + x * x, 0));
  const matrixOf = st => {
    const n = st.n, s = range(n).map(i => st['s' + i]), E = ADDED[st.matrix], w = E ? st.w : 0;
    return s.map((x, i) => s.map((y, j) => x * y * sgn(i, j) + (E ? w * E[i][j] : 0)));
  };

  /* ---------------------------------------------------------------- rounding errors
     A determinant (det B, det(QᵀGQ), ρ), a product of eigenvalues, a quotient or a compound's eigenvalue prints as 0
     only when it lies within its own rounding error of 0, a bound carried from the inputs in units of u = 2⁻⁵³:
       M: each entry s_i s_j (±1) + w E_ij is off by at most 4u of |s_i s_j| + |w E_ij| (the decimal weights and w, two
          products, one sum), so ‖δM‖_F ≤ 4u·‖M‖₊, ‖M‖₊ the Frobenius norm of those sizes (`mplusOf`);
       a product of matrices: off by γ_k = k·u/(1 − k·u) of the product of the absolute values (k the inner size);
       an eigen-solve (Jacobi) of a symmetric A known to dA: each eigenvalue off by its residual's norm plus dA (Weyl);
          the top r-space's projector off by √2 (residual + dA)/(gap − 2·that) (Davis–Kahan, Frobenius); a frame of
          it by Gram–Schmidt off by √2·√r·(the projector's error)/σ_min of the vectors it starts from (Sun's bound for
          QR); but a value that depends on the frame's span only (det B, det(QᵀGQ), the Plücker vector, untilted) is
          that of an exact frame of the exact span within twice the projector's error;
       a determinant of an r × r A known to dA (Frobenius), by elimination with partial pivoting: off by at most
          ‖adj A‖_F·D + Σ_{k ≥ 2} C(r, k)·D^k·a^(r − k), D = dA + elimination's backward error γ_{3r}·r²·2^(r−1)·‖A‖_F,
          a the largest column (Jacobi's formula to first order, Hadamard on the columns beyond);
       a product of squares ∏σᵢ² of singular values, each off by e: off by at most ∏(σᵢ + e)² − ∏σᵢ². The singular
          values of A (m × k) are the top k eigenvalues of the symmetric [[0, A], [Aᵀ, 0]] (±σ), each off by A's error
          plus the solve's: so det(QᵀGQ) = ∏σ(MQ)², λ₁ ⋯ λ_r = ∏ of the top r σ(M)², and C_r(G)'s spectrum σ(C_r(M))²
          keep a small value's digits, where the Gram matrix's own entries would lose half of them.
     Each bound is taken 1.1 times for the rounding of the bound itself. Over the sliders' ranges ‖M‖_F ≤ 41, and the other
     values' fixed floors (10⁻¹² of their scale: B's entries, the residual, minors, eigenvalues) stay under 10⁻⁹. */
  const U = 2 ** -53, gam = k => k * U / (1 - k * U);
  const binom = (r, k) => { let b = 1; for (let i = 0; i < k; i++) b = b * (r - i) / (i + 1); return b; };
  const within = (x, err) => Math.abs(x) <= err ? 0 : x;
  const mplusOf = st => {
    const n = st.n, s = range(n).map(i => st['s' + i]), E = ADDED[st.matrix], w = E ? st.w : 0;
    return Math.sqrt(range(n).reduce((acc, i) => acc + range(n).reduce((t, j) =>
      t + (Math.abs(s[i] * s[j] * sgn(i, j)) + (E ? Math.abs(w * E[i][j]) : 0)) ** 2, 0), 0));
  };
  const without = (A, a, b) => A.filter((_, i) => i !== a).map(row => row.filter((_, j) => j !== b));
  function detWithError(A, dA) {
    const r = A.length, value = det(A);
    const a = Math.max(...range(r).map(j => norm(A.map(row => row[j]))));
    const D = dA + gam(3 * r) * r * r * 2 ** (r - 1) * fro(A), big = a + D;
    const adj = r === 1 ? 1 : Math.sqrt(range(r).reduce((acc, i) => acc + range(r).reduce((t, j) => t + det(without(A, i, j)) ** 2, 0), 0));
    let err = (adj + (r > 1 ? r * r * D * big ** (r - 2) : 0)) * D;   // the cofactors' own error, to first order
    for (let k = 2; k <= r; k++) err += binom(r, k) * D ** k * big ** (r - k);
    return {value, err: 1.1 * (err + gam(r) * Math.abs(value))};
  }
  // eigenvalues and vectors (decreasing) of a symmetric A, with each eigenvalue's error (A known to dA) and the residual
  function eigenWithError(A, dA) {
    const n = A.length, {values, vectors} = jacobi(A);
    const order = range(n).sort((a, b) => values[b] - values[a]);
    const vals = order.map(i => values[i]), vecs = order.map(i => vectors.map(row => row[i]));
    const resOf = ks => Math.sqrt(ks.reduce((acc, k) => acc + apply(A, vecs[k]).reduce((t, x, i) => t + (x - vals[k] * vecs[k][i]) ** 2, 0), 0));
    const orth = Math.max(0, ...range(n).flatMap(k => range(n).map(l => Math.abs(dot(vecs[k], vecs[l]) - (k === l ? 1 : 0)))));
    const fA = fro(A), res = resOf(range(n));
    const eLam = 1.1 * (res + dA + 2 * n * orth * fA + gam(n) * n * fA);
    return {vals, vecs, eLam, orth, resOf, fA};
  }
  // the singular values of A (m × k, k ≤ m), decreasing, and their common error (A known to dA)
  function singularWithError(A, dA) {
    const m = A.length, k = A[0].length, size = m + k;
    const aug = range(size).map(i => range(size).map(j => i < m && j >= m ? A[i][j - m] : i >= m && j < m ? A[j][i - m] : 0));
    const {vals, eLam} = eigenWithError(aug, dA);
    return {sig: vals.slice(0, k).map(Math.abs).sort((a, b) => b - a), err: eLam};
  }
  // ∏ σᵢ² and its error, each σᵢ off by at most e; zeroAt: the error were the smallest σ 0 (below it a value prints 0)
  const squaresProduct = (sig, e) => {
    const p = sig.reduce((a, x) => a * x * x, 1);
    return {value: p, err: 1.1 * (sig.reduce((a, x) => a * (x + e) ** 2, 1) - p + gam(2 * sig.length + 1) * p),
            zeroAt: 1.1 * e * e * sig.slice(0, -1).reduce((a, x) => a * (x + e) ** 2, 1)};
  };

  /* The top r-space of a symmetric A (eigenvalues by Jacobi, decreasing), its projection P, the gap below it, and a
     reproducible orthonormal frame of it: Gram–Schmidt (twice) on P e₀, P e₁, … in order, a vector kept when what is
     left of it has length over 0.05. With a basis W (n × d, orthonormal columns), the space is the top r of A on the
     span of W (WᵀAW's top r carried back by W), so the frame lies in that span. The Python check makes the same
     choice. Also each value's error: the eigenvalues', the projector's, the frame's and the out direction's. */
  function topSpace(A, r, dA, W = null) {
    const n = A.length, Ar = W ? mul(transpose(W), mul(A, W)) : A, d = Ar.length;
    const {vals, vecs, eLam, orth, resOf, fA} = eigenWithError(Ar, dA);
    const back = v => W ? apply(W, v) : v;
    const tv = range(r).map(k => back(vecs[k]));
    const P = range(n).map(i => range(n).map(j => tv.reduce((acc, v) => acc + v[i] * v[j], 0)));
    const top = Math.max(Math.abs(vals[0]), 1e-300);
    const gap = r < d ? vals[r - 1] - vals[r] : null;
    const strict = gap === null || gap > TOL * top;
    // the projector's error: none from the space at r = d (all of it), else Davis–Kahan on the top r's residual; and
    // its vectors' distance from orthonormal. A gap that is not strict leaves the frame a pick, and its numbers are
    // those of the frame drawn.
    const dP = 1.1 * (r < d && strict && gap > 2 * eLam ? Math.SQRT2 * (resOf(range(r)) + dA) / (gap - 2 * eLam) : 0) +
               4 * r * orth + 8 * n * U;
    const cols = [], starts = [];
    for (let j = 0; j < n && cols.length < r; j++) {
      let x = P.map(row => row[j]);
      const y = x.slice();
      for (let pass = 0; pass < 2; pass++) for (const c of cols) { const k = dot(c, x); x = x.map((v, i) => v - k * c[i]); }
      if (norm(x) > PICK) { cols.push(x.map(v => v / norm(x))); starts.push(y); }
    }
    // the frame's error: QR's perturbation bound (Sun) on the vectors Gram–Schmidt started from, each off by dP
    const sMin = Math.sqrt(Math.max(0, Math.min(...jacobi(mul(starts, transpose(starts))).values)));
    const eQ = 1.1 * Math.SQRT2 * Math.sqrt(r) * dP / Math.max(sMin, 1e-300);
    // a direction out of the space: the first (1 − P) e_j left over 0.05, made a unit vector
    let out = null, eOut = 0;
    for (let j = 0; j < n && r < n && !W && !out; j++) {
      const x = range(n).map(i => (i === j ? 1 : 0) - P[i][j]);
      if (norm(x) > PICK) { out = x.map(v => v / norm(x)); eOut = 2 * dP / norm(x); }
    }
    return {vals: vals.map(v => clean(v, top)), raw: vals, P, top, gap, strict, cols, out, eLam, dP, eQ, eOut};
  }
  const minorsOf = (Q, sets) => sets.map(I => det(I.map(i => Q[i])));
  const asRows = cols => cols[0].map((_, i) => cols.map(c => c[i]));
  const tilt = (cols, k, phi) => {
    const c = Math.cos(phi * Math.PI / 180), s = Math.sin(phi * Math.PI / 180), last = cols.length - 1;
    return cols.map((col, j) => j === last ? col.map((x, i) => c * x + s * k[i]) : col.slice());
  };
  // B = QᵀMQ, the residual MQ − QB (its Frobenius norm), det B, (det B)² and det(QᵀGQ); `e` the sizes of the errors:
  // mplus (M's), eQ (the frame's, Frobenius). det B and det(QᵀGQ) = ∏σ(MQ)² print as 0 within their own error (above),
  // and (det B)² is the square of det B as printed beside it.
  function onFrame(M, G, cols, e) {
    const n = M.length, r = cols.length, Q = asRows(cols), Qt = transpose(Q), MQ = mul(M, Q), B = mul(Qt, MQ);
    const R = MQ.map((row, i) => row.map((x, j) => x - Q[i].reduce((acc, q, a) => acc + q * B[a][j], 0)));
    const scale = Math.max(1, fro(M)), mp = e.mplus, eQ = e.eQ;
    // MQ's error: M's (4u), the product's (γ_n, through ‖Q‖_F = √r), the frame's; B's: twice that, and the frame's square
    const dMQ = mp * (4 * U + gam(n + 1) * Math.sqrt(r) + eQ) * 1.01;
    const dB = 2 * dMQ + mp * (gam(n + 1) * r + eQ * eQ) * 1.01;
    const b0 = detWithError(B, dB), sv = singularWithError(MQ, dMQ), g0 = squaresProduct(sv.sig, sv.err);
    const detB = within(b0.value, b0.err);
    return {B: B.map(r => r.map(x => clean(x, scale))), residual: clean(fro(R), scale), detB, detB2: detB * detB,
            gramDet: within(g0.value, g0.err), errs: {detB: b0.err, gramDet: g0.err, 'gramDet@0': g0.zeroAt}};
  }

  /* Everything the scene computes in floating point (both panels draw from it).
     plane, bound: the top 2m frame Q of MᵀM (top) or Q = [e₀, …, e₂ₘ₋₁] (standard); a top frame is oriented so that its
       first nonzero minor is positive, then its last column is tilted by φ toward `out` (the first direction left
       out of the space); at n = 2m nothing is left out and φ does nothing.
     ends: g = s; K = P_g M P_g (projection g); Q the top 2m frame of KᵀK on g⊥ (the top 2m of WᵀKᵀKW carried back by
       W, a basis of g⊥: so Q ⟂ g whatever K's rank; at 2m = n − 1 it spans all of g⊥), or [e₀, …, e₂ₘ₋₁]; the line
       frame F = [g/‖g‖, Q], oriented by its first nonzero minor; φ tilts Q's last column toward g/‖g‖ (Q stays
       orthonormal, and S079's hypothesis then fails: FᵀF's entry (0, last) is sin φ).
     The test vectors: plane: q = cos α · Q₀ + sin α · Q_last, in the frame's span; bound: x = cos α · p + sin α · e on
     the C(n, 2m) subsets, with p the top frame's Plücker vector (the top eigenvector of C₂ₘ(MᵀM)) and e the last
     subset's unit vector made perpendicular to p. */
  function frames(st) {
    const n = st.n, s = range(n).map(i => st['s' + i]), M = matrixOf(st), G = mul(transpose(M), M);
    const out = {n, s, M, G, part: st.part, skew: isSkew(st)};
    if (st.part === 'update') return out;
    const ends = st.part === 'ends', r = 2 * st.m, mplus = mplusOf(st);
    const ns = dot(s, s), gh = s.map(x => x / Math.sqrt(ns));
    let space;
    if (ends) {
      const P = s.map((x, i) => s.map((y, j) => (i === j ? 1 : 0) - x * y / ns));
      const K = mul(mul(P, M), P);
      // a basis of g⊥: columns 1 to n − 1 of the reflection H = 1 − 2wwᵀ/wᵀw, w = g/‖g‖ + e₀, which takes g/‖g‖ to −e₀
      const w = gh.map((x, i) => x + (i === 0 ? 1 : 0)), ww = dot(w, w);
      const W = range(n).map(i => range(n - 1).map(j => (i === j + 1 ? 1 : 0) - 2 * w[i] * w[j + 1] / ww));
      Object.assign(out, {P, K, W});
      // KᵀK known to (16n + 64)u·‖M‖₊² (P's, K's two products, KᵀK's)
      space = topSpace(mul(transpose(K), K), r, (16 * n + 64) * U * mplus * mplus, W);
    } else space = topSpace(G, r, (n + 9) * U * mplus * mplus);
    const tiltTo = ends ? gh : space.out;
    const usePhi = st.frame === 'top' && tiltTo !== null;
    const withLine = C => ends ? [gh, ...C] : C;
    const sets = combos(n, ends ? r + 1 : r);
    let top = space.cols.map(c => c.slice());
    const firstNonzero = xs => xs.find(x => Math.abs(x) > TOL);
    if ((firstNonzero(minorsOf(asRows(withLine(top)), sets)) ?? 1) < 0) top[r - 1] = top[r - 1].map(x => -x);
    const base = st.frame === 'standard' ? range(r).map(j => e(n, j)) : top;
    const cols = usePhi ? tilt(base, tiltTo, st.phi) : base;
    const shown = withLine(cols), Q = asRows(cols), Fm = asRows(shown);
    const minors = minorsOf(Fm, sets).map(x => clean(x));
    Object.assign(out, {r, space, vals: space.vals, gap: space.gap, strict: space.strict, cols, Q, shownCols: shown,
                        shown: Fm, sets, minors, sumSq: minors.reduce((a, x) => a + x * x, 0), usePhi, tiltTo, gh,
                        topCols: top});
    if (ends) {
      const FtF = mul(transpose(Fm), Fm).map((row, i) => row.map((x, j) => clean(x - 0)));
      out.FtF = FtF;
      out.offOrtho = clean(fro(FtF.map((row, i) => row.map((x, j) => x - (i === j ? 1 : 0)))));
      out.perp = Math.max(...cols.map(col => Math.abs(dot(s, col))));
      out.perp = clean(out.perp, Math.max(...s));
      out.detF = Fm.length === Fm[0].length ? det(Fm) : null;
      // FᵀF's entry (0, last) over the tilt, from the frame drawn (sin φ, as the top frame lies in g⊥)
      out.curve = usePhi ? range(91).map(t => [t, dot(gh, tilt(base, gh, t)[r - 1])]) : [];
      return out;
    }
    // the frame's error at a tilt t: none for e₀, …; untilted, its span's (det B and det(QᵀGQ) depend on the span
    // only); tilted, the top frame's columns' and the tilt direction's in proportion
    const eQAt = (frame, t) => frame === 'standard' ? 0 : !usePhi || t === 0 ? 2 * space.dP + 4 * U
      : space.eQ + Math.sin(t * Math.PI / 180) * space.eOut + 4 * U;
    Object.assign(out, onFrame(M, G, cols, {mplus, eQ: eQAt(st.frame, st.phi)}));
    if (st.part === 'plane') {
      // the three curves over the tilt (the top frame tilted toward `out`), and the test vector q
      out.curves = usePhi ? range(91).map(t => {
        const f = onFrame(M, G, tilt(top, tiltTo, t), {mplus, eQ: eQAt('top', t)});
        return [t, f.residual, f.detB2, f.gramDet];
      }) : [];
      const al = st.alpha * Math.PI / 180, q = cols[0].map((x, i) => Math.cos(al) * x + Math.sin(al) * cols[r - 1][i]);
      const Mq = apply(M, q), inPlane = cols.reduce((acc, c) => { const k = dot(c, Mq); return acc.map((v, i) => v + k * c[i]); }, q.map(() => 0));
      const away = Mq.map((v, i) => v - inPlane[i]);
      Object.assign(out, {q, Mq, inPlane, away: clean(norm(away), Math.max(1, fro(M))), sigma1: Math.sqrt(Math.max(0, space.vals[0])),
                          kernel: n === 3 ? space.out : null});
    } else {
      /* S106 through C_r(MᵀM) = C_r(M)ᵀ C_r(M) (Cauchy–Binet), so small values keep their digits: X = C_r(M), the
         minors of M (each with its error); C_r(G)'s spectrum is the squares of X's singular values (the eigenvalues ±σ
         of the symmetric [[0, X], [Xᵀ, 0]]), and the quotient xᵀC_r(G)x / xᵀx is ‖Xx‖² / ‖x‖². */
      const size = sets.length, dM = 4 * U * mplus * 1.01;
      const Xe = sets.map(I => sets.map(J => detWithError(I.map(i => J.map(j => M[i][j])), dM)));
      const X = Xe.map(row => row.map(d => d.value)), dX = Math.sqrt(Xe.flat().reduce((a, d) => a + d.err ** 2, 0)), fX = fro(X);
      const sv = singularWithError(X, dX), es = sv.err;
      const cspec = sv.sig.map(x => within(x * x, 1.1 * ((2 * x + es) * es + gam(2) * x * x)));
      const ctop = Math.max(1e-300, cspec[0]);
      const p = minorsOf(asRows(top), sets);
      const len = norm(p), ph = p.map(x => x / len);
      let ev = null, evLen = 1;
      for (const idx of [sets.length - 1, 0]) {
        if (sets.length < 2 || ev) break;
        const x = e(sets.length, idx), k = dot(x, ph), y = x.map((v, i) => v - k * ph[i]);
        if (norm(y) > PICK) { ev = y.map(v => v / norm(y)); evLen = norm(y); }
      }
      // x's error: p's (the span's Plücker vector: C_r(P) = ppᵀ moves by at most r times P, so p by √2·r·dP; and
      // elimination's), then e's through p
      const dp = 1.1 * (Math.SQRT2 * r * space.dP + Math.sqrt(size) * gam(3 * r) * r * r * 2 ** (r - 1)) / len;
      const ex = dp + 2.2 * dp / evLen + 4 * U;
      const quotientOf = a => {
        const t = a * Math.PI / 180, x = ev ? ph.map((v, i) => Math.cos(t) * v + Math.sin(t) * ev[i]) : ph;
        const y = apply(X, x), xx = dot(x, x), q = dot(y, y) / xx;
        const dy = dX * Math.sqrt(xx) + fX * ex + gam(size) * fX * Math.sqrt(xx);
        return {q, err: 1.1 * ((2 * norm(y) * dy + dy * dy) / xx + gam(size + 3) * q), zeroAt: 1.1 * dy * dy / xx};
      };
      const at = quotientOf(st.alpha);
      // λ₁ ⋯ λ_r as the product of the top r of σ(M)² (λ(MᵀM) = σ(M)²), each σ off by its error
      const sm = singularWithError(M, 4 * U * mplus * 1.01), tp = squaresProduct(sm.sig.slice(0, r), sm.err);
      Object.assign(out, {cspec, ctop, p: ph, ev, quotient: within(at.q, at.err),
                          qcurve: ev ? range(181).map(a => [a, quotientOf(a).q]) : [], topProduct: within(tp.value, tp.err),
                          errs: {...out.errs, quotient: at.err, 'quotient@0': at.zeroAt, topProduct: tp.err, 'topProduct@0': tp.zeroAt,
                                 cspec: es, 'cspec@0': 1.1 * es * es}});
      if (isSkew(st) && st.frame === 'top') out.rho = onFrame(M, G, top, {mplus, eQ: eQAt('top', 0)}).detB;
    }
    return out;
  }

  // ---------------------------------------------------------------- exact algebra in a field F (numbers.js)
  const sumF = (F, xs) => xs.reduce((a, b) => a.add(b), F.int(0));
  const mulF = (F, A, B) => A.map(row => B[0].map((_, j) => sumF(F, row.map((v, k) => v.mul(B[k][j])))));
  const transposeF = A => A[0].map((_, j) => A.map(row => row[j]));
  const subF = (A, I, J) => I.map(i => J.map(j => A[i][j]));
  const drop = (xs, a) => xs.filter((_, b) => b !== a);
  // Layer1.cofactor: Σ_{a,b} (−1)^{a+b} v_a u_b det B_{âb̂} (row a and column b deleted), each term kept
  function cofactorTerms(F, B, v, u) {
    const k1 = B.length, idx = range(k1);
    return idx.map(a => idx.map(b => F.det(drop(idx, a).map(i => drop(idx, b).map(j => B[i][j])))
      .mul(v[a]).mul(u[b]).mul(F.int((a + b) % 2 ? -1 : 1))));
  }
  function exactMatrixOf(st, F) {
    const n = st.n, s = range(n).map(i => F.of(st['s' + i])), E = ADDED[st.matrix], w = E ? F.of(st.w) : null;
    return {s, M: range(n).map(i => range(n).map(j => {
      const base = i === j ? F.int(0) : s[i].mul(s[j]).mul(F.int(sgn(i, j)));
      return E && E[i][j] ? base.add(w.mul(F.int(E[i][j]))) : base;
    }))};
  }

  // ---------------------------------------------------------------- the scene
  const PARTS = [['plane', 'plane · S145, S104, S105, S138, S095'], ['bound', 'bound · S106'],
                 ['update', 'rank one · S116, S117'], ['ends', 'ends · S099, S100, S079']];
  const s104 = {
    initial: {n: 3, part: 'plane', matrix: 'signed', frame: 'top', m: 1, k: 1, rows: '', cols: '',
              s0: 1, s1: 1, s2: 1, s3: 1, s4: 1, w: 0, phi: 0, alpha: 0, c: 1},
    sliders: [
      {key: 'n', label: 'n · size', name: 'n', min: 3, max: 5, step: 1},
      {key: 'm', label: 'm · frame of 2m columns', name: 'm', min: 1, max: maxM, step: 1},
      {key: 'k', label: 'k · minors of size k + 1', name: 'k', min: 0, max: maxK, step: 1}
    ],
    boxes: [
      {key: 'part', label: 'Part · lemmas', error: 'No such part.'},
      {key: 'matrix', label: 'Matrix · M', error: 'No such matrix.'},
      {key: 'frame', label: 'Frame · Q', error: 'No such frame.'},
      {key: 'rows', label: 'Rows I', error: 'No such row set.'},
      {key: 'cols', label: 'Columns J', error: 'No such column set.'}
    ],
    choices(key, st) {
      if (key === 'part') return PARTS;
      if (key === 'matrix') return [['signed', 'M = SÂS'], ['skew', 'SÂS + w·F, skew'], ['any', 'SÂS + w·N, not skew']];
      if (key === 'frame') return [['top', st.part === 'ends' ? 'top 2m of KᵀK on g⊥' : 'top 2m of MᵀM'], ['standard', 'e₀, …, e₂ₘ₋₁']];
      if (key === 'cols' && st.part !== 'update') return [['', 'not used']];
      const sets = combos(st.n, barRank(st)).map(I => [subsetText(I), setLabel(I)]);
      return st.part === 'update' ? sets : [['', 'none'], ...sets];
    },
    // in `update` the empty value stands for the first subset {0, …, k}
    accepts(key, value, st) {
      if (typeof value !== 'string') return false;
      if ((key === 'rows' || key === 'cols') && st.part === 'update' && value === '') return true;
      return this.choices(key, st).some(([v]) => v === value);
    },
    boxValue: (key, st) => (key === 'rows' || key === 'cols') && st.part === 'update' ? shownSet(st, key) : st[key],
    adjust(next, changes, strict) {
      if (!strict || !Object.hasOwn(changes, 'm')) next.m = Math.min(next.m, maxM(next));
      if (!strict || !Object.hasOwn(changes, 'k')) next.k = Math.min(next.k, maxK(next));
    },
    // the exact panel uses the weights in use, w when a matrix is added, and c in `update`
    uses: (key, st) => /^s\d$/.test(key) ? Number(key.slice(1)) < st.n : key === 'w' ? st.matrix !== 'signed'
      : key === 'c' ? st.part === 'update' : !['phi', 'alpha'].includes(key),
    used: (key, st) => key === 'm' ? st.part !== 'update' : key === 'k' ? st.part === 'update' : true,
    labelKeys: ['part', 'matrix', 'frame', 'rowSets', 'selected.rows', 'rowSet', 'colSet', 'kind', 'sets'],
    calculate(st, F) {
      const n = st.n, {s, M} = exactMatrixOf(st, F), skew = isSkew(st);
      const out = {n, part: st.part, matrix: st.matrix, frame: st.frame, m: st.m, skew};
      const kind = st.matrix === 'signed' ? 'SÂS' : st.matrix === 'skew' ? 'SÂS + w·F' : 'SÂS + w·N';
      out.kind = kind;
      if (st.part === 'update') return Object.assign(out, update(st, F, s, M));
      const fr = frames(st);
      out.M = M.map(r => r.map(F.str));
      const dec = x => N.decimal(x);
      if (st.part !== 'ends') {
        const dM = F.det(M);
        out.detM = F.str(dM);
        if (n === 4 && skew) out.pf = F.str(M[0][1].mul(M[2][3]).sub(M[0][2].mul(M[1][3])).add(M[0][3].mul(M[1][2])));
      }
      out.r = fr.r;
      // the gap below the top 2m: of MᵀM (plane, bound), of KᵀK on g⊥ for the ends' top frame (none at 2m = n − 1)
      if (st.part !== 'ends' || st.frame === 'top') {
        out.strict = fr.strict;
        out.gap = fr.gap === null ? null : dec(clean(fr.gap, fr.space.top));
      }
      out.rowSets = fr.sets.map(I => I.join(''));
      out.minors = fr.minors.map(dec);
      out.sumSq = dec(fr.sumSq);
      const chosen = st.rows ? fr.sets.findIndex(I => I.join(',') === st.rows) : -1;
      out.selected = chosen < 0 ? null : {rows: st.rows, value: out.minors[chosen]};
      if (st.part === 'plane') {
        Object.assign(out, {B: fr.B.map(r => r.map(dec)), residual: dec(fr.residual), detB: dec(fr.detB), detB2: dec(fr.detB2),
                            gramDet: dec(fr.gramDet)});
        out.invariant = fr.residual <= 1e-9 * Math.max(1, fro(fr.M));
        out.equal = Math.abs(fr.detB2 - fr.gramDet) <= 1e-9 * Math.max(1, Math.abs(fr.gramDet));
        // printed in the plot: how far Mq leaves the plane, for the test vector q
        out.away = dec(fr.away);
      }
      if (st.part === 'bound') out.gramDet = dec(fr.gramDet);
      if (st.part === 'bound') {
        const G = mulF(F, transposeF(M), M);
        out.G = G.map(r => r.map(F.str));
        out.lambda = fr.vals.map(dec);
        out.topProduct = dec(fr.topProduct);
        out.compoundTop = dec(fr.cspec[0]);
        out.compoundSize = fr.sets.length;
        out.quotient = dec(fr.quotient);
        out.holds = fr.quotient <= fr.gramDet + 1e-9 * fr.ctop;
        if (fr.rho !== undefined) out.rho = dec(fr.rho);
        if (chosen >= 0) {
          const I = fr.sets[chosen];
          out.selected.diagonal = F.str(F.det(subF(G, I, I)));
        }
      }
      if (st.part === 'ends') {
        const norm2 = sumF(F, s.map(x => x.mul(x)));
        out.normSq = F.str(norm2);
        out.F = fr.shown.map(r => r.map(x => dec(clean(x))));
        out.FtF = fr.FtF.map(r => r.map(x => dec(clean(x))));
        out.orthonormal = fr.offOrtho <= 1e-9;
        out.perp = dec(fr.perp);
        out.square = fr.detF !== null;
        if (fr.detF !== null) out.detF = dec(clean(fr.detF));
      }
      return out;
    },
    // a bar selects its rows I; in `update` a cell selects the entry (I, J), a row label I, a column label J
    click(st, select) {
      const [kind, value] = select.split(':');
      const valid = (key, v) => this.accepts(key, v, st);
      if (kind === 'rows' && st.part !== 'update' && valid('rows', value)) return {set: {rows: value}, light: select};
      if (st.part === 'update') {
        if (kind === 'entry') {
          const [I, J] = value.split('|');
          if (valid('rows', I) && valid('cols', J)) return {set: {rows: I, cols: J}, light: select};
        }
        if (kind === 'I' && valid('rows', value)) return {set: {rows: value}, light: select};
        if (kind === 'J' && valid('cols', value)) return {set: {cols: value}, light: select};
      }
      return {refused: 'Refused: nothing to select'};
    },
    hint(st, select) {
      const [kind, value] = select.split(':');
      const lab = v => setLabel(v.split(','));
      if (kind === 'rows') return value === st.rows ? 'Rows I = ' + lab(value) + ' are selected' : 'Click: select rows I = ' + lab(value);
      if (kind === 'entry') {
        const [I, J] = value.split('|');
        return I === shownSet(st, 'rows') && J === shownSet(st, 'cols') ? `The entry I = ${lab(I)}, J = ${lab(J)} is shown`
                                                                       : `Click: show the entry I = ${lab(I)}, J = ${lab(J)}`;
      }
      if (kind === 'I') return value === shownSet(st, 'rows') ? 'I = ' + lab(value) + ' is selected' : 'Click: rows I = ' + lab(value);
      return value === shownSet(st, 'cols') ? 'J = ' + lab(value) + ' is selected' : 'Click: columns J = ' + lab(value);
    },
    note: st => st.part === 'update' ? 'Click a cell for its entry, or a label for I or J' : 'Click a bar for its rows I'
  };

  // the `update` part, exactly: the compound C_{k+1}(M), the contracted compound T = contracted_k(M, g) with g = s, and
  // C_{k+1}(M + c·ggᵀ); the entry (I, J): B = M_IJ, v = g_I, u = g_J, the cofactor terms and the two sides
  function update(st, F, s, M) {
    const n = st.n, k1 = st.k + 1, sets = combos(n, k1), c = F.of(st.c);
    const lifted = M.map((row, i) => row.map((x, j) => x.add(c.mul(s[i]).mul(s[j]))));
    const C = sets.map(I => sets.map(J => F.det(subF(M, I, J))));
    const T = sets.map(I => sets.map(J => sumF(F, cofactorTerms(F, subF(M, I, J), I.map(i => s[i]), J.map(j => s[j])).flat())));
    const L = sets.map(I => sets.map(J => F.det(subF(lifted, I, J))));
    const I = shownSet(st, 'rows').split(',').map(Number), J = shownSet(st, 'cols').split(',').map(Number);
    const a = sets.findIndex(X => X.join(',') === I.join(',')), b = sets.findIndex(X => X.join(',') === J.join(','));
    const B = subF(M, I, J), v = I.map(i => s[i]), u = J.map(j => s[j]);
    const terms = cofactorTerms(F, B, v, u), cof = sumF(F, terms.flat()), dB = F.det(B);
    const updated = F.det(B.map((row, x) => row.map((y, z) => y.add(c.mul(v[x]).mul(u[z])))));
    const str = A => A.map(r => r.map(F.str));
    return {k: st.k, size: k1, rowSet: I.join(''), colSet: J.join(''), c: F.str(c), sets: sets.map(X => X.join('')),
            B: str(B), v: v.map(F.str), u: u.map(F.str), terms: str(terms), cofactor: F.str(cof), detB: F.str(dB),
            updated: F.str(updated), compound: F.str(C[a][b]), contracted: F.str(T[a][b]), lifted: F.str(L[a][b]),
            // S116 and S117 at this entry, exactly (decimal mode: to rounding)
            s116: F.isZero(updated.sub(dB.add(c.mul(cof)))), s117: F.isZero(L[a][b].sub(C[a][b].add(c.mul(T[a][b]))))};
  }
  // the three compounds as numbers, for the drawings' colours (not printed, so not among the panel's numbers)
  function grids(st) {
    const F = core.fieldFor(s104, st), {s, M} = exactMatrixOf(st, F), sets = combos(st.n, st.k + 1), c = F.of(st.c);
    const lifted = M.map((row, i) => row.map((x, j) => x.add(c.mul(s[i]).mul(s[j]))));
    const each = f => sets.map(I => sets.map(J => F.num(f(I, J))));
    return {C: each((I, J) => F.det(subF(M, I, J))),
            T: each((I, J) => sumF(F, cofactorTerms(F, subF(M, I, J), I.map(i => s[i]), J.map(j => s[j])).flat())),
            L: each((I, J) => F.det(subF(lifted, I, J)))};
  }

  // ---------------------------------------------------------------- the exact drawing
  const pick = (select, tab) => ` data-select="${select}" role="button" aria-describedby="${NOTE}"` + (tab ? ' tabindex="0"' : '');
  // A matrix of exact entries across the drawing: a cell's number inline when it fits (squeezed by at most a sixth),
  // else as a stacked fraction (two lines and a rule), so no entry is drawn too small to read (s10-S076's).
  const CHAR = 0.61 * 10.5, SMALL = 0.61 * 9.5;
  function exactMatrix(name, title, values, y0, opts = {}) {
    const n = values.length, cols = values[0].length, x0 = opts.x ?? 12, width = opts.width ?? 336;
    const dx = Math.min(opts.max ?? 64, width / (cols + 1)), room = dx - 4;
    const stacked = v => /\//.test(v) && v.length * CHAR > room * 1.2;
    const any = values.some(row => row.some(stacked)), dy = any ? 25 : (opts.dy ?? 20);
    const rowLabels = opts.rows || range(n).map(String), colLabels = opts.cols || range(cols).map(String);
    let svg = txt(`e11-${name}-heading`, x0, y0, title, 'heading');
    colLabels.forEach((t, j) => { svg += txt(`e11-${name}-col-${j}`, x0 + (j + 1.5) * dx, y0 + 18, t, 'axis', 'middle'); });
    values.forEach((row, i) => {
      const cy = y0 + 31 + (i + 0.5) * dy;
      svg += txt(`e11-${name}-row-${i}`, x0 + dx * 0.48, cy, rowLabels[i], 'axis', 'middle');
      row.forEach((v, j) => {
        const cx = x0 + (j + 1.5) * dx, lid = `e11-${name}-cell-${i}-${j}`;
        const shade = opts.shade ? opts.shade(i, j) : (i === j ? '' : i < j ? 'related' : 'alternate');
        const link = opts.link ? opts.link(i, j) : '';
        svg += rect(cx - dx / 2 + 1, cy - dy / 2 + 1, dx - 2, dy - 2, lid, 'cell ' + shade,
                    `data-geometry="${opts.shape || name}-${i}-${j}"` + (link ? ` data-link="${link}"` : ''));
        if (stacked(v)) {
          const [a, b] = v.split('/'), w = Math.max(a.length, b.length) * SMALL;
          const squeeze = t => t.length * SMALL > room ? ` textLength="${room}" lengthAdjust="spacingAndGlyphs"` : '';
          svg += txt(lid, cx, cy - 6, a, 'number small-number frac-top', 'middle', false, squeeze(a)) +
                 `<line x1="${(cx - Math.min(w, room) / 2).toFixed(1)}" x2="${(cx + Math.min(w, room) / 2).toFixed(1)}" ` +
                 `y1="${cy}" y2="${cy}" class="frac-rule" aria-hidden="true"/>` +
                 txt(lid + '-den', cx, cy + 6.5, b, 'number small-number', 'middle', false, squeeze(b));
        } else svg += cell(lid, cx, cy, v, room, 'compact');
      });
    });
    return {svg: region(name, svg), bottom: y0 + 31 + n * dy, dx, dy};
  }

  // the frame's minors as bars, each selecting its rows; Σ (det Q_I)² beside the heading
  function bars(o, st, y, what) {
    let svg = txt('e11-bars-heading', 12, y, 'Minors of ' + what + ' on rows I', 'heading');
    svg += region('sum-squares', txt('e11-sum', 348, y, 'Σ (det ' + (o.part === 'ends' ? 'F' : 'Q') + '_I)² = ' + o.sumSq,
                                     'number decimal', 'end', false, ' data-geometry="sum-squares" data-link="frame"'));
    y += 13;
    const count = o.minors.length, bw = 336 / count, zero = y + 28, most = Math.max(1e-12, ...o.minors.map(v => Math.abs(N.parse(v))));
    const crowded = o.rowSets[0].length * 5.5 > bw - 4;
    svg += `<line x1="12" x2="348" y1="${zero}" y2="${zero}" class="axis-line" aria-hidden="true"/>`;
    o.minors.forEach((v, i) => {
      const cx = 12 + bw * (i + 0.5), key = o.rowSets[i], rows = key.split('').map(Number), lab = `e11-bar-label-${i}`;
      const value = N.parse(v), hgt = Math.max(1.5, 22 * Math.abs(value) / most), sel = 'rows:' + rows.join(',');
      const picked = st.rows === rows.join(',');
      svg += rect(cx - bw / 2 + 1, y - 2, bw - 2, crowded ? 79 : 70, lab, 'bar-hit' + (picked ? ' picked' : ''),
                  pick(sel, true).trim() + ` data-part="minor-${key}"`);
      svg += `<rect x="${(cx - Math.min(12, bw * 0.32)).toFixed(2)}" y="${(value >= 0 ? zero - hgt : zero).toFixed(2)}" ` +
             `width="${(2 * Math.min(12, bw * 0.32)).toFixed(2)}" height="${hgt.toFixed(2)}" aria-labelledby="${lab}" ` +
             `class="${value > 0 ? 'pbar' : value < 0 ? 'nbar' : 'pbar ghost'}" data-bar="minor-${key}" ` +
             `data-link="${rows.map(r => 'row-' + r).join(' ')}" data-number="${v}"/>`;
      svg += txt(lab, cx, y + 60 + (crowded && i % 2 ? 9 : 0), key, 'tiny bar-key', 'middle');
      if (count <= 6) svg += cell(`e11-bar-value-${i}`, cx, value >= 0 ? zero + 10 : zero - 10, v, bw - 6, 'compact');
    });
    const selected = o.selected ? `I = ${setLabel(o.selected.rows.split(','))}: ${minus(o.selected.value)}` : 'No rows selected';
    return {svg: svg + region('selected-minor', txt('e11-selected', 348, y + (crowded ? 87 : 78), selected, o.selected ? 'number decimal' : 'axis', 'end')),
            bottom: y + (crowded ? 87 : 78)};
  }
  const noteLine = (st, y) => txt(NOTE, 12, y, s104.note(st), 'axis select-note', 'start', false,
                                   ` data-default="${escape(s104.note(st))}" aria-live="polite"`);

  // a small matrix of decimals (B, F, FᵀF), named for lights
  function decimalMatrix(name, title, values, x0, y0, dx, dy = 17, link = null) {
    let svg = txt(`e11-${name}-heading`, x0, y0, title, 'heading');
    values.forEach((row, i) => row.forEach((v, j) => {
      const cx = x0 + 6 + (j + 0.5) * dx, cy = y0 + 14 + (i + 0.5) * dy, lid = `e11-${name}-cell-${i}-${j}`;
      const linked = link ? link(i, j) : '';
      svg += rect(cx - dx / 2 + 1, cy - dy / 2 + 1, dx - 2, dy - 2, lid, 'cell' + (i === j ? '' : ' related'),
                  `data-geometry="${name}-${i}-${j}"` + (linked ? ` data-link="${linked}"` : ''));
      svg += cell(lid, cx, cy, v, dx - 4, 'small');
    }));
    return {svg: region(name, svg), bottom: y0 + 14 + values.length * dy};
  }
  const statement = (id, x, y, text, cls = 'axis', link = '') =>
    region(id, txt('e11-' + id, x, y, text, cls, 'start', false, ` data-geometry="${id}"` + (link ? ` data-link="${link}"` : '')));

  const MATRIX_TITLE = {signed: 'M = SÂS, S = diag(s)', skew: 'M = SÂS + w·F, F skew', any: 'M = SÂS + w·N, N not skew'};
  function drawPlane(o, st) {
    const n = o.n, r = o.r;
    const mat = exactMatrix('M', MATRIX_TITLE[st.matrix] + (st.matrix !== 'signed' ? ', w = ' + N.show({step: 0.5, fine: 0.01, min: 0, max: 2}, st.w, st) : ''), o.M, 17, {max: 56});
    let svg = mat.svg, y = mat.bottom + 15;
    // S138 on M itself
    const detText = !o.skew ? `det M = ${minus(o.detM)}: M is not skew, S138 does not apply`
      : `det M = ${minus(o.detM)} ≥ 0 (S138, any real skew M)` + (n % 2 ? ': 0 at odd size' : '');
    svg += statement('det-M', 12, y, detText, 'axis' + (o.skew ? '' : ' warn'));
    // the Pfaffian is the paper's form at size 4 (S138 itself has none)
    if (n === 4 && o.skew) { y += 13; svg += txt('e11-pf', 24, y, `= (M₀₁M₂₃ − M₀₂M₁₃ + M₀₃M₁₂)² = (${minus(o.pf)})², a Pfaffian’s square`, 'tiny'); }
    y += 22;
    // B = QᵀMQ on the left, the statements on the right
    // B's cells hold a small entry's m×10ᵉ unsqueezed past 0.85 (44 wide); at r = 4 B ends at 194
    const dx = Math.min(44, 176 / r), b = decimalMatrix('B', 'B = QᵀMQ', o.B, 12, y, dx, 17, (i, j) => i === j ? '' : 'B-' + j + '-' + i);
    svg += b.svg;
    const X = 200, lines = [];
    // Q drawn is a strict top frame: the top frame untilted, or at r = n the identity (either frame; S100)
    const top = o.strict && (r === n || (st.frame === 'top' && st.phi === 0));
    lines.push(['skew-B', o.skew ? 'Bᵀ = −B: skew (S145)' : 'Bᵀ ≠ −B: M not skew', o.skew ? 'axis' : 'axis warn']);
    lines.push(['residual', `|MQ − QB| = ${o.residual}`, 'number decimal', 'residual-curve']);
    // S104 is named only where it applies (M skew, Q a strict top frame); at r = n every M leaves ℝⁿ invariant
    lines.push(['invariant', o.invariant ? (r === n ? 'invariant: Q spans ℝⁿ' : o.skew && top ? 'invariant plane (S104)' : 'invariant plane')
                  : st.frame === 'standard' ? 'not invariant: not a top frame' : !o.skew ? 'not invariant: M not skew'
                  : st.phi > 0 ? 'not invariant: tilted' : 'not invariant: gap 0', o.invariant ? 'axis' : 'axis warn']);
    lines.push(['det-B', `det B = ${minus(o.detB)}` + (o.skew ? ' ≥ 0 (S138)' : ''), 'number decimal', 'det-curve']);
    lines.push(['det-B2', `(det B)² = ${o.detB2}`, 'number decimal', 'det-curve']);
    lines.push(['gram-det', `det(QᵀGQ) = ${o.gramDet}`, 'number decimal', 'gram-curve']);
    lines.push(['s105', o.equal ? (o.invariant ? 'equal: S105' : 'equal, not invariant') : 'differ: no MQ = QB', o.equal ? 'axis' : 'axis warn']);
    // det B's line: the value in the panel's figures, its bound in plain type (a tspan), so a small value's m×10ᵉ fits
    lines.forEach(([id, text, cls, link], i) => {
      const s = statement(id, X, y + 4 + 15 * i, text, 'tiny ' + cls, link || '');
      svg += id === 'det-B' && o.skew ? s.replace(' ≥ 0 (S138)</text>', '<tspan class="plain"> ≥ 0 (S138)</tspan></text>') : s;
    });
    y = Math.max(b.bottom, y + 4 + 15 * lines.length) + 6;
    // the strict gap, or the endpoint r = n
    const gapText = r === n ? 'r = n: Q = 1 here, square: det Q = ±1 (S099); 1 is a strict top frame (S100)'
      : !o.strict ? `gap λ${sub(r)} − λ${sub(r + 1)} = ${o.gap}: no strict top frame here`
      : `gap λ${sub(r)} − λ${sub(r + 1)} of MᵀM = ${o.gap}: a strict top frame` + (top ? '' : ' exists');
    svg += statement('gap-line', 12, y, gapText, 'tiny' + (o.strict ? '' : ' warn'));
    y += 18;
    const bb = bars(o, st, y, 'Q');
    svg += bb.svg + noteLine(st, bb.bottom + 15);
    return svg;
  }

  function drawBound(o, st) {
    const n = o.n, r = o.r;
    const mat = exactMatrix('gram', 'G = MᵀM, ' + (st.matrix === 'signed' ? 'M = SÂS' : MATRIX_TITLE[st.matrix].replace(/,.*/, '')), o.G, 17, {max: 56});
    let svg = mat.svg, y = mat.bottom + 15;
    // the Gram eigenvalues as chips, the frame taking the top 2m
    svg += txt('e11-lambda-heading', 12, y, 'Eigenvalues of G (computed); the frame takes the top r = ' + r, 'axis');
    y += 7;
    const cw = (336 - 6 * (n - 1)) / n;
    o.lambda.forEach((v, i) => {
      const x = 12 + i * (cw + 6), lab = `e11-lambda-${i}`;
      svg += rect(x, y, cw, 20, lab, 'cell lambda-chip' + (i < r ? ' chosen' : ''), `data-geometry="lambda-${i + 1}"`);
      svg += txt(lab, x + 5, y + 10, 'λ' + sub(i + 1), 'axis');
      svg += cell(lab + '-value', x + cw - 4 - Math.min(cw - 24, v.length * CHAR) / 2, y + 10, v, cw - 24, 'compact');
    });
    y += 36;
    // Q drawn is a strict top frame: the top frame untilted, or at r = n the identity (either frame; S100)
    const top = o.strict && (2 * st.m === n || (st.frame === 'top' && st.phi === 0));
    // each line a value (decimals in italics) and, in plain type after it, what it is; no line wider than the drawing
    const pair = (id, y, value, text, cls, link) => {
      const w = value.length * 5.9;
      return region(id, txt('e11-' + id, 12, y, value, 'tiny number decimal' + (cls ? ' ' + cls : ''), 'start', false,
                            ` data-geometry="${id}"` + (link ? ` data-link="${link}"` : '')) +
                        txt('e11-' + id + '-text', 18 + w, y, text, 'tiny' + (cls ? ' ' + cls : '')));
    };
    svg += pair('top-product', y, `λ₁ ⋯ λ${sub(r)} = ${o.topProduct}`, `= C${sub(r)}(G)’s top eigenvalue, ${o.compoundTop}`, '', 'top-line');
    y += 15;
    svg += pair('gram-det', y, `det(QᵀGQ) = ${o.gramDet}`, top ? 'Q is a strict top frame of G' : st.frame === 'standard' ? 'Q = e₀, …: not a top frame'
                : !o.strict ? 'no strict gap: no top frame' : 'Q tilted: not a top frame', top ? '' : 'warn', 'level');
    y += 15;
    // S106 bounds the quotient for a strict top frame only; another frame's det(QᵀGQ) may or may not bound it here
    svg += pair('quotient', y, `xᵀC${sub(r)}(G)x / xᵀx = ${o.quotient}`, !o.holds ? '> det(QᵀGQ)' : top ? '≤ det(QᵀGQ) (S106)' : '≤ det(QᵀGQ) here, not by S106',
                o.holds && top ? '' : 'warn', 'quotient-dot');
    y += 15;
    if (o.rho !== undefined) {
      // ρ is det B at the top frame (untilted), whichever Q is drawn; the plot's note says where the paper reads it
      svg += pair('rho', y, `ρ = ${o.rho}`, '= ∏σₐ², det B at the top frame', '');
      y += 13;
      // ρ² = det(QᵀGQ) at a strict top frame: invariant by S104, then S105; not at a tilted frame or without a strict gap
      svg += txt('e11-rho-2', 12, y, top ? 'ρ² = det(QᵀGQ) here (S104, then S105)' : 'ρ² is det(QᵀGQ) only at a strict top frame', 'tiny');
      y += 15;
    }
    const diag = o.selected ? `C${sub(r)}(G) on I × I: det G_II = ${minus(o.selected.diagonal)}` : `C${sub(r)}(G) is ${o.compoundSize} × ${o.compoundSize}, entries det G_IJ`;
    svg += statement('compound-entry', 12, y, diag, 'tiny');
    y += 18;
    const bb = bars(o, st, y, 'Q');
    svg += bb.svg + noteLine(st, bb.bottom + 15);
    return svg;
  }

  // C_{k+1}(M) on the subsets: a grid of signs and sizes, each cell selecting its entry, each label I or J
  function grid(o, st, y0) {
    const sets = o.sets, C = sets.length, label = 30, cellW = Math.min(30, (336 - label) / C), cellH = Math.min(18, 140 / C);
    const values = grids(st).T, most = Math.max(1e-12, ...values.flat().map(Math.abs));
    let svg = txt('e11-grid-heading', 12, y0, `T = contracted${sub(st.k)}(M, g), g = s`, 'heading') +
              txt('e11-grid-sub', 348, y0, `on ${st.k + 1}-subsets I, J`, 'tiny', 'end');
    const x0 = 12 + label, top = y0 + 21;
    const I = o.rowSet, J = o.colSet;
    // a label I (or J) lights its row (column) of T here and of C(M), c·T and C(M + c·ggᵀ) in the plot
    const line = (a, b) => ['T', 'C', 'cT', 'L'].map(g => `${g}-${a}-${b}`).join(' ');
    const rowLink = ri => sets.map(cj => line(ri, cj)).join(' '), colLink = cj => sets.map(ri => line(ri, cj)).join(' ');
    sets.forEach((key, j) => {
      const cx = x0 + (j + 0.5) * cellW, sel = 'J:' + key.split('').join(',');
      svg += rect(cx - cellW / 2 + 0.5, top - 12, cellW - 1, 12, `e11-grid-col-${j}`, 'head-hit' + (key === J ? ' picked' : ''), pick(sel, true).trim() + ` data-part="J-${key}" data-geometry="J-${key}" data-link="${colLink(key)}"`);
      svg += txt(`e11-grid-col-${j}`, cx, top - 6, key, 'tiny grid-key', 'middle');
    });
    sets.forEach((ri, i) => {
      const cy = top + (i + 0.5) * cellH, sel = 'I:' + ri.split('').join(',');
      svg += rect(12, cy - cellH / 2 + 0.5, label - 2, cellH - 1, `e11-grid-row-${i}`, 'head-hit' + (ri === I ? ' picked' : ''), pick(sel, true).trim() + ` data-part="I-${ri}" data-geometry="I-${ri}" data-link="${rowLink(ri)}"`);
      svg += txt(`e11-grid-row-${i}`, 12 + (label - 2) / 2, cy, ri, 'tiny grid-key', 'middle');
      // a cell is focusable but no Tab stop (tabindex −1): a tap on it is its own, not snapped to a nearby label
      sets.forEach((cj, j) => {
        const v = values[i][j], cx = x0 + (j + 0.5) * cellW, mine = ri === I && cj === J;
        const sel = 'entry:' + ri.split('').join(',') + '|' + cj.split('').join(',');
        const op = Math.abs(v) / most;
        svg += `<rect x="${(cx - cellW / 2 + 0.5).toFixed(2)}" y="${(cy - cellH / 2 + 0.5).toFixed(2)}" width="${(cellW - 1).toFixed(2)}" height="${(cellH - 1).toFixed(2)}" rx="1.5" ` +
               `aria-labelledby="e11-grid-heading" class="heat ${v > 0 ? 'pos' : v < 0 ? 'neg' : 'zero'}${mine ? ' picked' : ''}" style="fill-opacity:${(0.15 + 0.85 * op).toFixed(2)}" ` +
               `data-geometry="T-${ri}-${cj}"${pick(sel, false)} tabindex="-1"/>`;
      });
    });
    return {svg: region('contracted', svg), bottom: top + C * cellH};
  }

  function drawUpdate(o, st) {
    const g = grid(o, st, 17);
    let svg = g.svg, y = g.bottom + 18;
    const k1 = o.size, I = o.rowSet.split(''), J = o.colSet.split('');
    // B = M_IJ bordered by v = g_I (left) and u = g_J (top)
    const dx = Math.min(46, 156 / (k1 + 1)), dy = 18, x0 = 12;
    svg += txt('e11-B-heading', x0, y, `B = M_IJ, v = g_I, u = g_J`, 'heading');
    const top = y + 8;
    let bsvg = '';
    o.u.forEach((v, b) => {
      const cx = x0 + (b + 1.5) * dx, cy = top + dy / 2 + 2, lid = `e11-u-${b}`;
      bsvg += rect(cx - dx / 2 + 1, cy - dy / 2 + 1, dx - 2, dy - 2, lid, 'cell border-cell', `data-geometry="u-${b}"`);
      bsvg += cell(lid, cx, cy, v, dx - 4, 'compact');
    });
    o.B.forEach((row, a) => {
      const cy = top + dy * (a + 1.5) + 4;
      const lid = `e11-v-${a}`, vx = x0 + dx / 2;
      bsvg += rect(vx - dx / 2 + 1, cy - dy / 2 + 1, dx - 2, dy - 2, lid, 'cell border-cell', `data-geometry="v-${a}"`);
      bsvg += cell(lid, vx, cy, o.v[a], dx - 4, 'compact');
      row.forEach((v, b) => {
        const cx = x0 + (b + 1.5) * dx, cid = `e11-Bx-${a}-${b}`;
        bsvg += rect(cx - dx / 2 + 1, cy - dy / 2 + 1, dx - 2, dy - 2, cid, 'cell', `data-geometry="Bx-${a}-${b}"`);
        bsvg += cell(cid, cx, cy, v, dx - 4, 'compact');
      });
    });
    svg += region('B', bsvg);
    // the signed cofactor terms (−1)^{a+b} v_a u_b det B_{âb̂}; each lights its minor (B without row a, column b)
    // the terms start clear of B's heading (146 wide, measured) whatever the size of B
    const tx = Math.max(12 + (k1 + 1) * dx + 14, 166), tdx = Math.min(56, (348 - tx) / k1);
    svg += txt('e11-terms-heading', tx, y, 'Cofactor terms (a, b)', 'heading');
    let tsvg = '';
    o.terms.forEach((row, a) => row.forEach((v, b) => {
      const cx = tx + (b + 0.5) * tdx, cy = top + dy * (a + 1.5) + 4, lid = `e11-term-${a}-${b}`;
      const minor = range(k1).filter(i => i !== a).flatMap(i => range(k1).filter(j => j !== b).map(j => `Bx-${i}-${j}`));
      const link = [...minor, `v-${a}`, `u-${b}`].join(' ');
      tsvg += rect(cx - tdx / 2 + 1, cy - dy / 2 + 1, tdx - 2, dy - 2, lid, 'cell ' + (String(v).startsWith('-') ? 'alternate' : 'chosen'),
                   `data-geometry="term-${a}-${b}"` + (link ? ` data-link="${link}"` : ''));
      tsvg += cell(lid, cx, cy, v, tdx - 4, 'compact');
    }));
    svg += region('terms', tsvg);
    y = top + dy * (k1 + 1) + 4 + 18;
    const cText = N.show({step: 0.5, fine: 0.01, min: -2, max: 2}, st.c, st);
    // a value line, then in plain type what it equals
    const line2 = (id, value, text, link) => {
      const s = statement(id, 12, y, value, 'number', link) + txt(`e11-${id}-why`, 24, y + 15, text, 'tiny');
      y += 30;
      return s;
    };
    svg += line2('det-B', `det B = ${minus(o.detB)}`, `= C${sub(k1)}(M)_IJ, the compound’s entry`, 'intercept');
    svg += line2('cofactor', `cofactor(B, v, u) = Σ terms = ${minus(o.cofactor)}`, '= T_IJ, the contracted compound’s entry (S117’s slope)', 'slope');
    svg += line2('updated', `det(B + c·vuᵀ) = ${minus(o.updated)} at c = ${minus(cText)}`,
                 o.s116 ? '= det B + c · cofactor(B, v, u) (S116)' : 'differs from det B + c · cofactor', 'point');
    svg += line2('lifted', `C${sub(k1)}(M + c·ggᵀ)_IJ = ${minus(o.lifted)}`,
                 o.s117 ? `= C${sub(k1)}(M)_IJ + c · T_IJ (S117)` : `differs from C${sub(k1)}(M)_IJ + c · T_IJ`, 'L-grid');
    svg += noteLine(st, y + 1);
    return svg;
  }

  function drawEnds(o, st) {
    const n = o.n, r = 2 * st.m;
    const tight = n === 5, gap = tight ? 13 : 14;
    const mat = exactMatrix('M', MATRIX_TITLE[st.matrix], o.M, 17, {max: 56, dy: tight ? 17 : 20});
    let svg = mat.svg, y = mat.bottom + 15;
    svg += statement('g-line', 12, y, `g = s ≠ 0, ‖g‖² = ${o.normSq}` + (st.frame === 'top' ? '; K = P_g M P_g' : ''), 'axis');
    // at n = 5 the frame's line is paid for by tighter rows below (F's rows 12 apart), so the bars and the note stay
    // inside the drawing's 440 (2 units below round 1's place)
    y += tight ? 13 : 14;
    // the frame: the top 2m of KᵀK on g⊥ (so Q ⟂ g whatever K's rank), with the gap below it as in the plane part, or
    // that frame tilted toward g (then not the top frame); or e₀, …
    const gapText = `gap λ${sub(r)} − λ${sub(r + 1)} = ${o.gap}`, tilted = st.frame === 'top' && st.phi > 0;
    const frameText = st.frame === 'standard' ? 'Q = e₀, …, e₂ₘ₋₁: not ⟂ g (no weight is 0)'
      : tilted ? (o.gap === null ? 'Q tilted from the top 2m of KᵀK on g⊥, all of g⊥'
                  : o.strict ? `Q tilted from the top 2m of KᵀK on g⊥ (${gapText})` : `Q tilted from a pick of the top 2m on g⊥ (${gapText})`)
      : o.gap === null ? 'Q: top 2m of KᵀK on g⊥, all of g⊥ as 2m = n − 1'
      : `Q: top 2m of KᵀK on g⊥; ${gapText}: ` + (o.strict ? 'a strict top frame' : 'no strict top frame');
    svg += statement('frame-line', 12, y, frameText, 'tiny' + (st.frame === 'top' && !o.strict ? ' warn' : ''));
    y += 16;
    // F's cells hold a small entry's m×10ᵉ unsqueezed past 0.85; beside F, FᵀF whole (2m + 1 = 3), or at 2m + 1 = 5 its
    // column 0 (row 0's transpose, gᵀqⱼ/‖g‖) with the rest stated: QᵀQ = 1 for either frame
    const cols = r + 1, dx = Math.min(44, 220 / cols), dy = tight ? 12 : 15;
    const f = decimalMatrix('F', 'F = [g/‖g‖, Q]', o.F, 12, y, dx, dy, (i, j) => j === 0 ? 'line-vector' : 'row-' + i);
    svg += f.svg;
    let ft;
    if (cols <= 3) {
      const fx = 12 + 6 + cols * dx + 14, fdx = Math.min(44, (348 - fx - 6) / cols);
      ft = decimalMatrix('FtF', 'FᵀF', o.FtF, fx, y, fdx, dy, (i, j) => i !== j && (i === 0 || j === 0) ? 'off-curve' : '');
    } else {
      const fx = 12 + 6 + cols * dx + 12, fdx = 44;
      let s = txt('e11-FtF-heading', fx, y, 'FᵀF, col. 0', 'heading');
      o.FtF.forEach((row, i) => {
        const cx = fx + 6 + fdx / 2, cy = y + 14 + (i + 0.5) * dy, lid = `e11-FtF-cell-${i}-0`;
        s += rect(cx - fdx / 2 + 1, cy - dy / 2 + 1, fdx - 2, dy - 2, lid, 'cell' + (i === 0 ? '' : ' related'),
                  `data-geometry="FtF-0-${i}"` + (i ? ' data-link="off-curve"' : ''));
        s += cell(lid, cx, cy, row[0], fdx - 4, 'small');
      });
      s += txt('e11-FtF-rest', fx + 6 + fdx + 5, y + 14 + 2 * dy, 'the rest:', 'tiny') +
           txt('e11-FtF-rest-2', fx + 6 + fdx + 5, y + 14 + 3 * dy, 'QᵀQ = 1', 'tiny');
      ft = {svg: region('FtF', s), bottom: y + 14 + cols * dy};
    }
    svg += ft.svg;
    y = Math.max(f.bottom, ft.bottom) + (tight ? 13 : 14);
    svg += statement('orthonormal', 12, y, o.orthonormal ? 'FᵀF = 1: F is orthonormal (S079)' : 'FᵀF ≠ 1: Q is not ⟂ g, S079 does not apply',
                     'tiny' + (o.orthonormal ? '' : ' warn'), 'off-curve');
    y += gap;
    svg += statement('perp', 12, y, `max over columns j of |Σᵢ gᵢQᵢⱼ| = ${o.perp}` + (o.perp === '0' ? ': Q ⟂ g (columnsPerp)' : ''), 'tiny number decimal');
    y += gap;
    // S099 needs F orthonormal: a tilted Q makes F square but not orthonormal (at φ = 90° two columns agree: det F = 0)
    svg += statement('square', 12, y, !o.square ? `F is ${n} × ${cols}; S099 is the square case, 2m + 1 = n`
                       : o.orthonormal ? `2m + 1 = n: F is square, det F = ${minus(o.detF)}: one strict sign (S099)`
                       : `2m + 1 = n: F is square, det F = ${minus(o.detF)}; FᵀF ≠ 1: S099 does not apply`,
                     'tiny' + (o.square && !o.orthonormal ? ' warn' : ''));
    y += gap;
    svg += statement('identity', 12, y, 'S100: 1 is a strict top frame of any symmetric A (only 0 is ⟂ ℝⁿ)', 'tiny');
    y += tight ? 15 : 18;
    const bb = bars(o, st, y, 'F');
    svg += bb.svg + noteLine(st, bb.bottom + 15);
    return svg;
  }

  function drawS104(o, st) {
    return {plane: drawPlane, bound: drawBound, update: drawUpdate, ends: drawEnds}[st.part](o, st);
  }

  core.withField(s104);
  core.scenes[ID] = s104;
  visual.drawings[ID] = drawS104;
  const api = {frames, grids, combos, maxM, maxK, barRank, isSkew, matrixOf, topSpace, onFrame, F5, N5, shownSet, MAXK};
  root.BoundarySitting11 = api;
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
})(globalThis);
