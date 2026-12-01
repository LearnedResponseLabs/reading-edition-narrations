/* Sitting 10: the plot. The Gram matrix's spectrum on a square-root scale (each pair twice, the cutoff after the frame
   and the gap below it), the two test vectors' Rayleigh quotients on either side of the gap, and the frame Q itself,
   turned by θ inside its space, with the rows of the selected minor boxed. At n = 3 the frame's plane is drawn in
   perspective, with its unit circle, the frame's two vectors turning and the line outside it. Every value is a
   floating-point decimal (sitting10.js, spectral). */
(function (root) {
  'use strict';
  const {plots} = root.BoundaryGeometry || require('./geometry.js');
  const core = root.BoundaryCore || require('./core.js');
  const {plotDrawings, value} = root.BoundaryPlots || require('./plots.js');
  const {txt, cell} = root.BoundaryVisual || require('./visual.js');
  const S = root.BoundarySitting10 || require('./sitting10.js');
  const ID = 's10-S076';
  const range = n => Array.from({length: n}, (_, i) => i);
  const sub = n => String(n).split('').map(d => '₀₁₂₃₄₅₆₇₈₉'[d]).join('');
  const c = x => String(Math.round(x * 100) / 100);
  const region = (name, body) => `<g data-geometry-group="${name}" data-region="${name}">${body}</g>`;
  const mark = (tag, attrs, label, cls, name, link = '') =>
    `<${tag} ${attrs} aria-labelledby="${label}" class="${cls}"${name ? ` data-geometry="${name}"` : ''}${link ? ` data-link="${link}"` : ''}/>`;
  const line = (x1, y1, x2, y2, label, cls, name, link) =>
    mark('line', `x1="${c(x1)}" y1="${c(y1)}" x2="${c(x2)}" y2="${c(y2)}"`, label, cls, name, link);
  const dot = (x, y, r, label, cls, name, link) => mark('circle', `cx="${c(x)}" cy="${c(y)}" r="${r}"`, label, cls, name, link);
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
    label: 'The Gram matrix’s spectrum in pairs with the cutoff and the gap, two Rayleigh quotients, and the frame turned inside its space',
    sliders: [
      ...range(6).map(i => core.weight(i)),
      {key: 'theta', label: 'θ · turn of the frame, degrees', name: 'θ', min: 0, max: 360, step: 90, fine: 0.5},
      {key: 'flip', label: 'flip · reflect the last column', name: 'flip', min: 0, max: 1, step: 1},
      {key: 'alpha', label: 'α · y in the frame, degrees', name: 'α', min: 0, max: 90, step: 45, fine: 0.5},
      {key: 'beta', label: 'β · x outside it, degrees', name: 'β', min: 0, max: 90, step: 45, fine: 0.5}
    ],
    weightsNote: 'Weights s₀ to s₅, positive: 0.2 to 3, exact at steps of 1/2; past n, unused',
    used: (key, st) => /^s\d$/.test(key) ? Number(key.slice(1)) < st.n : key !== 'beta' || S.spectral(st).xTwo,
    calculate(st) {
      const sp = S.spectral(st);
      return {...sp, theta: st.theta, flip: st.flip, alpha: st.alpha, beta: st.beta, m: st.m, parity: st.parity,
              frameChoice: st.frame, rows: st.rows ? st.rows.split(',').map(Number) : []};
    }
  };
  core.scenes[ID].plot = plots[ID];

  // ---- the spectrum, on a square-root scale: position √(λ/λ₁) along the axis ----
  function spectrum(o) {
    const X0 = 26, X1 = 342, Y = 64, pos = v => X0 + (X1 - X0) * Math.sqrt(Math.max(0, v) / o.top);
    let svg = txt('p10-spectrum-heading', 12, 12, 'Spectrum of ' + (o.parity === 'odd' ? 'KᵀK' : 'MᵀM') + ' (square-root scale)', 'heading');
    svg += line(X0 - 6, Y, X1 + 6, Y, 'p10-spectrum-heading', 'axis-line');
    const inFrame = k => o.used.includes(k);
    // the gap below the frame's last pair, shaded, and the cutoff in it
    const top = o.frameChoice !== 'next';
    if (top && o.next !== null) {
      const a = pos(o.next), b = pos(o.inside);
      svg += mark('rect', `x="${c(a)}" y="${Y - 15}" width="${c(Math.max(1, b - a))}" height="30" rx="2"`, 'p10-gap-label', 'gap-band', 'gap', 'gap-line');
      svg += line((a + b) / 2, Y - 22, (a + b) / 2, Y + 22, 'p10-gap-label', 'cutoff', 'cutoff', 'cutoff-mark');
      svg += txt('p10-gap-label', Math.min(300, Math.max(60, (a + b) / 2)), 28, 'cutoff after 2m = ' + 2 * (o.first - 1 + o.m), 'tiny', 'middle');
    } else if (top) {
      svg += txt('p10-gap-label', 186, 28, '2m = n: nothing outside, vacuous', 'tiny', 'middle');
    } else {
      svg += txt('p10-gap-label', 186, 28, 'a pair above the frame: no gap, not a top space', 'tiny warn', 'middle');
    }
    // each pair value twice (two marks), the kernel's zeros stacked at 0
    const labels = [];
    o.pairs.forEach((v, k) => {
      const x = pos(v), lab = `p10-pair-${k}`, cls = 'eig' + (inFrame(k) ? ' in-frame' : '');
      svg += `<g data-geometry="spectrum-pair-${k + 1}" data-link="pair-${k + 1}">` +
             dot(x, Y - 4, 4.2, lab, cls) + dot(x, Y + 4, 4.2, lab, cls) + '</g>';   // the two touch: no gap between them for a pointer
      labels.push({x, text: 'σ' + sub(k + 1) + '² ' + shown(v, o.top), lab});
    });
    if (o.z) {
      let k = '';
      range(o.z).forEach(i => { k += dot(pos(0), Y + 5 - 10 * i, 4.2, 'p10-kernel', 'eig kernel'); });
      svg += `<g data-geometry="spectrum-kernel">${k}</g>`;
      labels.push({x: pos(0), text: '0 ×' + o.z, lab: 'p10-kernel'});
    }
    // value labels under the axis; a label too close to the one before goes on a second line
    labels.sort((a, b) => a.x - b.x);
    let lastX = -1e9, row = 0;
    labels.forEach(l => {
      const w = l.text.length * 5.8;
      row = l.x - lastX < w + 6 && row === 0 ? 1 : 0;
      if (row === 0) lastX = l.x;
      const x = Math.max(12 + w / 2, Math.min(348 - w / 2, l.x));
      svg += txt(l.lab, x, Y + 24 + 12 * row, l.text, 'tiny', 'middle');
    });
    // the two test vectors' Rayleigh quotients: y above the axis, x below
    const qy = pos(o.qy);
    svg += `<g data-geometry="quotient-y" data-link="y-vector">` + line(qy, 40, qy, Y - 9, 'p10-qy', 'guide') +
           mark('rect', `x="${c(qy - 4.5)}" y="35.5" width="9" height="9" rx="1" transform="rotate(45 ${c(qy)} 40)"`, 'p10-qy', 'quotient yq') + '</g>';
    // a quotient's label on the side of its mark with room for it (about 5.2 units a character at this size)
    const side = (x, text) => x + 10 + text.length * 5.2 > 352 ? [x - 10, 'end'] : [x + 10, 'start'];
    const yText = 'yᵀGy/yᵀy = ' + shown(o.qy, o.top), [yx, ya] = side(qy, yText);
    svg += txt('p10-qy', yx, 43.5, yText, 'tiny', ya);
    if (o.qx !== null) {
      const qx = pos(o.qx);
      // at n = 3 in even rank x lies on the kernel's line, drawn in the perspective view
      svg += `<g data-geometry="quotient-x"${o.n === 3 && !o.line ? ' data-link="normal-line"' : ''}>` + line(qx, Y + 9, qx, Y + 44, 'p10-qx', 'guide') +
             dot(qx, Y + 48, 4.5, 'p10-qx', 'quotient xq') + '</g>';
      const xText = 'xᵀGx/xᵀx = ' + shown(o.qx, o.top) + (o.qx < o.qy - 1e-9 * o.top ? ' < y’s' : ' ≥ y’s: fails'), [xx, xa] = side(qx, xText);
      svg += txt('p10-qx', xx, Y + 48, xText, 'tiny' + (o.qx < o.qy - 1e-9 * o.top ? '' : ' warn'), xa);
    } else {
      svg += txt('p10-qx', 186, Y + 48, 'no x ⟂ frame: the inequality is vacuous', 'tiny', 'middle');
    }
    return region('spectrum', svg);
  }

  // ---- the frame, turned by θ, its selected rows boxed ----
  function frameMatrix(o, y0, x0, width) {
    const r = o.columns.length + (o.withLine ? 1 : 0), DX = Math.min(52, (width - 16) / r), DY = 16;
    // each column named by its pair: u₂, v₂ … for the contrast frame "pairs 2 to m + 1"
    const heads = [...(o.withLine ? ['s/‖s‖'] : []), ...o.used.flatMap(k => ['u' + sub(k + 1), 'v' + sub(k + 1)])];
    let svg = txt('p10-frame-heading', 12, y0, (o.withLine ? 'Line frame [s/‖s‖, Q]' : 'Frame Q') +
                  ', turned by θ = ' + deg(o.theta) + (o.flip ? ', reflected' : ''), 'heading');
    const top = y0 + 17;
    heads.forEach((h, j) => { svg += txt(`p10-frame-col-${j}`, x0 + 14 + (j + 0.5) * DX, top, h, 'tiny', 'middle'); });
    if (o.withLine) {
      svg += mark('rect', `x="${c(x0 + 15)}" y="${c(top + 6)}" width="${c(DX - 2)}" height="${c(o.n * DY + 2)}" rx="3"`,
                  'p10-frame-col-0', 'line-column', 'line-column', 'line-vector');
    }
    o.frame.forEach((row, i) => {
      const cy = top + 15 + i * DY, picked = o.rows.includes(i);
      svg += mark('rect', `x="${c(x0)}" y="${c(cy - DY / 2)}" width="${c(14 + r * DX + 2)}" height="${DY}" rx="3"`,
                  `p10-frame-row-${i}`, 'row-box' + (picked ? ' picked' : ''), 'row-' + i);
      svg += txt(`p10-frame-row-${i}`, x0 + 6, cy, String(i), 'tiny', 'middle');
      row.forEach((v, j) => {
        const cx = x0 + 14 + (j + 0.5) * DX;
        svg += cell(`p10-frame-${i}-${j}`, cx, cy, shown(v), DX - 4, 'small', false);
      });
    });
    const bottom = top + 15 + o.n * DY;
    return {svg: region('frame', svg), bottom};
  }

  // ---- n = 3: the plane of the frame, seen at 45° to its normal ----
  // An orthographic view that depends on the plane only (not on θ, α or the reflection), so moving a weight turns it
  // continuously and nothing moves on its own. The normal n̂ of span Q (the kernel's line in even rank, the line of s
  // in odd) is oriented by a fixed rule (n̂ · (s₁s₂, −s₀s₂, s₀s₁) > 0 in even rank, n̂ · s > 0 in odd); the view
  // direction is d = cos 45° · n̂ + sin 45° · t, with t the part in the plane of a fixed vector V ((2, 1, 2) in even
  // rank, (2, −1, 2) in odd: neither lies in the normals' cone); "up" is the part of e₂ perpendicular to d. The plane's
  // unit circle is then an ellipse with axes 1 and cos 45° ≈ 0.71, and the normal line (drawn from −1.5 to 1.5) shows
  // at sin 45° ≈ 0.71 of its length, along the ellipse's short axis and past its rim at both ends (1.06 against 0.71),
  // at every weight. (At 38° a normal from −1.1 to 1.1 stayed inside the rim and read as a diameter of the disk.)
  // Returns the images of e₀, e₁, e₂ on the screen (x right, y down), per unit length.
  const TILT = 45 * Math.PI / 180, NORMAL = 1.5;
  const dot3 = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
  const cross3 = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
  const unit3 = a => { const r = Math.sqrt(dot3(a, a)); return a.map(x => x / r); };
  function view(o) {
    const s = o.s, odd = o.parity === 'odd';
    let nh = unit3(cross3(o.columns[0], o.columns[1]));
    if (dot3(nh, odd ? s : [s[1] * s[2], -s[0] * s[2], s[0] * s[1]]) < 0) nh = nh.map(x => -x);
    const V = odd ? [2, -1, 2] : [2, 1, 2], k = dot3(V, nh);
    const t = unit3(V.map((x, i) => x - k * nh[i]));
    const d = nh.map((x, i) => Math.cos(TILT) * x + Math.sin(TILT) * t[i]);
    const up = unit3([0, 0, 1].map((x, i) => x - d[2] * d[i])), right = cross3(up, d);
    return [0, 1, 2].map(i => [right[i], -up[i]]);
  }

  function perspective(o, cx, cy, S0) {
    const E = view(o);
    const P = v => [cx + S0 * (v[0] * E[0][0] + v[1] * E[1][0] + v[2] * E[2][0]),
                    cy + S0 * (v[0] * E[0][1] + v[1] * E[1][1] + v[2] * E[2][1])];
    const col = j => o.columns[j];
    // every label is placed where it covers no other label and no drawn line (the arrows first), near its point
    const boxes = [], arrows = [], lines = [];
    const sample = ([x1, y1, x2, y2], b) => {
      for (let t = 0; t <= 1.0001; t += 0.04) {
        const x = x1 + t * (x2 - x1), y = y1 + t * (y2 - y1);
        if (x > b.l && x < b.r && y > b.t && y < b.b) return true;
      }
      return false;
    };
    const wide = (b, d) => ({l: b.l - d, r: b.r + d, t: b.t - d, b: b.b + d});   // an arrow's head is 3.2 wide each side
    const free = (b, strict) => !boxes.some(q => !(b.r < q.l || b.l > q.r || b.b < q.t || b.t > q.b)) &&
      !arrows.some(s => sample(s, wide(b, 4))) && !(strict && lines.some(s => sample(s, wide(b, 1.5))));
    // a label's box: about 5.4 units a character plus 2 wide, 13.2 tall centred on its y (the 'tiny' face, 9.5 px, is
    // drawn with dominant-baseline central; its box measured in the browser is 13.1 tall)
    const label = (id, [ax, ay], text, [dx, dy]) => {
      const w = text.length * 5.4 + 2, a0 = Math.atan2(dy, dx), tries = [];
      for (const r of [9, 13, 18, 24, 30, 38]) for (const k of [0, 1, -1, 2, -2, 3, -3, 4, 0.5, -0.5, 1.5, -1.5, 2.5, -2.5, 3.5, -3.5]) {
        const a = a0 + k * Math.PI / 4, x = ax + r * Math.cos(a), y = ay + r * Math.sin(a);
        const b = {l: x - w / 2, r: x + w / 2, t: y - 6.6, b: y + 6.6};
        if (b.l >= 198 && b.r <= 356 && b.t >= 146 && b.b <= 272) tries.push([x, y, b]);
      }
      // nearest first among the free places (clear of lines too, then of labels and arrows only); failing both, the
      // place that covers the least of the other labels and arrows
      const cost = b => boxes.reduce((s, q) => s + Math.max(0, Math.min(b.r, q.r) - Math.max(b.l, q.l)) *
                                                   Math.max(0, Math.min(b.b, q.b) - Math.max(b.t, q.t)), 0) +
                        100 * arrows.filter(s => sample(s, wide(b, 4))).length;
      const [x, y, b] = tries.find(([, , b]) => free(b, true)) || tries.find(([, , b]) => free(b, false)) ||
                        tries.reduce((best, tr) => cost(tr[2]) < cost(best[2]) ? tr : best, tries[0]);
      boxes.push(b);
      return txt(id, c(x), c(y), text, 'tiny', 'middle');
    };
    let svg = '', texts = '';
    const tips = range(3).map(i => { const e = [0, 0, 0]; e[i] = 1.15; return P(e); });
    tips.forEach(([x, y], i) => {
      svg += line(cx, cy, x, y, `p10-axis-${i}`, 'axis-line faint-axis');
      lines.push([cx, cy, x, y]);
    });
    const rim = range(49).map(t => {
      const a = 2 * Math.PI * t / 48, v = col(0).map((x, i) => Math.cos(a) * x + Math.sin(a) * col(1)[i]);
      return P(v);
    });
    rim.slice(1).forEach((p, k) => lines.push([...rim[k], ...p]));
    const disk = rim.map(p => p.map(c).join(',')).join(' ');
    svg += mark('polygon', `points="${disk}"`, 'p10-plane-label', 'plane-disk', 'plane');
    // the direction outside the plane: the kernel's line (even) or the line of s (odd)
    const out = o.line || o.x;
    let outTip = null;
    if (out) {
      const [a, b] = [P(out.map(x => -NORMAL * x)), P(out.map(x => NORMAL * x))];
      svg += line(a[0], a[1], b[0], b[1], 'p10-out-label', 'out-line', o.line ? 'line-vector' : 'normal-line', o.line ? 'line-column' : '');
      lines.push([a[0], a[1], b[0], b[1]]);
      outTip = b;
    }
    const [u, v, y] = [P(col(0)), P(col(1)), P(o.y)];
    svg += arrow(cx, cy, u[0], u[1], 'p10-u-label', 'vec frame-vec', 'column-1');
    svg += arrow(cx, cy, v[0], v[1], 'p10-v-label', 'vec frame-vec', 'column-2');
    svg += arrow(cx, cy, y[0], y[1], 'p10-y-label', 'vec y-vec', 'y-vector', 'quotient-y');
    arrows.push([cx, cy, u[0], u[1]], [cx, cy, v[0], v[1]], [cx, cy, y[0], y[1]]);
    const away = p => [p[0] - cx || 1, p[1] - cy];
    const pair = sub(o.used[0] + 1);
    texts += label('p10-u-label', u, 'u' + pair, away(u));
    texts += label('p10-v-label', v, 'v' + pair, away(v));
    texts += label('p10-y-label', y, 'y', away(y));
    if (outTip) texts += label('p10-out-label', outTip, o.line ? 's/‖s‖' : 'ker', away(outTip));
    tips.forEach((p, i) => { texts += label(`p10-axis-${i}`, p, 'e' + sub(i), away(p)); });
    svg += texts + txt('p10-plane-label', cx, 284, 'span Q in ℝ³', 'tiny', 'middle');
    return region('perspective', svg);
  }

  function drawS076plot(o) {
    let svg = spectrum(o);
    const three = o.n === 3;
    const f = frameMatrix(o, 140, 12, three ? 170 : 336);
    svg += f.svg;
    let y = f.bottom + 12;
    const notes = three ? ['QᵀQ = 1. θ changes the entries,', 'not a minor; flip changes every sign.']
                        : ['QᵀQ = 1. θ changes the entries, not a minor; the reflection flips every minor.'];
    if (o.parity === 'odd' && three) notes.push('Σᵢ sᵢQᵢⱼ = ' + shown(o.perp) + ' for every column j:', 'Q ⟂ s (S078).');
    else if (o.parity === 'odd') notes.push('Σᵢ sᵢQᵢⱼ = ' + shown(o.perp) + ' for every column j: Q ⟂ s (S078).');
    notes.forEach((t, i) => {
      svg += region(i < notes.length - (o.parity === 'odd' ? (three ? 2 : 1) : 0) ? 'frame-note' + (i ? '-' + i : '') : 'perp',
                    txt(`p10-note-${i}`, 12, y + i * 13, t, 'tiny'));   // at n = 3 each line is under 170 units wide
    });
    if (three) svg += perspective(o, 268, 214, 50);
    return svg;
  }
  plotDrawings[ID] = drawS076plot;
})(globalThis);
