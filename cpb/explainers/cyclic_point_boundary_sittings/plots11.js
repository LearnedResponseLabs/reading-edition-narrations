/* Sitting 11: the plot, one picture per part (sitting11.js, frames, computes every value in floating point).
   plane: det(QᵀGQ), (det B)² and |MQ − QB| as curves over the tilt φ, the frame Q, and at n = 3 the plane of Q in ℝ³
     with a vector q of it and Mq (seen at 45° to the top plane's normal, as s10-S076's view);
   bound: the Rayleigh quotient xᵀC_r(G)x/xᵀx along a turn of x through the top frame's Plücker vector, under the level
     det(QᵀGQ), with C_r(G)'s spectrum on the right;
   update: det(B + c·vuᵀ) as a line in c (intercept det B, slope the cofactor sum), and C_{k+1}(M) + c·T =
     C_{k+1}(M + c·ggᵀ) as three grids of signs and sizes;
   ends: FᵀF's entry (0, last) over the tilt φ of Q toward g (sin φ), the line frame F, and at n = 3 its three columns
     in ℝ³. */
(function (root) {
  'use strict';
  const {plots} = root.BoundaryGeometry || require('./geometry.js');
  const core = root.BoundaryCore || require('./core.js');
  const N = root.BoundaryNumbers || require('./numbers.js');
  const {plotDrawings, value} = root.BoundaryPlots || require('./plots.js');
  const {txt, cell} = root.BoundaryVisual || require('./visual.js');
  const S = root.BoundarySitting11 || require('./sitting11.js');
  const ID = 's11-S104';
  const range = n => Array.from({length: n}, (_, i) => i);
  const sub = n => String(n).split('').map(d => '₀₁₂₃₄₅₆₇₈₉'[d]).join('');
  const c = x => String(Math.round(x * 100) / 100);
  const region = (name, body) => `<g data-geometry-group="${name}" data-region="${name}">${body}</g>`;
  const mark = (tag, attrs, label, cls, name, link = '') =>
    `<${tag} ${attrs} aria-labelledby="${label}" class="${cls}"${name ? ` data-geometry="${name}"` : ''}${link ? ` data-link="${link}"` : ''}/>`;
  const line = (x1, y1, x2, y2, label, cls, name, link) =>
    mark('line', `x1="${c(x1)}" y1="${c(y1)}" x2="${c(x2)}" y2="${c(y2)}"`, label, cls, name, link);
  const dot = (x, y, r, label, cls, name, link) => mark('circle', `cx="${c(x)}" cy="${c(y)}" r="${r}"`, label, cls, name, link);
  const path = (pts, label, cls, name, link) => mark('path', `d="${pts.map(([x, y], i) => (i ? 'L' : 'M') + c(x) + ' ' + c(y)).join(' ')}"`, label, cls, name, link);
  function arrow(x0, y0, x1, y1, label, cls, name, link = '') {
    const len = Math.hypot(x1 - x0, y1 - y0);
    if (len < 1) return dot(x1, y1, 2, label, cls + ' head', name, link);
    const ux = (x1 - x0) / len, uy = (y1 - y0) / len, h = Math.min(7, len * 0.45);
    const head = [[x1, y1], [x1 - h * ux - 3.2 * uy, y1 - h * uy + 3.2 * ux], [x1 - h * ux + 3.2 * uy, y1 - h * uy - 3.2 * ux]];
    return `<g data-geometry="${name}"${link ? ` data-link="${link}"` : ''} class="${cls}">` +
      mark('line', `x1="${c(x0)}" y1="${c(y0)}" x2="${c(x1 - h * ux * 0.8)}" y2="${c(y1 - h * uy * 0.8)}"`, label, 'shaft') +
      mark('polygon', `points="${head.map(([x, y]) => c(x) + ',' + c(y)).join(' ')}"`, label, 'head') + '</g>';
  }
  const shown = (x, scale = 1) => value(Math.abs(x) < 1e-12 * scale ? 0 : x);
  const deg = x => (Number.isInteger(x) ? String(x) : x.toFixed(1)) + '°';

  plots[ID] = {
    viewBox: [360, 300],
    label: 'Curves over the tilt of the frame, the frame and its plane in space; the Rayleigh quotient under its bound; the rank-one update as a line and three compounds; the line frame',
    sliders: [
      ...range(5).map(i => core.weight(i)),
      {key: 'w', label: 'w · weight of F or N', name: 'w', min: 0, max: 2, step: 0.5, fine: 0.01},
      {key: 'phi', label: 'φ · tilt, degrees', name: 'φ', min: 0, max: 90, step: 15, fine: 0.5},
      {key: 'alpha', label: 'α · test turn, degrees', name: 'α', min: 0, max: 180, step: 45, fine: 0.5},
      {key: 'c', label: 'c · rank-one scalar', name: 'c', min: -2, max: 2, step: 0.5, fine: 0.01}
    ],
    weightsNote: 'Weights s₀ to s₄, positive: 0.2 to 3, exact at steps of 1/2; past n, unused. g = s.',
    used(key, st) {
      if (/^s\d$/.test(key)) return Number(key.slice(1)) < st.n;
      if (key === 'w') return st.matrix !== 'signed';
      if (key === 'c') return st.part === 'update';
      if (key === 'phi') return st.part !== 'update' && st.frame === 'top' && (st.part === 'ends' || 2 * st.m < st.n);
      if (key === 'alpha') return st.part === 'plane' || st.part === 'bound' && 2 * st.m < st.n;
      return true;
    },
    calculate(st) {
      const fr = S.frames(st);
      const out = {...fr, st: {...st}};
      if (st.part === 'update') {
        const numbers = core.scenes[ID].calculate(st);
        Object.assign(out, {grids: S.grids(st), sets: numbers.sets, rowSet: numbers.rowSet, colSet: numbers.colSet,
                            detB: N.parse(numbers.detB), cofactor: N.parse(numbers.cofactor), updated: N.parse(numbers.updated)});
      }
      return out;
    }
  };
  core.scenes[ID].plot = plots[ID];

  // ---- a chart over [x0, x1] × [y0, y1] with its axes, ticks and a title ----
  function chart(id, box, title, xs, ys, xTicks, yTicks, xUnit = '') {
    const [X0, Y0, X1, Y1] = box, [a, b] = xs, [lo, hi] = ys;
    const px = x => X0 + (X1 - X0) * (x - a) / (b - a), py = y => Y1 - (Y1 - Y0) * (y - lo) / (hi - lo || 1);
    let svg = txt(`p11-${id}-title`, X0 - 18, Y0 - 12, title, 'tiny');
    svg += line(X0, Y1, X1, Y1, `p11-${id}-title`, 'axis-line') + line(X0, Y0, X0, Y1, `p11-${id}-title`, 'axis-line');
    xTicks.forEach((t, i) => { svg += txt(`p11-${id}-x-${i}`, px(t), Y1 + 12, String(t).replace('-', '−') + xUnit, 'tiny', 'middle'); });
    // a tick of 10⁴ or more as m×10ᵉ (niceMax's steps), so it stays left of the axis inside the drawing
    const sup = e => String(e).split('').map(d => '⁰¹²³⁴⁵⁶⁷⁸⁹'[d]).join('');
    const big = x => { const e = Math.floor(Math.log10(x) + 1e-9), m = x / 10 ** e; return (Math.abs(m - Math.round(m)) < 1e-9 ? String(Math.round(m)) : m.toFixed(1)) + '×10' + sup(e); };
    const tick = x => x >= 1e4 ? big(x) : Number.isInteger(x) ? String(x).replace('-', '−') : shown(x);
    yTicks.forEach((t, i) => { svg += txt(`p11-${id}-y-${i}`, X0 - 3, py(t), tick(t), 'tiny', 'end'); });
    return {svg, px, py};
  }
  const niceMax = x => {
    if (!(x > 0)) return 1;
    const p = 10 ** Math.floor(Math.log10(x)), k = x / p;
    return [1, 1.5, 2, 3, 4, 5, 6, 8, 10].find(m => k <= m + 1e-9) * p;
  };
  // values side by side as bars (no tilt path to plot them along): each a named mark linked to its line in the panel
  function valueBars(id, title, rows, y0) {
    const most = Math.max(1e-12, ...rows.map(r => Math.abs(r[1])));
    let svg = txt(`p11-${id}-title`, 12, y0, title, 'tiny');
    rows.forEach(([label, v, cls, name, link], i) => {
      const y = y0 + 14 + i * 19, w = 150 * Math.abs(v) / most, lab = `p11-${id}-${i}`;
      svg += txt(lab, 12, y + 6, label, 'tiny');
      svg += mark('rect', `x="120" y="${c(y)}" width="${c(Math.max(w, 1.5))}" height="12" rx="2"`, lab, 'value-bar ' + cls, name, link);
      svg += txt(lab + '-value', 126 + Math.max(w, 1.5), y + 6, shown(v), 'tiny', 'start');
    });
    return region(id, svg);
  }

  // ---- a matrix of decimals: the frame Q or the line frame F, its selected rows boxed ----
  function frameMatrix(o, y0, x0, width, heads, title) {
    const r = o.shown[0].length, DX = Math.min(44, (width - 16) / r), DY = 14;
    const rows = o.st.rows ? o.st.rows.split(',').map(Number) : [];
    let svg = txt('p11-frame-heading', x0, y0, title, 'heading');
    const top = y0 + 15;
    if (o.part === 'ends') {
      svg += mark('rect', `x="${c(x0 + 15)}" y="${c(top + 6)}" width="${c(DX - 2)}" height="${c(o.n * DY + 1)}" rx="3"`,
                  'p11-frame-col-0', 'line-column', 'line-column', 'line-vector');
    }
    heads.forEach((h, j) => { svg += txt(`p11-frame-col-${j}`, x0 + 14 + (j + 0.5) * DX, top, h, 'tiny', 'middle'); });
    o.shown.forEach((row, i) => {
      const cy = top + 13 + i * DY, picked = rows.includes(i);
      svg += mark('rect', `x="${c(x0)}" y="${c(cy - DY / 2)}" width="${c(14 + r * DX + 2)}" height="${DY}" rx="3"`,
                  `p11-frame-row-${i}`, 'row-box' + (picked ? ' picked' : ''), 'row-' + i);
      svg += txt(`p11-frame-row-${i}`, x0 + 6, cy, String(i), 'tiny', 'middle');
      row.forEach((v, j) => { svg += cell(`p11-frame-${i}-${j}`, x0 + 14 + (j + 0.5) * DX, cy, shown(v), DX - 4, 'small', false); });
    });
    return {svg: region('frame', svg), bottom: top + 13 + o.n * DY};
  }

  // ---- n = 3: a plane in ℝ³ (s10-S076's view, kept off edge-on for a tilted plane too) ----
  // n₀ = q₀ × q₁ is the top plane's normal (the untilted frame's). The tilt turns the drawn plane's normal from n₀
  // toward t = q₀ × k (k the direction tilted toward): it is cos φ · n₀ + sin φ · t. The view looks along
  // d = cos 55° · n₀ + sin 55° · t, the same for every φ: the top plane (dashed when the frame is tilted) is drawn as an
  // ellipse of axis ratio cos 55° = 0.57 and the drawn plane as one of ratio cos(55° − φ), from 0.57 through 1 (φ = 55°)
  // to 0.82 (φ = 90°): never edge-on, and for φ > 0 never the top plane's ellipse. (At 45° the drawn plane at φ = 90°,
  // whose normal is t, was the top plane's mirror image across d, and was drawn exactly over it.) Both share the
  // diameter along q₀, which lies in each. For Q = e₀, e₁ (not on the tilt path) t is the part of the drawn plane's
  // normal across n₀, or ±q₀ × k (the sign toward that part) when it is under 0.2. "Up" on the screen is e₂'s part
  // across d (e₀'s when that is under 0.2).
  const TILT = 55 * Math.PI / 180, NORMAL = 1.5;
  const dot3 = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
  const cross3 = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
  const unit3 = a => { const r = Math.sqrt(dot3(a, a)); return a.map(x => x / r); };
  const len3 = a => Math.sqrt(dot3(a, a));
  function viewAxes(o) {
    const [q0, q1] = o.topCols, n0 = unit3(cross3(q0, q1)), k = o.tiltTo;
    let t = k ? unit3(cross3(q0, k)) : null;
    if (!o.usePhi) {
      let nd = unit3(cross3(o.cols[0], o.cols[1]));
      if (dot3(nd, n0) < 0) nd = nd.map(x => -x);
      const across = nd.map((x, i) => x - dot3(nd, n0) * n0[i]);
      if (len3(across) > 0.2 || !t) t = unit3(across);
      else if (dot3(t, across) < 0) t = t.map(x => -x);
    }
    const d = n0.map((x, i) => Math.cos(TILT) * x + Math.sin(TILT) * t[i]);
    let up = [0, 0, 1].map((x, i) => x - d[2] * d[i]);
    if (len3(up) < 0.2) up = [1, 0, 0].map((x, i) => x - d[0] * d[i]);
    up = unit3(up);
    const right = cross3(up, d);
    return {n0, d, E: [0, 1, 2].map(i => [right[i], -up[i]])};
  }

  // the drawn plane is not the top plane: tilted, or Q = e₀, e₁
  const moved = o => o.st.frame === 'standard' || (o.usePhi && o.st.phi > 0);

  function perspective(o, cx, cy, S0, items) {
    const {n0, E} = viewAxes(o);
    o.view = {n0, E};
    const P = v => [cx + S0 * (v[0] * E[0][0] + v[1] * E[1][0] + v[2] * E[2][0]),
                    cy + S0 * (v[0] * E[0][1] + v[1] * E[1][1] + v[2] * E[2][1])];
    const boxes = [], arrows = [], lines = [];
    const sample = ([x1, y1, x2, y2], b) => {
      for (let t = 0; t <= 1.0001; t += 0.04) {
        const x = x1 + t * (x2 - x1), y = y1 + t * (y2 - y1);
        if (x > b.l && x < b.r && y > b.t && y < b.b) return true;
      }
      return false;
    };
    const wide = (b, d) => ({l: b.l - d, r: b.r + d, t: b.t - d, b: b.b + d});
    const free = (b, strict) => !boxes.some(q => !(b.r < q.l || b.l > q.r || b.b < q.t || b.t > q.b)) &&
      !arrows.some(s => sample(s, wide(b, 4))) && !(strict && lines.some(s => sample(s, wide(b, 1.5))));
    const label = (id, [ax, ay], text, [dx, dy]) => {
      const w = text.length * 5.4 + 2, a0 = Math.atan2(dy, dx), tries = [];
      for (const r of [9, 13, 18, 24, 30, 38]) for (const k of [0, 1, -1, 2, -2, 3, -3, 4, 0.5, -0.5, 1.5, -1.5, 2.5, -2.5, 3.5, -3.5]) {
        const a = a0 + k * Math.PI / 4, x = ax + r * Math.cos(a), y = ay + r * Math.sin(a);
        const b = {l: x - w / 2, r: x + w / 2, t: y - 6.6, b: y + 6.6};
        if (b.l >= 186 && b.r <= 356 && b.t >= 140 && b.b <= 286) tries.push([x, y, b]);
      }
      const cost = b => boxes.reduce((s, q) => s + Math.max(0, Math.min(b.r, q.r) - Math.max(b.l, q.l)) *
                                                   Math.max(0, Math.min(b.b, q.b) - Math.max(b.t, q.t)), 0) +
                        100 * arrows.filter(s => sample(s, wide(b, 4))).length;
      const [x, y, b] = tries.find(([, , b]) => free(b, true)) || tries.find(([, , b]) => free(b, false)) ||
                        tries.reduce((best, tr) => cost(tr[2]) < cost(best[2]) ? tr : best, tries[0]);
      boxes.push(b);
      return txt(id, c(x), c(y), text, 'tiny', 'middle');
    };
    let svg = '', texts = '';
    const tips = range(3).map(i => { const v = [0, 0, 0]; v[i] = 1.15; return P(v); });
    tips.forEach(([x, y], i) => { svg += line(cx, cy, x, y, `p11-axis-${i}`, 'axis-line faint-axis'); lines.push([cx, cy, x, y]); });
    const rimOf = (a, b) => range(49).map(t => { const g = 2 * Math.PI * t / 48; return P(a.map((x, i) => Math.cos(g) * x + Math.sin(g) * b[i])); });
    const rim = rimOf(...items.plane);
    rim.slice(1).forEach((p, k) => lines.push([...rim[k], ...p]));
    svg += mark('polygon', `points="${rim.map(p => p.map(c).join(',')).join(' ')}"`, 'p11-plane-label', 'plane-disk', 'plane');
    // the top plane's rim over the drawn plane's fill, so its dashes show where it runs inside the drawn plane
    if (items.ghost) {
      const ghost = rimOf(...items.ghost);
      svg += mark('polygon', `points="${ghost.map(p => p.map(c).join(',')).join(' ')}"`, 'p11-plane-label', 'ghost-disk', 'top-plane');
    }
    if (items.normal) {
      const [a, b] = [P(n0.map(x => -NORMAL * x)), P(n0.map(x => NORMAL * x))];
      svg += line(a[0], a[1], b[0], b[1], 'p11-out-label', 'out-line', items.normal.name, items.normal.link || '');
      lines.push([a[0], a[1], b[0], b[1]]);
      items.normalTip = b;
    }
    if (items.drop) {
      const [a, b] = [P(items.drop[0]), P(items.drop[1])];
      svg += line(a[0], a[1], b[0], b[1], 'p11-away-label', 'drop-line', 'away-line', 'away');
    }
    const away = p => [p[0] - cx || 1, p[1] - cy];
    // the arrows drawn longest first (as seen), so one that a longer one's shaft runs over stays on top and the longer
    // one's tip still shows past it (at φ = 30 in the ends part, q₁'s shaft runs over g/‖g‖)
    for (const v of items.arrows) v.tip = P(v.v);
    const seen = v => Math.hypot(v.tip[0] - cx, v.tip[1] - cy);
    for (const v of [...items.arrows].sort((a, b) => seen(b) - seen(a))) {
      svg += arrow(cx, cy, v.tip[0], v.tip[1], `p11-${v.name}-label`, 'vec ' + v.cls, v.name, v.link || '');
      arrows.push([cx, cy, v.tip[0], v.tip[1]]);
    }
    for (const v of items.arrows) texts += label(`p11-${v.name}-label`, v.tip, v.text, away(v.tip));
    if (items.normal) texts += label('p11-out-label', items.normalTip, items.normal.text, away(items.normalTip));
    tips.forEach((p, i) => { texts += label(`p11-axis-${i}`, p, 'e' + sub(i), away(p)); });
    svg += texts + txt('p11-plane-label', cx, 292, items.caption, 'tiny', 'middle');
    return region('perspective', svg);
  }

  // ---------------------------------------------------------------- plane
  function drawPlane(o) {
    let svg = '';
    const r = o.r;
    if (o.usePhi) {
      const most = niceMax(Math.max(...o.curves.map(p => Math.max(p[2], p[3])), 1e-9));
      const A = chart('dets', [30, 22, 172, 106], 'det(QᵀGQ) and (det B)² over φ', [0, 90], [0, most], [0, 45, 90], [0, most], '°');
      let a = A.svg;
      a += path(o.curves.map(p => [A.px(p[0]), A.py(p[3])]), 'p11-dets-title', 'curve gram-curve', 'gram-curve', 'gram-det');
      a += path(o.curves.map(p => [A.px(p[0]), A.py(p[2])]), 'p11-dets-title', 'curve det-curve', 'det-curve', 'det-B2');
      a += line(A.px(o.st.phi), 22, A.px(o.st.phi), 106, 'p11-dets-title', 'guide phi-mark', 'phi-mark');
      // the two dots meet where (det B)² = det(QᵀGQ): the larger one under keeps a ring to point at
      a += dot(A.px(o.st.phi), A.py(o.gramDet), 4.8, 'p11-dets-title', 'gram-dot', 'gram-dot', 'gram-det');
      a += dot(A.px(o.st.phi), A.py(o.detB2), 2.8, 'p11-dets-title', 'det-dot', 'det-dot', 'det-B2');
      svg += region('dets-chart', a);
      const top = niceMax(Math.max(...o.curves.map(p => p[1]), 1e-9));
      const B = chart('res', [206, 22, 348, 106], '|MQ − QB| over φ', [0, 90], [0, top], [0, 45, 90], [0, top], '°');
      let b = B.svg;
      b += path(o.curves.map(p => [B.px(p[0]), B.py(p[1])]), 'p11-res-title', 'curve residual-curve', 'residual-curve', 'residual');
      b += line(B.px(o.st.phi), 22, B.px(o.st.phi), 106, 'p11-res-title', 'guide phi-mark');
      b += dot(B.px(o.st.phi), B.py(o.residual), 3.2, 'p11-res-title', 'res-dot', 'residual-dot', 'residual');
      svg += region('residual-chart', b);
      svg += region('legend', line(30, 132, 46, 132, 'p11-legend-gram', 'curve gram-curve') + txt('p11-legend-gram', 50, 132, 'det(QᵀGQ)', 'tiny') +
                              line(112, 132, 128, 132, 'p11-legend-det', 'curve det-curve') + txt('p11-legend-det', 132, 132, '(det B)²', 'tiny'));
    } else {
      // at r = n either frame is the identity, a strict top frame (S100): no tilt there either way
      const why = o.r === o.n ? 'r = n: Q = 1, no direction left to tilt toward' : 'Q = e₀, …, e₂ₘ₋₁, not a top frame: no tilt φ';
      svg += valueBars('values', why, [['det(QᵀGQ)', o.gramDet, 'gram', 'gram-bar', 'gram-det'],
                                       ['(det B)²', o.detB2, 'det', 'det-bar', 'det-B2'],
                                       ['|MQ − QB|', o.residual, 'res', 'residual-bar', 'residual']], 30);
    }
    const three = o.n === 3;
    const heads = range(r).map(j => 'q' + sub(j));
    const f = frameMatrix(o, 148, 12, three ? 170 : 336, heads, 'Frame Q' + (o.usePhi ? ', tilted by φ = ' + deg(o.st.phi) : ''));
    svg += f.svg;
    const notes = [`q = cos α·q₀ + sin α·q${sub(r - 1)}, α = ${deg(o.st.alpha)}`,
                   `|Mq − QQᵀMq| = ${shown(o.away)}` + (o.away === 0 ? ': Mq stays in it' : ': Mq leaves')];
    notes.forEach((t, i) => { svg += region(i ? 'away' : 'test-note', txt(`p11-note-${i}`, 12, f.bottom + 12 + 13 * i, t, 'tiny', 'start', false, i ? ' data-geometry="away"' : '')); });
    if (three) {
      const s1 = o.sigma1 || 1, Mq = o.Mq.map(x => x / s1), inP = o.inPlane.map(x => x / s1);
      svg += perspective(o, 268, 214, 48, {
        plane: [o.cols[0], o.cols[1]], ghost: moved(o) ? [o.topCols[0], o.topCols[1]] : null,
        normal: {v: 'n0', name: 'normal-line', text: o.skew ? 'ker M' : 'top normal'},
        drop: o.away > 1e-9 ? [Mq, inP] : null,
        arrows: [{v: o.q, name: 'q-vector', cls: 'q-vec', text: 'q', link: 'test-note'},
                 {v: Mq, name: 'Mq-vector', cls: 'mq-vec', text: 'Mq/σ₁', link: 'away'}],
        caption: 'span Q in ℝ³' + (moved(o) ? '; dashed: the top plane' : '')});
    }
    return svg;
  }

  // ---------------------------------------------------------------- bound
  function drawBound(o) {
    let svg = '';
    const ys = [...o.qcurve.map(p => p[1]), o.gramDet, o.ctop];
    const most = niceMax(Math.max(...ys) * 1.05);
    const A = chart('quotient', [34, 26, 296, 196], 'xᵀCx/xᵀx along x = cos α·p + sin α·e, with C = C' + sub(o.r) + '(MᵀM)', [0, 180], [0, most], [0, 45, 90, 135, 180], [0, most / 2, most], '°');
    let a = A.svg;
    if (o.qcurve.length) a += path(o.qcurve.map(p => [A.px(p[0]), A.py(p[1])]), 'p11-quotient-title', 'curve quotient-curve', 'quotient-curve', 'quotient');
    a += line(34, A.py(o.gramDet), 296, A.py(o.gramDet), 'p11-level-label', 'level-line', 'level', 'gram-det');
    // the level's label where the curve does not pass: right, left or middle, above or below the line (a frame that is
    // not a top frame has the curve above its level)
    const levelText = 'det(QᵀGQ) = ' + shown(o.gramDet), lw = levelText.length * 5.4, ly = A.py(o.gramDet);
    const pts = o.qcurve.map(p => [A.px(p[0]), A.py(p[1])]);
    const clear = (x1, y1) => !pts.some(([x, y]) => x > x1 - 3 && x < x1 + lw + 3 && y > y1 - 12 && y < y1 + 5) &&
                              !(Math.abs(o.ctop - o.gramDet) > 1e-9 * o.ctop && x1 < 40 + 90 && Math.abs(y1 - (A.py(o.ctop) - 6)) < 14);
    const spots = [[292 - lw, ly - 6], [292 - lw, ly + 13], [40, ly - 6], [40, ly + 13], [165 - lw / 2, ly - 6], [165 - lw / 2, ly + 13]]
      .filter(([, y]) => y > 34 && y < 192);
    const spot = spots.find(([x, y]) => clear(x, y));
    if (spot) a += txt('p11-level-label', spot[0], spot[1], levelText, 'tiny', 'start');
    else {
      // the curve crosses the level on both sides (a tilted frame): the label goes under the axis, with a sample of the line
      a += `<line x1="34" x2="50" y1="217" y2="217" class="level-line" aria-hidden="true"/>` + txt('p11-level-label', 54, 220.5, levelText, 'tiny', 'start');
    }
    if (Math.abs(o.ctop - o.gramDet) > 1e-9 * o.ctop) {
      a += line(34, A.py(o.ctop), 296, A.py(o.ctop), 'p11-top-label', 'top-line', 'top-line', 'top-product');
      a += txt('p11-top-label', 40, A.py(o.ctop) - 6, 'top of C: ' + shown(o.ctop), 'tiny', 'start');
    }
    a += dot(A.px(o.st.alpha), A.py(o.quotient), 4, 'p11-quotient-title', 'quotient-dot' + (o.quotient <= o.gramDet + 1e-9 * o.ctop ? '' : ' fails'), 'quotient-dot', 'quotient');
    svg += region('quotient-chart', a);
    // C's spectrum on the right
    let sp = txt('p11-cspec-title', 330, 18, 'C' + sub(o.r) + '(G)', 'tiny', 'middle');
    sp += line(330, 26, 330, 196, 'p11-cspec-title', 'axis-line');
    o.cspec.forEach((v, i) => { sp += line(322, A.py(Math.max(0, v)), 338, A.py(Math.max(0, v)), 'p11-cspec-title', 'eig-tick' + (i === 0 ? ' top' : ''), 'cspec-' + (i + 1), i === 0 ? 'top-product' : ''); });
    svg += region('compound-spectrum', sp);
    const notes = ['p: the top frame’s Plücker vector (C’s top eigenvector); e ⟂ p',
                   'S106: for a strict top frame Q, xᵀCx ≤ det(QᵀGQ)·xᵀx for every x',
                   'Lean bounds C' + sub(o.r) + '(MᵀM); the paper reads ρ = ∏σₐ² off C' + sub(o.r) + '(M)'];
    notes.forEach((t, i) => { svg += region('bound-note' + (i ? '-' + i : ''), txt(`p11-bnote-${i}`, 12, 234 + 15 * i, t, 'tiny')); });
    return svg;
  }

  // ---------------------------------------------------------------- update
  function drawUpdate(o) {
    let svg = '';
    const v0 = o.detB, slope = o.cofactor, at = x => v0 + slope * x;
    // a flat line at 0 (det B = 0 and the cofactor sum 0) is drawn mid-height with the one tick 0
    const lo = Math.min(at(-2), at(2), 0), hi = Math.max(at(-2), at(2), 0), flat = hi - lo < 1e-9;
    const pad = flat ? 1 : (hi - lo) * 0.08;
    const A = chart('line', [34, 22, 344, 116], 'det(B + c·vuᵀ) over c: a line, intercept det B, slope the cofactor sum', [-2, 2], [lo - pad, hi + pad], [-2, -1, 0, 1, 2], flat ? [lo] : [lo, hi]);
    let a = A.svg;
    if (lo < 0 && hi > 0) a += line(34, A.py(0), 344, A.py(0), 'p11-line-title', 'axis-line faint-axis');
    a += line(A.px(-2), A.py(at(-2)), A.px(2), A.py(at(2)), 'p11-line-title', 'curve update-line', 'update-line', 'updated');
    a += dot(A.px(0), A.py(v0), 3.5, 'p11-line-title', 'intercept-dot', 'intercept', 'det-B');
    a += dot(A.px(o.st.c), A.py(o.updated), 4.5, 'p11-line-title', 'point-dot', 'point', 'updated');
    a += txt('p11-slope', A.px(0.5), A.py(at(0.5)) + (slope >= 0 ? 12 : -10), 'slope ' + shown(slope), 'tiny', 'start', false, ' data-geometry="slope" data-link="cofactor"');
    svg += region('line-chart', a);
    // C(M) + c·T = C(M + c·ggᵀ), each entry a cell coloured by sign and size, the entry (I, J) boxed
    const sets = o.sets, C = sets.length, size = Math.min(100, Math.max(66, 10 * C)), cellW = size / C;
    const grids = [['C', o.grids.C, 'C(M)'], ['cT', o.grids.T.map(r => r.map(x => x * o.st.c)), '+ c·T'], ['L', o.grids.L, '= C(M + c·ggᵀ)']];
    grids.forEach(([name, values, title], g) => {
      const x0 = 12 + g * 118, y0 = 158, most = Math.max(1e-12, ...values.flat().map(Math.abs));
      let s = txt(`p11-${name}-title`, x0, y0 - 8, title, 'tiny');
      sets.forEach((ri, i) => sets.forEach((cj, j) => {
        const v = values[i][j], mine = ri === o.rowSet && cj === o.colSet;
        s += `<rect x="${c(x0 + j * cellW)}" y="${c(y0 + i * cellW)}" width="${c(cellW - 0.6)}" height="${c(cellW - 0.6)}" rx="1" ` +
             `aria-labelledby="p11-${name}-title" class="heat ${v > 0 ? 'pos' : v < 0 ? 'neg' : 'zero'}${mine ? ' picked' : ''}" ` +
             `style="fill-opacity:${(0.15 + 0.85 * Math.abs(v) / most).toFixed(2)}" data-geometry="${name}-${ri}-${cj}" data-link="T-${ri}-${cj}"/>`;
      }));
      svg += region(name + '-grid', s);
    });
    svg += txt('p11-grid-note', 12, 158 + size + 16, `Each entry is affine in c (S117); size k + 1 = ${o.st.k + 1}, ${C} subsets`, 'tiny');
    return svg;
  }

  // ---------------------------------------------------------------- ends
  function drawEnds(o) {
    let svg = '';
    const r = o.r;
    if (o.usePhi) {
      const A = chart('off', [30, 22, 172, 106], 'FᵀF’s entry (0, last) over φ', [0, 90], [0, 1], [0, 45, 90], [0, 1], '°');
      let a = A.svg + path(o.curve.map(p => [A.px(p[0]), A.py(p[1])]), 'p11-off-title', 'curve off-curve', 'off-curve', 'orthonormal');
      const now = o.FtF[0][r];
      a += line(A.px(o.st.phi), 22, A.px(o.st.phi), 106, 'p11-off-title', 'guide phi-mark');
      a += dot(A.px(o.st.phi), A.py(now), 3.2, 'p11-off-title', 'res-dot', 'off-dot', 'orthonormal');
      svg += region('off-chart', a);
      svg += txt('p11-off-note', 30, 132, 'sin φ: Q’s last column tilted toward g', 'tiny');
    } else {
      svg += valueBars('values', 'Q = e₀, …, e₂ₘ₋₁: FᵀF’s row 0, g/‖g‖ · qⱼ (0 when Q ⟂ g)',
                       range(r).map(j => [`g/‖g‖ · q${sub(j)}`, o.FtF[0][j + 1], 'res', `off-bar-${j}`, `FtF-0-${j + 1}`]), 30);
    }
    const heads = ['g/‖g‖', ...range(r).map(j => 'q' + sub(j))];
    const three = o.n === 3;
    const f = frameMatrix(o, 148, 12, three ? 170 : 336, heads, 'Line frame F = [g/‖g‖, Q]');
    svg += f.svg;
    if (three) {
      svg += perspective(o, 268, 214, 48, {
        plane: [o.cols[0], o.cols[1]], ghost: moved(o) ? [o.topCols[0], o.topCols[1]] : null, normal: null,
        arrows: [{v: o.gh, name: 'line-vector', cls: 'g-vec', text: 'g/‖g‖', link: 'line-column'},
                 {v: o.cols[0], name: 'column-1', cls: 'frame-vec', text: 'q₀'},
                 {v: o.cols[1], name: 'column-2', cls: 'frame-vec', text: 'q₁'}],
        caption: 'span Q and g/‖g‖' + (moved(o) ? '; dashed: the top plane' : ' in ℝ³')});
    }
    return svg;
  }

  function drawS104plot(o) {
    return {plane: drawPlane, bound: drawBound, update: drawUpdate, ends: drawEnds}[o.part](o);
  }
  plotDrawings[ID] = drawS104plot;
})(globalThis);
