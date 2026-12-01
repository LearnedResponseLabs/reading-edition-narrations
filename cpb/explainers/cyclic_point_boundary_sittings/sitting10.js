/* Sitting 10: the spectral headlines (S075 to S078, S094). One scene, s10-S076: its state, the exact panel's numbers
   and their drawing. Labels run from 0 to n − 1, as in Lean.

   The Lean definitions (CyclicPoint/Defs.lean, Layer1/Defs.lean, Layer3/Defs.lean): M = weightedSign s = SÂS;
   Pₛ = projection s = 1 − ssᵀ/‖s‖²; K = compressed s = PₛMPₛ; gram A = AᵀA. A frame Q (n × 2m, orthonormal) of a
   strictly separated top eigenspace of the Gram matrix has one strict sign: its minors on the rows (pluckerOf) are
   all positive or all negative; in odd rank the line frame [s/‖s‖, Q] (lineFrame) has one strict sign and Q ⟂ s.

   What is exact here: M, Pₛ, K and the Gram matrix, and the Gram's characteristic polynomial, factored as
   λ^z · p(λ)² with p monic (a pair value is exact when it is a rational root of p). Eigenvectors are not rational in
   general, so the frame, its minors and the Rayleigh quotients are computed in floating point and printed as decimals,
   which the page marks. The frame drawn is one frame of the top space, chosen to be reproducible (spectral(), below);
   the statements hold for every frame. */
(function (root) {
  'use strict';
  const {q} = root.SeriesExact || require('./common/exact.js');
  const core = root.BoundaryCore || require('./core.js');
  const visual = root.BoundaryVisual || require('./visual.js');
  const N = root.BoundaryNumbers || require('./numbers.js');
  const {jacobi, det} = root.BoundaryGeometry || require('./geometry.js');
  const {txt, rect, cell, number, escape} = visual;
  const range = n => Array.from({length: n}, (_, i) => i);
  const sub = n => String(n).split('').map(d => '₀₁₂₃₄₅₆₇₈₉'[d]).join('');
  const SUP = '⁰¹²³⁴⁵⁶⁷⁸⁹';
  const minus = s => String(s).replace(/^-/, '−');
  const region = (name, body) => `<g data-geometry-group="${name}" data-region="${name}">${body}</g>`;
  const ID = 's10-S076';
  const NOTE = 's10-note';

  // ---------------------------------------------------------------- the state's ranges
  const pairCount = (n, parity) => parity === 'odd' ? Math.floor((n - 1) / 2) : Math.floor(n / 2);
  // H8: 1 ≤ m, 2m ≤ n (even) or 2m + 1 ≤ n (odd); every pair is a possible cutoff
  const maxM = st => Math.max(1, pairCount(st.n, st.parity));
  const lineFrame = st => st.parity === 'odd' && st.frame !== 'alone';
  const rank = st => 2 * st.m + (lineFrame(st) ? 1 : 0);
  const combos = (n, r) => {
    const out = [], pick = (start, acc) => {
      if (acc.length === r) { out.push(acc.slice()); return; }
      for (let i = start; i < n; i++) { acc.push(i); pick(i + 1, acc); acc.pop(); }
    };
    pick(0, []);
    return out;
  };
  const setLabel = I => '{' + I.join(', ') + '}';

  // ---------------------------------------------------------------- floating point: the spectrum, the frame, its minors
  const mul = (A, B) => A.map(row => B[0].map((_, j) => row.reduce((acc, v, k) => acc + v * B[k][j], 0)));
  const transpose = A => A[0].map((_, j) => A.map(row => row[j]));
  const dot = (a, b) => a.reduce((acc, x, i) => acc + x * b[i], 0);
  const unit = v => { const r = Math.sqrt(dot(v, v)); return v.map(x => x / r); };
  const apply = (A, v) => A.map(row => dot(row, v));
  const project = (basis, x) => basis.reduce((acc, b) => { const c = dot(b, x); return acc.map((y, i) => y + c * b[i]); },
                                             x.map(() => 0));
  const clean = (x, scale = 1) => Math.abs(x) <= 1e-12 * scale ? 0 : x;
  const TOL = 1e-9;
  /* The frame drawn, a choice made to be reproducible (the Python check makes the same one): for each pair value σ²
     of the Gram matrix, its eigenspace's frame is u = P e₀/|P e₀| and v = A u/σ (P the projection onto the
     eigenspace, A = M or K), so (u, v) is an orthonormal basis of the pair's plane. The frame [u₁, v₁, …, u_m, v_m] is
     oriented so that the first nonzero minor of what the bars show is positive; θ turns each pair's (u, v) by θ, and
     the reflection negates the last column. The test vectors: y = cos α · (first column) + sin α · (last column), in
     the frame's span; x = cos β · x_hi + sin β · x_lo, unit vectors P e₀/|P e₀| of the highest and the lowest
     eigenspaces outside the frame (when they are one space, the second is P e₁ made perpendicular to the first). */
  function spectral(st) {
    const n = st.n, odd = st.parity === 'odd';
    const s = range(n).map(i => st['s' + i]);
    const M = s.map((x, i) => s.map((y, j) => i === j ? 0 : x * y * (i < j ? 1 : -1)));
    const ns = dot(s, s);
    const P = s.map((x, i) => s.map((y, j) => (i === j ? 1 : 0) - x * y / ns));
    const A = odd ? mul(mul(P, M), P) : M;
    const G = mul(transpose(A), A);
    const {values, vectors} = jacobi(G);
    const order = range(n).sort((a, b) => values[b] - values[a]);
    const vals = order.map(i => values[i]), vecs = order.map(i => vectors.map(row => row[i]));
    const h = pairCount(n, st.parity), z = n - 2 * h, top = Math.max(vals[0], 1e-300);
    const spaces = [...range(h).map(k => [vecs[2 * k], vecs[2 * k + 1]]), ...(z ? [vecs.slice(2 * h)] : [])];
    const pairs = range(h).map(k => vals[2 * k]);
    const e = i => range(n).map(j => i === j ? 1 : 0);
    const pairFrame = k => {
      const u = unit(project(spaces[k], e(0))), sigma = Math.sqrt(pairs[k]);
      return [u, apply(A, u).map(x => x / sigma)];
    };
    const first = st.frame === 'next' ? 2 : 1;
    const used = range(st.m).map(a => first - 1 + a);
    const cols = used.flatMap(pairFrame);
    const line = s.map(x => x / Math.sqrt(ns));
    const withLine = lineFrame(st), r = rank(st), sets = combos(n, r);
    const shown = C => range(n).map(i => withLine ? [line[i], ...C.map(c => c[i])] : C.map(c => c[i]));
    const minorsOf = C => { const F = shown(C); return sets.map(I => det(I.map(i => F[i]))); };
    const firstNonzero = xs => xs.find(x => Math.abs(x) > TOL);
    if ((firstNonzero(minorsOf(cols)) ?? 1) < 0) cols[cols.length - 1] = cols[cols.length - 1].map(x => -x);
    const th = st.theta * Math.PI / 180, c = Math.cos(th), sn = Math.sin(th);
    const turned = range(st.m).flatMap(a => {
      const [u, v] = [cols[2 * a], cols[2 * a + 1]];
      return [u.map((x, i) => c * x + sn * v[i]), u.map((x, i) => -sn * x + c * v[i])];
    });
    if (st.flip) turned[turned.length - 1] = turned[turned.length - 1].map(x => -x);
    const frame = shown(turned);
    const minors = minorsOf(turned).map(x => clean(x));
    const quad = x => dot(x, apply(G, x));
    const al = st.alpha * Math.PI / 180, be = st.beta * Math.PI / 180;
    const y = turned[0].map((x, i) => Math.cos(al) * x + Math.sin(al) * turned[turned.length - 1][i]);
    const outside = range(spaces.length).filter(k => !used.includes(k));
    let x = null, xTwo = false;
    if (outside.length) {
      const hi = outside[0], lo = outside[outside.length - 1], xh = unit(project(spaces[hi], e(0)));
      let xl = null;
      if (hi !== lo) xl = unit(project(spaces[lo], e(0)));
      else if (spaces[hi].length > 1) {
        const w = project(spaces[hi], e(1)), k = dot(w, xh);
        xl = unit(w.map((v, i) => v - k * xh[i]));
      }
      xTwo = xl !== null;
      x = xTwo ? xh.map((v, i) => Math.cos(be) * v + Math.sin(be) * xl[i]) : xh;
    }
    const last = used[used.length - 1];
    // the eigenvalue just below the frame's last pair: the next pair, or the kernel's 0, or none (2m = n)
    const next = last + 1 < h ? pairs[last + 1] : z ? 0 : null;
    const above = used[0] > 0 ? pairs[used[0] - 1] : null;
    return {n, h, z, s, M, P, A, G, values: vals.map((v, i) => i >= 2 * h ? 0 : v), pairs, top, used, first, frame,
            columns: turned, line: withLine ? line : null, withLine, rank: r, sets, minors, y, x, xTwo,
            qy: clean(quad(y), top), qx: x ? clean(quad(x), top) : null, inside: pairs[last], next, above,
            outsideKinds: outside.map(k => k < h ? 'pair' : 'kernel'),
            perp: odd ? Math.max(...turned.map(col => Math.abs(dot(s, col)))) : null};
  }

  // ---------------------------------------------------------------- exact algebra in a field F (numbers.js)
  const sumF = (F, xs) => xs.reduce((a, b) => a.add(b), F.int(0));
  const mulF = (F, A, B) => A.map(row => B[0].map((_, j) => sumF(F, row.map((v, k) => v.mul(B[k][j])))));
  const transposeF = A => A[0].map((_, j) => A.map(row => row[j]));
  // det(λ·1 − A) by Faddeev–LeVerrier, highest power first: [1, c₁, …, cₙ]
  function charpoly(F, A) {
    const n = A.length, c = [F.int(1)];
    let Mk = range(n).map(() => range(n).map(() => F.int(0)));
    for (let k = 1; k <= n; k++) {
      Mk = mulF(F, A, Mk).map((row, i) => row.map((v, j) => i === j ? v.add(c[c.length - 1]) : v));
      const AM = mulF(F, A, Mk);
      c.push(sumF(F, range(n).map(i => AM[i][i])).div(F.int(k)).mul(F.int(-1)));
    }
    return c;
  }
  // the monic p of degree h with p² = q (q monic of degree 2h, highest power first); checked exactly in exact arithmetic
  function polySqrt(F, quartic, h) {
    const a = [F.int(1)];
    for (let k = 1; k <= h; k++) {
      a.push(quartic[k].sub(sumF(F, range(k - 1).map(i => a[i + 1].mul(a[k - 1 - i])))).div(F.int(2)));
    }
    if (F.exact) {
      for (let k = 0; k <= 2 * h; k++) {
        const lo = Math.max(0, k - h), hi = Math.min(k, h);
        const sq = sumF(F, range(hi - lo + 1).map(i => a[lo + i].mul(a[k - lo - i])));
        if (!F.isZero(sq.sub(quartic[k]))) throw Error('The Gram polynomial is not λ^z · p².');
      }
    }
    return a;
  }
  const evalPoly = (F, p, x) => p.reduce((acc, c) => acc.mul(x).add(c), F.int(0));
  // A pair value is printed exactly when it is a rational root of p: the continued-fraction convergents of the
  // computed value (denominators up to 10⁶) are tried exactly.
  function rationalRoot(F, p, x) {
    if (!F.exact || !(x > 0)) return null;
    let [h0, h1, k0, k1, y] = [0n, 1n, 1n, 0n, x];
    for (let step = 0; step < 30; step++) {
      const a = BigInt(Math.floor(y));
      [h0, h1] = [h1, a * h1 + h0];
      [k0, k1] = [k1, a * k1 + k0];
      if (k1 > 1000000n) return null;
      const c = q(h1 + '/' + k1);
      if (F.isZero(evalPoly(F, p, c))) return c;
      const frac = y - Math.floor(y);
      if (frac < 1e-12) return null;
      y = 1 / frac;
    }
    return null;
  }
  // w = M⁻¹ s, exactly (n even: M is invertible, Pf M = ∏ s)
  function solve(F, M, b) {
    const n = M.length, a = M.map((row, i) => [...row, b[i]]);
    for (let col = 0; col < n; col++) {
      const p = range(n - col).map(i => i + col).find(i => !F.isZero(a[i][col]));
      if (p === undefined) return null;
      [a[col], a[p]] = [a[p], a[col]];
      const pivot = a[col][col];
      a[col] = a[col].map(v => v.div(pivot));
      for (let i = 0; i < n; i++) if (i !== col && !F.isZero(a[i][col])) {
        const f = a[i][col];
        a[i] = a[i].map((v, j) => v.sub(f.mul(a[col][j])));
      }
    }
    return a.map(row => row[n]);
  }
  // χ(λ) = λ^z · p(λ)² as text: integers and fractions as the page prints them, λ's powers as superscripts
  function polyText(F, z, p) {
    const h = p.length - 1, terms = [];
    p.forEach((c, k) => {
      const e = h - k;
      if (F.isZero(c)) return;
      const neg = F.sign(c) < 0, mag = neg ? c.mul(F.int(-1)) : c, text = F.str(mag);
      const one = text === '1' && e > 0;
      const power = e === 0 ? '' : e === 1 ? 'λ' : 'λ' + SUP[e];
      const coef = one ? '' : text + (power && /[/.×]/.test(text) ? '·' : '');
      terms.push([neg, coef + power]);
    });
    const body = terms.map(([neg, t], i) => i === 0 ? (neg ? '−' : '') + t : (neg ? ' − ' : ' + ') + t).join('');
    const lead = z === 0 ? '' : z === 1 ? 'λ · ' : 'λ' + SUP[z] + ' · ';
    return lead + '(' + body + ')²';
  }

  // ---------------------------------------------------------------- the scene
  const weights = range(6).map(i => core.weight(i));
  const ones = s => s.every(x => x === 1);
  const s076 = {
    initial: {n: 3, parity: 'even', m: 1, view: 'matrix', frame: 'top', rows: '',
              s0: 1, s1: 1, s2: 1, s3: 1, s4: 1, s5: 1, theta: 0, flip: 0, alpha: 0, beta: 0},
    sliders: [
      {key: 'n', label: 'n · points', name: 'n', min: 3, max: 6, step: 1},
      {key: 'm', label: 'm · pairs in the frame', name: 'm', min: 1, max: maxM, step: 1}
    ],
    boxes: [
      {key: 'parity', label: 'Rank · 2m or 2m + 1', error: 'No such rank.'},
      {key: 'view', label: 'Matrix · in view', error: 'No such matrix.'},
      {key: 'frame', label: 'Frame · which pairs', error: 'No such frame.'},
      {key: 'rows', label: 'Rows I · minor shown', error: 'No such row set.'}
    ],
    choices(key, st) {
      const odd = st.parity === 'odd';
      if (key === 'parity') return [['even', '2m, even: M'], ['odd', '2m + 1, odd: K']];
      if (key === 'view') return odd ? [['matrix', 'K = PₛMPₛ'], ['P', 'Pₛ = 1 − ssᵀ/‖s‖²'], ['gram', 'Gram KᵀK']]
                                     : [['matrix', 'M = SÂS'], ['gram', 'Gram MᵀM']];
      if (key === 'frame') {
        const out = [['top', 'top m pairs']];
        if (pairCount(st.n, st.parity) >= st.m + 1) out.push(['next', 'pairs 2 to m + 1']);
        if (odd) out.push(['alone', 'Q without s']);
        return out;
      }
      return [['', 'none'], ...combos(st.n, rank(st)).map(I => [I.join(','), setLabel(I)])];
    },
    accepts(key, value, st) {
      return typeof value === 'string' && this.choices(key, st).some(([v]) => v === value);
    },
    adjust(next, changes, strict) {
      if (!strict || !Object.hasOwn(changes, 'm')) next.m = Math.min(next.m, maxM(next));
    },
    // the exact panel uses the shape of the state and the weights in use; θ, the reflection and the test vectors move
    // only decimals
    uses: (key, st) => /^s\d$/.test(key) ? Number(key.slice(1)) < st.n : !['theta', 'alpha', 'beta'].includes(key),
    labelKeys: ['parity', 'view', 'frame', 'chi', 'rowSets', 'selected.rows', 'frameKind'],
    calculate(st, F) {
      const n = st.n, odd = st.parity === 'odd', sp = spectral(st);
      const s = range(n).map(i => F.of(st['s' + i]));
      const M = range(n).map(i => range(n).map(j => i === j ? F.int(0) : s[i].mul(s[j]).mul(F.int(i < j ? 1 : -1))));
      let P = null, K = null, norm = null;
      if (odd) {
        norm = sumF(F, s.map(x => x.mul(x)));
        P = range(n).map(i => range(n).map(j => F.int(i === j ? 1 : 0).sub(s[i].mul(s[j]).div(norm))));
        K = mulF(F, mulF(F, P, M), P);
      }
      const A = odd ? K : M, G = mulF(F, transposeF(A), A);
      const chi = charpoly(F, G), h = sp.h, z = sp.z;
      if (F.exact && chi.slice(2 * h + 1).some(c => !F.isZero(c))) throw Error('The Gram matrix has more zeros than expected.');
      const p = polySqrt(F, chi.slice(0, 2 * h + 1), h);
      // pair values: exact when p is linear or the value is a rational root of p; else the computed decimal
      const exactPairs = range(h).map(k => h === 1 ? p[1].mul(F.int(-1)) : rationalRoot(F, p, sp.pairs[k]));
      const pairText = k => exactPairs[k] !== null && (F.exact || h === 1) ? F.str(exactPairs[k]) : N.decimal(clean(sp.pairs[k], sp.top));
      const pairs = range(h).map(pairText);
      const last = sp.used[sp.used.length - 1];
      const insideExact = exactPairs[last];
      const nextExact = last + 1 < h ? exactPairs[last + 1] : z ? F.int(0) : null;
      const gap = sp.next === null ? null : insideExact !== null && nextExact !== null && (F.exact || h === 1)
        ? F.str(insideExact.sub(nextExact)) : N.decimal(clean(sp.inside - sp.next, sp.top));
      const minors = sp.minors.map(x => N.decimal(x));
      const positive = sp.minors.filter(x => x > 0).length, negative = sp.minors.filter(x => x < 0).length;
      const rowSets = sp.sets.map(I => I.join(''));
      const chosen = st.rows ? sp.sets.findIndex(I => I.join(',') === st.rows) : -1;
      const out = {
        n, m: st.m, parity: st.parity, view: st.view, frame: st.frame, rank: sp.rank,
        M: M.map(r => r.map(F.str)), G: G.map(r => r.map(F.str)),
        kernel: z, p: p.map(F.str), chi: polyText(F, z, p), pairs,
        cutoff: {after: 2 * (sp.first - 1 + st.m), inside: pairs[last], next: sp.next === null ? null : last + 1 < h ? pairs[last + 1] : '0',
                 gap},
        above: sp.above === null ? null : pairs[sp.used[0] - 1],
        rowSets, minors, positive, negative, oneSign: positive === minors.length || negative === minors.length,
        selected: chosen < 0 ? null : {rows: st.rows, value: minors[chosen]},
        quotients: {y: N.decimal(sp.qy), x: sp.qx === null ? null : N.decimal(sp.qx)},
        // the strict inequality at these two vectors (vacuous when nothing is outside the frame)
        holds: sp.qx === null ? true : sp.qx < sp.qy - 1e-9 * sp.top,
        frameKind: sp.withLine ? 'line frame' : 'frame'
      };
      if (odd) Object.assign(out, {K: K.map(r => r.map(F.str)), P: P.map(r => r.map(F.str)), normSq: F.str(norm)});
      // two small cases the brief names: computed facts, shown with what they compare (not Lean statements)
      if (n === 3 && !odd && st.m === 1 && st.frame === 'top') {
        out.weightsOn = [[0, 1], [0, 2], [1, 2]].map(([i, j]) => F.str(s[i].mul(s[j])));
      }
      if (n === 4 && odd && st.m === 1 && st.frame === 'top') {
        const w = solve(F, M, s);
        out.w = w.map(F.str);
        out.alternating = w.map((v, j) => F.str(j % 2 ? v.mul(F.int(-1)) : v));
      }
      out.cotangents = ones(range(n).map(i => st['s' + i])) ? (odd ? 'cot²(rπ/n)' : 'cot²((2r − 1)π/2n)') : null;
      return out;
    },
    // a bar selects its rows I; a pair selects the cutoff after it (the top m pairs)
    click(st, select) {
      const [kind, value] = select.split(':');
      if (kind === 'rows') return {set: {rows: value}, light: select};
      if (kind === 'pair') {
        const k = Number(value);
        if (!(Number.isInteger(k) && k >= 1 && k <= maxM(st))) return {refused: 'Refused: no such pair'};
        return {set: {m: k, frame: 'top'}, light: select};
      }
      return {refused: 'Refused: nothing to select'};
    },
    hint(st, select) {
      const [kind, value] = select.split(':');
      if (kind === 'rows') {
        const I = value.split(',').map(Number);
        return value === st.rows ? 'Rows I = ' + setLabel(I) + ' are selected' : 'Click: select rows I = ' + setLabel(I);
      }
      const k = Number(value);
      return k === st.m && st.frame === 'top' ? 'The cutoff is after pair ' + k + ' (2m = ' + 2 * k + ')'
                                              : 'Click: cutoff after pair ' + k + ', the top ' + (k === 1 ? 'pair' : k + ' pairs');
    },
    note: () => 'Click a bar for its rows, or a pair for the cutoff'
  };

  // ---------------------------------------------------------------- the exact drawing
  const pick = (select, tab) => ` data-select="${select}" role="button" aria-describedby="${NOTE}"` + (tab ? ' tabindex="0"' : '');
  // A matrix of exact entries: the full width, a cell's number inline when it fits (squeezed by at most a sixth),
  // else as a stacked fraction (two lines and a rule), so no entry is drawn too small to read.
  const CHAR = 0.61 * 10.5, SMALL = 0.61 * 9.5;
  function exactMatrix(name, title, values, y0, link) {
    const n = values.length, dx = Math.min(64, 336 / (n + 1)), room = dx - 4;
    const stacked = v => /\//.test(v) && v.length * CHAR > room * 1.2;
    const any = values.some(row => row.some(stacked)), dy = any ? 25 : 20;
    let svg = txt(`e10-${name}-heading`, 12, y0, title, 'heading');
    range(n).forEach(j => { svg += txt(`e10-${name}-col-${j}`, 12 + (j + 1.5) * dx, y0 + 18, String(j), 'axis', 'middle'); });
    values.forEach((row, i) => {
      const cy = y0 + 31 + (i + 0.5) * dy;
      svg += txt(`e10-${name}-row-${i}`, 12 + dx * 0.48, cy, String(i), 'axis', 'middle');
      row.forEach((v, j) => {
        const cx = 12 + (j + 1.5) * dx, lid = `e10-${name}-cell-${i}-${j}`, linked = link ? link(i, j) : '';
        const shade = i === j ? '' : name === 'gram' || name === 'P' ? 'related' : i < j ? 'related' : 'alternate';
        svg += rect(cx - dx / 2 + 1, cy - dy / 2 + 1, dx - 2, dy - 2, lid, 'cell ' + shade,
                    `data-geometry="${name}-${i}-${j}"` + (linked ? ` data-link="${linked}"` : ''));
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
    return {svg: region(name, svg), bottom: y0 + 31 + n * dy};
  }

  // A polynomial's text on lines, the first at most `first` characters and the others at most `rest`, broken only
  // before " + " or " − " (a term is never split; a single term longer than its line stays on its own line)
  function wrapTerms(text, first, rest) {
    const parts = text.split(/(?= [+−] )/), lines = [''];
    parts.forEach(p => {
      const last = lines[lines.length - 1];
      if (last && (last + p).length > (lines.length === 1 ? first : rest)) lines.push(p.trim());
      else lines[lines.length - 1] = last + p;
    });
    return lines;
  }

  function drawS076(o, st) {
    const n = o.n, odd = o.parity === 'odd';
    const views = odd ? {matrix: ['K', 'K = PₛMPₛ, Pₛ = 1 − ssᵀ/‖s‖²', o.K], P: ['P', 'Pₛ = 1 − ssᵀ/‖s‖², ‖s‖² = ' + o.normSq, o.P],
                         gram: ['gram', 'Gram matrix KᵀK', o.G]}
                      : {matrix: ['M', 'M = SÂS, S = diag(s)', o.M], gram: ['gram', 'Gram matrix MᵀM', o.G]};
    const [name, title, values] = views[st.view] || views.matrix;
    const mat = exactMatrix(name, title, values, 17);
    let svg = mat.svg, y = mat.bottom + 16;
    // the characteristic polynomial, factored: its roots come in equal pairs. On one line when it fits the drawing's
    // width (monospace, about 0.61 em of 11.5 px a character); else "χ(λ) = det(λ − G)" on one line and "= …" under
    // it, broken again before a sign only where a line would be squeezed below 0.88 of its width (two lines in every
    // state measured; a third never). The rest moves down by 8 units: 15 for the second line, less 7 taken from the
    // gaps below (the drawing's height is fixed)
    const lead = 'χ(λ) = det(λ − ' + (odd ? 'KᵀK' : 'MᵀM') + ')', CHI = 0.61 * 11.5, FLOOR = 0.88;
    const chiLines = (lead + ' = ' + o.chi).length * CHI <= 336 ? [lead + ' = ' + o.chi]
      : [lead, ...wrapTerms('= ' + o.chi, 324 / CHI / FLOOR, 312 / CHI / FLOOR)];
    const broken = chiLines.length > 1;
    svg += region('chi', chiLines.map((t, i) => {
      const x = i === 0 ? 12 : i === 1 ? 24 : 36, room = 348 - x;   // "= …" under the determinant, a further line under that
      return txt(i ? `e10-chi-${i + 1}` : 'e10-chi', x, y + 15 * i, t, 'number chi-line', 'start', false,
                 t.length * CHI > room ? ` textLength="${room}" lengthAdjust="spacingAndGlyphs"` : '');
    }).join(''));
    y += (broken ? 17 : 20) + 15 * (chiLines.length - 1);   // a χ line's box is 15.3 units tall
    // the pair values, each twice, and the kernel; a pair is clickable: the cutoff after it
    svg += txt('e10-pairs-heading', 12, y, 'Pair values σ², each twice' + (o.kernel ? '; 0 × ' + o.kernel : ''), 'axis');
    y += 8;
    const cw = Math.min(104, (336 - 8 * (o.pairs.length)) / Math.max(1, o.pairs.length));
    const firstUsed = o.frame === 'next' ? 2 : 1;
    o.pairs.forEach((v, k) => {
      const x = 12 + k * (cw + 8), inFrame = k + 1 >= firstUsed && k + 1 < firstUsed + o.m, lab = `e10-pair-${k}`;
      const tab = true, sel = 'pair:' + (k + 1);
      svg += rect(x, y, cw, 22, lab, 'cell pair-chip' + (inFrame ? ' chosen' : ''),
                  `data-geometry="pair-${k + 1}" data-link="spectrum-pair-${k + 1}"` + pick(sel, tab));
      svg += txt(lab, x + 7, y + 11, 'σ' + sub(k + 1) + '²', 'axis');
      svg += cell(lab + '-value', x + cw - 7 - Math.min(cw - 34, v.length * CHAR) / 2, y + 11, v, cw - 34, 'compact');
      // the cutoff after the frame's last pair, in the gap to the next value (a top frame with something outside it,
      // as the plot draws it)
      if (inFrame && k + 1 === firstUsed + o.m - 1 && o.frame !== 'next' && o.cutoff.next !== null) {
        svg += `<line x1="${x + cw + 4}" x2="${x + cw + 4}" y1="${y - 3}" y2="${y + 25}" class="cutoff-mark" data-geometry="cutoff-mark" data-link="cutoff" aria-hidden="true"/>`;
      }
    });
    y += broken ? 34 : 36;
    // the gap the strict condition needs, or why there is none
    const gapText = o.frame === 'next' ? `Pair ${firstUsed - 1} lies above the frame: ${o.above} > ${o.cutoff.inside}, not a top space`
      : o.cutoff.next === null ? `2m = n: nothing outside the frame, the condition is vacuous`
      : `Gap after 2m = ${o.cutoff.after}: ${o.cutoff.inside} − ${o.cutoff.next} = ${o.cutoff.gap}` +
        (odd && 2 * o.m + 1 === n ? ', only the line of s outside' : '');
    svg += region('gap-line', txt('e10-gap', 12, y, gapText, 'axis gap-text' + (o.frame === 'next' ? ' warn' : ''), 'start', false,
                                  ` data-geometry="gap-line" data-link="gap"`));
    y += broken ? 18 : 20;
    // the minors as bars, all on one side for a top frame; each bar selects its rows (the selected one is boxed and
    // written out on the heading's line)
    const what = o.frameKind === 'line frame' ? 'Line frame [s/‖s‖, Q]' : o.frame === 'alone' ? 'Q without s' : 'Frame Q';
    svg += txt('e10-bars-heading', 12, y, 'Minors on rows I', 'heading');
    const selected = o.selected ? `I = ${setLabel(o.selected.rows.split(','))}: ${minus(o.selected.value)}` : 'No rows selected';
    svg += region('selected-minor', txt('e10-selected', 348, y, selected, o.selected ? 'number' + (/\./.test(o.selected.value) ? ' decimal' : '') : 'axis', 'end'));
    y += 8;
    const count = o.minors.length, bw = 336 / count, zero = y + 30, most = Math.max(1e-12, ...o.minors.map(v => Math.abs(N.parse(v))));
    const crowded = o.rowSets[0].length * 5.5 > bw - 4;
    svg += `<line x1="12" x2="348" y1="${zero}" y2="${zero}" class="axis-line" aria-hidden="true"/>`;
    o.minors.forEach((v, i) => {
      const cx = 12 + bw * (i + 0.5), key = o.rowSets[i], rows = key.split('').map(Number), lab = `e10-bar-label-${i}`;
      const value = N.parse(v), hgt = Math.max(1.5, 24 * Math.abs(value) / most), sel = 'rows:' + rows.join(',');
      const picked = st.rows === rows.join(',');
      svg += rect(cx - bw / 2 + 1, y - 2, bw - 2, crowded ? 79 : 70, lab, 'bar-hit' + (picked ? ' picked' : ''),
                  pick(sel, true).trim() + ` data-part="minor-${key}"`);
      svg += `<rect x="${(cx - Math.min(12, bw * 0.32)).toFixed(2)}" y="${(value >= 0 ? zero - hgt : zero).toFixed(2)}" ` +
             `width="${(2 * Math.min(12, bw * 0.32)).toFixed(2)}" height="${hgt.toFixed(2)}" aria-labelledby="${lab}" ` +
             `class="${value > 0 ? 'pbar' : value < 0 ? 'nbar' : 'pbar ghost'}" data-bar="minor-${key}" ` +
             `data-link="${rows.map(r => 'row-' + r).join(' ')}" data-number="${v}"/>`;
      svg += txt(lab, cx, y + 64 + (crowded && i % 2 ? 9 : 0), key, 'tiny bar-key', 'middle');
      if (count <= 6) svg += cell(`e10-bar-value-${i}`, cx, value >= 0 ? zero + 10 : zero - 10, v, bw - 6, 'compact');
    });
    y += crowded ? 88 : 80;
    const sign = o.positive ? 'positive' : 'negative';
    // drawn at its own width, never squeezed: a mixed verdict names the line frame without its bracket (shown in the
    // plot's heading), so the longest (62 characters, "Q without s: 11 positive, 3 negative, 1 zero: mixed (computed)")
    // is about 330 of the 336 units in the page's font
    const verdict = (o.oneSign ? what : what.replace(' [s/‖s‖, Q]', '')) + ': ' +
      (o.oneSign ? (o.minors.length === 1 ? `its one minor ${sign}, one strict sign` : `all ${o.minors.length} ${sign}, one strict sign`)
       : `${o.positive} positive, ${o.negative} negative` + (o.minors.length - o.positive - o.negative ? `, ${o.minors.length - o.positive - o.negative} zero` : '') +
         ': mixed (computed)');
    svg += region('verdict', txt('e10-verdict', 12, y, verdict, 'axis' + (o.oneSign ? '' : ' warn'), 'start'));
    y += 16;
    svg += txt(NOTE, 12, y, s076.note(st), 'axis select-note', 'start', false, ` data-default="${escape(s076.note(st))}" aria-live="polite"`);
    y += 17;
    // computed facts for two small cases and at s = 𝟙 (checked in Python, not Lean statements)
    const facts = [];
    if (o.weightsOn) facts.push(`computed: minors ∝ (s₀s₁, s₀s₂, s₁s₂) = (${o.weightsOn.map(minus).join(', ')})`);
    if (o.w) facts.push(`computed: minor without row j ∝ (−1)ʲwⱼ, w = M⁻¹s = (${o.w.map(minus).join(', ')})`);
    if (o.cotangents) facts.push(`computed at s = 𝟙: σᵣ² = ${o.cotangents}, the regular cyclic point's cotangents`);
    if (o.cotangents && !odd && o.m === 1 && o.frame === 'top' && n >= 4) facts.push('computed at s = 𝟙: minors ∝ sin(π(j − i)/n), the regular cyclic point');
    facts.forEach((f, i) => { svg += region(i ? 'facts-2' : 'facts', txt(`e10-fact-${i}`, 12, y + i * 16, f, 'tiny')); });
    return svg;
  }

  core.withField(s076);
  core.scenes[ID] = s076;
  visual.drawings[ID] = drawS076;
  const api = {spectral, charpoly, polySqrt, rationalRoot, polyText, pairCount, combos, rank, maxM, lineFrame};
  root.BoundarySitting10 = api;
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
})(globalThis);
