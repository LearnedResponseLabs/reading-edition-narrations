/* Sitting 12: compounds, Cauchy–Binet, the Perron consumers, the kernel of the compression and the open pair-basis
   statements (S101, S107, S096, S108, S109, S112, S098, S113, S110, S102, S103, S111, S114, S115, S119, S080, S120,
   S121, H9). One scene, s12-S112: its state, the exact panel's numbers and their drawing. Labels run from 0 to n − 1,
   as in Lean.

   The Lean definitions (CyclicPoint/Defs.lean, Layer1/Defs.lean, Layer3/Defs.lean): M = weightedSign s = SÂS;
   C_r(M)_{I,J} = det M_{I,J} on increasing r-subsets (Layer1.compound); the Plücker vector p(Q)_I = det Q_{I,·}
   (pluckerOf); Pₛ = projection s = 1 − ssᵀ/‖s‖²; K = compressed s = PₛMPₛ; the line frame F = [s/‖s‖, Q] (lineFrame);
   T = contracted (k := r − 1) M s, T_{I,J} = cofactor(M_{I,J}, s_I, s_J) on r-subsets; pairBlock n σ, with σₐ at
   (2a, 2a + 1) and −σₐ at (2a + 1, 2a), indexed from 0.

   Two statements: even (S098: a frame Q with r columns and the compound C_r(M)) and odd (S113: the line frame
   F = [s/‖s‖, Q] with r = k + 1 columns and T). Q = Q₀X, where Q₀ is the frame chosen (the first columns of a pair basis
   U, the last of them tilted by φ toward the next column of U, from the first pair or from the second; the coordinate
   frame; an integer frame) and X a column
   change: R(ψ)·[[a, h], [0, 1]] on the first two columns, so det X = a for every ψ and h (S109). M, C_r(M), T, Pₛ and K
   are exact at grid weights, and so is everything about an integer or coordinate frame in the even statement; a pair
   basis and s/‖s‖ are not rational in general, so what depends on them is computed in floating point and printed as
   decimals, which the page marks. */
(function (root) {
  'use strict';
  const {q, det: exactDet} = root.SeriesExact || require('./common/exact.js');
  const core = root.BoundaryCore || require('./core.js');
  const visual = root.BoundaryVisual || require('./visual.js');
  const N = root.BoundaryNumbers || require('./numbers.js');
  const {jacobi, det} = root.BoundaryGeometry || require('./geometry.js');
  const S10 = root.BoundarySitting10 || require('./sitting10.js');
  const {txt, rect, cell, escape} = visual;
  const range = n => Array.from({length: n}, (_, i) => i);
  const sub = n => String(n).split('').map(d => '₀₁₂₃₄₅₆₇₈₉'[d]).join('');
  const minus = s => String(s).replace(/^-/, '−');
  const region = (name, body) => `<g data-geometry-group="${name}" data-region="${name}">${body}</g>`;
  const ID = 's12-S112';
  const NOTE = 's12-note';
  const combos = S10.combos;
  const setLabel = I => '{' + I.join(', ') + '}';
  const TOL = 1e-9;

  // ---------------------------------------------------------------- the state's shape
  // r columns in the frame of the statement: Q (even) or F = [s/‖s‖, Q] (odd, so Q has k = r − 1)
  const qCols = st => st.parity === 'odd' ? st.r - 1 : st.r;
  // the integer frame's columns: the first r columns of Z (at n = 3 the first two are the brief's [[1, 1], [2, 0], [0, 1]])
  const Z = [[1, 1, 0, 1, 0], [2, 0, 1, 0, 1], [0, 1, 1, 1, 0], [1, 0, 0, 1, 1], [0, 1, 1, 0, 1]];
  // the pair-basis frames: from U's first pair (top) or its second (lower: U's columns from 2 on, then u₀, v₀)
  const pairFrame = st => st.frame === 'top' || st.frame === 'lower';
  const exactFrame = st => st.parity !== 'odd' && !pairFrame(st);
  const pairCount = st => st.parity === 'odd' ? Math.floor((st.n - 1) / 2) : Math.floor(st.n / 2);
  // the order in which a pair-basis frame takes U's columns
  const columnOrder = (st, width) => st.frame === 'lower' ? [...range(width).slice(2), 0, 1] : range(width);
  // the premises of S098 and S113 (H9's two rows), with what each says
  const PREMISES = {
    even: [['hs', 'every sᵢ > 0'], ['hr', 'r is even'], ['hr0', '0 < r'], ['hrn', 'r < n'], ['hQ', 'QᵀQ = 1'],
           ['hInv', 'MQ = QB'], ['hTop', 'det B is the Rayleigh maximum of C_r(M)']],
    odd: [['hs', 'every sᵢ > 0'], ['hk', 'k is even'], ['hkn', 'k + 1 < n'], ['hQ', 'FᵀF = 1'],
          ['hTop', 'L is the Rayleigh maximum of T'], ['hEigen', 'T p(F) = L p(F)']]
  };
  const VIEWS = {
    even: [['C', 'C_r(M), the compound'], ['M', 'M = SÂS'], ['Q', 'Q = Q₀X'], ['MQ', 'MQ'], ['B', 'B, with MQ = QB'],
           ['pair', 'pair basis: UᵀMU']],
    odd: [['T', 'T, the contracted compound'], ['C', 'C_r(M), the compound'], ['M', 'M = SÂS'], ['K', 'K = PₛMPₛ'],
          ['P', 'Pₛ = 1 − ssᵀ/‖s‖²'], ['Q', 'F = [s/‖s‖, Q]'], ['MQ', 'MF'], ['pair', 'pair basis: VᵀKV']]
  };

  // ---------------------------------------------------------------- floating point
  const mul = (A, B) => A.map(row => B[0].map((_, j) => row.reduce((acc, v, k) => acc + v * B[k][j], 0)));
  const transpose = A => A.length ? A[0].map((_, j) => A.map(row => row[j])) : [];
  const dot = (a, b) => a.reduce((acc, x, i) => acc + x * b[i], 0);
  const norm = v => Math.sqrt(dot(v, v));
  const unit = v => { const r = norm(v); return v.map(x => x / r); };
  const apply = (A, v) => A.map(row => dot(row, v));
  const project = (basis, x) => basis.reduce((acc, b) => { const c = dot(b, x); return acc.map((y, i) => y + c * b[i]); },
                                             x.map(() => 0));
  const clean = (x, scale = 1) => Math.abs(x) <= 1e-12 * scale ? 0 : x;
  // the angle between two nonzero vectors, in degrees, from the part of b off a's line and the part along it (atan2:
  // accurate near 0° and 90°, where acos of a rounded cosine is not); a part below 10⁻¹² of |b| counts as 0
  const angleOf = (a, b) => {
    const ua = unit(a), along = dot(ua, b), off = norm(b.map((x, i) => x - along * ua[i])), nb = norm(b);
    return Math.atan2(clean(off, nb), clean(along, nb)) * 180 / Math.PI;
  };
  const fromCols = (C, n) => range(n).map(i => C.map(c => c[i]));
  const plucker = (rows, r) => combos(rows.length, r).map(I => r ? det(I.map(i => rows[i].slice(0, r))) : 1);
  const symTop = A => Math.max(...jacobi(A.map((row, i) => row.map((v, j) => (v + A[j][i]) / 2))).values);
  const frob = A => Math.sqrt(A.flat().reduce((acc, v) => acc + v * v, 0));
  // the solution of G X = R by elimination with partial pivoting (G square and invertible)
  function solveFloat(G, R) {
    const k = G.length, a = G.map((row, i) => [...row, ...R[i]]);
    for (let c = 0; c < k; c++) {
      let p = c;
      for (let i = c + 1; i < k; i++) if (Math.abs(a[i][c]) > Math.abs(a[p][c])) p = i;
      [a[c], a[p]] = [a[p], a[c]];
      for (let i = 0; i < k; i++) if (i !== c) { const f = a[i][c] / a[c][c]; a[i] = a[i].map((v, j) => v - f * a[c][j]); }
    }
    return a.map((row, i) => row.slice(k).map(v => v / row[i]));
  }
  // an orthonormal basis of the span of some columns (Gram–Schmidt, dropping a dependent column), and the projection
  // onto that span
  function spanBasis(C) {
    const basis = [];
    for (const c of C) {
      const w = c.map((x, i) => x - project(basis, c)[i]);
      if (norm(w) > 1e-9 * Math.max(1, norm(c))) basis.push(unit(w));
    }
    return basis;
  }
  const projectorOf = (basis, n) => range(n).map(i => range(n).map(j => basis.reduce((acc, b) => acc + b[i] * b[j], 0)));
  const spanProjector = (C, n) => projectorOf(spanBasis(C), n);

  /* The frames, in floating point. U is a pair basis of A = M (even, n columns) or of K (odd, n − 1 columns, each ⟂ s):
     for each pair value σₐ² of AᵀA, in decreasing order, u = Pₐe₀/|Pₐe₀| (Pₐ the projection onto the pair's eigenspace)
     and v = −Au/σₐ, so that Au = −σₐv and Av = σₐu: AU = U · pairBlock(σ) on those columns, with Lean's signs (sitting
     10's frame takes v = +Au/σ). The column past the pairs, when there is one: the kernel of M, k with kᵢ = (−1)ⁱ/sᵢ
     (n odd, even statement), or w = M⁻¹s, which is ⟂ s and in the kernel of K (n even, odd statement); both normalized.
     Q₀ takes the first qCols columns, the last of them turned by φ toward the next column of U (frame `top`), or the
     same from U's second pair on (frame `lower`: u₁, v₁, …, then u₀, v₀), or the coordinate or integer columns;
     Q = Q₀X. The Python check makes the same choices. */
  function frames(st) {
    const n = st.n, odd = st.parity === 'odd';
    const s = range(n).map(i => st['s' + i]);
    const M = s.map((x, i) => s.map((y, j) => i === j ? 0 : x * y * (i < j ? 1 : -1)));
    const ns = dot(s, s), line = s.map(x => x / Math.sqrt(ns));
    const P = s.map((x, i) => s.map((y, j) => (i === j ? 1 : 0) - x * y / ns));
    const K = mul(mul(P, M), P);
    const A = odd ? K : M;
    const {values, vectors} = jacobi(mul(transpose(A), A));
    const order = range(n).sort((a, b) => values[b] - values[a]);
    const vals = order.map(i => values[i]), vecs = order.map(i => vectors.map(row => row[i]));
    const h = odd ? Math.floor((n - 1) / 2) : Math.floor(n / 2), width = odd ? n - 1 : n;
    const e = i => range(n).map(j => i === j ? 1 : 0);
    const sigma = range(h).map(a => Math.sqrt(vals[2 * a]));
    const U = [];
    range(h).forEach(a => {
      const u = unit(project([vecs[2 * a], vecs[2 * a + 1]], e(0)));
      U.push(u, apply(A, u).map(x => -x / sigma[a]));
    });
    if (U.length < width) U.push(unit(odd ? solveFloat(M, s.map(x => [x])).map(r => r[0]) : s.map((x, i) => (i % 2 ? -1 : 1) / x)));
    const k0 = qCols(st), tilted = pairFrame(st) && k0 >= 1 && k0 < width, take = columnOrder(st, width);
    let Q0c;
    if (pairFrame(st)) {
      Q0c = take.slice(0, k0).map(c => U[c].slice());
      if (tilted) {
        const ph = st.phi * Math.PI / 180;
        Q0c[k0 - 1] = U[take[k0 - 1]].map((x, i) => Math.cos(ph) * x + Math.sin(ph) * U[take[k0]][i]);
      }
    } else if (st.frame === 'coordinate') Q0c = range(k0).map(j => e(j));
    else Q0c = range(k0).map(j => range(n).map(i => Z[i][j]));
    const X = columnChange(st, k0);
    const Qc = range(k0).map(j => range(n).map(i => Q0c.reduce((acc, c, l) => acc + c[i] * X[l][j], 0)));
    const F0c = odd ? [line, ...Q0c] : Q0c, Fc = odd ? [line, ...Qc] : Qc;
    const F0 = fromCols(F0c, n), Fm = fromCols(Fc, n);
    return {n, odd, s, M, P, K, A, vals, h, width, sigma, U, k0, tilted, take, Q0c, Qc, X, F0c, Fc, F0, Fm, line, ns,
            p0: plucker(F0, st.r), p: plucker(Fm, st.r)};
  }
  // X: R(ψ)·[[a, h], [0, 1]] on the first two columns and 1 on the others; [a] for one column; nothing for none
  function columnChange(st, k0) {
    const X = range(k0).map(i => range(k0).map(j => i === j ? 1 : 0));
    if (k0 === 1) X[0][0] = st.a;
    if (k0 >= 2) {
      const t = st.psi * Math.PI / 180, c = Math.cos(t), sn = Math.sin(t);
      [X[0][0], X[0][1], X[1][0], X[1][1]] = [c * st.a, c * st.h - sn, sn * st.a, sn * st.h + c];
    }
    return X;
  }

  /* IsTopEigenspace (gram A) Q (Layer3/Defs.lean), for Q's own columns, with A = M (even) or K = compressed s (odd): the
     hypothesis of S119 (topGram_kernel_perp) and S080 (oddColumnsPerp). In floating point, part by part:
       gram A = AᵀA is symmetric, always;
       Orthonormal Q: every entry of QᵀQ − 1 at most 10⁻⁹ · max(1, |a|, |h|)² (as hQ);
       some D with GQ = QD (G = AᵀA): each column of GQ in span Q, the part off it at most 10⁻⁹ · |G| · max(1, |a|, |h|);
       strict separation, every Rayleigh quotient of G on span Q above every one on its complement: the least
         eigenvalue of G on span Q above the largest on the complement by more than 10⁻⁹ · |G|; vacuous when Q has no
         columns or spans ℝⁿ.
     |G| is max(1, G's largest entry). `fails` names the first part that fails. Where the gap decides (Q orthonormal and
     invariant), on 471 of the scene's states (checks/claims12.py, round 2) it was a tie (Q splits a pair, or a zero
     quotient on each side) at 163, at most 1.8 · 10⁻¹⁵ · |G| here in floating point, and at least 0.041 · |G| from 0 at
     the others: the tolerance decides only ties. */
  function topFrame(st, fr) {
    const n = fr.n, G = mul(transpose(fr.A), fr.A), gs = Math.max(1, ...G.flat().map(Math.abs));
    const fs = Math.max(1, Math.abs(st.a), Math.abs(st.h)), C = fr.Qc;
    const orthonormal = C.every((c, i) => C.every((d, j) => Math.abs(dot(c, d) - (i === j ? 1 : 0)) <= TOL * fs * fs));
    const basis = spanBasis(C), Pi = projectorOf(basis, n);
    const off = v => { const w = apply(Pi, v); return v.map((x, i) => x - w[i]); };
    const residual = Math.sqrt(C.reduce((acc, c) => { const o = off(apply(G, c)); return acc + dot(o, o); }, 0));
    const invariant = residual <= TOL * gs * fs;
    let gap = null;
    if (basis.length && basis.length < n) {
      const inside = Math.min(...jacobi(basis.map(b => basis.map(c => dot(b, apply(G, c))))).values);
      const Pc = range(n).map(i => range(n).map(j => (i === j ? 1 : 0) - Pi[i][j]));
      gap = inside - Math.max(...jacobi(mul(mul(Pc, G), Pc)).values);
    }
    const separated = gap === null || gap > TOL * gs;
    const fails = !orthonormal ? 'orthonormal' : !invariant ? 'invariant' : !separated ? 'separation' : null;
    return {orthonormal, invariant, separated, gap, scale: gs, holds: fails === null, fails};
  }

  // ---------------------------------------------------------------- exact algebra in a field F (numbers.js)
  const sumF = (F, xs) => xs.reduce((a, b) => a.add(b), F.int(0));
  const mulF = (F, A, B) => A.map(row => B[0].map((_, j) => sumF(F, row.map((v, k) => v.mul(B[k][j])))));
  const transposeF = A => A.length ? A[0].map((_, j) => A.map(row => row[j])) : [];
  // the sign matrix's minors and its contracted compound at g = 𝟙: integers (computed exactly)
  const signEntry = (i, j) => i < j ? 1 : i > j ? -1 : 0;
  const signMinor = (I, J) => I.length ? Number(exactDet(I.map(i => J.map(j => q(signEntry(i, j))))).n) : 1;
  const drop = (I, a) => I.filter((_, b) => b !== a);
  const signContracted = (I, J) => range(I.length).reduce((acc, a) => acc + range(J.length).reduce((t, b) =>
    t + ((a + b) % 2 ? -1 : 1) * signMinor(drop(I, a), drop(J, b)), 0), 0);
  // the solution X of A X = B (A square), exactly, or null when A is singular
  function solveF(F, A, B) {
    const n = A.length, a = A.map((row, i) => [...row, ...B[i]]);
    for (let c = 0; c < n; c++) {
      const p = range(n - c).map(i => i + c).find(i => !F.isZero(a[i][c]));
      if (p === undefined) return null;
      [a[c], a[p]] = [a[p], a[c]];
      const pivot = a[c][c];
      a[c] = a[c].map(v => v.div(pivot));
      for (let i = 0; i < n; i++) if (i !== c && !F.isZero(a[i][c])) {
        const f = a[i][c];
        a[i] = a[i].map((v, j) => v.sub(f.mul(a[c][j])));
      }
    }
    return a.map(row => row.slice(n));
  }
  // the largest eigenvalue of a symmetric exact matrix, exactly when it is rational (a root of its characteristic
  // polynomial found from the computed value), else null
  function exactTop(F, S, approx) {
    if (!F.exact) return null;
    if (S.every(row => row.every(v => F.isZero(v)))) return F.int(0);
    return rationalNear(F, S10.charpoly(F, S), approx);
  }
  // the rational root of p equal to the float x, when there is one (denominator at most 10⁶): x's continued fraction
  // convergents, each taken only when it is x to 9 places (sitting 10's rationalRoot takes the first convergent that is
  // a root, which can be another root of p: 0 for x = 3/16 when 0 is also an eigenvalue)
  const evalPoly = (F, p, x) => p.reduce((acc, c) => acc.mul(x).add(c), F.int(0));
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
  const dec = x => N.decimal(x);

  // ---------------------------------------------------------------- the scene
  const s112 = {
    initial: {n: 3, parity: 'even', r: 2, frame: 'top', view: 'C', rows: '', premise: '',
              s0: 1, s1: 1, s2: 1, s3: 1, s4: 1, phi: 0, psi: 0, a: 1, h: 0},
    sliders: [
      {key: 'n', label: 'n · points', name: 'n', min: 3, max: 5, step: 1},
      {key: 'r', label: 'r · columns of the frame', name: 'r', min: 1, max: st => st.n, step: 1}
    ],
    boxes: [
      {key: 'parity', label: 'Statement · S098 or S113', error: 'No such statement.'},
      {key: 'frame', label: 'Frame · Q₀', error: 'No such frame.'},
      {key: 'view', label: 'Matrix · in view', error: 'No such matrix.'},
      {key: 'rows', label: 'Rows I · minor shown', error: 'No such row set.'},
      {key: 'premise', label: 'Premise · checked', error: 'No such premise.'}
    ],
    choices(key, st) {
      const odd = st.parity === 'odd';
      if (key === 'parity') return [['even', 'S098, even: Q and C_r(M)'], ['odd', 'S113, odd: [s/‖s‖, Q] and T']];
      if (key === 'frame') return [['top', 'pair basis, tilted by φ'],
                                   ...(pairCount(st) >= 2 ? [['lower', 'pair basis from u₁, v₁, tilted by φ']] : []),
                                   ['coordinate', 'coordinate: e₀, e₁, …'], ['integer', 'an integer frame']];
      if (key === 'view') return VIEWS[odd ? 'odd' : 'even'];
      if (key === 'premise') return [['', 'none'], ...PREMISES[odd ? 'odd' : 'even'].map(([k, t]) => [k, k + ': ' + t])];
      return [['', 'none'], ...combos(st.n, st.r).map(I => [I.join(','), setLabel(I)])];
    },
    accepts(key, value, st) {
      return typeof value === 'string' && this.choices(key, st).some(([v]) => v === value);
    },
    adjust(next, changes, strict) {
      if (!strict || !Object.hasOwn(changes, 'r')) next.r = Math.min(next.r, next.n);
    },
    // the exact panel uses the weights in use and the column change's entries; φ moves only the pair-basis frame, and ψ
    // and h only an exact frame's entries (a pair-basis frame and a line frame are decimals at every ψ)
    uses: (key, st) => /^s\d$/.test(key) ? Number(key.slice(1)) < st.n
      : key === 'phi' ? false : key === 'a' ? qCols(st) >= 1
      : key === 'psi' || key === 'h' ? qCols(st) >= 2 && exactFrame(st) : true,
    labelKeys: ['parity', 'frame', 'view', 'rowSets', 'at.rows', 'selected.rows', 'premise', 'premises', 'failed',
                'statement', 'pair.heads'],
    calculate(st, F) {
      const n = st.n, r = st.r, odd = st.parity === 'odd', fr = frames(st), k0 = fr.k0, ex = exactFrame(st);
      const s = range(n).map(i => F.of(st['s' + i]));
      const M = range(n).map(i => range(n).map(j => i === j ? F.int(0) : s[i].mul(s[j]).mul(F.int(i < j ? 1 : -1))));
      const sets = combos(n, r), rowSets = sets.map(I => I.join(''));
      // C_r(M) = C_r(S) C_r(Â) C_r(S) (S110), C_r(S) = diag(∏_{i∈I} sᵢ); T = contracted (k := r − 1) M s factors the same
      // way with the sign matrix's contracted compound at g = 𝟙 (T_{I,J} = ∏_I s · T(Â, 𝟙)_{I,J} · ∏_J s)
      const D = sets.map(I => I.reduce((acc, i) => acc.mul(s[i]), F.int(1)));
      const Cint = sets.map(I => sets.map(J => signMinor(I, J)));
      const C = sets.map((I, a) => sets.map((J, b) => D[a].mul(F.int(Cint[a][b])).mul(D[b])));
      const Cf = C.map(row => row.map(F.num));
      const out = {n, r, k: odd ? r - 1 : null, parity: st.parity, frame: st.frame, view: st.view,
                   statement: odd ? 'S113' : 'S098', rowSets, M: M.map(row => row.map(F.str)), D: D.map(F.str),
                   Cint: Cint.map(row => row.map(String)), C: C.map(row => row.map(F.str))};
      let Tm = null, Tf = null;
      if (odd) {
        const Tint = sets.map(I => sets.map(J => signContracted(I, J)));
        Tm = sets.map((I, a) => sets.map((J, b) => D[a].mul(F.int(Tint[a][b])).mul(D[b])));
        Tf = Tm.map(row => row.map(F.num));
        const norm2 = sumF(F, s.map(x => x.mul(x)));
        const Pm = range(n).map(i => range(n).map(j => F.int(i === j ? 1 : 0).sub(s[i].mul(s[j]).div(norm2))));
        const K = mulF(F, mulF(F, Pm, M), Pm);
        Object.assign(out, {Tint: Tint.map(row => row.map(String)), T: Tm.map(row => row.map(F.str)),
                            P: Pm.map(row => row.map(F.str)), K: K.map(row => row.map(F.str)), normSq: F.str(norm2),
                            Ps: Pm.map(row => F.str(sumF(F, row.map((v, j) => v.mul(s[j]))))),
                            Ks: K.map(row => F.str(sumF(F, row.map((v, j) => v.mul(s[j])))))});
      }
      // the operator on p: C_r(M) (even) or T (odd); its Rayleigh maximum is the largest eigenvalue of its symmetric part
      const Op = odd ? Tm : C, Opf = odd ? Tf : Cf, scale = Math.max(1, ...Opf.flat().map(Math.abs));
      const top = symTop(Opf);
      const topExact = exactTop(F, Op.map((row, a) => row.map((v, b) => v.add(Op[b][a]).div(F.int(2)))), top);
      out.top = topExact !== null ? F.str(topExact) : dec(clean(top, scale));

      // the column change X: exact for an exact frame at exact steps; det X = a for every ψ and h
      let X = null;
      if (ex) {
        const t = st.psi * Math.PI / 180;
        const [c, si] = F.exact ? [F.int(Math.round(Math.cos(t))), F.int(Math.round(Math.sin(t)))]
                                : [new N.D(Math.cos(t), 1), new N.D(Math.sin(t), 1)];
        X = range(k0).map(i => range(k0).map(j => F.int(i === j ? 1 : 0)));
        if (k0 === 1) X[0][0] = F.of(st.a);
        if (k0 >= 2) {
          const a = F.of(st.a), hh = F.of(st.h);
          [X[0][0], X[0][1], X[1][0], X[1][1]] = [c.mul(a), c.mul(hh).sub(si), si.mul(a), si.mul(hh).add(c)];
        }
        out.X = X.map(row => row.map(F.str));
      } else out.X = fr.X.map(row => row.map(x => { const v = clean(x, Math.max(1, Math.abs(st.a), Math.abs(st.h))); return Number.isInteger(v) ? String(v) : dec(v); }));
      const detX = k0 ? F.of(st.a) : F.int(1);
      out.detX = F.str(detX);

      // the frame of the statement (Q, or F = [s/‖s‖, Q]), its Plücker vector, MQ, the Gram determinant
      const big = Math.max(1, Math.abs(st.a), Math.abs(st.h)) ** 2, sa = Math.max(1, Math.abs(st.a));
      let exactQ = null, pv, ov;
      if (ex) {
        const Q0 = range(n).map(i => range(k0).map(j => F.int(st.frame === 'coordinate' ? (i === j ? 1 : 0) : Z[i][j])));
        const Q = mulF(F, Q0, X), MQe = mulF(F, M, Q);
        const pe = sets.map(I => F.det(I.map(i => Q[i]))), p0e = sets.map(I => F.det(I.map(i => Q0[i])));
        const pMQe = sets.map(I => F.det(I.map(i => MQe[i])));
        const gram = mulF(F, transposeF(Q), Q);
        const Cpe = C.map(row => sumF(F, row.map((v, b) => v.mul(pe[b]))));
        exactQ = {Q, MQ: MQe, gram};
        Object.assign(out, {
          orthonormal: gram.every((row, i) => row.every((v, j) => F.isZero(v.sub(F.int(i === j ? 1 : 0))))),
          frameCols: range(k0).map(j => range(n).map(i => F.str(Q[i][j]))),
          p: pe.map(F.str), p0: p0e.map(F.str), pMQ: pMQe.map(F.str), Cp: Cpe.map(F.str),
          scaled: p0e.map(x => F.str(detX.mul(x))), gramDet: F.str(F.det(gram)),
          sumSquares: F.str(sumF(F, pe.map(x => x.mul(x)))),
          cbLeft: F.str(F.det(mulF(F, transposeF(Q), MQe))), cbRight: F.str(sumF(F, pe.map((x, i) => x.mul(pMQe[i])))),
          MQ: MQe.map(row => row.map(F.str))});
        pv = pe.map(F.num); ov = Cpe.map(F.num);
      } else {
        const Mf = fr.M, Fm = fr.Fm, MF = mul(Mf, Fm), pf = fr.p, g = mul(transpose(Fm), Fm), pMF = plucker(MF, r);
        const mscale = Math.max(1, ...Mf.flat().map(Math.abs));
        Object.assign(out, {
          orthonormal: g.every((row, i) => row.every((v, j) => Math.abs(v - (i === j ? 1 : 0)) <= TOL * big)),
          frameCols: fr.Fc.map(c => c.map(x => dec(clean(x, big)))),
          p: pf.map(x => dec(clean(x, sa))), p0: fr.p0.map(x => dec(clean(x))),
          scaled: fr.p0.map(x => dec(clean(F.num(detX) * x, sa))), pMQ: pMF.map(x => dec(clean(x, scale * sa))),
          Cp: Cf.map(row => dec(clean(dot(row, pf), scale * sa))), gramDet: dec(clean(det(g), big)),
          sumSquares: dec(clean(dot(pf, pf), big)),
          cbLeft: dec(clean(det(mul(transpose(Fm), MF)), scale * big)), cbRight: dec(clean(dot(pf, pMF), scale * big)),
          MQ: MF.map(row => row.map(x => dec(clean(x, mscale * Math.sqrt(big)))))});
        pv = pf; ov = (odd ? Tf : Cf).map(row => dot(row, pf));
        if (odd) out.Tp = ov.map(x => dec(clean(x, scale * sa)));
      }
      // the operator's action on p: the quotient pᵀ(Op)/pᵀp, its ratio to the top, and the angle between Op and p
      const pn = norm(pv), on = norm(ov), pz = pn <= 1e-12 * sa, oz = on <= 1e-12 * scale * Math.max(1, pn);
      const quotient = pz ? null : dot(pv, ov) / (pn * pn);
      out.pZero = pz;
      out.quotient = pz ? null : dec(clean(quotient, scale));
      // the ratio to the top only when the top is positive (a skew operator, r or k odd, has top 0)
      out.ratio = pz || !(top > 1e-9 * scale) ? null : dec(clean(quotient / top, 1));
      out.angle = pz || oz ? null : dec(angleOf(pv, ov));

      let detB = null, detBf = null, invariant = null, dependent = false;
      if (!odd) {
        // even: S112 (MQ = QB ⇒ C_r(M) p(Q) = det B · p(Q)); B = (QᵀQ)⁻¹QᵀMQ when Q's columns are independent
        const Qf = ex ? exactQ.Q.map(row => row.map(F.num)) : fr.Fm, MQf = mul(fr.M, Qf);
        const Pi = spanProjector(range(k0).map(j => Qf.map(row => row[j])), n);
        const R = MQf.map((row, i) => row.map((v, j) => v - range(n).reduce((acc, l) => acc + Pi[i][l] * MQf[l][j], 0)));
        const rscale = Math.max(1, ...fr.M.flat().map(Math.abs)) * Math.sqrt(big);
        const residual = frob(R);
        invariant = residual <= TOL * rscale;
        out.residual = invariant ? '0' : dec(residual);
        const gf = mul(transpose(Qf), Qf);
        dependent = !(Math.abs(det(gf)) > 1e-12 * big ** k0);
        if (dependent) out.B = null;
        else if (ex && F.exact) {
          // exactly at grid values; off the grid the decimal field's magnitudes grow through the elimination until
          // every entry reads as noise, so B is then solved in floating point (below)
          const B = solveF(F, exactQ.gram, mulF(F, transposeF(exactQ.Q), exactQ.MQ));
          out.B = B.map(row => row.map(F.str));
          if (invariant) { detB = F.det(B); detBf = F.num(detB); }
        } else {
          const B = solveFloat(gf, mul(transpose(Qf), MQf));
          out.B = B.map(row => row.map(x => dec(clean(x, rscale))));
          if (invariant) {
            detBf = det(B);
            // det B = ∏ σₐ² over the frame's pairs (UᵀMU = pairBlock, and X only conjugates B): exact when the frame is
            // whole pairs of U and each σₐ² is a rational root of the Gram polynomial's square root (sitting 10's)
            const cols = fr.take.slice(0, k0), whole = range(fr.h).filter(a => cols.includes(2 * a) && cols.includes(2 * a + 1));
            if (F.exact && pairFrame(st) && 2 * whole.length === k0) {
              const hh = fr.h, half = S10.polySqrt(F, S10.charpoly(F, mulF(F, transposeF(M), M)).slice(0, 2 * hh + 1), hh);
              const pairs = whole.map(a => hh === 1 ? half[1].mul(F.int(-1)) : rationalNear(F, half, fr.sigma[a] ** 2));
              if (pairs.every(x => x !== null)) detB = pairs.reduce((acc, x) => acc.mul(x), F.int(1));
              // every pair: the product of all the roots, (−1)ʰ times the last coefficient
              else if (whole.length === hh) detB = hh % 2 ? half[hh].mul(F.int(-1)) : half[hh];
            }
          }
        }
        out.bestFit = out.B !== null && !invariant;
        out.detB = invariant && !dependent ? (detB !== null ? F.str(detB) : dec(clean(detBf, scale))) : null;
        out.invariant = invariant;
        out.dependent = dependent;
      } else {
        // odd: L is the Rayleigh maximum of T (so hTop holds by that choice); hEigen asks T p(F) = L p(F), which holds
        // for every L when p(F) = 0 (Eigen allows the zero vector)
        out.L = out.top;
        out.eigen = pz ? true : ov.every((v, i) => Math.abs(v - top * pv[i]) <= TOL * scale * Math.max(1, pn));
      }
      // the minors' signs
      const pnum = pv.map(x => clean(x, sa));
      const positive = pnum.filter(x => x > 0).length, negative = pnum.filter(x => x < 0).length;
      Object.assign(out, {positive, negative, zeros: pnum.length - positive - negative,
                          oneSign: positive === pnum.length || negative === pnum.length});
      // H9: each premise at this state, true or false (null: not determined, B when Q's columns are dependent)
      const sameTop = () => detB !== null && topExact !== null ? F.isZero(detB.sub(topExact)) : Math.abs(detBf - top) <= TOL * scale;
      const holds = odd
        ? {hs: true, hk: (r - 1) % 2 === 0, hkn: r < n, hQ: out.orthonormal, hTop: true, hEigen: out.eigen}
        : {hs: true, hr: r % 2 === 0, hr0: r > 0, hrn: r < n, hQ: out.orthonormal, hInv: invariant,
           hTop: dependent ? (invariant ? null : false) : invariant ? sameTop() : false};
      out.premises = PREMISES[odd ? 'odd' : 'even'].map(([key]) => key);
      out.holds = holds;
      out.all = out.premises.every(key => holds[key] === true);
      out.failed = out.premises.filter(key => holds[key] === false);
      // the row set the lines quote: the selected one, else the first
      const chosen = st.rows ? rowSets.indexOf(st.rows.split(',').join('')) : -1, at = Math.max(0, chosen);
      out.at = {rows: rowSets[at], p: out.p[at], p0: out.p0[at], scaled: out.scaled[at], pMQ: out.pMQ[at], Cp: out.Cp[at]};
      out.selected = chosen < 0 ? null : {rows: st.rows, value: out.p[chosen]};
      out.premise = st.premise || null;
      // the kernel: k with Mk = 0 (n odd, even statement; S119) and k · q for Q's columns; in the odd statement s · q (S080)
      const fs = Math.max(1, Math.abs(st.a), Math.abs(st.h));
      if (!odd && n % 2 === 1) {
        const kv = s.map((x, i) => F.int(i % 2 ? -1 : 1).div(x)), kf = kv.map(F.num);
        out.kernel = kv.map(F.str);
        out.Mk = M.map(row => F.str(sumF(F, row.map((v, j) => v.mul(kv[j])))));
        out.Qk = ex ? range(k0).map(j => F.str(sumF(F, range(n).map(i => exactQ.Q[i][j].mul(kv[i])))))
                    : fr.Qc.map(c => dec(clean(dot(c, kf), fs * Math.max(...kf.map(Math.abs)))));
      } else if (!odd) out.kernel = null;
      if (odd) {
        const sf = s.map(F.num);
        out.Qs = fr.Qc.map(c => dec(clean(dot(c, sf), fs * Math.max(...sf))));
      }
      // S119's and S080's hypothesis, IsTopEigenspace (gram A) Q (topFrame: the first part that fails), and whether the
      // statement applies: S119 (even, n odd) also needs r < n; S080's r < n is k < n, true at every state
      const tf = topFrame(st, fr);
      out.topFrame = tf.holds;
      out.topFails = tf.fails;
      out.kernelApplies = odd ? tf.holds : n % 2 === 1 ? tf.holds && r < n : null;
      // the angle between the line outside (k, or s in the odd statement) and the span of Q's own columns (the plot's)
      const outside = odd ? s.map(F.num) : n % 2 === 1 ? s.map((x, i) => (i % 2 ? -1 : 1) / F.num(x)) : null;
      if (outside && k0) {
        // the angle between the line and its projection onto span Q (90° when the projection is 0)
        const Pi = spanProjector(fr.Qc, n), o2 = unit(outside), inPlane = apply(Pi, o2), np = norm(inPlane);
        out.lineAngle = dec(np <= 1e-12 ? 90 : angleOf(inPlane, o2));
      } else out.lineAngle = null;
      // the pair basis (S120, S121, open): UᵀAU = pairBlock(σ), σ from 0 as in Lean, and C_r(U)ᵀC_r(U) = 1 (S111)
      const Um = fromCols(fr.U, n), w = fr.width, sc = Math.max(1, ...fr.sigma);
      const block = range(w).map(i => range(w).map(j => i % 2 === 0 && i + 1 === j && i / 2 < fr.h ? fr.sigma[i / 2]
        : j % 2 === 0 && j + 1 === i && j / 2 < fr.h ? -fr.sigma[j / 2] : 0));
      const AU = mul(fr.A, Um), UB = mul(Um, block);
      const square = fromCols(odd ? [fr.line, ...fr.U] : fr.U, n);
      const CU = sets.map(I => sets.map(J => det(I.map(i => J.map(j => square[i][j])))));
      const dev = Math.max(...mul(transpose(CU), CU).flat().map((v, idx) =>
        Math.abs(v - (Math.floor(idx / sets.length) === idx % sets.length ? 1 : 0))));
      const m = st.frame === 'top' && k0 >= 2 && k0 % 2 === 0 ? k0 / 2 : null;
      out.pair = {sigma: fr.sigma.map(x => dec(x)), sigmaSq: fr.sigma.map(x => dec(x * x)),
                  block: mul(transpose(Um), AU).map(row => row.map(x => dec(clean(x, sc)))),
                  heads: range(w).map(j => j < 2 * fr.h ? (j % 2 ? 'v' : 'u') + sub(Math.floor(j / 2)) : odd ? 'w' : 'k'),
                  residual: dec(clean(frob(AU.map((row, i) => row.map((v, j) => v - UB[i][j]))), sc)),
                  compoundOrthogonal: dec(clean(dev, 1)), m,
                  cutoff: m === null ? null : m < Math.floor(w / 2) ? fr.sigma[m] < fr.sigma[m - 1] - TOL * sc : true,
                  vacuous: m !== null && m >= Math.floor(w / 2)};
      out.tilted = fr.tilted;
      return out;
    },
    // a bar selects its rows I; a premise selects its check
    click(st, select) {
      const [kind, value] = select.split(':');
      if (kind === 'rows') return {set: {rows: value}, light: select};
      if (kind === 'premise') {
        if (!PREMISES[st.parity === 'odd' ? 'odd' : 'even'].some(([k]) => k === value)) return {refused: 'Refused: no such premise'};
        return {set: {premise: value}, light: select};
      }
      return {refused: 'Refused: nothing to select'};
    },
    hint(st, select) {
      const [kind, value] = select.split(':');
      if (kind === 'rows') {
        const I = value.split(',').map(Number);
        return value === st.rows ? 'Rows I = ' + setLabel(I) + ' are selected' : 'Click: select rows I = ' + setLabel(I);
      }
      return value === st.premise ? 'Premise ' + value + ' is selected' : 'Click: check the premise ' + value;
    },
    note: () => 'Click a bar for its rows I, or a premise for its check'
  };

  // ---------------------------------------------------------------- the exact drawing
  const W = 360, H = 470;
  // the lines of 11-unit text are 15.5 apart: their boxes are 15.1 tall where the drawing is shown larger than its units
  // (the standalone page at 1440), and 14 apart let neighbouring boxes overlap there
  const LINE = 15.5;
  const pick = (select, tab) => ` data-select="${select}" role="button" aria-describedby="${NOTE}"` + (tab ? ' tabindex="0"' : '');
  const CHAR = 0.61 * 10.5, SMALL = 0.61 * 9.5;
  /* A matrix in a fixed band (rows from y0 + 31 to at most y0 + 156): rows 12.5 to 30 units tall, the full width, each
     number inline when it fits (squeezed by at most a sixth), else as a stacked fraction where a row is 25 tall or more.
     More than six rows take the small face. heads and rows name the columns and rows; extra is one more column. */
  function grid(name, title, values, y0, {rows = null, heads = null, extra = null, link = null, shade = null, rowBoxes = null, tall = 30} = {}) {
    // the extra column (the products of s, decimals up to five characters) is 1.6 columns wide
    const nr = values.length, nc = values[0] ? values[0].length : 0, ew = extra ? 1.6 : 0, total = nc + ew;
    const dx = Math.min(64, 336 / (total + 1)), room = dx - 4, many = nr > 6, ex = 12 + (nc + 1 + ew / 2) * dx;
    const dy = Math.max(12.5, Math.min(tall, 125 / Math.max(1, nr))), size = many ? 'small' : 'compact';
    const stacked = v => dy >= 25 && /\//.test(v) && v.length * CHAR > room * 1.2;
    const rowNames = rows || range(nr).map(String), colNames = heads || range(nc).map(String);
    let svg = txt(`e12-${name}-heading`, 12, y0, title, 'heading');
    colNames.forEach((hd, j) => { svg += txt(`e12-${name}-col-${j}`, 12 + (j + 1.5) * dx, y0 + 18, hd, 'axis' + (hd.length > 2 ? ' small-head' : ''), 'middle'); });
    if (extra) svg += txt(`e12-${name}-col-extra`, ex, y0 + 18, extra.head, 'axis small-head', 'middle');
    const draw = (lid, cx, cy, v, wide = room) => {
      if (!stacked(v)) return fitCell(lid, cx, cy, v, wide, size);
      const [a, b] = v.split('/'), w = Math.max(a.length, b.length) * SMALL;
      const squeeze = t => t.length * SMALL > room ? ` textLength="${room}" lengthAdjust="spacingAndGlyphs"` : '';
      return txt(lid, cx, cy - 6, a, 'number small-number frac-top', 'middle', false, squeeze(a)) +
             `<line x1="${(cx - Math.min(w, room) / 2).toFixed(1)}" x2="${(cx + Math.min(w, room) / 2).toFixed(1)}" ` +
             `y1="${cy}" y2="${cy}" class="frac-rule" aria-hidden="true"/>` +
             txt(lid + '-den', cx, cy + 6.5, b, 'number small-number', 'middle', false, squeeze(b));
    };
    values.forEach((row, i) => {
      const cy = y0 + 31 + (i + 0.5) * dy, rl = rowNames[i];
      if (rowBoxes) {
        svg += rect(13, (cy - dy / 2 + 0.5).toFixed(2), (dx * (total + 1) - 2).toFixed(2), (dy - 1).toFixed(2), `e12-${name}-row-${i}`,
                    'row-box' + (rowBoxes.picked.includes(i) ? ' picked' : ''), `data-geometry="row-${i}"`);
      }
      svg += txt(`e12-${name}-row-${i}`, 12 + dx * 0.48, cy, rl, 'axis' + (rl.length > 2 ? ' small-head' : '') + (dy < 14.5 ? ' tight-head' : ''), 'middle');
      row.forEach((v, j) => {
        const cx = 12 + (j + 1.5) * dx, lid = `e12-${name}-cell-${i}-${j}`;
        const sh = shade ? shade(i, j) : i === j ? '' : 'related', linked = link ? link(i, j) : '';
        svg += rect((cx - dx / 2 + 1).toFixed(2), (cy - dy / 2 + 1).toFixed(2), (dx - 2).toFixed(2), (dy - 2).toFixed(2), lid,
                    'cell ' + sh, `data-geometry="${name}-${i}-${j}"` + (linked ? ` data-link="${linked}"` : ''));
        svg += draw(lid, cx, cy, v);
      });
      if (extra) {
        const lid = `e12-${name}-extra-${i}`;
        svg += rect((ex - ew * dx / 2 + 1).toFixed(2), (cy - dy / 2 + 1).toFixed(2), (ew * dx - 2).toFixed(2), (dy - 2).toFixed(2), lid,
                    'cell chosen', `data-geometry="${extra.name}-${i}"`);
        svg += draw(lid, ex, cy, extra.values[i], ew * dx - 4);
      }
    });
    return {svg: region(name, svg), bottom: y0 + 31 + nr * dy};
  }

  /* A matrix entry: as visual.cell draws it when that squeezes it by at most 0.86, else in a smaller font (not under 7)
     that fits its room (a 10 × 10 matrix's 5-character decimals in the small face). */
  function fitCell(id, cx, cy, v, room, size) {
    const s = String(v), exp = /×10/.test(s), px = exp ? 9 : {number: 12, compact: 10.5, small: 9.5}[size];
    const width = s.length * (0.61 * px - (exp ? 0.4 : 0));
    if (width * 0.86 <= room) return cell(id, cx, cy, v, room, size);
    const cls = 'number' + (size === 'compact' ? ' compact-number' : size === 'small' ? ' small-number' : '') +
                (/\.\d|×10/.test(s) ? ' decimal' : '') + (exp ? ' exp-number' : '');
    return txt(id, cx, cy, s, cls, 'middle', /^-?\d+$/.test(s), ` style="font-size: ${Math.max(7, px * room / width).toFixed(2)}px"`);
  }

  const mark = ok => ok === true ? '✓' : ok === false ? '✗' : '·';
  // each premise's check, written out on the line under the chips when it is selected
  function premiseText(o, key) {
    const r = o.r, n = o.n, R = sub(r);
    const texts = {
      hs: 'hs: every weight is 0.2 or more, so 0 < sᵢ ✓',
      hr: `hr: r = ${r} is ${r % 2 ? 'odd ✗' : 'even ✓'}`,
      hr0: `hr0: 0 < r = ${r} ✓`,
      hrn: `hrn: r = ${r} ${r < n ? '<' : '='} n = ${n} ${mark(r < n)}`,
      hk: `hk: k = r − 1 = ${r - 1} is ${(r - 1) % 2 ? 'odd ✗' : 'even ✓'}`,
      hkn: `hkn: k + 1 = ${r} ${r < n ? '<' : '='} n = ${n} ${mark(r < n)}`,
      hQ: `hQ: ${o.parity === 'odd' ? 'FᵀF' : 'QᵀQ'} ${o.orthonormal ? '= 1 ✓' : '≠ 1 ✗'} (its determinant is ${minus(o.gramDet)})`,
      hInv: o.invariant ? (o.dependent ? 'hInv: MQ = QB for some B; Q’s columns are dependent ✓' : 'hInv: MQ = QB, residual 0 ✓')
                        : `hInv: no B has MQ = QB (residual ${o.residual}) ✗`,
      hTop: o.parity === 'odd' ? `hTop: L = ${minus(o.L)}, the top of T’s symmetric part, chosen so ✓`
        : o.detB === null ? (o.dependent && o.invariant ? 'hTop: B is not determined (dependent columns) ·'
                                                        : `hTop: no B with MQ = QB; C${R}(M)’s top is ${minus(o.top)} ✗`)
        : `hTop: det B = ${minus(o.detB)}, C${R}(M)’s top is ${minus(o.top)} ${mark(o.holds.hTop)}`,
      hEigen: o.pZero ? 'hEigen: p(F) = 0, so T p(F) = L p(F) for every L ✓'
                      : `hEigen: T p(F) ${o.eigen ? '= L p(F) ✓' : `≠ L p(F), at ${o.angle}° to p(F) ✗`}`
    };
    return texts[key];
  }

  // a line of text at most `room` wide: drawn at its own width when its estimated width fits, else in a smaller font
  const fitted = (id, x, y, text, cls, size, room = 336, extra = '') =>
    txt(id, x, y, text, cls, 'start', false, scaledFont(textWidth(text, size), size, room) + extra);
  // a text's width, estimated per character (em: digits 0.58, spaces and light punctuation 0.28, capitals 0.64, the rest
  // 0.52): 1.00 to 1.08 times the width the page measured for the four fullest lines of a squeeze12 run, and every line
  // drawn at its own width fits its room (checks/squeeze12.py measures each)
  const textWidth = (text, size) => size * [...text].reduce((acc, c) =>
    acc + (/\d/.test(c) ? 0.58 : ' ,.;:·’'.includes(c) ? 0.28 : c !== c.toLowerCase() ? 0.64 : 0.52), 0);
  // a text estimated wider than its room is drawn in a smaller font, not squeezed: an estimate on the wide side then
  // leaves it a little short of its room, where a textLength would stretch it (checks/squeeze12.py measures both)
  const scaledFont = (estimate, size, room) => estimate > room ? ` style="font-size: ${(size * room / estimate).toFixed(2)}px"` : '';
  // the first of some wordings that fits a statement's line in 0.86 of its font or more, else the last
  const fits = (...texts) => texts.find(t => textWidth(t, 11) * 0.86 <= 336) || texts[texts.length - 1];

  function drawS112(o, st) {
    const n = o.n, r = o.r, odd = o.parity === 'odd', R = sub(r), fname = odd ? 'F' : 'Q';
    const rowsOf = key => key.split('').map(Number);
    const picked = st.rows ? st.rows.split(',').map(Number) : [];
    const minorLink = (i, j) => `minor-${o.rowSets[i]}` + (i === j ? '' : ` minor-${o.rowSets[j]}`);
    const facts = [];
    let view;
    const y0 = 17;
    if (st.view === 'C' || st.view === 'T') {
      const T = st.view === 'T', name = T ? 'T' : 'C', many = o.rowSets.length > 6;
      const op = T ? 'T' : `C${R}(M)`, sign = T ? 'T(Â, 𝟙)' : `C${R}(Â)`, ints = T ? o.Tint : o.Cint;
      if (many) {
        view = grid(name, `${op} factored: ${sign}, and the products of s over I`, ints, y0,
                    {rows: o.rowSets, heads: o.rowSets, extra: {head: '∏s', values: o.D, name: name + '-scale'}, link: minorLink,
                     shade: (i, j) => ints[i][j] === '0' ? '' : Number(ints[i][j]) > 0 ? 'related' : 'alternate'});
        // the top printed is the operator's of the statement: C_r(M)'s in the even one, T's (L) in the odd one, so the
        // compound's view in the odd statement prints none
        facts.push(`Entry I, J = (∏s over I) · ${sign} entry · (∏s over J)` + (T || !odd ? `; top ${minus(o.top)}` : ''));
      } else {
        view = grid(name, T ? `T = contracted (k := ${r - 1}) M s` : `C${R}(M): det M on rows I, columns J`, T ? o.T : o.C, y0,
                    {rows: o.rowSets, heads: o.rowSets, link: minorLink});
        facts.push(T ? `T = (∏s over I) · T(Â, 𝟙) · (∏s over J); top L = ${minus(o.top)}`
                     : `S110: C${R}(M) = C${R}(S) C${R}(Â) C${R}(S), C${R}(S) diagonal` + (odd ? '' : `; top ${minus(o.top)}`));
      }
      // C_r(M) is skew for r odd and symmetric for r even (S102); T, from Lean's cofactor and contracted with Mᵀ = −M,
      // has T_{J,I} = (−1)ᵏ T_{I,J}: skew for k odd, symmetric for k even (at r = n with k odd, T is the 1 × 1 zero, skew)
      if (!T) facts.push(`S102: C${R}(M)ᵀ = C${R}(Mᵀ), and Mᵀ = −M: ${r % 2 ? 'skew here (r odd)' : 'symmetric here (r even)'}`);
      else facts.push(`Tᵀ = (−1)ᵏ T, as Mᵀ = −M: ${o.k % 2 ? `skew here (k = ${o.k}, odd)` : `symmetric here (k = ${o.k}, even)`}`);
    } else if (st.view === 'M') {
      view = grid('M', 'M = SÂS, S = diag(s)', o.M, y0, {shade: (i, j) => i === j ? '' : i < j ? 'related' : 'alternate'});
    } else if (st.view === 'K') {
      view = grid('K', 'K = PₛMPₛ, the compression', o.K, y0);
      facts.push(`S115: K s = (${o.Ks.map(minus).join(', ')})`);
    } else if (st.view === 'P') {
      view = grid('P', `Pₛ = 1 − ssᵀ/‖s‖², ‖s‖² = ${o.normSq}`, o.P, y0);
      facts.push(`S114: Pₛ s = (${o.Ps.map(minus).join(', ')})`, 'In Lean P₀ = 1 (division by 0 gives 0), and P₀0 = 0 too');
    } else if (st.view === 'Q' || st.view === 'MQ') {
      const isQ = st.view === 'Q';
      const cols = isQ ? o.frameCols : o.MQ[0] ? o.MQ[0].map((_, j) => o.MQ.map(row => row[j])) : [];
      const own = cols.length - (odd ? 1 : 0);
      const heads = isQ ? [...(odd ? ['s/‖s‖'] : []), ...range(own).map(j => 'q' + sub(j))]
                        : [...(odd ? ['Ms/‖s‖'] : []), ...range(own).map(j => 'Mq' + sub(j))];
      view = grid(st.view, isQ ? (odd ? 'F = [s/‖s‖, Q], Q = Q₀X' : 'Q = Q₀X') : (odd ? 'MF' : 'MQ'),
                  range(n).map(i => cols.map(c => c[i])), y0, {heads, shade: () => '', rowBoxes: {picked}});
      if (isQ) facts.push(o.X.length >= 2 ? `X = R(ψ)·[[a, h], [0, 1]] on q₀, q₁: det X = a = ${minus(o.detX)}`
        : o.X.length === 1 ? `X = [a]: det X = ${minus(o.detX)}` : 'Q has no columns: det X = 1, the empty determinant');
      if (isQ && odd) facts.push('F₀ = [s/‖s‖, Q₀], the line frame before X');
    } else if (st.view === 'B') {
      if (o.B) {
        view = grid('B', o.invariant ? 'B, with MQ = QB' : 'B = (QᵀQ)⁻¹QᵀMQ, the closest', o.B, y0);
        facts.push(o.invariant ? `MQ = QB, det B = ${minus(o.detB)}` : `MQ ≠ QB for every B: residual ${o.residual}`);
      } else {
        view = {svg: region('B', txt('e12-B-heading', 12, y0, 'B: Q’s columns are dependent (det X = 0)', 'heading') +
                                 txt('e12-B-note', 12, y0 + 20, 'QᵀQ is singular, so no B = (QᵀQ)⁻¹QᵀMQ is defined;', 'axis') +
                                 txt('e12-B-note-2', 12, y0 + 20 + LINE, `p(Q) = 0, and C${R}(M)p(Q) = 0 = λ p(Q) for every λ`, 'axis')), bottom: y0 + 26 + LINE};
      }
    } else {
      view = grid('pair', odd ? 'VᵀKV = pairBlock(σ), V ⟂ s' : 'UᵀMU = pairBlock(σ)', o.pair.block, y0,
                  {heads: o.pair.heads, rows: o.pair.heads, tall: 22,   // rows 22 tall leave room for the three notes at n = 5
                   shade: (i, j) => o.pair.block[i][j] === '0' ? '' : i < j ? 'related' : 'alternate'});
      facts.push(`σ = (${o.pair.sigma.join(', ')}), from 0 as in Lean; residual ${o.pair.residual}` +
                 (o.pair.m ? `; cutoff m = ${o.pair.m}: ${o.pair.vacuous ? 'vacuous' : o.pair.cutoff ? 'strict' : 'not strict'}` : ''));
      facts.push('S120, S121 are open: stated, not proved; nothing depends on them');
      // S111 on the basis drawn: its compound is orthogonal too (the largest entry of C(U)ᵀC(U) − 1)
      const W = odd ? 'W' : 'U';
      facts.push(`S111: ${odd ? 'W = [s/‖s‖, V]' : 'U'} is orthogonal, so C${R}(${W})ᵀC${R}(${W}) = 1, off by ${o.pair.compoundOrthogonal}`);
    }
    let svg = view.svg, y = view.bottom + 13;
    // as many of the view's notes as fit above the bars' heading (a tall matrix leaves room for one)
    facts.filter((_, i) => y + 13 * i <= 201).forEach((f, i) => {
      svg += region(i ? `view-note-${i + 1}` : 'view-note', fitted(`e12-view-note-${i}`, 12, y + 13 * i, f, 'tiny', 9.5));
    });
    y = 214;
    // the Plücker vector of the frame of the statement as bars; each bar selects its rows
    svg += txt('e12-bars-heading', 12, y, `Plücker vector p(${fname}), by rows I`, 'heading');
    const selected = o.selected ? `rows ${o.selected.rows.split(',').join('')}: ${minus(o.selected.value)}` : 'No rows selected';
    svg += region('selected-minor', txt('e12-selected', 348, y, selected, o.selected ? 'number' + (/\./.test(o.selected.value) ? ' decimal' : '') : 'axis', 'end'));
    y += 8;
    // the row keys go under the values (six bars or fewer, each with its value) or, past six, just under the axis when
    // no minor is negative
    const count = o.p.length, bw = 336 / count, zero = y + 27;
    const keyY = count > 6 && !o.p.some(v => N.parse(v) < 0) ? zero + 11 : y + 55;
    const most = Math.max(1e-12, ...o.p.map(v => Math.abs(N.parse(v))));
    let bars = '';
    bars += `<line x1="12" x2="348" y1="${zero}" y2="${zero}" class="axis-line" aria-hidden="true"/>`;
    o.p.forEach((v, i) => {
      const cx = 12 + bw * (i + 0.5), key = o.rowSets[i], rows = rowsOf(key), lab = `e12-bar-label-${i}`;
      const value = N.parse(v), hgt = Math.max(1.5, 19 * Math.abs(value) / most), sel = 'rows:' + rows.join(',');
      bars += rect((cx - bw / 2 + 1).toFixed(2), y - 2, (bw - 2).toFixed(2), 62, lab, 'bar-hit' + (st.rows === rows.join(',') ? ' picked' : ''),
                  pick(sel, true).trim() + ` data-part="minor-${key}"`);
      bars += `<rect x="${(cx - Math.min(12, bw * 0.32)).toFixed(2)}" y="${(value >= 0 ? zero - hgt : zero).toFixed(2)}" ` +
             `width="${(2 * Math.min(12, bw * 0.32)).toFixed(2)}" height="${hgt.toFixed(2)}" aria-labelledby="${lab}" ` +
             `class="${value > 0 ? 'pbar' : value < 0 ? 'nbar' : 'pbar ghost'}" data-bar="minor-${key}" ` +
             `data-link="${rows.map(k => 'row-' + k).join(' ')} plot-minor-${key}" data-number="${v}"/>`;
      bars += txt(lab, cx, keyY, key, 'tiny bar-key', 'middle');
      if (count <= 6) bars += cell(`e12-bar-value-${i}`, cx, value >= 0 ? zero + 10 : zero - 10, v, bw - 6, 'compact');
    });
    svg += region('minors', bars);
    y += 70;
    // the statements' lines, each named by its statement
    const I = setLabel(rowsOf(o.at.rows)), op = odd ? 'T' : `C${R}(M)`, f = fname;
    const lines = [
      ['S096-line', `S096: det(${f}ᵀ${f}) = ${minus(o.gramDet)} = Σ p_I² = ${minus(o.sumSquares)}` +
                    (o.orthonormal ? `; S108: ${f}ᵀ${f} = 1, p ≠ 0` : '')],
      ['S101-line', `S101: det(${f}ᵀM${f}) = ${minus(o.cbLeft)} = Σ p_I(${f}) p_I(M${f}) = ${minus(o.cbRight)}`],
      ['S107-line', `S107: p(M${f}) = C${R}(M)p(${f}); at I = ${I}: ${minus(o.at.pMQ)} = ${minus(o.at.Cp)}`],
      ['S109-line', `S109: p(${f}) = det X · p(${f}₀); at I: ${minus(o.at.p)} = ${minus(o.detX)} · ${minus(o.at.p0)}`]
    ];
    if (!odd) {
      lines.push(['S112-line', o.invariant && !o.dependent ? `S112: MQ = QB, det B = ${minus(o.detB)}, so ${op}p(Q) = ${minus(o.detB)} · p(Q)`
        : o.dependent ? `Q’s columns are dependent: p(Q) = 0 and ${op}p(Q) = 0`
        : `S112: MQ ≠ QB (residual ${o.residual}), so it does not apply`]);
    } else {
      lines.push(['S112-line', o.pZero ? 'p(F) = 0, so T p(F) = L p(F) for every L'
        : o.eigen ? `T p(F) = L p(F), L = ${minus(o.L)}: an eigenvector at the top`
        : `T p(F) ≠ L p(F), L = ${minus(o.L)}: ` + (o.angle === null ? 'T p(F) = 0' : `at ${o.angle}° to p(F)`)]);
    }
    // the kernel statement: S119 (even, n odd: k ⟂ Q) or S080 (odd: s ⟂ Q). Where it applies, the products are 0 by it;
    // where it does not, the line says so and which hypothesis fails (Q not a strict top frame of MᵀM or KᵀK, and
    // why, or r = n). The first wording that fits the line (fits), the products dropped first
    if (odd || o.kernel) {
      const G = odd ? 'KᵀK' : 'MᵀM', S = odd ? 'S080' : 'S119', x = odd ? 's' : 'k';
      const prod = `${x} · q = (${(odd ? o.Qs : o.Qk).map(minus).join(', ')})`;
      const why = {orthonormal: 'QᵀQ ≠ 1', invariant: `${G}Q ≠ QD`, separation: 'no strict gap'}[o.topFails];
      const notTop = `Q is not a strict top frame of ${G}`, full = odd ? o.k < n : r < n;
      lines.push(['kernel-line', odd && o.k === 0
        ? fits(`S114, S115: Pₛs = 0, Ks = 0; S080: Q has no columns, so nothing to be perpendicular to`,
               'S080: Q has no columns, so there is nothing to be perpendicular to')
        : o.kernelApplies
          ? fits(odd ? `S115: Ks = 0; S080: Q is a strict top frame of KᵀK, so ${prod}` : `S119: Q is a strict top frame of MᵀM, r < n and Mk = 0, so ${prod}`,
                 `${S}: Q is a strict top frame of ${G}${odd ? '' : ' and r < n'}, so ${prod}`,
                 `${S}: Q is a strict top frame of ${G}${odd ? '' : ' and r < n'}, so ${x} ⟂ Q`)
          : !full
            ? (o.topFrame ? fits(`${S} does not apply: r = n; ${prod}`, `${S} does not apply: r = n`)
                          : fits(`${S} does not apply: r = n, and ${notTop} (${why})`, `${S} does not apply: r = n, and ${notTop}`))
            : fits(`${S} does not apply: ${notTop} (${why}); ${prod}`, `${S} does not apply: ${notTop} (${why})`,
                   `${S} does not apply: ${notTop}`)]);
    }
    else lines.push(['kernel-line', 'S119: n even, M is invertible, nothing to be perpendicular to']);
    const plotLink = {'S096-line': 'plot-p', 'S107-line': 'plot-pmq', 'S109-line': 'plot-parallelogram', 'S112-line': 'angle-curve',
                      'kernel-line': 'kernel-line-3d'};
    lines.forEach(([name, text], i) => {
      svg += region(name, fitted(`e12-line-${i}`, 12, y + LINE * i, text, 'axis line-text', 11, 336,
                                 ` data-geometry="${name}"` + (plotLink[name] ? ` data-link="${plotLink[name]}"` : '')));
    });
    y += LINE * lines.length + 4;
    // H9's premises as chips (one line); a chip selects its check, written on the line below
    const list = PREMISES[odd ? 'odd' : 'even'], cw = 336 / list.length;
    svg += txt('e12-premises-heading', 12, y, `${o.statement}’s premises (H9)`, 'heading');
    y += 8;
    const where = {hQ: 'S096-line', hInv: 'S112-line', hTop: 'S112-line', hEigen: 'S112-line', hrn: 'kernel-line', hkn: 'kernel-line'};
    let chips = '';
    list.forEach(([key], k) => {
      const x = 12 + k * cw, ok = o.holds[key], lab = `e12-premise-${key}`;
      chips += rect((x + 1).toFixed(2), y, (cw - 3).toFixed(2), 19, lab, 'cell premise-chip' + (ok === true ? ' ok' : ok === false ? ' fails' : ' open') +
                    (st.premise === key ? ' picked' : ''), `data-geometry="premise-${key}"` + (where[key] ? ` data-link="${where[key]}"` : '') + pick('premise:' + key, true));
      chips += txt(lab, x + cw / 2, y + 9.5, mark(ok) + ' ' + key, 'axis chip-text' + (ok === false ? ' warn' : ''), 'middle');
    });
    svg += region('premises', chips);
    y += 33;
    const verdict = o.all
      ? `Every premise holds: ${o.statement} gives one strict sign (${o.p.length} ${o.positive ? 'positive' : 'negative'})`
      : `${o.failed.length === 1 ? 'A premise fails' : o.failed.length ? o.failed.length + ' premises fail' : 'A premise is open'}: ${o.statement} says nothing; ` +
        (o.oneSign ? 'one sign (computed)' : `${o.positive} +, ${o.negative} −` + (o.zeros ? `, ${o.zeros} zero` : ''));
    svg += region('verdict', fitted('e12-verdict', 12, y, verdict, 'axis' + (o.all ? '' : ' warn'), 11));
    y += LINE;
    svg += region('premise-line', fitted('e12-premise-line', 12, y, st.premise ? premiseText(o, st.premise) : 'No premise selected: click a chip', 'axis', 11));
    y += LINE;
    svg += txt(NOTE, 12, y, s112.note(st), 'axis select-note', 'start', false, ` data-default="${escape(s112.note(st))}" aria-live="polite"`);
    return svg;
  }

  core.withField(s112);
  core.scenes[ID] = s112;
  visual.drawings[ID] = drawS112;
  const api = {frames, columnChange, qCols, exactFrame, pairFrame, columnOrder, PREMISES, VIEWS, Z, premiseText, signMinor, signContracted, W, H,
               plucker, dot, norm, mul, transpose, symTop, combos, angleOf, topFrame};
  root.BoundarySitting12 = api;
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
})(globalThis);
