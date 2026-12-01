/* Sitting 14's plot (s14-S082): the weights of the point in view (its plot sliders) and the floating-point numbers the
   plot draws: the necklace of P's columns turned by the shift r, the blocks as arcs and the cut at the top; Part along
   a straight path from the point in view (t = 0) to X₀ (t = 1), against the value of the cell; and the minors of P, of X
   (shift^r' X = P) and of TP as bars on one scale. Every mark names a visible label (aria-labelledby); every part a
   narration may light carries data-geometry or data-region, with names that do not repeat the exact panel's. */
(function (root) {
  'use strict';
  const core = root.BoundaryCore || require('./core.js');
  const N = root.BoundaryNumbers || require('./numbers.js');
  const {plots} = root.BoundaryGeometry || require('./geometry.js');
  const {plotDrawings} = root.BoundaryPlots || require('./plots.js');
  const {txt} = root.BoundaryVisual || require('./visual.js');
  const S = root.BoundarySitting14 || require('./sitting14.js');
  const range = n => Array.from({length: n}, (_, i) => i);
  const sub = n => String(n).split('').map(d => '₀₁₂₃₄₅₆₇₈₉'[d]).join('');
  const c = x => String(Math.round(x * 100) / 100);
  const region = (name, body) => `<g data-geometry-group="${name}" data-region="${name}">${body}</g>`;
  const ID = 's14-S082';
  const PATH_STEPS = 60;

  // floating-point shifts of a matrix of numbers (the exact panel's, in numbers)
  const unshift = (X, k) => X.map(row => row.map((_, j) => j === 0 ? (S.twist(k) ? -row[row.length - 1] : row[row.length - 1]) : row[j - 1]));
  const reverseMap = (X, k) => X.map((row, a) => row.slice().reverse().map(x => a === 0 && S.tNegates(k) ? -x : x));
  const shift = (X, k) => X.map(row => row.map((_, j) => j + 1 === row.length ? (S.twist(k) ? -row[0] : row[0]) : row[j + 1]));
  // T = shift^a ∘ R, as in the exact panel (sitting14.js, reflection)
  const reflect = (X, k, a) => range(a).reduce(M => shift(M, k), reverseMap(X, k));

  plots[ID] = {
    viewBox: [360, 350],
    label: 'The necklace of the columns turned by the shift, with the blocks as arcs and the cut; Part along a straight path from the point in view to X₀, against the value; the minors of P, of its shift and of TP as bars',
    sliders: range(6).map(j => ({key: 'w' + j, label: 'w' + sub(j), name: 'w' + sub(j), min: 0.25, max: 3, step: 0.25, fine: 0.01,
                                 group: 'weights'})),
    weightsNote: 'Weights w₀ to w₅ of the columns, positive: 1/4 to 3, exact at steps of 1/4; past n, unused',
    // a weight is used for the columns in view: by P, and by the path's start (Pascal's point when X₀ is in view)
    used: (key, st) => Number(key.slice(1)) < st.n,
    calculate(st) {
      const pt = S.points(st, N.decimalField), {sizes, n, k, q, block, mx} = pt;
      const sets = S.combos(n, k), rw = S.wholeShift(st);
      // the necklace: P's column j at place j + r, negated once for every pass across the cut (place n − ½) when
      // (−1)^(k−1) = −1
      const beads = range(n).map(j => {
        const place = j + st.r, passes = Math.floor((place + 0.5) / n);
        return {column: j, place, block: block[j], negated: S.twist(k) && passes % 2 === 1, passes};
      });
      const arcs = sizes.map((size, a) => {
        const first = sizes.slice(0, a).reduce((x, y) => x + y, 0), cols = range(size).map(t => first + t);
        const passes = cols.map(j => beads[j].passes);
        return {block: a, from: first + st.r - 0.4, to: first + size - 1 + st.r + 0.4, seam: new Set(passes).size > 1};
      });
      // Part along the path P(t) = C(D, (1 − t)R_Y + tR_Z, (1 − t)w + t·w₀), from the point built from Y (Pascal's, or
      // Z for the point on Z's slice; Pascal's when X₀ is in view, which then stands at t = 1) to X₀. R_Y and R_Z are Y
      // and Z with their rows reduced to the identity on their first k columns; each point drawn is tested for Cell(D).
      const L = range(k), RY = S.reduceRows(st.point === 'Z' ? mx.Z : S.pascal(k, q), L), RZ = S.reduceRows(mx.Z, L);
      const w = pt.w.slice(0, n);
      const path = range(PATH_STEPS + 1).map(i => {
        const t = i / PATH_STEPS, wt = w.map((x, j) => (1 - t) * x + t * mx.w0[j]);
        const Yt = RY.map((row, a) => row.map((x, b) => (1 - t) * x + t * RZ[a][b]));
        const m = S.fminors(S.collision(block, Yt, wt), sets), size = Math.max(...m.map(Math.abs));
        const inCell = sets.every((I, u) => S.separated(I, block) ? m[u] > 1e-12 * size : Math.abs(m[u]) <= 1e-12 * size);
        return {t, part: S.fpart(m), inCell};
      });
      const top = path.reduce((a, b) => b.part > a.part ? b : a);
      const mP = S.fminors(pt.Pf, sets);
      const X = range(rw).reduce(M => unshift(M, k), pt.Pf);
      const refl = S.reflection(sizes);
      const mX = S.fminors(X, sets), mT = S.fminors(reflect(pt.Pf, k, refl.a), sets);
      const scale = Math.max(1e-12, ...mP.map(Math.abs));
      return {n, k, q, r: st.r, rw, sigma: refl.sigma, beads, arcs, value: mx.value, path, top, current: st.point === 'max' ? 1 : 0,
              allInCell: path.every(p => p.inCell), sets: sets.map(S.setText), bars: {P: mP, X: mX, T: mT}, scale,
              pick: st.pick, point: st.point};
    }
  };

  function drawS082plot(o, st) {
    const n = o.n, k = o.k;
    const [pickKind, pickValue] = o.pick ? o.pick.split(':') : ['', ''];
    // ---- the necklace
    const cx = 88, cy = 110, R = 50;
    const angle = p => Math.PI / 2 - Math.PI / n - 2 * Math.PI * p / n;
    const at = (p, rad) => [cx + rad * Math.cos(angle(p)), cy - rad * Math.sin(angle(p))];
    let neck = txt('p14-heading', 12, 14, `Necklace, r = ${N.fixed(o.r, 2).replace(/\.00$/, '')}`, 'heading');
    neck += txt('p14-sign', 12, 31, S.twist(k) ? 'k even: crossing the cut (top) negates' : 'k odd: no column changes sign', 'tiny');
    neck += `<circle cx="${cx}" cy="${cy}" r="${R}" aria-labelledby="p14-heading" class="necklace-ring"/>`;
    // the blocks: an arc each, over its columns' places; a block across the cut is the seam
    o.arcs.forEach(a => {
      const [x1, y1] = at(a.from, R), [x2, y2] = at(a.to, R), large = (a.to - a.from) / n > 0.5 ? 1 : 0;
      const picked = pickKind === 'block' && Number(pickValue) === a.block;
      neck += `<path d="M${c(x1)} ${c(y1)} A${R} ${R} 0 ${large} 1 ${c(x2)} ${c(y2)}" aria-labelledby="p14-arc-label-${a.block}" ` +
              `class="block-arc b${a.block % 2}${a.seam ? ' seam' : ''}${picked ? ' picked' : ''}" data-geometry="arc-${a.block}" data-link="block-${a.block}"/>`;
      const [lx, ly] = at((a.from + a.to) / 2, R - 15);
      neck += txt(`p14-arc-label-${a.block}`, c(lx), c(ly + 3), 'B' + sub(a.block), 'tiny', 'middle');
    });
    // the cut, at the top, between place n − 1 and place 0
    // (named by the line above the necklace: a "cut" label there would sit on a bead's label whenever r is a half)
    neck += `<line x1="${cx}" y1="${cy - R - 5}" x2="${cx}" y2="${cy - R + 8}" aria-labelledby="p14-sign" class="cut-line" data-geometry="cut" data-link="seam-line"/>`;
    o.beads.forEach(b => {
      const [x, y] = at(b.place, R), [lx, ly] = at(b.place, R + 14);
      const lid = `p14-bead-${b.column}`;
      neck += `<circle cx="${c(x)}" cy="${c(y)}" r="5" aria-labelledby="${lid}" class="bead${b.negated ? ' negated' : ''}" ` +
              `data-geometry="bead-${b.column}" data-link="p-col-${b.column}"/>`;
      neck += txt(lid, c(lx), c(ly + 4), (b.negated ? '−' : '') + 'c' + sub(b.column), 'axis', 'middle');
    });
    const seams = o.arcs.filter(a => a.seam).map(a => 'B' + sub(a.block));
    neck += txt('p14-seam', 12, 194, seams.length ? `${seams.join(', ')} across the cut: the seam` : 'no block across the cut', 'tiny');
    // ---- Part along the weights
    const X0 = 200, X1 = 350, Y0 = 138, Y1 = 46;
    const parts = o.path.map(p => p.part);
    const lo = Math.max(0, Math.floor(Math.min(...parts, o.value) - 0.5)), hi = o.value + Math.max(0.3, (o.value - lo) * 0.12);
    const px = t => X0 + (X1 - X0) * t, py = v => Y0 - (Y0 - Y1) * (v - lo) / (hi - lo);
    let pa = txt('p14-path-heading', 190, 14, 'Part on a path to X₀', 'heading');
    pa += txt('p14-path-sub', 190, 31, `X₀ at t = 1; ${o.path.length} points in Cell(D): ${o.allInCell ? 'yes' : 'no'}`, 'tiny');
    pa += `<line x1="${X0}" y1="${Y0}" x2="${X1}" y2="${Y0}" aria-labelledby="p14-path-heading" class="axis-line"/>`;
    pa += `<line x1="${X0}" y1="${Y0}" x2="${X0}" y2="${Y1 - 6}" aria-labelledby="p14-path-heading" class="axis-line"/>`;
    pa += `<line x1="${X0}" y1="${c(py(o.value))}" x2="${X1}" y2="${c(py(o.value))}" aria-labelledby="p14-value" class="bound" data-geometry="value-line" data-link="case-line"/>`;
    pa += txt('p14-value', X1, c(py(o.value) - 11), `value ${N.fixed(o.value, 5)}`, 'tiny', 'end');
    const d = o.path.map((p, i) => (i ? 'L' : 'M') + c(px(p.t)) + ' ' + c(py(p.part))).join(' ');
    pa += `<path d="${d}" aria-labelledby="p14-top" class="curve" data-geometry="part-curve"/>`;
    const cur = o.path[o.current ? o.path.length - 1 : 0];
    pa += `<circle cx="${c(px(cur.t))}" cy="${c(py(cur.part))}" r="4.5" aria-labelledby="p14-current" class="point" data-geometry="current-point" data-link="part-line"/>`;
    pa += txt('p14-lo', X0 - 5, Y0, N.fixed(lo, 0), 'tiny', 'end');
    pa += txt('p14-t0', X0, Y0 + 14, 't = 0', 'tiny', 'middle') + txt('p14-t1', X1, Y0 + 14, '1', 'tiny', 'middle');
    pa += txt('p14-current', 190, 168, `P at t = ${cur.t}: Part ${N.fixed(cur.part, 5)}`, 'axis');
    pa += txt('p14-top', 190, 184, `path’s top ${N.fixed(o.top.part, 5)} at t = ${N.fixed(o.top.t, 2)}`, 'tiny');
    // ---- the minors as bars
    const sx = 40, cw = Math.min(40, 308 / o.sets.length), rows = [['P', o.bars.P, 234], ['X', o.bars.X, 270], ['TP', o.bars.T, 306]];
    let bars = S.typesetText('p14-bars-heading', 12, 210, 'Δ_{I} of P, of X and of TP, on one scale', 'heading');
    const pickedI = pickKind === 'minor' ? S.setOf(pickValue) : null;
    const partner = [I => I, I => S.moved(I, o.rw % n, n), I => S.sigmaSet(I, o.sigma)];
    rows.forEach(([name, values, zero], row) => {
      bars += txt(`p14-row-${name}`, 14, zero + 4, name, 'axis');
      bars += `<line x1="${sx}" y1="${zero}" x2="${sx + cw * o.sets.length}" y2="${zero}" aria-labelledby="p14-row-${name}" class="axis-line"/>`;
      values.forEach((v, t) => {
        const label = o.sets[t], h = Math.abs(v) / o.scale * 14, clean = Math.abs(v) <= 1e-12 * o.scale;
        const here = pickedI && partner[row](pickedI).join('') === label;
        const y = v >= 0 ? zero - h : zero;
        bars += `<rect x="${c(sx + t * cw + cw * 0.18)}" y="${c(clean ? zero - 0.75 : y)}" width="${c(cw * 0.64)}" height="${c(clean ? 1.5 : Math.max(1.5, h))}" ` +
                `rx="1" aria-labelledby="p14-row-${name}" class="${clean ? 'zbar' : v > 0 ? 'pbar' : 'nbar'}${here ? ' picked' : ''}" ` +
                `data-geometry="bar-${name}-${label}" data-link="sign-${name}-${label}"/>`;
      });
    });
    // the sets' labels, in two staggered rows when one row would run them together
    const stagger = k * 4.8 + 3 > cw;
    o.sets.forEach((label, t) => { bars += txt(`p14-set-${t}`, sx + (t + 0.5) * cw, stagger && t % 2 ? 342 : 330, label, 'set-label', 'middle'); });
    return region('necklace', neck) + region('path', pa) + region('bars', bars);
  }

  core.scenes[ID].plot = plots[ID];
  plotDrawings[ID] = drawS082plot;
})(globalThis);
