/* Sittings 5 to 8: the continuous panels. Each plot's sliders, its opening state, the floating-point numbers it draws
   and the drawing. Every mark names a visible label (aria-labelledby); every part a narration may light carries
   data-geometry, data-geometry-group or data-region, with names that do not repeat the exact panel's. */
(function (root) {
  'use strict';
  const {plots, jacobi, topPlane, det, weightedSign} = root.BoundaryGeometry || require('./geometry.js');
  const core = root.BoundaryCore || require('./core.js');
  const N = root.BoundaryNumbers || require('./numbers.js');
  const shownVar = (id, key, st) => N.show(core.variables(core.scenes[id]).find(v => v.key === key), st[key], st);
  const {plotDrawings, value, fixed} = root.BoundaryPlots || require('./plots.js');
  const {txt, number, cell} = root.BoundaryVisual || require('./visual.js');
  const S = root.BoundarySittings58 || require('./sittings58.js');
  const range = n => Array.from({length: n}, (_, i) => i);
  const sub = n => String(n).split('').map(d => '₀₁₂₃₄₅₆₇₈₉'[d]).join('');
  const c = x => String(Math.round(x * 100) / 100);
  const mark = (tag, attrs, label, cls, name) =>
    `<${tag} ${attrs} aria-labelledby="${label}" class="${cls}"${name ? ` data-geometry="${name}"` : ''}/>`;
  const line = (x1, y1, x2, y2, label, cls, name) =>
    mark('line', `x1="${c(x1)}" y1="${c(y1)}" x2="${c(x2)}" y2="${c(y2)}"`, label, cls, name);
  const dot = (x, y, r, label, cls, name) => mark('circle', `cx="${c(x)}" cy="${c(y)}" r="${r}"`, label, cls, name);
  const poly = pts => pts.map(([x, y]) => c(x) + ',' + c(y)).join(' ');
  const region = (name, body) => `<g data-geometry-group="${name}" data-region="${name}">${body}</g>`;
  const bar = (x, w, zero, v, top, height, label, cls, name, extra = '') => {
    const h = Math.max(1.5, height * Math.abs(v) / top);
    return mark('rect', `x="${c(x)}" y="${c(v >= 0 ? zero - h : zero)}" width="${c(w)}" height="${c(h)}" rx="1.5"${extra}`, label,
                (v >= 0 ? 'pbar' : 'nbar') + (cls ? ' ' + cls : ''), name);
  };
  function arrow(x0, y0, x1, y1, label, cls, name) {
    const len = Math.hypot(x1 - x0, y1 - y0);
    if (len < 1) return dot(x1, y1, 2, label, cls + ' head', name);
    const ux = (x1 - x0) / len, uy = (y1 - y0) / len, h = Math.min(7, len * 0.45);
    const head = [[x1, y1], [x1 - h * ux - 3.2 * uy, y1 - h * uy + 3.2 * ux], [x1 - h * ux + 3.2 * uy, y1 - h * uy - 3.2 * ux]];
    return `<g data-geometry="${name}" class="${cls}">` +
      mark('line', `x1="${c(x0)}" y1="${c(y0)}" x2="${c(x1 - h * ux * 0.8)}" y2="${c(y1 - h * uy * 0.8)}"`, label, 'shaft') +
      mark('polygon', `points="${poly(head)}"`, label, 'head') + '</g>';
  }
  // A small matrix in a plot: labels 0, 1, … on both sides, cells DX × DY units, each cell named by name(i, j).
  function smallMatrix(prefix, x0, y0, M, {name, text, shade = () => '', link = () => '', DX = 34, DY = 14}) {
    let svg = '';
    M[0].forEach((_, j) => { svg += txt(`${prefix}-col-${j}`, x0 + 14 + (j + 0.5) * DX, y0, String(j), 'tiny', 'middle'); });
    M.forEach((row, i) => {
      const cy = y0 + 13 + i * DY;
      svg += txt(`${prefix}-row-${i}`, x0 + 6, cy, String(i), 'tiny', 'middle');
      row.forEach((v, j) => {
        const cx = x0 + 14 + (j + 0.5) * DX, lab = `${prefix}-${i}-${j}`, linked = link(i, j);
        svg += mark('rect', `x="${c(cx - DX / 2 + 1)}" y="${c(cy - DY / 2)}" width="${DX - 2}" height="${DY - 1}" rx="2"`, lab,
                    'cell' + (shade(i, j) ? ' ' + shade(i, j) : ''), name(i, j)).replace('/>', linked ? ` data-link="${linked}"/>` : '/>');
        svg += cell(lab, cx, cy, text(v, i, j), DX - 4, 'small', false);
      });
    });
    return svg;
  }
  const deg = x => x * Math.PI / 180;
  // A computed value below 10⁻¹² of its scale is rounding noise where the exact value is 0; it is shown as 0.
  const shown = (x, scale = 1) => value(Math.abs(x) < 1e-12 * scale ? 0 : x);
  // Label placement: a label's box is estimated (11-px text, 6.6 px a character, 16 tall); it takes the first candidate
  // spot whose box stays in the frame and clears every segment, dot (circle) and box given.
  const segHits = ([x1, y1, x2, y2], b) => {
    let t0 = 0, t1 = 1;
    const dx = x2 - x1, dy = y2 - y1;
    for (const [p, q] of [[-dx, x1 - b.x0], [dx, b.x1 - x1], [-dy, y1 - b.y0], [dy, b.y1 - y1]]) {
      if (p === 0) { if (q < 0) return false; continue; }
      const r = q / p;
      if (p < 0) { if (r > t1) return false; if (r > t0) t0 = r; } else { if (r < t0) return false; if (r < t1) t1 = r; }
    }
    return true;
  };
  const dotHits = ([cx, cy, r], b) => Math.hypot(Math.max(b.x0, Math.min(cx, b.x1)) - cx, Math.max(b.y0, Math.min(cy, b.y1)) - cy) < r;
  const boxHits = (a, b) => a.x0 < b.x1 && b.x0 < a.x1 && a.y0 < b.y1 && b.y0 < a.y1;
  function place(text, candidates, {segs = [], dots = [], boxes = [], frame}) {
    // 16 tall: a subscript digit can come from a fallback face with taller line metrics than the text around it
    const w = 6.6 * [...text].length + 4, h = 16;
    const boxAt = ([x, y]) => ({x0: x - w / 2, x1: x + w / 2, y0: y - h / 2, y1: y + h / 2});
    // no clear spot: the in-frame spot with the fewest hits
    let best = null;
    for (const c of candidates) {
      const b = boxAt(c);
      if (b.x0 < frame.x0 || b.x1 > frame.x1 || b.y0 < frame.y0 || b.y1 > frame.y1) continue;
      const hits = segs.filter(s => segHits(s, b)).length + dots.filter(d => dotHits(d, b)).length + boxes.filter(o => boxHits(o, b)).length;
      if (hits === 0) return {x: c[0], y: c[1], box: b};
      if (!best || hits < best.hits) best = {x: c[0], y: c[1], box: b, hits, forced: true};
    }
    return best || {x: candidates[0][0], y: candidates[0][1], box: boxAt(candidates[0]), forced: true};
  }
  // spots around a point: up first, then turning both ways, at each distance in turn
  const around = (x, y, dists) => dists.flatMap(d => [0, 1, -1, 2, -2, 3, -3, 4, -4, 5, -5, 6, -6, 7, -7, 8].map(k => {
    const a = Math.PI / 2 + k * Math.PI / 8;
    return [x + d * Math.cos(a), y - d * Math.sin(a)];
  }));

  // ---- float versions of the Lean definitions ----
  function pf(A) {
    const n = A.length;
    if (n === 0) return 1;
    let total = 0;
    for (let j = 0; j < n - 1; j++) {
      const rest = range(n - 2).map(i => S.pfDelete(j, i));
      total += (j % 2 ? -1 : 1) * A[0][j + 1] * pf(rest.map(r => rest.map(col => A[r][col])));
    }
    return total;
  }
  const matmul = (A, B) => A.map(row => B[0].map((_, j) => row.reduce((acc, v, k) => acc + v * B[k][j], 0)));
  const transpose = A => A[0].map((_, j) => A.map(row => row[j]));
  const quadratic = (H, x) => H.reduce((acc, row, i) => acc + row.reduce((a, h, j) => a + h * x[i] * x[j], 0), 0);
  const pairs = n => range(n).flatMap(i => range(n).filter(j => j > i).map(j => [i, j]));
  // the top eigenpair of a symmetric matrix, with the eigenvector's entries summing to a nonnegative number
  function top(H) {
    const {values, vectors} = jacobi(H), order = range(H.length).sort((a, b) => values[b] - values[a]);
    let v = vectors.map(row => row[order[0]]);
    if (v.reduce((a, b) => a + b, 0) < 0) v = v.map(x => -x);
    return {L: values[order[0]], next: values[order[1]], least: values[order[order.length - 1]], v};
  }
  const weight = (i, lo = 0.2, hi = 3) => core.weight(i, lo, hi);

  // ---------------- Sitting 5 ----------------
  // The plot's own H = [[1, a01, a02], [a01, 1, a12], [a02, a12, 1]]. A nonnegative unit vector x is drawn at
  // (x₀², x₁², x₂²) in the triangle, shaded by xᵀHx. The exact panel's x, scaled to unit length, and |x| share that point.
  const TRI = [[97, 64], [25, 189], [169, 189]], FIELD = 14;
  const chart = p => [0, 1].map(k => p.reduce((acc, w, i) => acc + w * TRI[i][k], 0));
  const quotientAt = (H, p) => quadratic(H, p.map(Math.sqrt));
  plots['s05-S042'] = {
    viewBox: [360, 272],
    label: 'The Rayleigh quotient over nonnegative unit vectors on a triangle, a vector beside its absolute value, and a Perron vector of a compound',
    sliders: range(4).map(i => weight(i)),
    weightsNote: 's₀ to s₃: weights of the compound view’s own SÂS (n = 4)',
    calculate(st) {
      const H = [[1, st.h01, st.h02], [st.h01, 1, st.h12], [st.h02, st.h12, 1]];
      const t = top(H), gap = (t.L - t.next) / Math.max(1, Math.abs(t.L)), simple = gap > 1e-9;
      // the shaded field: the quotient at the centre of each small triangle of the subdivided chart
      const field = [];
      for (let i = 0; i < FIELD; i++) for (let j = 0; i + j < FIELD; j++) {
        const cell = pts => pts.map(([u, w]) => [u / FIELD, w / FIELD, 1 - (u + w) / FIELD]);
        const tris = [cell([[i, j], [i + 1, j], [i, j + 1]])];
        if (i + j + 1 < FIELD) tris.push(cell([[i + 1, j], [i + 1, j + 1], [i, j + 1]]));
        for (const tri of tris) {
          const centre = [0, 1, 2].map(k => tri.reduce((acc, q) => acc + q[k], 0) / 3);
          field.push({corners: tri, quotient: quotientAt(H, centre)});
        }
      }
      // the exact panel's x, scaled to unit length (no point when x = 0)
      const raw = [st.x0, st.x1, st.x2], len = Math.hypot(...raw);
      const x = len > 0 ? raw.map(v => v / len) : null, ax = x && x.map(Math.abs);
      // the compound view, a separate matrix: SÂS for n = 4 with its own weights, its second compound C₂ on the pairs
      // 01, 02, 03, 12, 13, 23, that compound's top eigenpair, and the top plane of SÂS
      const s = range(4).map(i => st['s' + i]), M = weightedSign(s), P = pairs(4);
      const C = P.map(I => P.map(J => M[I[0]][J[0]] * M[I[1]][J[1]] - M[I[0]][J[1]] * M[I[1]][J[0]]));
      const ct = top(C), plane = topPlane(M);
      let plucker = P.map(([i, j]) => plane.u[i] * plane.v[j] - plane.u[j] * plane.v[i]);
      if (plucker.reduce((a, b) => a + b, 0) < 0) plucker = plucker.map(v => -v);
      return {H, L: t.L, least: t.least, gap, simple, v: t.v, field,
              x, ax, quotient: x ? quadratic(H, x) : null, quotientAbs: x ? quadratic(H, ax) : null,
              weights: s, own: M, compoundTop: ct.L, compoundGap: (ct.L - ct.next) / Math.max(1, Math.abs(ct.L)), perron: ct.v,
              sigmaSquare: plane.sigma ** 2, separated: plane.separated, plucker, pairs: P};
    }
  };
  function drawS042plot(o) {
    let tri = txt('p5-heading', 12, 14, 'xᵀHx over x ≥ 0, ‖x‖ = 1', 'heading');
    const inside = o.v.every(x => Math.abs(x) > 1e-12);
    tri += txt('p5-value', 12, 32, o.simple ? `L = ${fixed(o.L)} · v ${inside ? 'inside' : 'on the boundary'}`
                                            : `L = ${fixed(o.L)} · L is not simple`, 'value');
    const lo = Math.min(...o.field.map(f => f.quotient)), span = o.L - lo;
    let shade = '';
    for (const f of o.field) {
      const band = span > 1e-9 ? Math.min(5, Math.floor(6 * (f.quotient - lo) / span)) : 5;
      shade += mark('polygon', `points="${poly(f.corners.map(chart))}"`, 'p5-heading', 'band band-' + band);
    }
    tri += region('field', shade);
    tri += mark('polygon', `points="${poly(TRI)}"`, 'p5-heading', 'tri', 'chart');
    const corners = [[97, 48], [11, 189], [183, 189]];
    ['e₀', 'e₁', 'e₂'].forEach((e, i) => { tri += txt('p5-corner-' + i, corners[i][0], corners[i][1], e, 'axis', 'middle'); });
    // labels go to the first nearby spot clear of the triangle's sides, the marks and the corner labels
    const segs = TRI.map((p, i) => [...p, ...TRI[(i + 1) % 3]]), frame = {x0: 2, x1: 190, y0: 40, y1: 199};
    const boxes = corners.map(([x, y]) => ({x0: x - 9, x1: x + 9, y0: y - 8, y1: y + 8}));
    const dots = [];
    const marks = [];
    if (o.x) {
      const at = chart(o.ax.map(v => v * v));
      dots.push([...at, 8]);
      marks.push(() => dot(...at, 6.5, 'p5-test-label', 'ring', 'test-vector'));
    }
    const vAt = o.simple ? chart(o.v.map(v => v * v)) : null;
    if (vAt) { dots.push([...vAt, 6]); marks.push(() => dot(...vAt, 4.5, 'p5-perron-label', 'point', 'perron-vector')); }
    for (const m of marks) tri += m();
    // the wider label first, so the short one fits around it
    if (o.x) {
      const at = chart(o.ax.map(v => v * v));
      const spot = place('x, |x|', around(...at, [22, 30, 40, 52, 64, 76]), {segs, dots, boxes, frame});
      boxes.push(spot.box);
      tri += txt('p5-test-label', spot.x, spot.y, 'x, |x|', 'axis', 'middle');
    }
    if (vAt) {
      const spot = place('v', around(...vAt, [12, 18, 26, 34]), {segs, dots, boxes, frame});
      tri += txt('p5-perron-label', spot.x, spot.y, 'v', 'axis', 'middle');
    }
    // the quotients of x and |x| on a line from the least eigenvalue to L
    let fold = txt('p5-fold-heading', 196, 14, 'x and |x|, S038', 'heading');
    if (!o.x) {
      fold += txt('p5-fold-value', 196, 32, 'x = 0 in the exact panel', 'value');
    } else {
      fold += txt('p5-fold-value', 196, 32, `x/‖x‖ = (${o.x.map(v => fixed(v)).join(', ')})`, 'value');
      const X0 = 206, X1 = 344, Y = 64, w = o.L - o.least;
      const px = v => w > 1e-9 ? X0 + (X1 - X0) * (v - o.least) / w : (X0 + X1) / 2;
      fold += line(X0, Y, X1, Y, 'p5-fold-heading', 'axis-line');
      fold += line(px(o.L), Y - 6, px(o.L), Y + 6, 'p5-top-label', 'bound', 'top-value');
      fold += txt('p5-top-label', Math.min(px(o.L), 340), Y + 14, 'L', 'axis', 'middle');
      fold += number('p5-least', X0 + 8, Y + 14, shown(o.least, Math.abs(o.L)), 'middle');
      const xa = px(o.quotient), xb = px(o.quotientAbs), close = Math.abs(xa - xb) < 24;
      // two marks closer than a label's width share one label
      fold += dot(xa, Y, 4.5, 'p5-q-label', 'ring', 'quotient-x') + dot(xb, Y, 3, close ? 'p5-q-label' : 'p5-qa-label', 'point', 'quotient-abs');
      fold += close ? txt('p5-q-label', Math.min(326, Math.max(222, (xa + xb) / 2)), Y - 14, 'x, |x|', 'axis', 'middle')
                    : txt('p5-q-label', Math.max(212, xa), Y - 14, 'x', 'axis', 'middle') + txt('p5-qa-label', Math.min(336, xb), Y - 14, '|x|', 'axis', 'middle');
      fold += txt('p5-quotients', 196, 94, `xᵀHx = ${shown(o.quotient, o.L)} ≤ |x|ᵀH|x| = ${shown(o.quotientAbs, o.L)}`, 'axis');
    }
    // the compound view: a separate matrix, SÂS for n = 4 with its own weights, shown beside its picture
    let comp = txt('p5-compound-heading', 196, 112, 'Top of C₂(SÂS), n = 4', 'heading');
    comp += txt('p5-compound-value', 196, 128, `L = ${fixed(o.compoundTop)} · σ² = ${fixed(o.sigmaSquare)}`, 'value');
    const most = Math.max(...o.perron.map(Math.abs), 1e-12), bw = 144 / 6;
    comp += line(204, 168, 352, 168, 'p5-compound-value', 'axis-line');
    o.perron.forEach((v, k) => {
      const [i, j] = o.pairs[k], lab = 'p5-bar-' + k;
      comp += bar(206 + k * bw + 1, bw - 2, 168, v, most, 30, lab, '', `perron-${i}${j}`);
      comp += txt(lab, 206 + (k + 0.5) * bw, 177, `${i}${j}`, 'tiny', 'middle');
    });
    let own = txt('p5-own-heading', 196, 191, 'Its own matrix SÂS (not H)', 'axis');
    own += smallMatrix('p5-own', 196, 207, o.own, {name: (i, j) => `own-${i}-${j}`,
      text: (v, i, j) => i === j ? '0' : fixed(v), shade: (i, j) => i === j ? '' : i < j ? 'related' : 'alternate',
      link: (i, j) => i === j ? '' : `perron-${Math.min(i, j)}${Math.max(i, j)}`});
    comp += own;
    return region('chart-field', tri) + region('fold', fold) + region('compound', comp);
  }

  // ---------------- Sitting 6 ----------------
  // The term's entry A₀,ⱼ₊₁ is one of the exact panel's entries; the curves show Pf and det as that entry runs over −6
  // to 6 with the others fixed, and the point is the matrix in view. Pf is affine in the entry and det = Pf².
  // B(τ, h) = [[1, h, 0, 0], [0, 1, 0, 0], [0, 0, τ, 0], [0, 0, h, 1]], a separate matrix, has det B = τ for every h.
  const upper4 = [[0, 1], [0, 2], [0, 3], [1, 2], [1, 3], [2, 3]];
  plots['s06-S063'] = {
    viewBox: [360, 282],
    label: 'The Pfaffian and the determinant along one entry, and the Pfaffian of BABᵀ against det B',
    sliders: [
      {key: 'tau', label: 'τ · det B', name: 'τ', min: -2, max: 2, step: 0.5, fine: 0.01},
      {key: 'h', label: 'h · shear in B', name: 'h', min: -2, max: 2, step: 0.5, fine: 0.01}
    ],
    calculate(st) {
      const j = st.term, partner = j + 1, key = `a0${partner}`;
      const of = t => {
        const A = range(4).map(() => Array(4).fill(0));
        for (const [a, b] of upper4) {
          const v = a === 0 && b === partner ? t : st[`a${a}${b}`];
          A[a][b] = v; A[b][a] = -v;
        }
        return A;
      };
      const curve = range(121).map(k => { const t = -6 + k / 10, A = of(t); return [t, pf(A), det(A)]; });
      const A = of(st[key]), pfA = pf(A), slope = pf(of(1)) - pf(of(0)), rest = pf(of(0));
      const root = slope !== 0 ? -rest / slope : null;
      const B = [[1, st.h, 0, 0], [0, 1, 0, 0], [0, 0, st.tau, 0], [0, 0, st.h, 1]];
      const C = matmul(matmul(B, A), transpose(B));
      // the scale of Pf A: the sum of its three terms' magnitudes
      const scale = Math.abs(A[0][1] * A[2][3]) + Math.abs(A[0][2] * A[1][3]) + Math.abs(A[0][3] * A[1][2]);
      return {t: st[key], key, j, partner, pf: pfA, det: det(A), curve, slope, rest, root, tau: st.tau, h: st.h,
              detB: det(B), pfC: pf(C), C, B, product: det(B) * pfA, scale};
    }
  };
  function drawS063plot(o, st) {
    let left = txt('p6-heading', 12, 14, `Pf and det along A${sub(0)}${sub(o.partner)}`, 'heading');
    left += txt('p6-value', 12, 32, `A${sub(0)}${sub(o.partner)} = ${shownVar('s06-S063', o.key, st)} · Pf = ${shown(o.pf, o.scale)}`, 'value');
    const X0 = 40, X1 = 184, px = t => X0 + (X1 - X0) * (t + 6) / 12;
    const pfMax = Math.max(1, ...o.curve.map(r => Math.abs(r[1])));
    const detMax = Math.max(1, ...o.curve.map(r => r[2]));
    const pyPf = v => 84 - 22 * v / pfMax, pyDet = v => 172 - 52 * v / detMax;
    left += txt('p6-pf-label', 12, 84, 'Pf', 'axis') + txt('p6-det-label', 12, 150, 'det', 'axis');
    left += line(X0, 84, X1, 84, 'p6-pf-label', 'axis-line') + line(X0, 172, X1, 172, 'p6-det-label', 'axis-line');
    left += mark('polyline', `points="${poly(o.curve.map(([t, v]) => [px(t), pyPf(v)]))}"`, 'p6-pf-label', 'curve', 'pf-line');
    left += mark('polyline', `points="${poly(o.curve.map(([t, , d]) => [px(t), pyDet(d)]))}"`, 'p6-det-label', 'curve', 'det-parabola');
    [-6, 0, 6].forEach((t, k) => { left += number('p6-xt-' + k, px(t), 188, String(t)); });
    if (o.root !== null && o.root >= -6 && o.root <= 6) {
      left += line(px(o.root), 58, px(o.root), 176, 'p6-root-label', 'bound', 'common-zero');
      left += txt('p6-root-label', 12, 48, `dashed: both zero at A${sub(0)}${sub(o.partner)} = ${fixed(o.root)}`, 'tiny');
    }
    // the current t: a thin solid line, so that the only dashed line is the common zero
    left += line(px(o.t), 58, px(o.t), 176, 'p6-value', 'tline');
    left += dot(px(o.t), pyPf(o.pf), 4, 'p6-value', 'point', 'pf-point') + dot(px(o.t), pyDet(o.det), 4, 'p6-value', 'point', 'det-point');
    // Pf(BABᵀ) against det B: every point lies on the line of slope Pf A
    let right = txt('p6-congr-heading', 196, 14, 'Pf(BABᵀ) against det B', 'heading');
    right += txt('p6-congr-value', 196, 32, `slope Pf A = ${shown(o.pf, o.scale)}`, 'value');
    const Q0 = 214, Q1 = 350, qx = v => (Q0 + Q1) / 2 + (Q1 - Q0) / 2 * v / 2;
    const yMax = 2 * Math.max(1, Math.abs(o.pf)), qy = v => 94 - 46 * v / yMax;
    right += line(Q0, 94, Q1, 94, 'p6-congr-heading', 'axis-line') + line(qx(0), 46, qx(0), 142, 'p6-congr-heading', 'axis-line');
    right += line(qx(-2), qy(-2 * o.pf), qx(2), qy(2 * o.pf), 'p6-congr-value', 'curve', 'slope-line');
    [-2, 0, 2].forEach((t, k) => { right += number('p6-qt-' + k, qx(t), 154, String(t)); });
    right += dot(qx(o.detB), qy(o.pfC), 4.5, 'p6-congr-point', 'point', 'congruence-point');
    right += txt('p6-congr-point', 196, 172, `det B = ${shown(o.detB, 4)} · Pf(BABᵀ) = ${shown(o.pfC, 8 * o.scale)}`, 'axis');
    right += txt('p6-congr-shear', 196, 188, 'h changes BABᵀ, not the point', 'tiny');
    // B's own matrix, beside its picture
    let own = txt('p6-B-heading', 196, 202, 'B(τ, h), a separate matrix', 'axis');
    const bname = (i, j) => (i === 0 && j === 1) || (i === 3 && j === 2) ? 'B-shear' : i === 2 && j === 2 ? 'B-tau' : `B-${i}-${j}`;
    own += smallMatrix('p6-B', 196, 217, o.B, {name: bname, text: v => Number.isInteger(v) ? String(v) : fixed(v),
      shade: (i, j) => ['B-shear', 'B-tau'].includes(bname(i, j)) ? 'chosen' : '',
      // τ = det B is the point's abscissa; h moves no point
      link: (i, j) => bname(i, j) === 'B-tau' ? 'congruence-point' : ''});
    return region('pf-det', left) + region('congruence', right + own);
  }

  // ---------------- Sitting 7 ----------------
  plots['s07-S072'] = {
    viewBox: [360, 200],
    label: 'The matching terms of DAD beside those of A, and Pf(DAD) against the product of the weights',
    sliders: range(6).map(i => weight(i, -2, 2)),
    used: (key, st) => Number(key.slice(1)) < st.size,
    calculate(st) {
      const n = st.size, entry = S.entryOf(n, st.c);
      const A = range(n).map(i => range(n).map(j => i === j ? 0 : i < j ? entry(i, j) : -entry(j, i)));
      const s = range(n).map(i => st['s' + i]);
      const D = A.map((row, i) => row.map((v, j) => s[i] * v * s[j]));
      const list = S.matchings(n / 2).map(M => {
        const sign = M.parity % 2 ? -1 : 1;
        return {pairs: M.pairs, a: sign * M.pairs.reduce((acc, [x, y]) => acc * A[x][y], 1),
                d: sign * M.pairs.reduce((acc, [x, y]) => acc * D[x][y], 1)};
      });
      const product = s.reduce((a, b) => a * b, 1);
      return {n, weights: s, list, product, pfA: pf(A), pfD: pf(D), matching: st.matching, D,
              scale: list.reduce((acc, m) => acc + Math.abs(m.d), 0)};
    }
  };
  function drawS072plot(o) {
    let left = txt('p7-heading', 12, 14, 'Terms of DAD, D = diag(s)', 'heading');
    left += txt('p7-value', 12, 32, `∏ sᵢ = ${shown(o.product, 1)}`, 'value');
    const most = Math.max(1e-12, ...o.list.flatMap(m => [Math.abs(m.a), Math.abs(m.d)]));
    const w = 168 / o.list.length, Z = 108;
    left += line(14, Z, 184, Z, 'p7-heading', 'axis-line');
    o.list.forEach((m, k) => {
      const lab = o.list.length <= 3 ? 'p7-bar-' + k : 'p7-heading';
      left += bar(16 + k * w + 1, w - 2, Z, m.a, most, 50, 'p7-ghost-label', 'ghost');
      left += bar(16 + k * w + w * 0.2, w * 0.6, Z, m.d, most, 50, lab, k === o.matching ? 'current' : '', 'scaled-' + k);
      if (o.list.length <= 3) left += txt(lab, 16 + (k + 0.5) * w, 172, m.pairs.map(([x, y]) => `${x}${y}`).join('·'), 'tiny', 'middle');
    });
    left += txt('p7-ghost-label', 12, 188, 'dashed: the terms of A', 'tiny');
    let right = txt('p7-line-heading', 196, 14, 'Pf(DAD) against ∏ sᵢ', 'heading');
    right += txt('p7-line-value', 196, 32, `Pf A = ${value(o.pfA)}`, 'value');
    const X = Math.max(1, Math.ceil(Math.abs(o.product) * 1.2)), Y = X * Math.max(1, Math.abs(o.pfA));
    const Q0 = 214, Q1 = 350, qx = v => (Q0 + Q1) / 2 + (Q1 - Q0) / 2 * v / X, qy = v => 96 - 46 * v / Y;
    right += line(Q0, 96, Q1, 96, 'p7-line-heading', 'axis-line') + line(qx(0), 48, qx(0), 144, 'p7-line-heading', 'axis-line');
    right += line(qx(-X), qy(-X * o.pfA), qx(X), qy(X * o.pfA), 'p7-line-value', 'curve', 'pf-slope');
    [-X, 0, X].forEach((t, k) => { right += number('p7-qt-' + k, qx(t), 156, String(t)); });
    right += dot(qx(o.product), qy(o.pfD), 4.5, 'p7-pfd', 'point', 'pf-point');
    right += txt('p7-pfd', 196, 174, `Pf(DAD) = ${shown(o.pfD, o.scale)}`, 'axis');
    right += txt('p7-product', 196, 190, `∏ sᵢ · Pf A = ${shown(o.product * o.pfA, o.scale)}`, 'axis');
    return region('scaled-terms', left) + region('pf-line', right);
  }

  // ---------------- Sitting 8 ----------------
  // Columns cⱼ = sⱼ xⱼ of XS, xⱼ the columns of the matrix X in view. The path 0, c₀, c₀ + c₁, … and back to 0 encloses
  // signed area A with 2A = Σ_{i<j} det(cᵢ, cⱼ) = Σ_I (∏ s_I) Δ_I(X), the numerator of S017.
  plots['s08-S017'] = {
    viewBox: [360, 200],
    label: 'The path of partial sums of the weighted columns and its signed area, beside the terms of the numerator',
    sliders: range(4).map(i => weight(i, -2, 3)),
    used: (key, st) => Number(key.slice(1)) < st.n,
    calculate(st) {
      const n = st.n, s = range(n).map(i => st['s' + i]);
      const X = [0, 1].map(r => range(n).map(c => st['x' + r + c]));
      const cols = range(n).map(i => [s[i] * X[0][i], s[i] * X[1][i]]);
      const path = [[0, 0]];
      cols.forEach(([x, y]) => { const [a, b] = path[path.length - 1]; path.push([a + x, b + y]); });
      const P = pairs(n);
      // the scale of the terms: |det(cᵢ, cⱼ)| ≤ |cᵢ| |cⱼ|
      const norms = cols.map(([x, y]) => Math.hypot(x, y));
      const scale = P.reduce((acc, [i, j]) => acc + norms[i] * norms[j], 0);
      const clean = x => Math.abs(x) <= 1e-12 * scale ? 0 : x;
      const area2 = clean(path.reduce((acc, [x, y], k) => { const [u, v] = path[(k + 1) % path.length]; return acc + x * v - u * y; }, 0));
      const terms = P.map(([i, j]) => clean(cols[i][0] * cols[j][1] - cols[j][0] * cols[i][1]));
      const total = clean(terms.reduce((a, b) => a + b, 0));
      const F = matmul(matmul(X, weightedSign(s)), transpose(X));
      return {n, weights: s, X, cols, path, area2, pairs: P, terms, total, numerator: total * total, form: F, det: det(F), scale};
    }
  };
  function drawS017plot(o) {
    let left = txt('p8-heading', 12, 14, 'Path 0, c₀, c₀ + c₁, …', 'heading');
    left += txt('p8-value', 12, 32, `2 · signed area = ${shown(o.area2, o.scale)}`, 'value');
    const pts = [...o.path, ...o.pairs.map(([i, j]) => [o.cols[i][0] + o.cols[j][0], o.cols[i][1] + o.cols[j][1]]), ...o.cols];
    const xs = pts.map(p => p[0]), ys = pts.map(p => p[1]);
    const box = {x0: 22, x1: 182, y0: 190, y1: 66};
    const k = Math.min((box.x1 - box.x0) / Math.max(1e-9, Math.max(...xs) - Math.min(...xs)),
                       (box.y0 - box.y1) / Math.max(1e-9, Math.max(...ys) - Math.min(...ys)));
    const mx = (Math.max(...xs) + Math.min(...xs)) / 2, my = (Math.max(...ys) + Math.min(...ys)) / 2;
    const at = ([x, y]) => [(box.x0 + box.x1) / 2 + k * (x - mx), (box.y0 + box.y1) / 2 - k * (y - my)];
    const path = o.path.map(at);
    left += mark('polygon', `points="${poly(path)}"`, 'p8-value', o.area2 >= 0 ? 'polygon' : 'polygon negative', 'area');
    // each term's parallelogram, spanned by cᵢ and cⱼ at 0, drawn when a narration lights its term
    o.pairs.forEach(([i, j]) => {
      const q = [[0, 0], o.cols[i], [o.cols[i][0] + o.cols[j][0], o.cols[i][1] + o.cols[j][1]], o.cols[j]].map(at);
      left += mark('path', `d="M${q.map(([x, y]) => c(x) + ' ' + c(y)).join(' L')} Z"`, `p8-bar-${i}${j}`, 'para ondemand', `minor-${i}${j}`);
    });
    left += line(...path[path.length - 1], ...path[0], 'p8-close-label', 'guide', 'closing-edge');
    o.cols.forEach((_, j) => { left += arrow(...path[j], ...path[j + 1], 'p8-col-' + j, 'vec', 'column-' + j); });
    left += dot(...path[0], 3, 'p8-origin', 'point', 'origin');
    left += txt('p8-close-label', 12, 48, 'dashed: back to 0', 'tiny');
    // labels: each column's beside the middle of its edge, the origin's beside 0, all clear of the path and of each other
    const segs = path.map((p, i) => [...p, ...path[(i + 1) % path.length]]), frame = {x0: 2, x1: 190, y0: 56, y1: 199};
    const boxes = [{x0: 10, x1: 110, y0: 41, y1: 55}], dots = path.map(([x, y]) => [x, y, 5]);
    const origin = place('0', around(...path[0], [10, 14, 20, 26, 32]), {segs, dots, boxes, frame});
    boxes.push(origin.box);
    left += txt('p8-origin', origin.x, origin.y, '0', 'number', 'middle', true);
    o.cols.forEach((_, j) => {
      const [x0, y0] = path[j], [x1, y1] = path[j + 1], mid = [(x0 + x1) / 2, (y0 + y1) / 2];
      const spot = place('c' + sub(j), around(...mid, [10, 14, 20, 28, 36, 46]), {segs, dots, boxes, frame});
      boxes.push(spot.box);
      left += txt('p8-col-' + j, spot.x, spot.y, 'c' + sub(j), 'axis', 'middle');
    });
    let right = txt('p8-terms-heading', 196, 14, 'Terms det(cᵢ, cⱼ)', 'heading');
    right += txt('p8-terms-value', 196, 32, `sum = ${shown(o.total, o.scale)}`, 'value');
    const most = Math.max(1e-12, ...o.terms.map(Math.abs)), bw = 144 / o.terms.length, Z = 94;
    right += line(204, Z, 352, Z, 'p8-terms-heading', 'axis-line');
    o.terms.forEach((v, k) => {
      const [i, j] = o.pairs[k], lab = `p8-bar-${i}${j}`;
      right += bar(206 + k * bw + 1, bw - 2, Z, v, most, 40, lab, '', `minor-${i}${j}`);
      right += txt(lab, 206 + (k + 0.5) * bw, 148, `${i}${j}`, 'tiny', 'middle');
    });
    right += txt('p8-numerator', 196, 168, `(2 · area)² = ${shown(o.area2 * o.area2, o.scale * o.scale)}`, 'axis');
    right += txt('p8-det', 196, 184, `det(X SÂS Xᵀ) = ${shown(o.det, o.scale * o.scale)}`, 'axis');
    return region('path-area', left) + region('numerator-terms', right);
  }

  for (const id of ['s05-S042', 's06-S063', 's07-S072', 's08-S017']) core.scenes[id].plot = plots[id];
  Object.assign(plotDrawings, {'s05-S042': drawS042plot, 's06-S063': drawS063plot, 's07-S072': drawS072plot, 's08-S017': drawS017plot});
  const api = {pf, top, pairs};
  root.BoundaryPlots58 = api;
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
})(globalThis);
