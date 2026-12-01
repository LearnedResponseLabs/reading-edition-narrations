/* Sitting 12: the plot. At n = 3 with two columns, the plane of the frame in ℝ³ (seen at 45° to its normal, as in
   sitting 10), the parallelogram of its two columns after the column change X, p as their cross product, p(MQ)
   scaled by the compound's top, and the line outside (the kernel of M, or the line of s); beside it, or across the
   width at other sizes, the top frame tilted by φ: the angle between the operator's image of p and p, and their
   quotient over the top, as φ runs from 0° to 90°; under them p and its image as paired bars, the pair basis's block
   picture and the line outside's angle to the frame. Every value is a floating-point decimal (sitting12.js, frames). */
(function (root) {
  'use strict';
  const {plots} = root.BoundaryGeometry || require('./geometry.js');
  const core = root.BoundaryCore || require('./core.js');
  const {plotDrawings, value} = root.BoundaryPlots || require('./plots.js');
  const {txt} = root.BoundaryVisual || require('./visual.js');
  const S = root.BoundarySitting12 || require('./sitting12.js');
  const ID = 's12-S112';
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
  const dot3 = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
  const cross3 = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
  const unit3 = a => { const r = Math.sqrt(dot3(a, a)); return a.map(x => x / r); };
  const len3 = a => Math.sqrt(dot3(a, a));

  // the operator's top, its action on p and the quotient, for a frame (floating point). lam is the top when it is
  // positive; when the operator is skew (r odd, or k odd) its top is 0, nothing is divided and the quotient is null.
  function action(st, fr) {
    const sets = S.combos(st.n, st.r), s = fr.s, odd = st.parity === 'odd';
    const D = sets.map(I => I.reduce((acc, i) => acc * s[i], 1));
    const Op = sets.map((I, a) => sets.map((J, b) => D[a] * D[b] * (odd ? S.signContracted(I, J) : S.signMinor(I, J))));
    const top = S.symTop(Op), op = Op.map(row => S.dot(row, fr.p));
    const big = Math.max(1, ...Op.flat().map(Math.abs)), lam = top > 1e-9 * big ? top : null;
    const pn = S.norm(fr.p), on = S.norm(op);
    const cos = pn > 1e-12 && on > 1e-12 * big ? S.dot(fr.p, op) / (pn * on) : null;
    return {sets, top, lam, op, angle: cos === null ? null : S.angleOf(fr.p, op),
            ratio: pn > 1e-12 && lam ? S.dot(fr.p, op) / (pn * pn) / lam : null};
  }

  plots[ID] = {
    viewBox: [360, 340],
    label: 'The plane of the frame with its parallelogram, its Plücker vector and the image under M; the tilted pair-basis frame’s angle and quotient; p beside its image; the pair basis’s blocks',
    sliders: [
      ...range(5).map(i => core.weight(i)),
      {key: 'phi', label: 'φ · tilt of the last column, °', name: 'φ', min: 0, max: 90, step: 45, fine: 0.5},
      {key: 'psi', label: 'ψ · turn of q₀, q₁, degrees', name: 'ψ', min: 0, max: 360, step: 90, fine: 0.5},
      {key: 'a', label: 'a · scale of q₀: det X = a', name: 'a', min: -2, max: 2, step: 0.5, fine: 0.01},
      {key: 'h', label: 'h · shear of q₁ along q₀', name: 'h', min: -2, max: 2, step: 0.5, fine: 0.01}
    ],
    weightsNote: 'Weights s₀ to s₄, positive: 0.2 to 3, exact at steps of 1/2; past n, unused',
    used: (key, st) => {
      const k0 = S.qCols(st), width = st.parity === 'odd' ? st.n - 1 : st.n;
      if (/^s\d$/.test(key)) return Number(key.slice(1)) < st.n;
      if (key === 'phi') return S.pairFrame(st) && k0 >= 1 && k0 < width;
      if (key === 'a') return k0 >= 1;
      return k0 >= 2;
    },
    calculate(st) {
      const fr = S.frames(st), act = action(st, fr), odd = st.parity === 'odd';
      // the pair-basis frame (this one, or the top frame for any other) tilted by φ from 0° to 90° in steps of 3°: the
      // angle and the quotient over the top
      const k0 = fr.k0, canTilt = k0 >= 1 && k0 < fr.width;
      const curve = canTilt ? range(31).map(t => {
        const f = S.frames({...st, frame: st.frame === 'lower' ? 'lower' : 'top', phi: 3 * t, psi: 0, a: 1, h: 0}), x = action(st, f);
        return {phi: 3 * t, angle: x.angle, ratio: x.ratio};
      }) : null;
      const three = st.n === 3 && st.r === 2;
      let space = null;
      if (three) {
        // the image Op (C₂(M)p = p(MQ) by S107, or Tp) in the same coordinates as p = f₀ × f₁: (x₁₂, −x₀₂, x₀₁)
        const f0 = fr.F0c, f = fr.Fc, x = act.op.map(v => v / (act.lam || 1));
        const outside = odd ? fr.line : unit3(fr.s.map((v, i) => (i % 2 ? -1 : 1) / v));
        space = {f0, f, p: cross3(f[0], f[1]), pM: [x[2], -x[1], x[0]], outside, normal: cross3(f0[0], f0[1])};
      }
      // the angle between the line outside (k, or s) and the span of Q's own columns
      const out = odd ? fr.s : st.n % 2 ? fr.s.map((x, i) => (i % 2 ? -1 : 1) / x) : null;
      let lineAngle = null;
      if (out && k0) {
        const basis = [];
        for (const col of fr.Qc) {
          const w = col.map((x, i) => x - basis.reduce((acc, b) => acc + S.dot(b, col) * b[i], 0));
          if (S.norm(w) > 1e-9 * Math.max(1, S.norm(col))) basis.push(w.map(x => x / S.norm(w)));
        }
        const o2 = out.map(x => x / S.norm(out)), inPlane = range(st.n).map(i => basis.reduce((acc, b) => acc + S.dot(b, o2) * b[i], 0));
        lineAngle = S.norm(inPlane) <= 1e-12 ? 90 : S.angleOf(inPlane, o2);
      }
      // S119's and S080's hypothesis at this frame (IsTopEigenspace (gram A) Q, sitting12.js topFrame) and whether the
      // statement applies (S119 also needs r < n)
      const tf = S.topFrame(st, fr), applies = odd ? tf.holds : st.n % 2 ? tf.holds && st.r < st.n : null;
      return {n: st.n, r: st.r, parity: st.parity, frame: st.frame, phi: st.phi, k0, canTilt, three, space, curve, lineAngle,
              topFrame: tf.holds, applies,
              sets: act.sets.map(I => I.join('')), p: fr.p, op: act.op, top: act.top, lam: act.lam, angle: act.angle, ratio: act.ratio,
              sigma: fr.sigma, width: fr.width, h: fr.h, rows: st.rows ? st.rows.split(',').join('') : ''};
    }
  };
  core.scenes[ID].plot = plots[ID];

  // ---- n = 3, two columns: the plane, seen at 45° to its normal ----
  // An orthographic view that depends on the plane of F₀ (the frame before X) only, so the column change moves the
  // frame inside a still picture: d = cos 45° · n̂ + sin 45° · t, with n̂ the unit normal f₀₀ × f₀₁ (continuous in φ and
  // the weights) and t the part in the plane of a fixed vector V = (2, 1, 2) (or (1, −2, 2) when V lies within 17° of
  // n̂); "up" is the part of e₂ perpendicular to d. The plane's unit circle is then an ellipse with axes 1 and
  // cos 45° ≈ 0.71 at every state. Returns the images of e₀, e₁, e₂ on the screen (x right, y down), per unit length.
  const TILT = 45 * Math.PI / 180, OUTSIDE = 1.5;
  function view(normal) {
    const nh = unit3(normal);
    let V = [2, 1, 2], k = dot3(V, nh);
    if (len3(V.map((x, i) => x - k * nh[i])) < 0.3 * len3(V)) { V = [1, -2, 2]; k = dot3(V, nh); }
    const t = unit3(V.map((x, i) => x - k * nh[i]));
    const d = nh.map((x, i) => Math.cos(TILT) * x + Math.sin(TILT) * t[i]);
    let up = [0, 0, 1].map((x, i) => x - d[2] * d[i]);
    if (len3(up) < 1e-6) up = [1, 0, 0].map((x, i) => x - d[0] * d[i]);
    up = unit3(up);
    const right = cross3(up, d);
    return [0, 1, 2].map(i => [right[i], -up[i]]);
  }

  function perspective(o, cx, cy, box) {
    const sp = o.space, odd = o.parity === 'odd';
    const E = view(sp.normal);
    const reach = Math.max(1.2, OUTSIDE, ...sp.f.map(len3), len3(sp.p), len3(sp.pM));
    const S0 = 62 / reach;
    const P = v => [cx + S0 * (v[0] * E[0][0] + v[1] * E[1][0] + v[2] * E[2][0]),
                    cy + S0 * (v[0] * E[0][1] + v[1] * E[1][1] + v[2] * E[2][1])];
    // every label goes where it covers no other label and no arrow, near its point, inside the box
    const boxes = [], arrows = [];
    const sample = ([x1, y1, x2, y2], b) => {
      for (let t = 0; t <= 1.0001; t += 0.04) {
        const x = x1 + t * (x2 - x1), y = y1 + t * (y2 - y1);
        if (x > b.l && x < b.r && y > b.t && y < b.b) return true;
      }
      return false;
    };
    const wide = (b, d) => ({l: b.l - d, r: b.r + d, t: b.t - d, b: b.b + d});
    const free = b => !boxes.some(q => !(b.r < q.l || b.l > q.r || b.b < q.t || b.t > q.b)) && !arrows.some(s => sample(s, wide(b, 4)));
    const label = (id, [ax, ay], text, [dx, dy]) => {
      const w = text.length * 5.4 + 2, a0 = Math.atan2(dy, dx), tries = [];
      for (const r of [9, 13, 18, 24, 30, 38]) for (const k of [0, 1, -1, 2, -2, 3, -3, 4, 0.5, -0.5, 1.5, -1.5, 2.5, -2.5, 3.5, -3.5]) {
        const a = a0 + k * Math.PI / 4, x = ax + r * Math.cos(a), y = ay + r * Math.sin(a);
        const b = {l: x - w / 2, r: x + w / 2, t: y - 6.6, b: y + 6.6};
        if (b.l >= box.l && b.r <= box.r && b.t >= box.t && b.b <= box.b) tries.push([x, y, b]);
      }
      const cost = b => boxes.reduce((s, q) => s + Math.max(0, Math.min(b.r, q.r) - Math.max(b.l, q.l)) *
                                                   Math.max(0, Math.min(b.b, q.b) - Math.max(b.t, q.t)), 0) +
                        100 * arrows.filter(s => sample(s, wide(b, 4))).length;
      const pickT = tries.find(([, , b]) => free(b)) || tries.reduce((best, tr) => cost(tr[2]) < cost(best[2]) ? tr : best, tries[0]);
      const [x, y, b] = pickT || [ax, ay, {l: ax, r: ax, t: ay, b: ay}];
      boxes.push(b);
      return txt(id, c(x), c(y), text, 'tiny', 'middle');
    };
    let svg = '', texts = '';
    const tips = range(3).map(i => { const e = [0, 0, 0]; e[i] = 1.15; return P(e); });
    tips.forEach(([x, y], i) => { svg += line(cx, cy, x, y, `p12-axis-${i}`, 'axis-line faint-axis'); });
    // the plane of F₀: its unit circle, from an orthonormal pair of the plane
    const a = unit3(sp.f0[0]), bb = unit3(cross3(sp.normal, a));
    const rim = range(49).map(t => { const th = 2 * Math.PI * t / 48; return P(a.map((x, i) => Math.cos(th) * x + Math.sin(th) * bb[i])); });
    svg += mark('polygon', `points="${rim.map(p => p.map(c).join(',')).join(' ')}"`, 'p12-plane-label', 'plane-disk', 'plot-plane');
    // the parallelogram of the two columns after X (its area is |p|)
    const [f0, f1] = sp.f, corners = [[0, 0, 0], f0, f0.map((x, i) => x + f1[i]), f1].map(P);
    if (len3(sp.p) > 1e-9) svg += mark('polygon', `points="${corners.map(p => p.map(c).join(',')).join(' ')}"`, 'p12-par-label', 'parallelogram',
                                       'plot-parallelogram', 'S109-line premise-hQ');
    // its two far edges are kept clear of labels too
    arrows.push([...corners[1], ...corners[2]], [...corners[2], ...corners[3]]);
    // the line outside: the kernel of M (even) or the line of s (odd), from −1.5 to 1.5
    const [l0, l1] = [P(sp.outside.map(x => -OUTSIDE * x)), P(sp.outside.map(x => OUTSIDE * x))];
    svg += line(l0[0], l0[1], l1[0], l1[1], 'p12-out-label', 'out-line', 'kernel-line-3d', 'kernel-line premise-hrn premise-hkn');
    arrows.push([l0[0], l0[1], l1[0], l1[1]]);
    const [u, v, p, pM] = [P(f0), P(f1), P(sp.p), P(sp.pM)];
    svg += arrow(cx, cy, u[0], u[1], 'p12-u-label', 'vec frame-vec', 'plot-column-0');
    svg += arrow(cx, cy, v[0], v[1], 'p12-v-label', 'vec frame-vec', 'plot-column-1');
    svg += arrow(cx, cy, pM[0], pM[1], 'p12-pm-label', 'vec pm-vec', 'plot-pmq', odd ? 'S112-line premise-hEigen' : 'S107-line premise-hInv');
    svg += arrow(cx, cy, p[0], p[1], 'p12-p-label', 'vec p-vec', 'plot-p', 'S096-line');
    arrows.push([cx, cy, u[0], u[1]], [cx, cy, v[0], v[1]], [cx, cy, p[0], p[1]], [cx, cy, pM[0], pM[1]]);
    const away = q => [q[0] - cx || 1, q[1] - cy];
    // the columns first, then p, then the image (often short, so its label goes where there is room)
    texts += label('p12-u-label', u, odd ? 's/‖s‖' : 'q₀', away(u));
    texts += label('p12-v-label', v, odd ? 'q₀' : 'q₁', away(v));
    texts += label('p12-p-label', p, 'p', away(p));
    texts += label('p12-pm-label', pM, (odd ? 'Tp' : 'p(MQ)') + (o.lam ? (odd ? '/L' : '/λ') : ''), away(pM));
    texts += label('p12-out-label', l1, odd ? 's' : 'ker M', away(l1));
    tips.forEach((q, i) => { texts += label(`p12-axis-${i}`, q, 'e' + sub(i), away(q)); });
    svg += texts;
    svg += txt('p12-plane-label', box.l, box.b + 10, `p drawn as ${odd ? 'f₀ × f₁' : 'q₀ × q₁'} = (p₁₂, −p₀₂, p₀₁)`, 'tiny');
    svg += txt('p12-par-label', box.l, box.b + 23, 'shaded: the columns, area |p|', 'tiny');
    return region('perspective', svg);
  }

  // ---- the pair frame (frame top, or lower) tilted by φ: the angle between Op and p, and the quotient over the top ----
  // The chart spans x0 to x1 (axes from x0 + 14), its heading at y = 12, the curves between y = 30 and y = 120, the key
  // and the reading under the axis.
  function tiltChart(o, x0, x1) {
    const op = o.parity === 'odd' ? 'T' : `C${sub(o.r)}(M)`, X0 = x0 + 14, X1 = x1 - 8, Y0 = 30, Y1 = 118;
    let svg = txt('p12-tilt-heading', x0, 12, `Tilting the ${o.frame === 'lower' ? 'lower ' : ''}pair frame by φ`, 'heading small-heading');
    if (!o.curve) {
      svg += txt('p12-tilt-note', x0, 34, o.k0 === 0 ? 'Q has no columns to tilt' : 'Q₀ is every column of the pair', 'tiny');
      if (o.k0) svg += txt('p12-tilt-note-2', x0, 47, 'basis: nothing to tilt toward', 'tiny');
      return region('tilt', svg);
    }
    const px = phi => X0 + (X1 - X0) * phi / 90, py = y => Y1 - (Y1 - Y0) * Math.max(0, Math.min(1, y));
    svg += line(X0, Y1, X1, Y1, 'p12-tilt-axis', 'axis-line') + line(X0, Y0, X0, Y1, 'p12-tilt-axis', 'axis-line');
    svg += txt('p12-tilt-axis', X0, Y1 + 9, '0°', 'tiny', 'start') + txt('p12-tilt-axis-90', X1, Y1 + 9, '90°', 'tiny', 'end');
    svg += txt('p12-tilt-phi', (X0 + X1) / 2, Y1 + 9, 'φ', 'tiny', 'middle');
    svg += txt('p12-tilt-one', X0 - 3, Y0, '1', 'tiny', 'end') + txt('p12-tilt-zero', X0 - 3, Y1, '0', 'tiny', 'end');
    const path = key => o.curve.filter(pt => pt[key] !== null).map(pt => c(px(pt.phi)) + ',' + c(py(key === 'angle' ? pt.angle / 90 : pt.ratio))).join(' ');
    svg += mark('polyline', `points="${path('angle')}"`, 'p12-angle-label', 'curve angle-curve', 'angle-curve', 'S112-line premise-hInv premise-hEigen');
    if (o.lam) svg += mark('polyline', `points="${path('ratio')}"`, 'p12-ratio-label', 'curve ratio-curve', 'ratio-curve', 'S112-line');
    svg += line(x0, Y1 + 23, x0 + 14, Y1 + 23, 'p12-angle-label', 'curve angle-curve') + txt('p12-angle-label', x0 + 18, Y1 + 23, `angle(${op}p, p) ÷ 90°`, 'tiny');
    svg += o.lam ? line(x0, Y1 + 36, x0 + 14, Y1 + 36, 'p12-ratio-label', 'curve ratio-curve') +
                   txt('p12-ratio-label', x0 + 18, Y1 + 36, `pᵀ${op}p ÷ pᵀp ÷ ${shown(o.lam)}`, 'tiny')
                 : txt('p12-ratio-label', x0, Y1 + 36, (o.parity === 'odd' ? (o.r - 1) % 2 : o.r % 2) ? `${op} is skew, its top 0: no quotient`
                                                                                                : `${op}’s top is 0: no quotient`, 'tiny');
    const reading = `angle ${o.angle === null ? '—' : shown(o.angle) + '°'}, ratio ${o.ratio === null ? '—' : shown(o.ratio)}`;
    // the reading on one line across the width; in the chart beside the plane (x0 > 12, 156 wide) on two, as one line
    // ran past the plot's right edge there (round 2, squeeze12's plot rows: 181.8 wide at φ = 88°)
    const pair = o.frame === 'top' || o.frame === 'lower', head = pair ? `at φ = ${shown(o.phi)}°:` : 'this frame:';
    if (pair) {
      const x = px(o.phi);
      svg += line(x, Y0, x, Y1, 'p12-now', 'guide', 'tilt-now');
      if (o.angle !== null) svg += dot(x, py(o.angle / 90), 3.2, 'p12-now', 'point', 'tilt-angle');
      if (o.ratio !== null) svg += dot(x, py(o.ratio), 3.2, 'p12-now', 'point ratio-point', 'top-level', 'premise-hTop');
    }
    svg += x0 > 12 ? txt('p12-now', x0, Y1 + 49, head, 'tiny') + txt('p12-now-2', x0, Y1 + 62, reading, 'tiny')
                   : txt('p12-now', x0, Y1 + 49, `${head} ${reading}`, 'tiny');
    return region('tilt', svg);
  }

  // ---- p and Op/top as paired bars, by rows I ----
  function pairedBars(o, Y) {
    const f = o.parity === 'odd' ? 'F' : 'Q';
    const im = o.parity === 'odd' ? 'Tp' : `C${sub(o.r)}(M)p`;
    let svg = txt('p12-bars-heading', 12, Y, o.lam ? `p(${f}) and ${im} ÷ ${shown(o.lam)}, by rows I` : `p(${f}) and ${im} (top 0), by rows I`,
                  'heading small-heading');
    svg += txt('p12-bars-key', 348, Y, 'left p, right image', 'tiny', 'end');
    const count = o.sets.length, bw = 336 / count, zero = Y + 30;
    const scaled = o.op.map(x => x / (o.lam || 1));
    const most = Math.max(1e-12, ...o.p.map(Math.abs), ...scaled.map(Math.abs));
    const below = [...o.p, ...scaled].some(v => v < -1e-12 * most);
    svg += line(12, zero, 348, zero, 'p12-bars-heading', 'axis-line');
    o.sets.forEach((key, i) => {
      const cx = 12 + bw * (i + 0.5), w = Math.min(8, bw * 0.3), lab = `p12-bar-${i}`;
      const bar = (x, v, cls) => {
        const hgt = Math.max(1, 17 * Math.abs(v) / most);
        return mark('rect', `x="${c(x)}" y="${c(v >= 0 ? zero - hgt : zero)}" width="${c(w)}" height="${c(hgt)}"`, lab, cls);
      };
      svg += `<g data-geometry="plot-minor-${key}" data-link="minor-${key}"${o.rows === key ? ' class="picked-pair"' : ''}>` +
             bar(cx - w - 0.5, o.p[i], 'pbar') + bar(cx + 0.5, scaled[i], 'qbar') + '</g>';
      svg += txt(lab, cx, zero + (below ? 26 : 10), key, 'tiny bar-key', 'middle');
    });
    return region('paired-bars', svg);
  }

  // ---- the pair basis: UᵀAU = pairBlock(σ) as a block picture ----
  function blocks(o, x0, y0) {
    const w = o.width, cs = Math.min(11, 56 / w);
    let svg = txt('p12-pair-heading', x0, y0, 'The pair basis', 'heading small-heading');
    const top = y0 + 9;
    range(w).forEach(i => range(w).forEach(j => {
      const a = i % 2 === 0 && i + 1 === j && i / 2 < o.h ? 1 : j % 2 === 0 && j + 1 === i && j / 2 < o.h ? -1 : 0;
      const cls = 'block-cell' + (a > 0 ? ' plus' : a < 0 ? ' minus' : '');
      svg += mark('rect', `x="${c(x0 + j * cs)}" y="${c(top + i * cs)}" width="${c(cs - 1)}" height="${c(cs - 1)}"`, 'p12-pair-heading', cls);
    }));
    const right = x0 + w * cs + 8;
    svg += txt('p12-pair-what', right, top + 5, o.parity === 'odd' ? 'VᵀKV = pairBlock(σ)' : 'UᵀMU = pairBlock(σ)', 'tiny');
    o.sigma.forEach((v, a) => { svg += txt(`p12-sigma-${a}`, right, top + 18 + 13 * a, `σ${sub(a)} = ${shown(v)}`, 'tiny'); });
    svg += txt('p12-pair-open', right, top + 18 + 13 * o.sigma.length, 'S120, S121: open', 'tiny warn');
    return `<g data-geometry-group="plot-pair" data-region="plot-pair" data-link="pair">${svg}</g>`;
  }

  // ---- the line outside the frame and its angle to the span of Q's own columns ----
  function outsideLine(o, x0, y0) {
    const odd = o.parity === 'odd';
    let svg = txt('p12-outside-heading', x0, y0, odd ? 'The line of s' : 'The kernel of M', 'heading small-heading');
    // what the kernel statement says here: S080 (odd) or S119 (even, n odd) applies, or does not and why
    const S = odd ? 'S080' : 'S119', G = odd ? 'KᵀK' : 'MᵀM', x = odd ? 's' : 'k';
    const rows = o.lineAngle === null
      ? [odd || o.n % 2 ? 'Q has no columns of its own' : 'n even: the kernel is 0']
      : [`angle(${x}, span Q) = ${shown(o.lineAngle)}°`,
         ...(o.applies ? [`${S}: Q is a strict top frame`, `of ${G}${odd ? '' : ' and r < n'}, so ${x} ⟂ Q`]
           : !odd && o.r >= o.n ? [`${S} does not apply: r = n`, ...(o.topFrame ? [] : ['and Q is not a strict top frame'])]
           : [`${S} does not apply: Q is not`, `a strict top frame of ${G}`])];
    rows.forEach((t, i) => { svg += txt(`p12-outside-${i}`, x0, y0 + 14 + 13 * i, t, 'tiny'); });
    return `<g data-geometry-group="plot-outside" data-region="plot-outside" data-link="kernel-line premise-hrn premise-hkn">${svg}</g>`;
  }

  function drawS112plot(o) {
    let svg = '';
    if (o.three) {
      svg += txt('p12-space-heading', 12, 12, 'The plane of ' + (o.parity === 'odd' ? 'F' : 'Q') + ' in ℝ³', 'heading small-heading');
      svg += perspective(o, 96, 92, {l: 12, r: 180, t: 20, b: 160});
      svg += tiltChart(o, 196, 352);
    } else {
      svg += tiltChart(o, 12, 352);
    }
    svg += pairedBars(o, 204);
    svg += blocks(o, 12, 276);
    svg += outsideLine(o, 196, 276);
    return svg;
  }
  plotDrawings[ID] = drawS112plot;
})(globalThis);
