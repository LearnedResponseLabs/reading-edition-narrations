/* Sitting 16's plot (s16-S085): the order in view moving from D to D′ by adjacent swaps (u, continuous: two blocks
   pass one another between whole swaps); θ_d(x) = Σ arctan(d_b/x) falling from qπ/2 to 0 with its level lines απ/2
   and level points (not claimed: stated without proof), and the probe x; and on the same x axis the pair values
   σ = √t of M (the roots t of R_d) and of K (the roots of oddRootPoly), the top ⌊k/2⌋ of the one the value takes
   filled. Every mark names a visible label (aria-labelledby); every part a narration may light carries data-geometry
   or data-region, with names that do not repeat the exact panel's. */
(function (root) {
  'use strict';
  const core = root.BoundaryCore || require('./core.js');
  const N = root.BoundaryNumbers || require('./numbers.js');
  const {plots} = root.BoundaryGeometry || require('./geometry.js');
  const {plotDrawings} = root.BoundaryPlots || require('./plots.js');
  const {txt} = root.BoundaryVisual || require('./visual.js');
  const S = root.BoundarySitting16 || require('./sitting16.js');
  const range = n => Array.from({length: n}, (_, i) => i);
  const sub = n => String(n).split('').map(d => '₀₁₂₃₄₅₆₇₈₉'[d]).join('');
  const c = x => String(Math.round(x * 100) / 100);
  const region = (name, body) => `<g data-geometry-group="${name}" data-region="${name}">${body}</g>`;
  const ID = 's16-S085';
  const CURVE = 160;

  plots[ID] = {
    viewBox: [360, 414],
    label: 'The blocks reordered from D to D′ by adjacent swaps; the angle θ_d(x) falling from qπ/2 to 0 with its level lines and level points, which the edition states without proof; the pair values of M and of K on the same axis, the top ones the value takes filled',
    sliders: [
      {key: 'u', label: 'u · swaps from D to D′', name: 'u', min: 0, max: st => S.swapsOf(st), step: 1, fine: 0.01},
      {key: 'x', label: 'x · the angle’s probe', name: 'x', min: 0.05, max: st => S.xMax(st), step: 1, fine: 0.01}
    ],
    used: (key, st) => key === 'x' || S.swapsOf(st) > 0,
    calculate(st) {
      const sizes = S.sizesOf(st.blocks), other = S.sizesOf(st.other), q = sizes.length, n = st.n, k = st.k;
      const path = S.swapPath(sizes, other), swaps = path.swaps;
      // the blocks' places between whole swaps: step j moves the pair at places at[j], at[j] + 1 past one another (at
      // u = swaps, the last order, still)
      const j = Math.min(Math.floor(st.u), swaps), f = j === swaps ? 0 : st.u - j;
      const ord = path.orders[j], offsets = {};
      let o = 0;
      ord.forEach(a => { offsets[a] = o; o += sizes[a]; });
      const slots = ord.map(a => ({block: a, size: sizes[a], offset: offsets[a], lift: 0}));
      if (swaps > 0 && f > 0) {
        const p = path.at[j], A = ord[p], B = ord[p + 1], base = offsets[A];
        const lift = Math.sin(Math.PI * f);
        slots.forEach(s => {
          if (s.block === A) { s.offset = base + f * sizes[B]; s.lift = -lift; }
          if (s.block === B) { s.offset = base + sizes[A] * (1 - f); s.lift = lift; }
        });
      }
      const xmax = S.xMax(st);
      const curve = range(CURVE + 1).map(i => { const x = xmax * (0.004 + 0.996 * i / CURVE); return {x, theta: S.theta(sizes, x)}; });
      const levels = S.levelPoints(sizes);
      const odd = k % 2 === 1, m = Math.floor(k / 2);
      const usedAlpha = range(m).map(a => 2 * a + 1 + (odd ? 1 : 0));
      const F = N.exactField, e = S.esymm(F, sizes);
      const R = S.realRoots(S.rankTwoPoly(F, e, q).map(x => F.num(x))), Sr = S.realRoots(S.oddRootPoly(F, e, q).map(x => F.num(x)));
      const top = (odd ? Sr : R).slice(0, m), value = (odd ? n : 1) * top.reduce((a, b) => a * b, 1);
      return {n, q, k, m, odd, sizes, swaps, u: st.u, r: S.wholeSwap(st), slots, xmax, curve, levels, usedAlpha,
              probe: {x: st.x, theta: S.theta(sizes, st.x)}, pairs: {R: R.map(Math.sqrt), S: Sr.map(Math.sqrt)}, roots: {R, S: Sr},
              value, top, pick: st.pick};
    }
  };

  function drawS085plot(o, st) {
    const n = o.n, q = o.q;
    const parts = o.pick ? o.pick.split(':') : [];
    const pickedBlock = parts[0] === 'block' ? Number(parts[1]) : null;
    const pickedRoot = parts[0] === 'root' ? parts[1] + '-' + parts[2] : null;
    const pickedLevel = parts[0] === 'level' ? Number(parts[1]) : null;
    // ---- the order in view, moving
    const bx = 34, unit = (348 - bx) / n, by = 48;
    let re = txt('p16-heading', 12, 14, `Reordering D into D′: u = ${N.fixed(o.u, 2).replace(/\.00$/, '')} of ${o.swaps} swap${o.swaps === 1 ? '' : 's'}`, 'heading');
    re += txt('p16-sub', 12, 31, o.swaps ? 'Each swap passes two neighbours; the polynomials and values stay' : 'D′ = D: nothing to reorder', 'tiny');
    re += `<rect x="${bx}" y="${by - 4}" width="${348 - bx}" height="24" rx="4" aria-labelledby="p16-now" class="track" data-geometry="bar-now" data-link="view-line"/>`;
    re += txt('p16-now', 12, by + 8, 'now', 'tiny');
    o.slots.forEach(s => {
      const x = bx + s.offset * unit + 1.5, y = by + s.lift * 9, w = s.size * unit - 3, lid = `p16-slot-${s.block}`;
      re += `<rect x="${c(x)}" y="${c(y)}" width="${c(w)}" height="16" rx="3" aria-labelledby="${lid}" ` +
            `class="slot b${s.block % 3}${pickedBlock === s.block ? ' picked' : ''}" data-geometry="slot-${s.block}" data-link="block-${s.block} image-${s.block}"/>`;
      re += txt(lid, c(x + w / 2), c(y + 8.5), `B${sub(s.block)} ${s.size}`, 'slot-text', 'middle');
    });
    range(n).forEach(col => { re += txt(`p16-col-${col}`, c(bx + (col + 0.5) * unit), by + 36, String(col), 'tiny', 'middle'); });
    // ---- the angle (not claimed)
    const X0 = 44, X1 = 348, Y0 = 286, Y1 = 150, top = q * Math.PI / 2;
    const px = x => X0 + (X1 - X0) * x / o.xmax, py = t => Y0 - (Y0 - Y1) * t / top;
    const levelText = a => a === 1 ? 'π/2' : a === 2 ? 'π' : a % 2 ? a + 'π/2' : (a / 2) + 'π';
    let an = S.typesetText('p16-theta-heading', 12, 106, 'Not claimed: θ_{d}(x) = Σ arctan(d_{b}/x) and level points', 'heading');
    an += txt('p16-probe-text', 12, 123, `x = ${N.fixed(o.probe.x, 2)}: θ = ${N.fixed(o.probe.theta, 4)}; ● the level points k = ${o.k} uses`, 'tiny');
    an += `<line x1="${X0}" y1="${Y0}" x2="${X1}" y2="${Y0}" aria-labelledby="p16-theta-heading" class="axis-line"/>`;
    an += `<line x1="${X0}" y1="${Y0}" x2="${X0}" y2="${Y1 - 8}" aria-labelledby="p16-theta-heading" class="axis-line"/>`;
    an += `<line x1="${X0}" y1="${c(py(top))}" x2="${X1}" y2="${c(py(top))}" aria-labelledby="p16-top-label" class="guide"/>`;
    an += txt('p16-top-label', X0 - 4, c(py(top)), levelText(q), 'tiny', 'end');
    an += txt('p16-zero-label', X0 - 4, Y0, '0', 'tiny', 'end');
    range(q - 1).forEach(i => {
      const a = i + 1, y = py(a * Math.PI / 2);
      an += `<line x1="${X0}" y1="${c(y)}" x2="${X1}" y2="${c(y)}" aria-labelledby="p16-level-label-${a}" ` +
            `class="level-line${o.usedAlpha.includes(a) ? ' used' : ''}${pickedLevel === a ? ' picked' : ''}" data-geometry="line-${a}" data-link="level-${a}"/>`;
      an += txt(`p16-level-label-${a}`, X0 - 4, c(y), levelText(a), 'tiny', 'end');
    });
    const d = o.curve.map((p, i) => (i ? 'L' : 'M') + c(px(p.x)) + ' ' + c(py(p.theta))).join(' ');
    an += `<path d="${d}" aria-labelledby="p16-theta-heading" class="curve" data-geometry="theta-curve" data-link="notclaimed-line"/>`;
    // the level points, and a dotted drop from each to the pair values' axis below
    o.levels.forEach((x, i) => {
      const a = i + 1, used = o.usedAlpha.includes(a);
      // in two pieces, around the pair values' two heading lines; that each drop meets a pair value is Lemma 21, not
      // claimed, so the drops name the not-claimed line
      an += `<line x1="${c(px(x))}" y1="${c(py(a * Math.PI / 2))}" x2="${c(px(x))}" y2="${Y0}" aria-labelledby="p16-pairs-nc" class="drop"/>`;
      an += `<line x1="${c(px(x))}" y1="322" x2="${c(px(x))}" y2="369" aria-labelledby="p16-pairs-nc" class="drop"/>`;
      an += `<circle cx="${c(px(x))}" cy="${c(py(a * Math.PI / 2))}" r="${used ? 4.2 : 3.4}" aria-labelledby="p16-level-label-${a}" ` +
            `class="level-point${used ? ' used' : ''}${pickedLevel === a ? ' picked' : ''}" data-geometry="point-${a}" data-link="level-${a}"/>`;
    });
    // the probe
    const xp = px(o.probe.x);
    an += `<line x1="${c(xp)}" y1="${Y0}" x2="${c(xp)}" y2="${Y1 - 4}" aria-labelledby="p16-probe-text" class="probe-line" data-geometry="probe" data-link="theta-line"/>`;
    an += `<circle cx="${c(xp)}" cy="${c(py(o.probe.theta))}" r="3.6" aria-labelledby="p16-probe-text" class="point" data-geometry="probe-point" data-link="theta-line"/>`;
    // ---- the pair values on the same x axis
    const AX = 369, stripR = 331, stripS = 350;
    let pa = S.typesetText('p16-pairs-heading', 12, 300, 'Pair values σ = √t on the same x: M’s (R_{d}’s roots), K’s (oddRootPoly’s)', 'tiny');
    // the level points over the pair values (the dotted drops) are the paper's Lemma 21, not formalized
    pa += txt('p16-pairs-nc', 12, 313, 'Not claimed (Lemma 21): each level point stands over a pair value', 'tiny', 'start', false,
              ' data-geometry="lemma21-line"');
    pa += txt('p16-strip-R', 12, stripR, 'M', 'axis') + txt('p16-strip-S', 12, stripS, 'K', 'axis');
    pa += `<line x1="${X0}" y1="${stripR}" x2="${X1}" y2="${stripR}" aria-labelledby="p16-strip-R" class="strip" data-geometry="strip-R" data-link="R-line"/>`;
    pa += `<line x1="${X0}" y1="${stripS}" x2="${X1}" y2="${stripS}" aria-labelledby="p16-strip-S" class="strip" data-geometry="strip-S" data-link="oddRoot-line"/>`;
    pa += `<line x1="${X0}" y1="${AX}" x2="${X1}" y2="${AX}" aria-labelledby="p16-x-label" class="axis-line"/>`;
    range(Math.floor(o.xmax) + 1).forEach(t => {
      pa += `<line x1="${c(px(t))}" y1="${AX}" x2="${c(px(t))}" y2="${AX + 4}" aria-labelledby="p16-tick-${t}" class="axis-line"/>`;
      pa += txt(`p16-tick-${t}`, c(px(t)), AX + 12, String(t), 'tiny', 'middle');
    });
    pa += txt('p16-x-label', X0 - 6, AX, 'x, σ', 'tiny', 'end');
    const usesR = !o.odd;
    o.pairs.R.forEach((s, i) => {
      const filled = usesR && i < o.m;
      pa += `<circle cx="${c(px(s))}" cy="${stripR}" r="4.6" aria-labelledby="p16-strip-R" class="mark mark-R${filled ? ' top' : ''}${pickedRoot === 'R-' + i ? ' picked' : ''}" ` +
            `data-geometry="mark-R-${i}" data-link="root-R-${i}"/>`;
    });
    o.pairs.S.forEach((s, i) => {
      const filled = !usesR && i < o.m, x = px(s), r = 4.8;
      pa += `<path d="M${c(x)} ${c(stripS - r)} L${c(x + r)} ${stripS} L${c(x)} ${c(stripS + r)} L${c(x - r)} ${stripS} Z" aria-labelledby="p16-strip-S" ` +
            `class="mark mark-S${filled ? ' top' : ''}${pickedRoot === 'S-' + i ? ' picked' : ''}" data-geometry="mark-S-${i}" data-link="root-S-${i}"/>`;
    });
    const lead = o.odd ? `${n} · ` : '';
    // the product written out for up to two roots; past that the exact panel's product line has it
    const product = o.top.length <= 2 && (lead || o.top.length > 1) ? `${lead}${o.top.map(t => N.fixed(t, 5)).join(' · ')} = ` : '';
    pa += S.fitted('p16-value', 12, 405, `value = ${product}${N.fixed(o.value, 5)}; filled: the top ⌊k/2⌋ = ${o.m}`, 'axis', 11, 336,
                   ' data-geometry="value-mark" data-link="value-line"');
    return region('reorder', re) + region('theta', an) + region('pairs', pa);
  }

  core.scenes[ID].plot = plots[ID];
  plotDrawings[ID] = drawS085plot;
})(globalThis);
