/* Sitting 13: the plot. Four views of the one state, in floating point (every value a rounded decimal), except where
   the exact panel decides a value exactly (below: cos φ = 0 and cos φ = ±1, which floats leave as rounding noise):
   - the columns of X as vectors (k = 2: arrows in the plane; k = 3: in space, seen from a fixed direction), each
     block's ray through Y's column, and the selected minor's parallelogram (k = 2), its signed area the minor;
   - block 0's weight split: Part along w₀ + w₁ = constant (the other weights held), its maximum at the mean, the
     state's w, the averaged point and the point at t, and on the axis the cell along the line; under it the block sum
     (constant) and the sum of squares (smallest at the mean), the two quantities Part sees (the paper's proof of
     Proposition 9);
   - the reduced point Z: at q = 3 (k = 2) its plane in ℝ³ beside the top plane of M = SÂS, seen from a direction
     that keeps both at 45° or less from face-on (52° or less when the planes are more than 60° apart: below); at q = 4
     (k = 3) its unit Plücker vector beside that of the line frame's plane, spanned by s and the top plane of the
     compressed form (S127's equality case: the top plane itself has dimension 2 and cannot be Z's);
   - the form on unit Plücker vectors: weightedPart(s, Z) = (c · Δ̂)², with Δ̂ = Δ(Z)/|Δ(Z)| (det ZZᵀ = |Δ(Z)|² by
     Cauchy–Binet) and c_J = ∏ √|B|, so weightedPart = |c|² cos² φ, φ the angle between Δ̂ and c. */
(function (root) {
  'use strict';
  const {plots} = root.BoundaryGeometry || require('./geometry.js');
  const core = root.BoundaryCore || require('./core.js');
  const {plotDrawings, value: plain} = root.BoundaryPlots || require('./plots.js');
  const value = x => plain(x).replace(/^-/, '−');   // the shared formatter with the page's minus sign
  const {txt} = root.BoundaryVisual || require('./visual.js');
  const N = root.BoundaryNumbers || require('./numbers.js');
  const S13 = root.BoundarySitting13 || require('./sitting13.js');
  const ID = 's13-S124';
  const range = n => Array.from({length: n}, (_, i) => i);
  const sub = n => String(n).split('').map(d => '₀₁₂₃₄₅₆₇₈₉'[d]).join('');
  const c = x => String(Math.round(x * 100) / 100);
  const region = (name, body) => `<g data-geometry-group="${name}" data-region="${name}">${body}</g>`;
  const mark = (tag, attrs, label, cls, name, link = '') =>
    `<${tag} ${attrs} aria-labelledby="${label}" class="${cls}"${name ? ` data-geometry="${name}"` : ''}${link ? ` data-link="${link}"` : ''}/>`;
  const line = (x1, y1, x2, y2, label, cls, name, link) =>
    mark('line', `x1="${c(x1)}" y1="${c(y1)}" x2="${c(x2)}" y2="${c(y2)}"`, label, cls, name, link);
  const dot = (x, y, r, label, cls, name, link) => mark('circle', `cx="${c(x)}" cy="${c(y)}" r="${r}"`, label, cls, name, link);
  const poly = pts => pts.map(([x, y]) => c(x) + ',' + c(y)).join(' ');
  function arrow(x0, y0, x1, y1, label, cls, name, link = '') {
    const len = Math.hypot(x1 - x0, y1 - y0);
    if (len < 1) return `<g data-geometry="${name}"${link ? ` data-link="${link}"` : ''} class="${cls}">` + dot(x1, y1, 2.2, label, 'head') + '</g>';
    const ux = (x1 - x0) / len, uy = (y1 - y0) / len, h = Math.min(7, len * 0.45);
    const head = [[x1, y1], [x1 - h * ux - 3.2 * uy, y1 - h * uy + 3.2 * ux], [x1 - h * ux + 3.2 * uy, y1 - h * uy - 3.2 * ux]];
    return `<g data-geometry="${name}"${link ? ` data-link="${link}"` : ''} class="${cls}">` +
      mark('line', `x1="${c(x0)}" y1="${c(y0)}" x2="${c(x1 - h * ux * 0.8)}" y2="${c(y1 - h * uy * 0.8)}"`, label, 'shaft') +
      mark('polygon', `points="${poly(head)}"`, label, 'head') + '</g>';
  }
  const dot3 = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
  const cross3 = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
  const norm = a => Math.sqrt(a.reduce((s, x) => s + x * x, 0));
  const unit = a => { const r = norm(a); return a.map(x => x / r); };
  const det = A => A.length === 2 ? A[0][0] * A[1][1] - A[0][1] * A[1][0]
    : A[0][0] * (A[1][1] * A[2][2] - A[1][2] * A[2][1]) - A[0][1] * (A[1][0] * A[2][2] - A[1][2] * A[2][0]) +
      A[0][2] * (A[1][0] * A[2][1] - A[1][1] * A[2][0]);
  const cols = (A, I) => A.map(row => I.map(j => row[j]));
  const partOf = ms => { const s = ms.reduce((a, x) => a + x, 0), s2 = ms.reduce((a, x) => a + x * x, 0); return s2 > 0 ? s * s / s2 : 0; };

  // A label placed near its point where it covers no other label and no arrow (s10-S076's placer, here per region)
  function placer(box) {
    const boxes = [], arrows = [];
    const sample = ([x1, y1, x2, y2], b) => {
      for (let t = 0; t <= 1.0001; t += 0.05) {
        const x = x1 + t * (x2 - x1), y = y1 + t * (y2 - y1);
        if (x > b.l && x < b.r && y > b.t && y < b.b) return true;
      }
      return false;
    };
    const free = b => !boxes.some(q => !(b.r + 2 < q.l || b.l - 2 > q.r || b.b + 1 < q.t || b.t - 1 > q.b)) &&
      !arrows.some(s => sample(s, {l: b.l - 3, r: b.r + 3, t: b.t - 3, b: b.b + 3}));
    return {
      arrow: s => arrows.push(s),
      block: b => boxes.push(b),   // a text placed elsewhere, which the labels keep clear of
      label(id, [ax, ay], text, [dx, dy], cls = 'tiny') {
        const w = text.length * 5.4 + 2, a0 = Math.atan2(dy, dx), tries = [];
        for (const r of [8, 12, 17, 23, 30, 38, 46]) for (const k of [0, 1, -1, 2, -2, 3, -3, 4, 0.5, -0.5, 1.5, -1.5, 2.5, -2.5]) {
          const a = a0 + k * Math.PI / 4, x = ax + r * Math.cos(a), y = ay + r * Math.sin(a);
          const b = {l: x - w / 2, r: x + w / 2, t: y - 6.6, b: y + 6.6};
          if (b.l >= box.l && b.r <= box.r && b.t >= box.t && b.b <= box.b) tries.push([x, y, b]);
        }
        const cost = b => boxes.reduce((s, q) => s + Math.max(0, Math.min(b.r, q.r) - Math.max(b.l, q.l)) *
                                                     Math.max(0, Math.min(b.b, q.b) - Math.max(b.t, q.t)), 0) +
                          100 * arrows.filter(s => sample(s, b)).length;
        if (!tries.length) tries.push([ax, ay, {l: ax - w / 2, r: ax + w / 2, t: ay - 6.6, b: ay + 6.6}]);
        const [x, y, b] = tries.find(([, , b]) => free(b)) || tries.reduce((best, tr) => cost(tr[2]) < cost(best[2]) ? tr : best, tries[0]);
        boxes.push(b);
        return txt(id, c(x), c(y), text, cls, 'middle');
      }
    };
  }

  // ---- the view of the reduced plane (q = 3) ----
  // Z's plane has unit normal n̂ (the cross product of Z's rows, which is its Plücker vector (Δ₁₂, −Δ₀₂, Δ₀₁)), the top
  // plane has unit normal m̂ (the cross product of the top frame's two columns), oriented so that n̂ · m̂ ≥ 0, at an
  // angle φ ≤ 90°. The view direction is d = cos ψ · b̂ + sin ψ · t, with b̂ the unit bisector of n̂ and m̂ and t a unit
  // vector perpendicular to b̂:
  //   - t turns from the part of a fixed vector V perpendicular to b̂ (at φ = 0) to the planes' common line
  //     û = n̂ × m̂/|n̂ × m̂|, taken on V's side, by φ = 12°. With t = û, d is as far from n̂ as from m̂ and sees the two
  //     normals at an angle, so the two ellipses turn apart (looking along b̂ itself would draw them as one);
  //   - with t = û, d · n̂ = d · m̂ = cos ψ cos(φ/2). Up to φ = 60°, ψ = arccos(cos 45°/cos(φ/2)) makes it cos 45°,
  //     both planes at 45° from face-on, as in s10-S076 (at φ = 0, ψ = 45°); from φ = 60° to 90°, ψ goes from 35.3° to
  //     30°, and it is at least cos 30° cos 45° = 0.61. Below φ = 12° (t not yet û) it is at least cos(ψ + φ/2) ≥ 0.63.
  // Each plane's unit circle is then an ellipse with axes 1 and at least 0.61, never edge-on, and the two rims are
  // drawn apart when the planes are (view13.py measures both on the drawing). The view turns over where n̂ changes side
  // (n̂ ⟂ m̂, weightedPart = 0) and where V's side of û changes.
  const V1 = [2, 1, 2], V2 = [1, -2, -1];
  const DEG = Math.PI / 180;
  function planeView(nZ, nT) {
    let n = unit(nZ);
    const m = unit(nT);
    if (dot3(n, m) < 0) n = n.map(x => -x);
    const phi = Math.acos(Math.max(-1, Math.min(1, dot3(n, m))));
    const b = unit(n.map((x, i) => x + m[i]));
    let V = V1, k = dot3(V, b);
    if (norm(V.map((x, i) => x - k * b[i])) < 0.5) { V = V2; k = dot3(V, b); }
    const tv = unit(V.map((x, i) => x - k * b[i]));
    const cr = cross3(n, m), cn = norm(cr), lam = Math.max(0, Math.min(1, phi / (12 * DEG)));
    let t = tv;
    if (cn > 1e-9 && lam > 0) {
      let u = cr.map(x => x / cn);
      if (dot3(u, tv) < 0) u = u.map(x => -x);
      t = unit(tv.map((x, i) => (1 - lam) * x + lam * u[i]));
    }
    const P60 = Math.acos(Math.SQRT1_2 / Math.cos(30 * DEG));   // 35.26°
    const psi = phi <= 60 * DEG ? Math.acos(Math.SQRT1_2 / Math.cos(phi / 2)) : P60 + (30 * DEG - P60) * (phi - 60 * DEG) / (30 * DEG);
    const d = unit(b.map((x, i) => Math.cos(psi) * x + Math.sin(psi) * t[i]));
    let up = [0, 0, 1].map((x, i) => x - d[2] * d[i]);
    if (norm(up) < 0.2) up = [0, 1, 0].map((x, i) => x - d[1] * d[i]);
    up = unit(up);
    const right = cross3(up, d);
    return {n, m, phi, d, up, right, ratioZ: Math.abs(dot3(d, n)), ratioTop: Math.abs(dot3(d, m))};
  }

  plots[ID] = {
    viewBox: [360, 330],
    label: 'The columns of X as vectors on their blocks’ rays; block 0’s weight split with Part along it, the cell along it, and the sum and sum of squares; the reduced plane beside the top plane (k = 2), or its unit Plücker vector beside the line frame’s (k = 3); the form on unit Plücker vectors',
    sliders: [
      ...range(5).map(i => ({key: 'w' + i, label: 'w' + sub(i), min: -3, max: 3, step: 0.5, fine: 0.01, group: 'weights'})),
      {key: 't', label: 't · averaging', name: 't', min: 0, max: 1, step: 0.5, fine: 0.01}
    ],
    weightsNote: 'Weights w₀ to w₄, positive or not: −3 to 3, exact at steps of 1/2; past n, unused',
    used: (key, st) => /^w\d$/.test(key) ? Number(key.slice(1)) < S13.partition(st).n : true,
    calculate(st) {
      const P = S13.partition(st), n = P.n, k = P.k, qn = P.q, F = N.decimalField, S = S13.surdField(F);
      const Y = S13.reduced(F, st, P).map(r => r.map(x => F.num(x)));
      const w = range(n).map(j => st['w' + j]);
      const means = range(qn).map(a => w.filter((_, j) => P.block[j] === a).reduce((s, x) => s + x, 0) / P.sizes[a]);
      const wbar = range(n).map(j => means[P.block[j]]), wt = w.map((x, j) => x + st.t * (wbar[j] - x));
      const X = Y.map(row => range(n).map(j => wt[j] * row[P.block[j]]));
      const sets = S13.combos(n, k), ysets = S13.combos(qn, k);
      const partAt = ws => partOf(sets.map(I => det(cols(Y.map(row => range(n).map(j => ws[j] * row[P.block[j]])), I))));
      // block 0's split: w₀ + w₁ = 2m held, the other weights as at t (singletons do not move under averaging)
      const m0 = means[0], h = Math.max(Math.abs(m0), Math.abs(w[0] - m0), 0.25) * 1.15;
      const lo = m0 - h, hi = m0 + h, at = x => { const ws = wt.slice(); ws[0] = x; ws[1] = 2 * m0 - x; return ws; };
      const curve = range(81).map(i => { const x = lo + (hi - lo) * i / 80; return [x, partAt(at(x))]; });
      const squares = range(81).map(i => { const x = lo + (hi - lo) * i / 80; return [x, x * x + (2 * m0 - x) ** 2]; });
      // The cell along the line: the w₀ where X at (w₀, 2m − w₀, the others at t) is in the cell. By S091 a separated
      // minor through column 0 is w₀ · K, through column 1 (2m − w₀) · K, through neither K, with K the product of the
      // other weights and the minor of Y on the blocks (no minor goes through both: they share block 0, and that
      // minor is 0, as the cell asks). So the cell is where each is > 0: w₀ > 0 or w₀ < 0 by the first K's signs,
      // w₀ < 2m or w₀ > 2m by the second's, every third K > 0; an open interval, or nothing (a K = 0). Each K is a
      // product of slider values and a minor of Y, which here is 0, 1 or an entry (sitting13.js): its sign is exact in
      // floating point. This is the cell itself, not only its positive weights: at k = 2 every weight negative is in it.
      const ymin = Object.fromEntries(ysets.map(J => [J.join(''), det(cols(Y, J))]));
      let cellLo = -Infinity, cellHi = Infinity, empty = false;
      for (const I of sets) {
        const blocks = I.map(j => P.block[j]);
        if (new Set(blocks).size < k) continue;
        const K = I.filter(j => j > 1).reduce((s, j) => s * wt[j], 1) * ymin[blocks.join('')];
        if (K === 0) empty = true;
        else if (I.includes(0)) { if (K > 0) cellLo = Math.max(cellLo, 0); else cellHi = Math.min(cellHi, 0); }
        else if (I.includes(1)) { if (K > 0) cellHi = Math.min(cellHi, 2 * m0); else cellLo = Math.max(cellLo, 2 * m0); }
        else if (K < 0) empty = true;
      }
      const cellRange = !empty && cellLo < cellHi ? [cellLo, cellHi] : null;
      const B = S13.boundOf(S, P);
      const root2 = P.sizes.map(Math.sqrt);
      const Z = Y.map(row => row.map((v, a) => v * root2[a] * means[a]));
      const pz = ysets.map(J => det(cols(Z, J))), cJ = ysets.map(J => J.reduce((s, a) => s * root2[a], 1));
      // The exact panel's own decisions, in its field (exact on the grid; off it decimals, whose values below 10⁻¹² of
      // their magnitude count and print as 0): Z's rank, Σ c·Δ(Z) = 0, and weightedPart = the bound. Floats leave
      // rounding noise where these hold (cos φ = −8.9×10⁻¹⁷ for 0, φ = 8.5×10⁻⁷° for 0°); the plot takes the exact
      // values there: cos φ = 0 (φ = 90°, weightedPart 0), and cos φ = ±1 (φ = 0° or 180°, weightedPart the bound,
      // which is |c|² here: q = k + 1).
      const E = core.scenes[ID].calculate(st);
      const pn = norm(pz), cn = norm(cJ), dotc = pz.reduce((s, x, i) => s + x * cJ[i], 0);
      let cosPhi = null, phiDeg = null;
      if (E.fullRank && E.sum === '0') [cosPhi, phiDeg] = [0, 90];
      else if (E.fullRank && E.top) [cosPhi, phiDeg] = dotc < 0 ? [-1, 180] : [1, 0];
      else if (E.fullRank) {
        cosPhi = Math.max(-1, Math.min(1, dotc / (pn * cn)));
        phiDeg = Math.acos(cosPhi) * 180 / Math.PI;
      }
      const top = B.frame.map(r => r.slice());
      const ptop = ysets.map(J => det(cols(top, J))), tsign = Math.sign(ptop.reduce((s, x, i) => s + x * cJ[i], 0)) || 1;
      const out = {
        n, k, q: qn, block: P.block, sizes: P.sizes, Y, w, wt, means, t: st.t, X, sets: sets.map(I => I.join('')),
        selected: st.minor ? st.minor.split(',').map(Number) : st.column !== '' ? [Number(st.column)] : [],
        minorSelected: !!st.minor,
        split: {m0, lo, hi, start: w[0], now: wt[0], curve, squares, partStart: partAt(w), partNow: partAt(wt), partMean: partAt(wbar),
                cellRange},
        bound: F.num(B.bound), cSq: cn * cn, Z, pz, pn, cJ, cosPhi, phiDeg, ptop: ptop.map(x => tsign * x / norm(ptop)),
        wpart: cosPhi === null || cosPhi === 0 ? 0 : E.top ? F.num(B.bound) : cn * cn * cosPhi * cosPhi, ysets: ysets.map(J => J.join(''))
      };
      if (qn === 3 && cosPhi !== null) {
        out.view = planeView(cross3(Z[0], Z[1]), cross3(top[0], top[1]));
        out.topRows = top;
      }
      return out;
    }
  };
  core.scenes[ID].plot = plots[ID];

  // ---- the columns of X as vectors ----
  const SPACE = (() => {   // k = 3: a fixed view from azimuth 35°, elevation 22°
    const az = 35 * Math.PI / 180, el = 22 * Math.PI / 180;
    const d = [Math.cos(el) * Math.cos(az), Math.cos(el) * Math.sin(az), Math.sin(el)];
    const up = unit([0, 0, 1].map((x, i) => x - d[2] * d[i])), right = cross3(up, d);
    return {d, up, right};
  })();
  function vectors(o) {
    const box = {l: 8, r: 178, t: 20, b: 170}, cx = 92, cy = 98, R = 60, L = placer(box);
    let svg = txt('p13-vectors-heading', 12, 12, 'Columns of X ' + (o.k === 2 ? 'in the plane' : 'in space'), 'heading subheading');
    const shown = o.k === 2 ? v => [v[0], v[1]] : v => [dot3(v, SPACE.right), dot3(v, SPACE.up)];
    const vecs = range(o.n).map(j => shown(o.X.map(r => r[j])));
    const most = Math.max(1e-9, ...vecs.map(v => Math.hypot(v[0], v[1])));
    const S = R / most, P = v => [cx + S * v[0], cy - S * v[1]];
    // faint axes, and each block's ray through Y's column, both ways
    if (o.k === 2) {
      svg += line(cx - R - 10, cy, cx + R + 10, cy, 'p13-vectors-heading', 'axis-line faint-axis') + line(cx, cy - R - 10, cx, cy + R + 10, 'p13-vectors-heading', 'axis-line faint-axis');
    } else {
      range(3).forEach(i => {
        const e = [0, 0, 0]; e[i] = 1; const [x, y] = shown(e);
        svg += line(cx, cy, cx + 0.55 * R * x, cy - 0.55 * R * y, `p13-axis-${i}`, 'axis-line faint-axis');
      });
    }
    // A ray is thin and dashed, and the arrows lie on it: where no arrow covers it, an unseen stroke takes the pointer
    // for it (sitting13.css); rays on one line (a minor of Y at 0) share those parts, each its own share
    const dirs = range(o.q).map(a => {
      const v = shown(o.Y.map(r => r[a])), r = Math.hypot(v[0], v[1]);
      return r < 1e-9 ? null : [v[0] / r, v[1] / r];
    });
    const onLine = (u, v) => Math.abs(u[0] * v[1] - u[1] * v[0]) <= 1e-9 * Math.hypot(v[0], v[1]);
    let rays = '';
    dirs.forEach((u, a) => {
      if (!u) return;
      // the ray reaches 10 past the longest arrow, so a block whose columns cover both ways keeps a part to point at
      const E = R + 10;
      rays += line(cx - E * u[0], cy + E * u[1], cx + E * u[0], cy - E * u[1], `p13-ray-${a}`, 'ray block-ray' + (o.sizes[a] > 1 ? ' collided' : ''), `ray-${a}`, `block-${a}`);
      const group = range(o.q).filter(b => dirs[b] && onLine(u, dirs[b])), d = dirs[group[0]];
      const reach = vecs.filter(v => Math.hypot(v[0], v[1]) > 1e-12 && onLine(d, v)).map(v => S * (v[0] * d[0] + v[1] * d[1]));
      const lo = Math.min(0, ...reach) - 3, hi = Math.max(0, ...reach) + 3, share = group.indexOf(a), m = group.length;
      for (const [s0, s1] of [[-E, lo], [hi, E]]) {
        if (s1 - s0 < 3 * m) continue;
        const t0 = s0 + share * (s1 - s0) / m, t1 = t0 + (s1 - s0) / m;
        rays += line(cx + t0 * d[0], cy - t0 * d[1], cx + t1 * d[0], cy - t1 * d[1], `p13-ray-${a}`, 'hit', `ray-${a}`, `block-${a}`);
      }
    });
    svg += region('rays', rays);
    // the selected minor's parallelogram (k = 2): its signed area is the minor
    if (o.minorSelected && o.k === 2) {
      const [i, j] = o.selected, u = vecs[i], v = vecs[j];
      const pts = [[0, 0], u, [u[0] + v[0], u[1] + v[1]], v].map(P);
      const area = u[0] * v[1] - u[1] * v[0];
      svg += mark('polygon', `points="${poly(pts)}"`, 'p13-area', 'para shaded pair-area', 'pair-area', 'minor-' + o.selected.join(''));
      // under the heading, above the vectors (which reach up to y = 34): the labels are placed clear of it (squeeze13.py)
      const areaText = 'Δ' + o.selected.map(sub).join('') + ' = signed area ' + value(Math.abs(area) < 1e-12 * most * most ? 0 : area * 1);
      svg += txt('p13-area', 12, 26, areaText, 'tiny');
      L.block({l: 12, r: 14 + areaText.length * 5.4, t: 20, b: 32});
    }
    // the longest first, so a shorter arrow on the same ray stays on top (and both take the pointer)
    let arrows = '';
    range(o.n).sort((i, j) => Math.hypot(...vecs[j]) - Math.hypot(...vecs[i]) || i - j).forEach(j => {
      const v = vecs[j], [x, y] = P(v);
      arrows += arrow(cx, cy, x, y, `p13-x-${j}`, 'vec column-vec' + (o.block[j] === 0 ? ' block2' : '') + (o.selected.includes(j) ? ' picked' : ''), `vector-${j}`, `weight-${j} column-${j}`);
      L.arrow([cx, cy, x, y]);
      L.block({l: x - 5, r: x + 5, t: y - 5, b: y + 5});   // its head, which the labels keep clear of
    });
    svg += arrows;
    vecs.forEach((v, j) => {
      const p = P(v);
      svg += L.label(`p13-x-${j}`, p, 'x' + sub(j), [p[0] - cx || 1, p[1] - cy]);
    });
    range(o.q).forEach(a => {
      const v = shown(o.Y.map(r => r[a])), r = Math.hypot(v[0], v[1]);
      if (r < 1e-9) return;
      const tip = [cx + (R + 10) * v[0] / r, cy - (R + 10) * v[1] / r];
      svg += L.label(`p13-ray-${a}`, tip, 'B' + sub(a), [v[0], -v[1]]);
    });
    return region('vectors', svg);
  }

  // ---- block 0's split ----
  function split(o) {
    const s = o.split, X0 = 196, X1 = 346, Y0 = 34, Y1 = 90, top = Math.max(o.bound, ...s.curve.map(p => p[1])) * 1.22 || 1;
    const px = x => X0 + (X1 - X0) * (x - s.lo) / (s.hi - s.lo), py = y => Y1 - (Y1 - Y0) * y / top;
    let svg = txt('p13-split-heading', 188, 12, 'Block 0: w₀ + w₁ = ' + value(2 * s.m0) + ' held', 'heading subheading');
    svg += txt('p13-curve', 188, 26, 'Part along it; its top at the mean', 'tiny');
    svg += line(X0, Y1, X1, Y1, 'p13-split-heading', 'axis-line') + line(X0, Y0 - 2, X0, Y1, 'p13-split-heading', 'axis-line');
    // the cell along the line (calculate), where it meets the axis: a band at least a unit wide, centred on it
    if (s.cellRange) {
      const a = px(Math.max(s.lo, s.cellRange[0])), b = px(Math.min(s.hi, s.cellRange[1]));
      if (b > a) {
        const x = b - a >= 1 ? a : (a + b) / 2 - 0.5;
        svg += mark('rect', `x="${c(x)}" y="${Y1 - 3}" width="${c(Math.max(1, b - a))}" height="6" rx="2"`, 'p13-split-heading', 'cell-band', 'cell-band', 'cell-test');
      }
    }
    svg += line(X0, py(o.bound), X1, py(o.bound), 'p13-bound', 'bound', 'bound-mark', 'bound-line');
    svg += line(X0, py(o.bound), X1, py(o.bound), 'p13-bound', 'hit', 'bound-mark', 'bound-line');
    svg += txt('p13-bound', X1, py(o.bound) - 6, 'bound ' + value(o.bound), 'tiny', 'end');
    svg += mark('polyline', `points="${poly(s.curve.map(([x, y]) => [px(x), py(y)]))}"`, 'p13-curve', 'curve', 'split-curve', 'averaging');
    svg += line(px(s.m0), Y0, px(s.m0), Y1, 'p13-mean', 'guide', 'mean-line');
    svg += dot(px(s.start), py(s.partStart), 4, 'p13-start', 'quotient xq split-dot', 'split-start', 'part-before');
    svg += dot(px(s.m0), py(s.partMean), 4.5, 'p13-mean', 'ring split-dot', 'split-mean', 'part-after');
    svg += dot(px(s.now), py(s.partNow), 3.2, 'p13-now', 'point split-dot', 'split-now', 'part-now');
    // the three markers meet when w is at the mean or t is 0 or 1: each takes the pointer in its own ring around its
    // point (sitting13.css), Part at t innermost, then the mean, then w
    svg += dot(px(s.start), py(s.partStart), 8, 'p13-start', 'hit ring-o', 'split-start', 'part-before');
    svg += dot(px(s.m0), py(s.partMean), 4, 'p13-mean', 'hit ring-m', 'split-mean', 'part-after');
    svg += dot(px(s.now), py(s.partNow), 2, 'p13-now', 'hit disk', 'split-now', 'part-now');
    // under the axis: w₀ at its point and the mean at its line, each on its own side
    // (a label that would leave the region is anchored at its edge)
    const left = s.start <= s.m0, at = (x, text, anchor) => {
      const w = text.length * 5.2;
      if (anchor === 'start' && x + w > 350) return [350, 'end'];
      if (anchor === 'end' && x - w < 190) return [190, 'start'];
      return [x, anchor];
    };
    const [sx, sa] = at(px(s.start) + (left ? 3 : -3), 'w₀ ' + value(s.start), left ? 'end' : 'start');
    const [mx, ma] = at(px(s.m0) + (left ? 3 : -3), 'mean ' + value(s.m0), left ? 'start' : 'end');
    if (Math.abs(px(s.start) - px(s.m0)) < 34) {
      // w₀ at the mean (or near it): one label
      const [bx, ba] = at(px(s.m0) + 3, 'w₀ ' + value(s.start) + ', mean ' + value(s.m0), 'start');
      svg += txt('p13-start', bx, Y1 + 10, 'w₀ ' + value(s.start) + ', mean ' + value(s.m0), 'tiny', ba);
    } else {
      svg += txt('p13-start', sx, Y1 + 10, 'w₀ ' + value(s.start), 'tiny', sa);
      svg += txt('p13-mean', mx, Y1 + 10, 'mean ' + value(s.m0), 'tiny', ma);
    }
    // the two sums Part sees: w₀ + w₁ (held) and w₀² + w₁² (smallest at the mean)
    const Q0 = 112, Q1 = 140, sqTop = Math.max(...s.squares.map(p => p[1]), Math.abs(2 * s.m0), 1e-9);
    const sqLo = Math.min(0, 2 * s.m0), qy = y => Q1 - (Q1 - Q0) * (y - sqLo) / (sqTop - sqLo);
    svg += line(X0, Q1, X1, Q1, 'p13-squares', 'axis-line faint-axis');
    svg += mark('polyline', `points="${poly(s.squares.map(([x, y]) => [px(x), qy(y)]))}"`, 'p13-squares', 'curve squares-curve', 'squares-curve');
    svg += line(X0, qy(2 * s.m0), X1, qy(2 * s.m0), 'p13-sum', 'sum-line', 'sum-line');
    svg += line(px(s.now), Q0, px(s.now), Q1, 'p13-now', 'guide', 'now-line');
    svg += txt('p13-squares', 188, 152, 'w₀² + w₁² (curve): least at the mean', 'tiny');
    svg += txt('p13-sum', 188, 164, 'w₀ + w₁ (dashed): held', 'tiny');
    return region('split', svg);
  }

  // ---- the reduced plane (q = 3), or the unit Plücker vectors (q = 4) ----
  function planes(o) {
    let svg = '';
    if (o.q === 3) {
      svg += txt('p13-planes-heading', 12, 186, 'Z and the top plane, in ℝ³', 'heading subheading');
      if (!o.view) return region('planes', svg + txt('p13-planes-none', 12, 250, 'Z has rank < 2: no plane', 'tiny warn'));
      const V = o.view, cx = 92, cy = 262, R = 52, L = placer({l: 8, r: 178, t: 194, b: 326});
      const P = v => [cx + R * dot3(v, V.right), cy - R * dot3(v, V.up)];
      const rim = n => {
        let e = cross3(n, Math.abs(n[0]) < 0.9 ? [1, 0, 0] : [0, 1, 0]); e = unit(e);
        const f = cross3(n, e);
        return range(49).map(i => { const a = 2 * Math.PI * i / 48; return P(e.map((x, j) => Math.cos(a) * x + Math.sin(a) * f[j])); });
      };
      range(3).forEach(i => {
        const e = [0, 0, 0]; e[i] = 1.2; const p = P(e);
        svg += line(cx, cy, p[0], p[1], `p13-e-${i}`, 'axis-line faint-axis');
        L.arrow([cx, cy, p[0], p[1]]);
      });
      svg += mark('polygon', `points="${poly(rim(V.m))}"`, 'p13-top-label', 'plane-disk top-disk', 'top-plane', 'bound-line');
      svg += mark('polygon', `points="${poly(rim(V.n))}"`, 'p13-z-label', 'plane-disk z-disk', 'z-plane', 'Z');
      // the top disk lies under Z's (on it when Z is the top plane): its rim takes the pointer for it
      svg += mark('polyline', `points="${poly(rim(V.m))}"`, 'p13-top-label', 'hit', 'top-plane', 'bound-line');
      const most = Math.max(...o.Z.map(norm));
      o.Z.forEach((row, i) => {
        const p = P(row.map(x => x / most));
        svg += arrow(cx, cy, p[0], p[1], `p13-zrow-${i}`, 'vec z-vec', `z-row-${i}`, `Z-${i}-0`);
        L.arrow([cx, cy, p[0], p[1]]);
      });
      o.Z.forEach((row, i) => {
        const p = P(row.map(x => x / most));
        svg += L.label(`p13-zrow-${i}`, p, 'row ' + i, [p[0] - cx || 1, p[1] - cy]);
      });
      range(3).forEach(i => { const e = [0, 0, 0]; e[i] = 1.2; const p = P(e); svg += L.label(`p13-e-${i}`, p, 'B' + sub(i), [p[0] - cx || 1, p[1] - cy]); });
      const zl = P(V.n.map(x => 0)), tl = rim(V.m)[12], zp = rim(V.n)[36];
      svg += L.label('p13-top-label', tl, 'top', [tl[0] - cx || 1, tl[1] - cy]);
      svg += L.label('p13-z-label', zp, 'Z', [zp[0] - cx || 1, zp[1] - cy]);
      void zl;
      return region('planes', svg);
    }
    // q = 4: the unit Plücker vectors of Z and of the line frame's plane span(s, Q) (its columns s/|s| and the top
    // frame Q's two: the plane S127's equality names), coordinate by coordinate
    svg += txt('p13-planes-heading', 12, 186, 'Unit Plücker vectors, q = 4', 'heading subheading');
    // the bars between 212 and 280, their keys below the lowest (a key above a negative bar would sit on it)
    const X0 = 18, X1 = 174, zero = 246, H = 34, bw = (X1 - X0) / o.ysets.length;
    svg += line(X0, zero, X1, zero, 'p13-planes-heading', 'axis-line');
    // Z's bars are Δ(Z)/|Δ(Z)| as the legend says, with its sign (round 1 turned them to c's side when cos φ < 0, so at
    // φ = 180° they matched the dashed bars while the form drew Δ(Z)/|Δ(Z)| opposite c)
    const zs = o.cosPhi === null ? o.pz.map(() => 0) : o.pz.map(x => x / o.pn);
    o.ysets.forEach((J, x) => {
      const cxb = X0 + bw * (x + 0.5), z = zs[x], tp = o.ptop[x], lab = `p13-pk-${x}`;
      svg += mark('rect', `x="${c(cxb - 12)}" y="${c(z >= 0 ? zero - H * z : zero)}" width="11" height="${c(Math.max(1, H * Math.abs(z)))}" rx="1"`, lab, z >= 0 ? 'pbar' : 'nbar', `plucker-${J}`, `zmin-${J}`);
      svg += mark('rect', `x="${c(cxb + 1)}" y="${c(tp >= 0 ? zero - H * tp : zero)}" width="11" height="${c(Math.max(1, H * Math.abs(tp)))}" rx="1"`, lab, 'pbar ghost top-bar', `top-plucker-${J}`, 'bound-line');
      svg += txt(lab, cxb, zero + H + 10, 'Δ' + J.split('').map(sub).join(''), 'tiny', 'middle');
    });
    svg += txt('p13-pk-legend', 12, 304, 'filled: Z’s, Δ(Z)/|Δ(Z)|; dashed: the line', 'tiny');
    svg += txt('p13-pk-legend2', 12, 317, 'frame’s, of span(s, Q), ∝ c = ∏√|B|', 'tiny');
    return region('plucker-bars', svg);
  }

  // ---- the form on unit Plücker vectors ----
  function form(o) {
    let svg = txt('p13-form-heading', 188, 186, 'weightedPart as cos² φ', 'heading subheading');
    if (o.cosPhi === null) {
      svg += txt('p13-form-none', 188, 201, 'Every Δ(Z) is 0: weightedPart', 'tiny warn');
      svg += txt('p13-form-none2', 188, 215, 'is 0 (Lean’s 0/0 = 0)', 'tiny');
      return region('form', svg);
    }
    const phi = o.phiDeg * Math.PI / 180, cx = 268, cy = 270, R = 44, L = placer({l: 186, r: 354, t: 222, b: 277});
    // a negative or a power-of-ten cos φ is squared in brackets: (−0.58)², not −0.58² (= −(0.58²))
    const squared = x => { const t = value(x); return (/^−|×/.test(t) ? '(' + t + ')' : t) + '²'; };
    svg += txt('p13-form-text', 188, 201, 'weightedPart = |c|² cos² φ', 'tiny');
    svg += txt('p13-form-value', 188, 215, '= ' + value(o.cSq) + ' · ' + squared(o.cosPhi) + ' = ' + value(o.wpart), 'tiny');
    const arc = range(37).map(i => { const a = Math.PI * i / 36; return [cx + R * Math.cos(a), cy - R * Math.sin(a)]; });
    svg += mark('polyline', `points="${poly(arc)}"`, 'p13-form-heading', 'guide');
    svg += line(cx - R - 4, cy, cx + R + 4, cy, 'p13-form-heading', 'axis-line faint-axis');
    const tip = [cx + R * Math.cos(phi), cy - R * Math.sin(phi)];
    // the drop from the tip and the segment cos φ, drawn just under the axis (on the axis it would lie under both
    // arrows at φ = 0), each drawn when it is at least a unit long (at φ = 0 the drop has no length, at φ = 90° the
    // segment: a part of no length would be lit and not seen)
    const cs = cy + 5;
    if (R * Math.sin(phi) >= 1) svg += line(tip[0], tip[1], tip[0], cs, 'p13-cos', 'drop-line', 'drop-line');
    if (Math.abs(R * Math.cos(phi)) >= 1) {
      svg += line(cx, cs, tip[0], cs, 'p13-cos', 'cos-segment', 'form-angle', 'weighted-part');
      svg += line(cx, cs, tip[0], cs, 'p13-cos', 'hit', 'form-angle', 'weighted-part');
    }
    // c/|c| lies on the axis, under Δ(Z)/|Δ(Z)| at φ = 0: the axis's other half takes the pointer for it too
    svg += line(cx - R, cy, cx - 3, cy, 'p13-c', 'hit', 'top-direction', 'bound-line');
    svg += arrow(cx, cy, cx + R, cy, 'p13-c', 'vec top-vec', 'top-direction', 'bound-line');
    svg += arrow(cx, cy, tip[0], tip[1], 'p13-p', 'vec y-vec', 'unit-plucker', 'z-minors');
    L.arrow([cx, cy, cx + R, cy]); L.arrow([cx, cy, tip[0], tip[1]]); L.arrow([tip[0], tip[1], tip[0], cs]); L.arrow([cx, cs, tip[0], cs]);
    for (const [x, y] of [[cx + R, cy], tip]) L.block({l: x - 5, r: x + 5, t: y - 5, b: y + 5});   // the heads
    svg += L.label('p13-p', tip, 'Δ(Z)/|Δ(Z)|', [Math.cos(phi) || 0.01, -Math.sin(phi) - 0.4]);
    svg += L.label('p13-c', [cx + R, cy], 'c/|c|', [1, 0.6]);
    svg += txt('p13-cos', 188, cy + 14, 'cos φ = ' + value(o.cosPhi) + ', φ = ' + value(o.phiDeg) + '°', 'tiny');
    // the gauge: weightedPart from 0 to |c|², the bound marked
    const G0 = 192, G1 = 346, gy = 298, gx = x => G0 + (G1 - G0) * x / Math.max(o.cSq, 1e-12);
    svg += mark('rect', `x="${G0}" y="${gy}" width="${G1 - G0}" height="9" rx="2"`, 'p13-gauge', 'metric', 'gauge-track');
    svg += mark('rect', `x="${G0}" y="${gy}" width="${c(Math.max(0.5, gx(o.wpart) - G0))}" height="9" rx="2"`, 'p13-gauge', 'bar gauge-fill', 'gauge', 'weighted-part');
    svg += line(gx(o.bound), gy - 3, gx(o.bound), gy + 12, 'p13-gauge', 'bound', 'gauge-bound', 'bound-line');
    svg += line(gx(o.bound), gy - 3, gx(o.bound), gy + 12, 'p13-gauge', 'hit', 'gauge-bound', 'bound-line');
    svg += txt('p13-gauge', 188, gy + 21, 'weightedPart ' + value(o.wpart) + ' ≤ bound ' + value(o.bound), 'tiny');
    return region('form', svg);
  }

  plotDrawings[ID] = o => vectors(o) + split(o) + planes(o) + form(o);
  const api = {planeView, SPACE};
  root.BoundaryPlots13 = api;
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
})(globalThis);
