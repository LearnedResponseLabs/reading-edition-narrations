/* The continuous panels' drawings. Every mark names a visible label (aria-labelledby), and every part a narration may
   light carries data-geometry (a shape), data-geometry-group or data-region; names do not repeat the exact panel's. */
(function (root) {
  'use strict';
  const {txt, number, escape} = root.BoundaryVisual || require('./visual.js');
  const core = root.BoundaryCore || require('./core.js');
  const {pairs, labels} = core;
  const N = root.BoundaryNumbers || require('./numbers.js');
  // A variable as the page prints it: exact at an exact step, else a decimal (numbers.show).
  const shownVar = (id, key, st) => N.show(core.variables(core.scenes[id]).find(v => v.key === key), st[key], st);
  const c = x => String(Math.round(x * 100) / 100);
  const fixed = N.fixed;
  const SUP = {'-': '⁻', 0: '⁰', 1: '¹', 2: '²', 3: '³', 4: '⁴', 5: '⁵', 6: '⁶', 7: '⁷', 8: '⁸', 9: '⁹'};
  // An exact zero prints as 0; a small nonzero value keeps its first digits instead of printing as 0.00.
  const value = x => x === 0 ? '0' : Math.abs(x) >= 0.01 ? fixed(x)
    : (([m, e]) => m + '×10' + String(Number(e)).split('').map(ch => SUP[ch]).join(''))(x.toExponential(1).split('e'));
  const mark = (tag, attrs, label, cls, name) =>
    `<${tag} ${attrs} aria-labelledby="${label}" class="${cls}"${name ? ` data-geometry="${name}"` : ''}/>`;
  const line = (x1, y1, x2, y2, label, cls, name) =>
    mark('line', `x1="${c(x1)}" y1="${c(y1)}" x2="${c(x2)}" y2="${c(y2)}"`, label, cls, name);
  const path = (d, label, cls, name) => mark('path', `d="${d}"`, label, cls, name);
  const dot = (x, y, r, label, cls, name) => mark('circle', `cx="${c(x)}" cy="${c(y)}" r="${r}"`, label, cls, name);
  const poly = pts => pts.map(([x, y]) => c(x) + ',' + c(y)).join(' ');
  const group = (name, body) => `<g data-geometry-group="${name}" data-region="${name}">${body}</g>`;
  const sub = n => String(n).split('').map(d => '₀₁₂₃₄₅₆₇₈₉'[d]).join('');

  // An arrow from (x0, y0) to (x1, y1): a shaft and a filled head, both named for the vector.
  function arrow(x0, y0, x1, y1, label, cls, name) {
    const len = Math.hypot(x1 - x0, y1 - y0);
    if (len < 1) return dot(x1, y1, 2, label, cls + ' head', name);
    const ux = (x1 - x0) / len, uy = (y1 - y0) / len, h = Math.min(8, len * 0.45);
    const head = [[x1, y1], [x1 - h * ux - 3.6 * uy, y1 - h * uy + 3.6 * ux], [x1 - h * ux + 3.6 * uy, y1 - h * uy - 3.6 * ux]];
    return `<g data-geometry="${name}" class="${cls}">` +
      mark('line', `x1="${c(x0)}" y1="${c(y0)}" x2="${c(x1 - h * ux * 0.8)}" y2="${c(y1 - h * uy * 0.8)}"`, label, 'shaft') +
      mark('polygon', `points="${poly(head)}"`, label, 'head') + '</g>';
  }
  // A merged label lists its tips; a run of three or more consecutive tips of one sign is shortened ("−1…−5").
  function joined(texts) {
    const parts = [];
    for (let i = 0; i < texts.length;) {
      let j = i;
      const sign = t => t.startsWith('−'), num = t => Number(t.replace('−', ''));
      while (j + 1 < texts.length && sign(texts[j + 1]) === sign(texts[i]) && num(texts[j + 1]) === num(texts[j]) + 1) j++;
      parts.push(j - i >= 2 ? texts[i] + '…' + texts[j] : texts.slice(i, j + 1).join(', '));
      i = j + 1;
    }
    return parts.join(', ');
  }
  // An arrow's head as three segments, the same triangle arrow() draws.
  function headSegs(x0, y0, x1, y1) {
    const len = Math.hypot(x1 - x0, y1 - y0);
    if (len < 1) return [];
    const ux = (x1 - x0) / len, uy = (y1 - y0) / len, h = Math.min(8, len * 0.45);
    const p = [[x1, y1], [x1 - h * ux - 3.6 * uy, y1 - h * uy + 3.6 * ux], [x1 - h * ux + 3.6 * uy, y1 - h * uy - 3.6 * ux]];
    return p.map((a, i) => [...a, ...p[(i + 1) % 3]]);
  }
  // Labels of tips that (nearly) coincide are merged into one ("1, 2").
  function clusters(items, near = 15) {
    const out = [];
    for (const item of [...items].sort((a, b) => a.order - b.order)) {
      const last = out.find(g => Math.hypot(g.x - item.x, g.y - item.y) < near);
      if (last) { last.keys.push(item.key); last.texts.push(item.text); }
      else out.push({x: item.x, y: item.y, dir: item.dir, keys: [item.key], texts: [item.text]});
    }
    return out;
  }
  // Label placement. A label's box is estimated (12-px monospace: 7.2 px a character; the box 17 units tall). Each label tries
  // directions around its anchor, nearest its preferred direction first, and takes the first spot whose box stays in
  // the frame and clears every segment and dot given, every reserved box and every label placed before it.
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
  const edges = pts => pts.map((p, i) => [...p, ...pts[(i + 1) % pts.length]]);
  // the half-turn guide (its arc in 24 chords, and its diameter) as segments a label keeps off
  const halfTurn = (cx, cy, r) => [[cx - r, cy, cx + r, cy], ...Array.from({length: 24}, (_, i) =>
    [cx + r * Math.cos(i * Math.PI / 24), cy - r * Math.sin(i * Math.PI / 24), cx + r * Math.cos((i + 1) * Math.PI / 24), cy - r * Math.sin((i + 1) * Math.PI / 24)])];
  function placeLabels(groups, {segs = [], dots = [], boxes = [], frame}) {
    const placed = [];
    return groups.map(g => {
      const text = joined(g.texts), w = 7.3 * [...text].length + 3, h = 17;
      // a box that would cross the frame slides back inside it (a wide label stays near its tip)
      const at = (dist, a) => {
        const ux = Math.cos(a), uy = -Math.sin(a), reach = dist + Math.abs(ux) * w / 2 + Math.abs(uy) * h / 2;
        let x = g.x + reach * ux, y = g.y + reach * uy;
        x += Math.max(0, frame.x0 - (x - w / 2)) - Math.max(0, x + w / 2 - frame.x1);
        y += Math.max(0, frame.y0 - (y - h / 2)) - Math.max(0, y + h / 2 - frame.y1);
        return {x, y, b: {x0: x - w / 2, x1: x + w / 2, y0: y - h / 2, y1: y + h / 2}};
      };
      let best = null;
      for (const dist of [6, 10, 15, 22, 30]) {
        for (let k = 0; k < 16 && !best; k++) {
          const spot = at(dist, g.dir + (k % 2 ? 1 : -1) * Math.ceil(k / 2) * Math.PI / 8), b = spot.b;
          if (b.x0 < frame.x0 || b.x1 > frame.x1 || b.y0 < frame.y0 || b.y1 > frame.y1) continue;
          if (segs.some(sg => segHits(sg, b)) || dots.some(d => dotHits(d, b)) || [...boxes, ...placed].some(o => boxHits(o, b))) continue;
          best = spot;
        }
        if (best) break;
      }
      const forced = !best;
      best = best || at(8, g.dir);
      placed.push(best.b);
      return {...g, text, x: best.x, y: best.y, forced};
    });
  }
  // Crowded tips: when some label finds no clear spot, nearby tips are merged more widely and placed again.
  function labelTips(tips, nears, obstacles) {
    let groups;
    for (const near of nears) {
      groups = placeLabels(clusters(tips, near), obstacles);
      if (!groups.some(g => g.forced)) break;
    }
    return groups;
  }
  // Axes of a small plot: a box of the data range in drawing units, with the tick labels it is given.
  function axes(prefix, box, xticks, yticks, label) {
    let svg = line(box.x0, box.y0, box.x1, box.y0, label, 'axis-line') + line(box.x0, box.y0, box.x0, box.y1, label, 'axis-line');
    xticks.forEach(([x, text], i) => { svg += number(prefix + '-xt-' + i, x, box.y0 + 12, text); });
    yticks.forEach(([y, text], i) => { svg += number(prefix + '-yt-' + i, box.x0 - 6, y, text, 'end'); });
    return svg;
  }

  // ---- Sitting 1, S009 ----
  function drawS009(o, st) {
    // one unit is 39 px, less when s is large: the tallest shape, the parallelogram of columns 3 and 4, reaches 2s
    const X0 = 24, Y0 = 170, k = Math.min(39, 108 / Math.max(1e-9, 2 * o.s)), at = ([x, y]) => [X0 + k * x, Y0 - k * y];
    const cols = o.columns.map(at), m = Object.fromEntries(pairs(4).map(([i, j], n) => [`${i}${j}`, o.minors[n]]));
    let plane = txt('p1-plane-heading', 12, 14, 'Columns in the plane', 'heading');
    plane += mark('rect', 'x="12" y="27" width="11" height="9" rx="2"', 'p1-area-34', 'para shaded');
    plane += txt('p1-area-34', 28, 32, `Δ₃₄ = a·s = ${fixed(m[34])}: shaded area`, 'axis');
    plane += mark('rect', 'x="12" y="43" width="11" height="9" rx="2"', 'p1-area-13', 'para dashed');
    plane += txt('p1-area-13', 28, 48, `Δ₁₃ = s = ${fixed(m[13])}: dashed area`, 'axis');
    plane += line(X0 - 4, Y0, X0 + k * 4.25, Y0, 'p1-plane-heading', 'axis-line') +
             line(X0, Y0 + 4, X0, Y0 - k * Math.max(2.2, 2 * o.s + 0.2), 'p1-plane-heading', 'axis-line');
    const shape = (i, j) => {
      const [a, b] = [o.columns[i - 1], o.columns[j - 1]];
      const pts = [[0, 0], a, [a[0] + b[0], a[1] + b[1]], b].map(at);
      return 'M' + pts.map(([x, y]) => c(x) + ' ' + c(y)).join(' L') + ' Z';
    };
    // the faint parallelograms, then Δ₁₃ dashed and Δ₃₄ shaded; the minor the exact panel selects (st.minor, 'i,j')
    // is outlined and drawn last, so its outline shows over the others (Δ₂₃ and Δ₁₃ have one shape, as Δ₂₄ and Δ₁₄)
    const chosen = (st.minor || '').replace(',', '');
    const paras = [...pairs(4).filter(([i, j]) => !['13', '34'].includes(`${i}${j}`)).map(([i, j]) => [i, j, 'p1-plane-heading', 'para faint']),
                   [1, 3, 'p1-area-13', 'para dashed'], [3, 4, 'p1-area-34', 'para shaded']];
    for (const [i, j, label, cls] of [...paras.filter(([i, j]) => `${i}${j}` !== chosen), ...paras.filter(([i, j]) => `${i}${j}` === chosen)]) {
      plane += path(shape(i, j), label, cls + (`${i}${j}` === chosen ? ' picked' : ''), 'parallelogram-' + i + j);
    }
    // each parallelogram is drawn as the bar of its minor in the exact panel
    plane = plane.replace(/data-geometry="parallelogram-(\d\d)"/g, 'data-geometry="parallelogram-$1" data-link="minor-$1"');
    const tips = cols.map(([x, y], j) => ({key: j + 1, text: String(j + 1), order: j, x, y,
                                           dir: Math.atan2(o.columns[j][1], o.columns[j][0])}));
    const corners = (i, j) => { const [a, b] = [o.columns[i - 1], o.columns[j - 1]]; return [[0, 0], a, [a[0] + b[0], a[1] + b[1]], b].map(at); };
    const axesSegs = [[X0 - 4, Y0, X0 + k * 4.25, Y0], [X0, Y0 + 4, X0, Y0 - k * Math.max(2.2, 2 * o.s + 0.2)]];
    const groups = labelTips(tips, [15, 30, 60], {segs: [...axesSegs, ...cols.flatMap(([x, y]) => [[X0, Y0, x, y], ...headSegs(X0, Y0, x, y)]),
                                                         ...edges(corners(1, 3)), ...edges(corners(3, 4))],
                                                 dots: cols.map(([x, y]) => [x, y, 5]), frame: {x0: 2, x1: 192, y0: 56, y1: 188}});
    const labelOf = j => 'p1-col-' + groups.findIndex(g => g.keys.includes(j));
    cols.forEach(([x, y], j) => { plane += arrow(X0, Y0, x, y, labelOf(j + 1), 'vec', 'vector-' + (j + 1)); });
    // column j of the plane is column j of the matrix in view
    groups.forEach((g, i) => { plane += txt('p1-col-' + i, g.x, g.y, g.text, 'number', 'middle'); });

    const box = {x0: 216, x1: 348, y0: 164, y1: 58}, lo = 3.5, hi = 5.3;
    const px = a => box.x0 + (box.x1 - box.x0) * a / 3, py = p => box.y0 - (box.y0 - box.y1) * (p - lo) / (hi - lo);
    let plot = txt('p1-plot-heading', 196, 14, 'Part against a', 'heading');
    plot += txt('p1-value', 196, 32, o.zero ? `a = ${shownVar('s01-S009', 'entry', st)} · s = 0`
                                            : `a = ${shownVar('s01-S009', 'entry', st)} · Part = ${fixed(o.part)}`, 'value');
    plot += axes('p1', box, [0, 1, 2, 3].map(a => [px(a), String(a)]), [[py(4), '4'], [py(5), '5']], 'p1-plot-heading');
    plot += line(box.x0, py(o.bound), box.x1, py(o.bound), 'p1-bound', 'bound', 'bound');
    plot += txt('p1-bound', box.x1, py(o.bound) - 9, 'bound |F| = 5', 'axis', 'end');
    if (o.zero) {
      // s = 0: every minor vanishes and Part is 0 by convention, below this plot's range
      plot += txt('p1-zero', 220, 104, 's = 0: every minor is 0,', 'axis') + txt('p1-zero-2', 220, 120, 'Part = 0 by convention', 'axis');
    } else {
      plot += mark('polyline', `points="${poly(o.curve.map(([a, p]) => [px(a), py(p)]))}"`, 'p1-plot-heading', 'curve', 'curve');
      plot += mark('rect', `x="${c(px(o.clean[0]) - 3.5)}" y="${c(py(o.clean[1]) - 3.5)}" width="7" height="7"`, 'p1-clean', 'clean', 'clean-four');
      plot += txt('p1-clean', box.x0 + 8, py(o.clean[1]) + 13, 'a = 0: four minors', 'axis');
      plot += dot(px(o.a), py(o.part), 4.5, 'p1-value', 'point', 'point');
    }
    return group('plane', plane) + group('part-plot', plot);
  }

  // ---- Sitting 2, S056 ----
  const s056Scale = o => {
    const ys = o.curve.map(p => p[1]), lo = Math.min(...ys), hi = Math.max(...ys), pad = Math.max(0.08 * (hi - lo), 0.25);
    const box = {x0: 216, x1: 346, y0: 148, y1: 62};
    return {box, px: t => box.x0 + (box.x1 - box.x0) * t, py: p => box.y0 - (box.y0 - box.y1) * (p - lo + pad) / (hi - lo + 2 * pad)};
  };
  function drawS056(o, st) {
    const cx = 94, cy = 164, R = 70, L = 61, pyOf = s056Scale(o).py;
    let plane = txt('p2-plane-heading', 12, 14, 'Columns as unit vectors', 'heading');
    plane += txt('p2-value', 12, 32, `t = ${shownVar('s02-S056', 't', st)} · φ = ${shownVar('s02-S056', 'phi', st)}°`, 'value');
    plane += txt('p2-shifts', 12, 48, `signed shifts so far: ${o.shifts}`, 'axis');
    plane += path(`M${cx - R} ${cy} A${R} ${R} 0 0 1 ${cx + R} ${cy} Z`, 'p2-half', 'guide', 'half-turn');
    plane += txt('p2-half', cx, cy + 15, 'half-turn', 'axis', 'middle');
    const tip = a => [cx + L * Math.cos(a), cy - L * Math.sin(a)];
    const tips = o.shown.map((col, order) => ({key: col.column, order, text: (col.passed ? '−' : '') + col.column,
                                              x: tip(col.angle)[0], y: tip(col.angle)[1], dir: col.angle}));
    // the plot's y tick labels (end-anchored at x 210) are kept clear too
    const ticks = [o.endpoint, o.cyclic].map(v => ({x0: 166, x1: 212, y0: pyOf(v) - 9, y1: pyOf(v) + 9}));
    const groups = labelTips(tips, [14, 28, 56, 400], {segs: [...halfTurn(cx, cy, R), ...o.shown.flatMap(col => [[cx, cy, ...tip(col.angle)], ...headSegs(cx, cy, ...tip(col.angle))])],
      dots: o.shown.map(col => [...tip(col.angle), 5]), boxes: [{x0: cx - 30, x1: cx + 30, y0: cy + 7, y1: cy + 23}, ...ticks],
      frame: {x0: 2, x1: 192, y0: 56, y1: 190}});
    const labelOf = j => 'p2-col-' + groups.findIndex(g => g.keys.includes(j));
    for (const col of o.shown) {
      const cls = 'vec ' + (col.column <= o.left ? 'block1' : 'block2') + (col.passed ? ' passed' : '');
      plane += arrow(cx, cy, cx + L * Math.cos(col.angle), cy - L * Math.sin(col.angle), labelOf(col.column), cls, 'vector-' + col.column);
    }
    groups.forEach((g, i) => { plane += txt('p2-col-' + i, g.x, g.y, g.text, 'number', 'middle'); });

    const {box, px, py} = s056Scale(o);
    let plot = txt('p2-plot-heading', 196, 14, 'Part along the path', 'heading');
    plot += txt('p2-part', 196, 32, `Part = ${fixed(o.shownPart)}`, 'value');
    plot += txt('p2-product', 196, 48, `t = 0: ${o.sizes.join(' × ')} = ${o.product}`, 'axis');
    plot += axes('p2', box, [[px(0), '0'], [px(1), '1']], [[py(o.endpoint), String(o.product)], [py(o.cyclic), fixed(o.cyclic)]], 'p2-plot-heading');
    plot += txt('p2-end-0', box.x0, box.y0 + 29, 'endpoint', 'axis', 'middle');
    plot += txt('p2-end-1', box.x1 + 4, box.y0 + 29, 'cyclic columns', 'axis', 'end');
    plot += mark('polyline', `points="${poly(o.curve.map(([t, p]) => [px(t), py(p)]))}"`, 'p2-plot-heading', 'curve', 'curve');
    plot += dot(px(o.t), py(o.part), 4.5, 'p2-part', 'point', 'point');
    return group('plane', plane) + group('path-plot', plot);
  }

  // Bars of a list of minors over a labelled axis from 0 to their largest value.
  function minorBars(prefix, o, names, box, barLabels, label) {
    const top = Math.max(...o.minors), w = (box.x1 - box.x0) / o.minors.length;
    let svg = line(box.x0 - 3, box.y0, box.x1, box.y0, label, 'axis-line');
    svg += number(prefix + '-yt-0', box.x0 - 6, box.y0, '0', 'end') + txt(prefix + '-yt-1', box.x0 - 6, box.y1, fixed(top), 'number', 'end');
    o.minors.forEach((x, i) => {
      const h = Math.max(1.5, (box.y0 - box.y1) * x / top);
      const lab = barLabels ? prefix + '-bar-' + i : label;
      svg += mark('rect', `x="${c(box.x0 + i * w + 1)}" y="${c(box.y0 - h)}" width="${c(w - 2)}" height="${c(h)}" rx="1.5"`,
        lab, 'pbar', names[i]);
      if (barLabels) svg += txt(lab, box.x0 + (i + 0.5) * w, box.y0 + 11, barLabels[i], 'tiny', 'middle');
    });
    return svg;
  }
  const signWords = o => o.sign > 0 ? 'all > 0' : o.sign < 0 ? 'all < 0' : 'mixed signs';

  // ---- Sitting 3, S025 ----
  function drawS025(o) {
    let plane = txt('p3-plane-heading', 12, 14, 'Top pair (uᵢ, vᵢ) of SÂS', 'heading');
    if (o.degenerate) {
      plane += txt('p3-degenerate', 12, 40, 'The top pair is not separated here,', 'axis') +
               txt('p3-degenerate-2', 12, 56, 'so no plane is drawn.', 'axis');
      return group('plane', plane);
    }
    plane += txt('p3-value', 12, 32, `σ = ${fixed(o.sigma)} · spread ${fixed(o.spread * 180 / Math.PI, 1)}°`, 'value');
    const cx = 92, cy = 162, R = 66, rmax = Math.max(...o.points.map(([x, y]) => Math.hypot(x, y)));
    const at = ([x, y]) => [cx + R * x / rmax, cy - R * y / rmax];
    plane += path(`M${cx - R - 6} ${cy} A${R + 6} ${R + 6} 0 0 1 ${cx + R + 6} ${cy} Z`, 'p3-half', 'guide', 'half-turn');
    plane += txt('p3-half', cx, cy + 15, 'half-turn', 'axis', 'middle');
    const pts = o.points.map(at);
    const tips = pts.map(([x, y], i) => ({key: i + 1, text: String(i + 1), order: i, x, y, dir: o.angles[i]}));
    const groups = labelTips(tips, [6, 14, 28], {segs: [...halfTurn(cx, cy, R + 6), ...pts.map(([x, y]) => [cx, cy, x, y]), ...edges(pts).slice(0, -1)],
      dots: pts.map(([x, y]) => [x, y, 5]), boxes: [{x0: cx - 30, x1: cx + 30, y0: cy + 7, y1: cy + 23},
                                                    {x0: 160, x1: 204, y0: 40, y1: 60}, {x0: 186, x1: 204, y0: 111, y1: 129}],
      frame: {x0: 2, x1: 192, y0: 40, y1: 190}});
    const labelOf = j => 'p3-pt-' + groups.findIndex(g => g.keys.includes(j));
    pts.forEach(([x, y], i) => { plane += line(cx, cy, x, y, labelOf(i + 1), 'ray'); });
    plane += mark('polyline', `points="${poly(pts)}"`, 'p3-plane-heading', 'curve', 'path');
    pts.forEach(([x, y], i) => { plane += dot(x, y, 4, labelOf(i + 1), 'point', 'point-' + (i + 1)); });
    groups.forEach((g, i) => { plane += txt('p3-pt-' + i, g.x, g.y, g.text, 'number', 'middle'); });

    let bars = txt('p3-minors-heading', 196, 14, 'Minors Δᵢⱼ of [u; v]', 'heading');
    bars += txt('p3-minors-value', 196, 32, `${signWords(o)} · least ${value(Math.min(...o.minors))}`, 'value');
    const names = pairs(o.n).map(([i, j]) => `pair-minor-${i}${j}`);
    bars += minorBars('p3', o, names, {x0: 206, x1: 352, y0: 120, y1: 50},
      o.minors.length <= 10 ? pairs(o.n).map(([i, j]) => `${i}${j}`) : null, 'p3-minors-value');
    const e = o.entry, set = xs => '{' + xs.join(', ') + '}';
    let entry = txt('p3-entry', 196, 150, `I = ${set(e.rows)}, J = ${set(e.cols)}: det Â = ${e.sign}`, 'axis');
    // the weighted entry, computed directly, beside the weights that factor it: (∏ s_I)(∏ s_J) det Â_IJ
    const ss = xs => xs.map(i => 's' + sub(i)).join('');
    entry += txt('p3-weighted', 196, 166, `det SÂS = ${ss(e.rows)}·${ss(e.cols)} × ${e.sign} = ${value(e.direct)}`, 'axis');
    entry += txt('p3-least', 196, 182, `least of all ${o.compoundCount} entries: ${value(o.least)}`, 'axis');
    return group('plane', plane) + group('pair-minors', bars) + group('compound', entry);
  }

  // ---- Sitting 4, S047 ----
  function drawS047(o) {
    let chart = txt('p4-chart-heading', 12, 14, 'Chart (uᵢ/gᵢ, vᵢ/gᵢ)', 'heading');
    if (o.degenerate) {
      chart += txt('p4-degenerate', 12, 40, 'The top pair is not separated here,', 'axis') +
               txt('p4-degenerate-2', 12, 56, 'so no polygon is drawn.', 'axis');
    } else {
      chart += txt('p4-value', 12, 32, `τ = ${fixed(o.tau)} · ${o.convex ? 'convex in label order' : 'not convex'}`, 'value');
      const xs = o.points.map(p => p[0]), ys = o.points.map(p => p[1]);
      const box = {x0: 26, x1: 164, y0: 172, y1: 62};
      const k = Math.min((box.x1 - box.x0) / (Math.max(...xs) - Math.min(...xs)), (box.y0 - box.y1) / (Math.max(...ys) - Math.min(...ys)));
      const mx = (Math.max(...xs) + Math.min(...xs)) / 2, my = (Math.max(...ys) + Math.min(...ys)) / 2;
      const at = ([x, y]) => [(box.x0 + box.x1) / 2 + k * (x - mx), (box.y0 + box.y1) / 2 - k * (y - my)];
      const pts = o.points.map(at), gx = pts.reduce((a, p) => a + p[0], 0) / pts.length, gy = pts.reduce((a, p) => a + p[1], 0) / pts.length;
      chart += mark('polygon', `points="${poly(pts)}"`, 'p4-chart-heading', 'polygon', 'polygon');
      const tips = pts.map(([x, y], i) => ({key: i + 1, text: String(i + 1), order: i, x, y, dir: Math.atan2(gy - y, x - gx)}));
      const groups = labelTips(tips, [6, 14, 28], {segs: edges(pts), dots: pts.map(([x, y]) => [x, y, 5]),
        boxes: [{x0: 160, x1: 204, y0: 40, y1: 60}, {x0: 186, x1: 204, y0: 115, y1: 133}], frame: {x0: 2, x1: 192, y0: 40, y1: 190}});
      const labelOf = j => 'p4-vx-' + groups.findIndex(g => g.keys.includes(j));
      pts.forEach(([x, y], i) => { chart += dot(x, y, 4, labelOf(i + 1), 'point', 'vertex-' + (i + 1)); });
      groups.forEach((g, i) => { chart += txt('p4-vx-' + i, g.x, g.y, g.text, 'number', 'middle'); });
    }
    let bars = txt('p4-minors-heading', 196, 14, 'Minors of [g; u; v]', 'heading');
    if (!o.degenerate) {
      bars += txt('p4-minors-value', 196, 32, `${signWords(o)} · least ${value(Math.min(...o.minors))}`, 'value');
      bars += minorBars('p4', o, o.triples.map(T => 'triple-minor-' + T.join('')), {x0: 206, x1: 352, y0: 124, y1: 50},
        o.minors.length <= 4 ? o.triples.map(T => T.join('')) : null, 'p4-minors-value');
    }
    let entry = txt('p4-sets', 196, 150, 'S047 at these weights:', 'axis');
    entry += txt('p4-left', 196, 166, `contracted entry ${value(o.contracted)}`, 'axis');
    entry += txt('p4-right', 196, 182, `(s₁s₂s₃)² × ${o.starDet} = ${value(o.factored)}`, 'axis');
    return group('chart', chart) + group('triple-minors', bars) + group('entry', entry);
  }

  const plotDrawings = {'s01-S009': drawS009, 's02-S056': drawS056, 's03-S025': drawS025, 's04-S047': drawS047};
  const api = {plotDrawings, value, fixed};
  root.BoundaryPlots = api;
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
})(globalThis);
