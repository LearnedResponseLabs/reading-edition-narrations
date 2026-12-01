/* Sitting 15: the plot. Across the top, R_d as a curve over the axis of t, drawn at √t (so that small roots stand
   apart), with its roots, the Gram eigenvalues dropped onto them and the largest root ringed ("value" on a cell, where
   S136 makes it the value; "largest root" elsewhere), and a point t on the axis; under it, on the left, the
   substitution of S141: the eigenvalues ±iσ of SÂS on the imaginary axis, each joined to t = σ² on the real axis
   (drawn at √t, so the join is a quarter circle); on the right, for all-single blocks, the largest root of R_𝟙 at
   n = 2 to 8 against cot²(π/2n) (S144), with this state's cell. Every value is a
   floating-point decimal (sitting15.js, spectral), except the point t's R_d(t) and χ(i√t), printed from exact
   values (sitting15.js, decimalOf). */
(function (root) {
  'use strict';
  const {plots} = root.BoundaryGeometry || require('./geometry.js');
  const core = root.BoundaryCore || require('./core.js');
  const {plotDrawings, value} = root.BoundaryPlots || require('./plots.js');
  const {txt} = root.BoundaryVisual || require('./visual.js');
  const N = root.BoundaryNumbers || require('./numbers.js');
  const S = root.BoundarySitting15 || require('./sitting15.js');
  const ID = 's15-S136';
  const range = n => Array.from({length: n}, (_, i) => i);
  const sub = n => String(n).split('').map(d => '₀₁₂₃₄₅₆₇₈₉'[d]).join('');
  const c = x => String(Math.round(x * 100) / 100);
  const region = (name, body, link = '') =>
    `<g data-geometry-group="${name}" data-region="${name}"${link ? ` data-link="${link}"` : ''}>${body}</g>`;
  const mark = (tag, attrs, label, cls, name, link = '') =>
    `<${tag} ${attrs} aria-labelledby="${label}" class="${cls}"${name ? ` data-geometry="${name}"` : ''}${link ? ` data-link="${link}"` : ''}/>`;
  const line = (x1, y1, x2, y2, label, cls, name, link) =>
    mark('line', `x1="${c(x1)}" y1="${c(y1)}" x2="${c(x2)}" y2="${c(y2)}"`, label, cls, name, link);
  const dot = (x, y, r, label, cls, name, link) => mark('circle', `cx="${c(x)}" cy="${c(y)}" r="${r}"`, label, cls, name, link);
  const shown = x => value(Math.abs(x) < 1e-12 ? 0 : x);
  const minus = s => String(s).replace(/-/g, '−');
  const evalF = (p, x) => p.reduce((acc, k) => acc * x + k, 0);
  const cot2 = n => 1 / Math.tan(Math.PI / (2 * n)) ** 2;

  plots[ID] = {
    viewBox: [360, 330],
    label: 'R_d as a curve over t with its roots, the Gram eigenvalues on them and the value; the eigenvalues ±iσ of SÂS joined to t = σ²; the largest root for all-single blocks against cot²(π/2n)',
    sliders: [...S.SIZES, S.tSpec],
    weightsNote: 'Block sizes d₀ to d₆, positive: 1/4 to 9, exact at 1/4 and steps of 1/2; past q, unused',
    used: (key, st) => /^d\d$/.test(key) ? Number(key.slice(1)) < st.q : true,
    calculate(st) {
      const sp = S.spectral(st), qq = st.q, tmax = S.tMax(st), R = sp.R, deg = R.length - 1;
      // the eigenvalue pairs of MᵀM: the 2k-th and (2k + 1)-th largest, for each root t_k
      const pairs = range(deg).map(k => sp.eig[2 * k]);
      const Rt = evalF(R, st.t), lead = Math.floor(qq / 2) % 2 ? -1 : 1;
      // χ(i√t) = (−1)^⌊q/2⌋ (i√t)^(q mod 2) R_d(t): real for q even, imaginary for q odd
      const chi = qq % 2 ? {re: 0, im: lead * Math.sqrt(st.t) * Rt} : {re: lead * Rt, im: 0};
      // the printed values, exact (v0.12, round 2): R_d(t) from the exact coefficients at the lattice point t, and
      // χ(i√t) = ±R_d(t) or ±√t·R_d(t), each digit the exact value's (sitting15.js, decimalOf)
      const RtQ = S.rankTwoAtT(st), leadQ = RtQ.mul(lead);
      const texts = {Rt: S.decimalOf(RtQ), chi: qq % 2 ? S.sqrtTimesDecimal(S.latticeQ(st.t), leadQ) : S.decimalOf(leadQ)};
      // the curve: t = tmax·u², u from 0 to 1 (even steps along √t), height sign(R)·(|R|/max|R|)^(1/m)
      const ts = range(161).map(i => tmax * (i / 160) ** 2), vals = ts.map(t => evalF(R, t));
      const most = Math.max(1e-300, ...vals.map(Math.abs));
      const height = v => deg ? Math.sign(v) * (Math.abs(v) / most) ** (1 / deg) : Math.sign(v);
      const curve = ts.map((t, i) => [t, height(vals[i])]);
      // all single blocks, n = 2 to 8: R_𝟙's largest root and cot²(π/2n)
      const ones = range(7).map(i => {
        const n = i + 2, p = S.rankTwoF(range(n).map(() => 1));
        return {n, top: S.largestRoot(p), cot: cot2(n)};
      });
      const sizes = S.usedSizes(st), integer = sizes.every(Number.isInteger) && !core.offGrid(core.scenes[ID], st).length;
      const n = integer ? sizes.reduce((a, b) => a + b, 0) : null, allOnes = qq >= 1 && sizes.every(x => x === 1);
      return {q: qq, deg, tmax, t: st.t, R, roots: sp.roots, eig: sp.eig, pairs, sigma: sp.roots.map(x => Math.sqrt(Math.max(0, x))),
              Rt, chi, texts, curve, height: height(Rt), ones, n, allOnes, cell: integer && qq >= 2, value: sp.roots.length ? sp.roots[0] : null,
              rootSel: st.root === '' ? null : Number(st.root)};
    }
  };
  core.scenes[ID].plot = plots[ID];

  /* Small labels that must not meet: each goes in the first of its rows where its estimated box (9.5 px text, drawn
     centred on its y (page.css): 5.4 units a character, 13.2 units tall, rows 13.5 apart) meets no label placed before
     it, else it is left out (the exact panel lists every value). place(x0, x1) gives the row's index or -1. */
  function placer(rows) {
    const taken = range(rows).map(() => []);
    return (x0, x1) => {
      const row = taken.findIndex(r => r.every(([a, b]) => x1 + 3 < a || x0 > b + 3));
      if (row >= 0) taken[row].push([x0, x1]);
      return row;
    };
  }
  const width = text => 5.4 * [...text].length;

  // ---- R_d over t, at √t ----
  const X0 = 22, X1 = 346, Y0 = 102, AMP = 42, ROW = 13.5;
  function curvePanel(o) {
    const pos = t => X0 + (X1 - X0) * Math.sqrt(Math.max(0, t) / o.tmax);
    let svg = txt('p15-curve-heading', 12, 12, 'R_d(t), the axis drawn at √t', 'heading small-heading');
    svg += txt('p15-curve-scale', 348, 12, o.deg ? `height sign(R)·|R|^(1/${o.deg})` : 'R_d = 1', 'tiny', 'end');
    svg += line(X0 - 4, Y0, X1 + 4, Y0, 'p15-curve-heading', 'axis-line');
    svg += line(X0, Y0 - AMP - 4, X0, Y0 + AMP + 4, 'p15-curve-heading', 'axis-line faint-axis');
    // the curve
    const d = o.curve.map(([t, h], i) => (i ? 'L' : 'M') + c(pos(t)) + ' ' + c(Y0 - AMP * h)).join(' ');
    svg += `<path d="${d}" aria-labelledby="p15-curve-heading" class="curve r-curve" data-geometry="plot-curve" data-link="R-line"/>`;
    // the Gram eigenvalue pairs, dropped from above onto the axis, each labelled above its mark (largest first); the
    // kernel's 0 (q odd) at the axis's start
    let eigs = '';
    const above = placer(2), head = Y0 - AMP - 12;
    const label = (lab, x, text, cls) => {
      const w = width(text), lo = Math.max(X0 - 8, Math.min(x - w / 2, X1 + 10 - w)), row = above(lo, lo + w);
      return row < 0 ? '' : txt(lab, lo, head - 7 - ROW * row, text, cls);
    };
    const tri = x => `points="${c(x - 4)},${c(head)} ${c(x + 4)},${c(head)} ${c(x)},${c(head + 7)}"`;
    o.pairs.forEach((x, k) => {
      const px = pos(x), lab = `p15-eig-${k}`;
      eigs += `<g data-geometry="plot-eig-${k}" data-link="root-${k}" class="eig-mark${o.rootSel === k ? ' picked' : ''}">` +
        mark('polygon', tri(px), lab, 'eig-head') +
        mark('line', `x1="${c(px)}" y1="${c(head + 7)}" x2="${c(px)}" y2="${c(Y0 - 4)}"`, lab, 'eig-drop') + '</g>';
      eigs += label(lab, px, `${shown(x)} ×2`, 'tiny eig-label');
    });
    if (o.q % 2) {
      eigs += `<g data-geometry="plot-eig-zero" class="eig-mark">` + mark('polygon', tri(X0), 'p15-eig-zero', 'eig-head') + '</g>';
      eigs += label('p15-eig-zero', X0, '0, once', 'tiny');
    }
    svg += region('plot-eigs', eigs, 'gram-line');
    // the roots, the largest ringed (the value on a cell); the tick labels under the axis (the roots largest first, then
    // 0 and the axis's end), each in the first of two rows where it fits
    const below = placer(2), tick = Y0 + AMP + 12;
    const tickText = (lab, x, text, anchor) => {
      const w = width(text), lo = anchor === 'end' ? x - w : x - w / 2, row = below(lo, lo + w);
      return row < 0 ? '' : txt(lab, x, tick + ROW * row, text, 'tiny', anchor);
    };
    let roots = '';
    o.roots.forEach((x, k) => {
      const px = pos(x), lab = `p15-root-${k}`;
      roots += dot(px, Y0, 3.6, lab, 'root-dot' + (o.rootSel === k ? ' picked' : ''), `plot-root-${k}`, `root-${k}`);
      roots += tickText(lab, px, shown(x), 'middle');
    });
    if (o.value !== null) {
      // the ring's label, left of it (right of the largest root the curve rises through the label's height): "value"
      // on a cell (S136), else "largest root", or "largest" where that does not fit between the axis's vertical line
      // (x = X0) and the ring, clear of the other roots' drops; no label where neither fits (v0.12 round 2)
      const px = pos(o.value), drops = o.pairs.slice(1).map(pos);
      const fitsLeft = text => { const lo = px - 9 - width(text); return lo >= X0 + 3 && drops.every(x => x + 3 < lo || x - 3 > px - 9); };
      const key = (o.cell ? ['value'] : ['largest root', 'largest']).find(fitsLeft);
      svg += dot(px, Y0, 7.5, 'p15-value', 'ring value-ring', 'plot-value', 'value-line');
      if (key) svg += txt('p15-value', px - 9, Y0 - 9, key, 'tiny value-key', 'end');
    }
    if (o.roots.length) svg += region('plot-roots', roots, 'roots-label');
    svg += tickText('p15-axis-0', X0, '0', 'middle');
    svg += tickText('p15-axis-end', X1, `t = ${o.tmax}`, 'end');
    // the point t: a line across the curve, its value, and χ(i√t)
    const px = pos(o.t), lab = 'p15-probe';
    let probe = line(px, Y0 - AMP - 2, px, Y0 + AMP + 2, lab, 'probe-line', 'plot-probe');
    probe += dot(px, Y0 - AMP * o.height, 3, lab, 'point probe-dot', 'plot-probe-point');
    const tt = N.show(S.tSpec, o.t, {q: o.q});
    const chi = `χ(i√t) = ${minus(o.texts.chi)}` + (o.q % 2 ? 'i' : '');
    probe += txt(lab, 12, tick + 29, `t = ${tt}: R_d(t) = ${minus(o.texts.Rt)}` + (o.q ? ` · ${chi}` : ''), 'value probe-text');
    svg += region('plot-probe', probe, 'S141-line');
    return svg;
  }

  // ---- the substitution: ±iσ on the imaginary axis, t = σ² on the real axis drawn at √t ----
  const TOP2 = 203;
  function substitution(o) {
    const OX = 50, OY = 270, rho = 54 / Math.sqrt(o.tmax);
    let svg = txt('p15-sub-heading', 12, TOP2, 'λ = ±iσ ↦ t = σ² (S141)', 'heading small-heading');
    svg += line(OX, TOP2 + 10, OX, 329, 'p15-sub-heading', 'axis-line');
    svg += line(OX - 6, OY, 178, OY, 'p15-sub-heading', 'axis-line');
    svg += txt('p15-sub-re', 178, OY - 8, 't at √t', 'tiny', 'end');
    // the labels: each σi to the left of the axis, each t under its point, largest first, where they fit
    const left = placer(1), under = placer(2);
    o.sigma.forEach((s, k) => {
      const r = rho * s, lab = `p15-sub-${k}`, pk = o.rootSel === k ? ' picked' : '';
      svg += mark('path', `d="M${c(OX)} ${c(OY - r)} A${c(r)} ${c(r)} 0 0 1 ${c(OX + r)} ${c(OY)}"`, lab, 'arc' + pk, `plot-arc-${k}`, `root-${k}`);
      svg += mark('path', `d="M${c(OX)} ${c(OY + r)} A${c(r)} ${c(r)} 0 0 0 ${c(OX + r)} ${c(OY)}"`, lab, 'arc faint-arc' + pk, `plot-arc-${k}`);
      svg += dot(OX, OY - r, 3.2, lab, 'eig-dot' + pk, `plot-eig-${k}`, `root-${k}`);
      svg += dot(OX, OY + r, 3.2, lab, 'eig-dot' + pk, `plot-eig-${k}`);
      svg += dot(OX + r, OY, 3.4, lab, 'root-dot' + pk, `plot-root-${k}`, `root-${k}`);
      if (left(OY - r - 7, OY - r + 7) >= 0) svg += txt(lab, OX - 5, OY - r, shown(s) + 'i', 'tiny', 'end');
      // centred under its point, or, near the origin, starting just right of the imaginary axis and its dots
      const t = shown(o.roots[k]), w = width(t), cx = Math.max(OX + r, OX + 5 + w / 2), row = under(cx - w / 2, cx + w / 2);
      if (row >= 0) svg += txt(lab + '-t', cx, OY + 12 + ROW * row, t, 'tiny', 'middle');
    });
    if (o.q % 2) svg += dot(OX, OY, 3, 'p15-sub-heading', 'eig-dot', 'plot-eig-zero');
    // under the real axis, clear of the point t's arc (drawn above it)
    if (!o.sigma.length) svg += txt('p15-sub-none', OX + 6, OY + 20, 'no ±iσ: R_d has no roots', 'tiny');
    // the point t: iσ with σ = √t, joined to t
    const r = rho * Math.sqrt(o.t);
    svg += mark('path', `d="M${c(OX)} ${c(OY - r)} A${c(r)} ${c(r)} 0 0 1 ${c(OX + r)} ${c(OY)}"`, 'p15-sub-heading', 'probe-arc', 'plot-probe-arc');
    svg += dot(OX, OY - r, 2.4, 'p15-sub-heading', 'probe-dot', 'plot-probe-arc');
    return region('plot-sub', svg, 'S141-line');
  }

  // ---- all single blocks: R_𝟙's largest root at n = 2 to 8 against cot²(π/2n) ----
  function onesPanel(o) {
    const XA = 210, DX = 22, YB = 312, YT = 226, VMAX = 26;
    const X = n => XA + (n - 2) * DX, Y = v => YB - (YB - YT) * Math.min(v, VMAX) / VMAX;
    let svg = txt('p15-ones-heading', 192, TOP2, 'All single: cot²(π/2n) (S144)', 'heading small-heading');
    svg += txt('p15-ones-key', 192, TOP2 + 15.5, 'dots: the largest root of R_𝟙', 'tiny');
    svg += line(XA - 6, YB, X(8) + 6, YB, 'p15-ones-heading', 'axis-line');
    svg += line(XA - 6, YB, XA - 6, YT - 2, 'p15-ones-heading', 'axis-line');
    [0, 10, 20].forEach(v => { svg += txt(`p15-ones-y-${v}`, XA - 9, Y(v) + 3, String(v), 'tiny', 'end'); });
    range(7).forEach(i => { svg += txt(`p15-ones-x-${i}`, X(i + 2), YB + 11, String(i + 2), 'tiny', 'middle'); });
    svg += txt('p15-ones-n', X(8) + 8, YB + 11, 'n', 'tiny', 'start');
    const d = range(61).map(i => { const n = 2 + i / 10; return (i ? 'L' : 'M') + c(X(n)) + ' ' + c(Y(cot2(n))); }).join(' ');
    svg += `<path d="${d}" aria-labelledby="p15-ones-heading" class="curve ones-curve" data-geometry="plot-cot"/>`;
    o.ones.forEach(({n, top}) => {
      const here = o.allOnes && o.q === n;
      svg += dot(X(n), Y(top), here ? 4.2 : 3, 'p15-ones-heading', 'point' + (here ? ' here' : ''), `plot-ones-${n}`, here ? 'S144-line' : '');
    });
    // this state: ringed when all single; a cell's value as a diamond at its n (its label in the chart's empty corner)
    if (o.allOnes && o.q >= 2) svg += dot(X(o.q), Y(o.ones[o.q - 2].top), 7.5, 'p15-ones-heading', 'ring', 'plot-ones-here', 'S144-line');
    else if (o.cell && o.n >= 2 && o.n <= 8 && o.value !== null) {
      const x = X(o.n), y = Y(o.value);
      svg += mark('polygon', `points="${c(x)},${c(y - 5.5)} ${c(x + 5.5)},${c(y)} ${c(x)},${c(y + 5.5)} ${c(x - 5.5)},${c(y)}"`,
                  'p15-ones-cell', 'cell-mark', 'plot-cell', 'value-line');
      svg += txt('p15-ones-cell', XA, YT + 9, 'diamond: this cell', 'tiny');
    } else if (o.cell && o.n > 8) svg += txt('p15-ones-cell', XA, YT + 9, `this cell: n = ${o.n} > 8`, 'tiny');
    return region('plot-ones', svg, 'S144-line');
  }

  function drawS136plot(o) {
    return curvePanel(o) + substitution(o) + onesPanel(o);
  }
  plotDrawings[ID] = drawS136plot;
})(globalThis);
