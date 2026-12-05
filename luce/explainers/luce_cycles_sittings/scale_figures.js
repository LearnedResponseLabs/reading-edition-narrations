(function (root) {
  'use strict';
  const esc = s => String(s).replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('"', '&quot;');
  const fmt = x => Number.isInteger(x) ? String(x) : Number(x.toPrecision(4)).toString();
  const text = (x, y, s, cls = '', anchor = 'start') => `<text x="${x}" y="${y}" class="scale-text ${cls}" text-anchor="${anchor}">${esc(s)}</text>`;
  const rect = (x, y, w, h, cls = '') => `<rect x="${x}" y="${y}" width="${w}" height="${h}" class="scale-${cls}"/>`;
  const line = (x, y, x2, y2, cls = '') => `<line x1="${x}" y1="${y}" x2="${x2}" y2="${y2}" class="scale-${cls}"/>`;
  const group = (id, body) => `<g data-light="${id}">${body}</g>`;
  function lines(x, y, s, max = 45, cls = '') {
    let row = '', out = '', i = 0;
    for (const word of s.split(' ')) {
      if ((row + word).length > max && row) { out += text(x, y + 18 * i++, row, cls); row = ''; }
      row += (row ? ' ' : '') + word;
    }
    return out + text(x, y + 18 * i, row, cls);
  }
  const size = narrow => narrow ? 390 : 740;
  const shell = (w, title, subtitle) => rect(0, 0, w, 650, 'paper') +
    lines(15, 26, title, w < 400 ? 36 : 75, 'title') + lines(15, 65, subtitle, w < 400 ? 47 : 92, 'muted');
  const out = (w, body, h = 650) => ({width: w, height: h, drawing: `<g class="scale-figure">${body}</g>`});
  function bars(values, x, y, width, height, max, labels, id, cls = 'bar', labelStyle = 'small') {
    const step = width / values.length;
    return group(id, values.map((v, i) => rect(x + i * step + 2, y + height - height * v / max,
      Math.max(1, step - 4), height * v / max, cls) + text(x + (i + .5) * step, y + height + 18, labels[i], labelStyle, 'middle') +
      text(x + (i + .5) * step, y + height - height * v / max - 5, fmt(v), labelStyle, 'middle')).join('') +
      line(x, y + height, x + width, y + height, 'axis'));
  }
  function resultPanel(w, narrow, second = false, phoneOffset = 214) {
    const offset = second && !narrow ? w / 2 + 5 : 0;
    const yOffset = second && narrow ? phoneOffset : 0;
    const width = narrow ? w : w / 2 - 5;
    return {x: x => offset + x, y: y => yOffset + y, width,
      label: (x, y, s, cls = '', anchor = 'start') => text(offset + x, yOffset + y, s, cls, anchor)};
  }
  function resultAxes(panel, {xTicks, yTicks, xMap, yMap, top = 82, bottom = 170, xTitle}) {
    const left = panel.x(49), right = panel.x(panel.width - 24);
    const start = panel.y(top), end = panel.y(bottom);
    const tx = x => left + (right - left) * xMap(x);
    const ty = y => end - (end - start) * yMap(y);
    let drawing = yTicks.map(t => line(left, ty(t), right, ty(t), 'axis') +
      text(left - 7, ty(t) + 4, fmt(t), 'small', 'end')).join('');
    drawing += line(left, start, left, end, 'axis');
    for (const t of xTicks) {
      drawing += line(tx(t), end, tx(t), end + 4, 'axis') + text(tx(t), end + 18, fmt(t), 'small', 'middle');
    }
    drawing += text((left + right) / 2, end + 35, xTitle, 'muted', 'middle');
    return {left, right, start, end, tx, ty, drawing};
  }
  const logBetween = (value, min, max) => Math.log(value / min) / Math.log(max / min);
  function resultCurve(axes, name, fn, min, max, corner) {
    const samples = Array.from({length: 65}, (_, i) => min * (max / min) ** (i / 64));
    if (corner !== undefined) samples.push(corner);
    samples.sort((a, b) => a - b);
    const d = samples.map((x, i) => `${i === 0 ? 'M' : 'L'} ${axes.tx(x)} ${axes.ty(fn(x))}`).join(' ');
    return `<path data-result-curve="${name}" d="${d}" fill="none" stroke="var(--grow)" stroke-width="2.5"/>`;
  }
  function resultCursor(axes, name, x, y) {
    return line(axes.tx(x), axes.start - 3, axes.tx(x), axes.end, 'reference') +
      `<circle data-result-cursor="${name}" cx="${axes.tx(x)}" cy="${axes.ty(y)}" r="4.5" class="scale-affected" stroke="var(--paper)" stroke-width="1.5"/>`;
  }
  function scale(input, data, narrow) {
    const w = narrow ? 360 : size(false), h = narrow ? 520 : 302, v = data.numbers;
    const left = resultPanel(w, narrow), right = resultPanel(w, narrow, true);
    const finite = resultAxes(left, {xTicks: data.means.map((_, i) => i + 1), yTicks: [0, v.n / 2, v.n],
      xMap: s => (s - .5) / v.n, yMap: length => length / v.n, xTitle: 'Label s'});
    const gap = (finite.right - finite.left) / v.n;
    const scaleY = finite.ty(v.scale);
    const expected = data.means.map((mean, i) => {
      const s = i + 1, x = finite.tx(s), y = finite.ty(mean), marked = s === v.mark;
      return `<g data-tagged-label="${s}"><title>Label ${s}: expected length ${fmt(mean)}</title>` +
        rect(x - gap * .29, y, gap * .58, finite.end - y, marked ? 'affected' : 'bar') + '</g>';
    }).join('');
    let b = rect(0, 0, w, h, 'paper') + text(15, 25, 'Cycle scale', 'title');
    b += group('means', left.label(15, 58, 'Expected cycle length by label') + finite.drawing + expected +
      left.label(15, 224, `Exact finite law · marked s = ${v.mark}`, 'muted') +
      left.label(15, 241, `Marked expectation = ${fmt(v.expected)}`, 'muted'));
    // The finite reference is the same scale multiplied by n, with neither theorem constant chosen.
    const coeff = lambda => Math.min(1, 1 / lambda);
    const curve = resultAxes(right, {xTicks: [.01, .1, 1, 10], yTicks: [0, .5, 1],
      xMap: x => logBetween(x, .005, 10), yMap: y => y, xTitle: 'λ = n d²  (log scale)'});
    b += group('scale', line(finite.left, scaleY, finite.right, scaleY, 'reference') +
      right.label(15, 58, 'Reference scale as a fraction of n') + curve.drawing +
      resultCurve(curve, 'cycle-scale', coeff, .005, 10, 1) +
      resultCursor(curve, 'cycle-scale', v.nd2, v.scale / v.n) +
      right.label(15, 224, `min(1, 1/λ) = ${fmt(v.scale / v.n)} at λ = ${fmt(v.nd2)}`, 'muted') +
      right.label(15, 241, `Dashed bar-chart line: min(n, d⁻²) = ${fmt(v.scale)}`, 'muted'));
    const foot = narrow ? 483 : 268;
    b += group('constants', text(15, foot, 'a × scale ≤ expected length ≤ A × scale', 'compact') +
      text(15, foot + 17, 'The same symbolic a and A cover every case.', 'muted'));
    return out(w, b, h);
  }
  function micro(input, data, narrow) {
    const w = size(narrow), v = data.numbers, h = 658;
    const cls = narrow ? 'compact' : '', colors = ['#2c736b', '#986021'];
    const parts = [Math.ceil(v.n / 2), Math.floor(v.n / 2)];
    let b = rect(0, 0, w, h, 'paper') +
      text(15, 25, 'From tagged cycles to the largest cycle', 'title') +
      text(15, 49, 'Two cycles → two squares → a largest-cycle bound', cls);
    let identity = text(18, 79, 'Supplied partition — an illustration, not a Luce draw', 'muted');
    let firstLabel = 1;
    parts.forEach((length, j) => {
      const cy = 131 + 96 * j, cx = narrow ? 52 : 100, radius = narrow ? 24 : 30;
      const gx = narrow ? 145 : 280, cell = narrow ? 15 : 18, side = length * cell;
      const gy = cy - side / 2, labelX = narrow ? 225 : 435, color = colors[j];
      identity += `<g data-cycle-length="${length}">` +
        `<circle cx="${cx}" cy="${cy}" r="${radius}" fill="none" stroke="${color}" stroke-width="2"/>`;
      // A direction arrow between two neighbouring nodes, also for a singleton loop.
      const angle = -Math.PI / 2 + Math.PI / length;
      const ax = cx + radius * Math.cos(angle), ay = cy + radius * Math.sin(angle);
      identity += `<path d="M -4 -4 L 5 0 L -4 4 Z" fill="${color}" transform="translate(${ax} ${ay}) rotate(${angle * 180 / Math.PI + 90})"/>`;
      for (let k = 0; k < length; k++) {
        const a = -Math.PI / 2 + 2 * Math.PI * k / length;
        const x = cx + radius * Math.cos(a), y = cy + radius * Math.sin(a);
        identity += `<circle cx="${x}" cy="${y}" r="9" fill="var(--paper, #faf9f5)" stroke="${color}" stroke-width="1.5"/>` +
          text(x, y + 4, firstLabel + k, 'small', 'middle');
      }
      firstLabel += length;
      identity += line(cx + radius + 18, cy, gx - 13, cy, 'axis') +
        `<path d="M ${gx - 19} ${cy - 4} L ${gx - 13} ${cy} L ${gx - 19} ${cy + 4}" fill="none" stroke="${color}"/>`;
      for (let row = 0; row < length; row++) for (let col = 0; col < length; col++) {
        identity += `<rect data-count-cell="${j}" x="${gx + col * cell}" y="${gy + row * cell}" width="${cell}" height="${cell}" fill="${color}" fill-opacity=".18" stroke="${color}" stroke-width=".8"/>`;
      }
      identity += text(labelX, cy - 14, `${length} labels`, cls) +
        text(labelX, cy + 5, `each contributes ${length}`, cls) +
        text(labelX, cy + 24, `${length} × ${length} = ${length ** 2}`, cls) + '</g>';
    });
    identity += text(18, 298, `L₁² = ${v.exampleLargestSquared} ≤ Σ Lⱼ² = ${v.exampleSquareSum}`, cls) +
      text(18, 319, `Σ over labels |Cₛ| = ${v.exampleLabelSum}  (one row per label)`, cls);
    b += group('identity', identity);

    // At k/n the strict tail excludes length k. Horizontal steps, open right ends,
    // and filled left ends show the true finite law without smoothing its jumps.
    const left = 45, right = w - 25, top = 382, bottom = 522;
    const tx = x => left + (right - left) * x, ty = y => bottom - (bottom - top) * y;
    const tails = Array.from({length: v.n + 1}, (_, k) => data.rows.reduce((s, row) => s + (row.largest > k ? row.p : 0), 0));
    let tail = text(18, 351, 'Exact finite tail: Pr(L₁ / n > x)', cls) +
      text(18, 372, 'All permutations, weighted by the finite Luce law', 'muted');
    for (const y of [0, .5, 1]) tail += line(left, ty(y), right, ty(y), 'axis') + text(left - 8, ty(y) + 4, fmt(y), 'small', 'end');
    for (const x of [0, .25, .5, .75, 1]) tail += line(tx(x), bottom, tx(x), bottom + 4, 'axis') + text(tx(x), bottom + 18, fmt(x), 'small', 'middle');
    for (let k = 0; k < v.n; k++) {
      tail += `<path data-tail-step="${k}" d="M ${tx(k / v.n)} ${ty(tails[k])} H ${tx((k + 1) / v.n)}" fill="none" stroke="${colors[0]}" stroke-width="2.5"/>` +
        `<circle cx="${tx((k + 1) / v.n)}" cy="${ty(tails[k])}" r="3" fill="var(--paper, #faf9f5)" stroke="${colors[0]}" stroke-width="1.5"/>` +
        `<circle cx="${tx(k / v.n)}" cy="${ty(tails[k])}" r="2.5" fill="${colors[0]}"/>`;
    }
    tail += `<circle cx="${tx(1)}" cy="${ty(0)}" r="2.5" fill="${colors[0]}"/>`;
    b += group('tail', tail);
    b += group('threshold',
      `<line data-epsilon-cutoff="true" x1="${tx(v.epsilon)}" y1="${top - 3}" x2="${tx(v.epsilon)}" y2="${bottom}" class="scale-cursor"/>` +
      `<circle data-selected-tail="true" cx="${tx(v.epsilon)}" cy="${ty(v.tail)}" r="5" fill="var(--warm, #b66c28)" stroke="var(--paper, #faf9f5)" stroke-width="1.5"/>` +
      text(18, 568, `ε = ${fmt(v.epsilon)}; ε n = ${fmt(v.epsilon * v.n)}; tail = ${fmt(v.tail)}`, cls));
    b += group('coefficient',
      text(18, 595, `1 / (ε² n d²) = ${fmt(v.coefficient)}`, cls) +
      text(18, 615, 'The theorem bound is A times this coefficient.', cls));
    b += text(18, 644, 'A is unspecified; the finite curve does not fit A.', 'muted');
    return out(w, b, h);
  }
  function windowPartition(input, data, narrow) {
    const w = narrow ? 360 : size(false), h = narrow ? 607 : 354, v = data.numbers;
    const left = resultPanel(w, narrow), right = resultPanel(w, narrow, true, 250);
    let b = rect(0, 0, w, h, 'paper') + text(15, 25, 'Why large cycles persist', 'title');
    const massX = 16, massWidth = left.width - 32, side = 136, squareY = 142;
    let offset = 0, strip = '', squares = '';
    for (const [i, p] of data.parts.entries()) {
      const fill = i === 0 ? 'bar' : 'piece';
      const label = left.label(massX + (offset + p / 2) * massWidth, 103, ['x₁', 'x₂', 'x₃'][i], 'small', 'middle');
      strip += `<g data-ranked-mass="${i + 1}"><title>Mass ${fmt(p)}</title>` +
        rect(massX + offset * massWidth, 86, p * massWidth, 24, fill) +
        (i === 0 ? `<g style="color:var(--paper)">${label}</g>` : label) + '</g>';
      const x = massX + offset * side, y = squareY + offset * side;
      squares += `<g data-mass-square="${i + 1}"><title>Side ${fmt(p)}; area ${fmt(p * p)}</title>` +
        rect(x, y, p * side, p * side, fill) + '</g>';
      offset += p;
    }
    b += group('partition', left.label(15, 58, 'Supplied ranked partition') + strip +
      left.label(15, 77, 'Three chosen masses · total = 1', 'muted'));
    b += group('squares', left.label(15, 131, 'Area of squares with sides xⱼ') +
      rect(massX, squareY, side, side, 'cell') + squares +
      left.label(167, 155, `Area Ψ = ${fmt(v.psi)}`, 'compact') +
      left.label(167, 177, `Largest mass x₁ = ${fmt(v.largest)}`, 'compact') +
      left.label(167, 202, 'xⱼ² ≤ x₁ × xⱼ', 'compact') +
      left.label(167, 224, 'Σ xⱼ = 1, so Ψ ≤ x₁.', 'compact') +
      left.label(167, 249, 'A positive Ψ gives a cycle', 'muted') +
      left.label(167, 266, 'of size at least Ψ × n.', 'muted'));
    const coeff = k => Math.min(1, 1 / k ** 2);
    const curve = resultAxes(right, {xTicks: [.25, .5, 1, 2, 5], yTicks: [0, .5, 1],
      xMap: k => logBetween(k, .25, 5), yMap: y => y, xTitle: 'Critical coordinate κ  (log scale)'});
    b += group('critical', right.label(15, 58, 'Coefficient of the positive lower bound') + curve.drawing +
      resultCurve(curve, 'window', coeff, .25, 5, 1) +
      resultCursor(curve, 'window', v.kappa, coeff(v.kappa)) +
      right.label(15, 222, `λₙ → κ² = ${fmt(v.lambda)}; m = min(1, κ⁻²) = ${fmt(coeff(v.kappa))}`, 'muted') +
      right.label(15, 244, 'D1 · Eventually E Ψ ≥ a m / 2.', 'compact') +
      right.label(15, 263, 'With ε = a m / 4, X = L₁/n gives', 'compact') +
      right.label(15, 282, '2ε ≤ E X ≤ ε + Pr(X ≥ ε).', 'compact'));
    b += group('pd-reference', right.label(15, 307, 'D2 · limsup E Ψ ≤ A / κ²; PD(1) has E Ψ = ½.', 'compact') +
      right.label(15, 326, 'Exclusion here requires κ > κ₀.', 'compact') +
      right.label(15, 343, 'A and κ₀ are unspecified.', 'muted'));
    return out(w, b, h);
  }
  function regime(input, data, narrow) {
    const w = size(narrow), v = data.numbers, ready = Boolean(data.distribution);
    const sim = data.distribution || {samples: 512, first: [], last: [], theory: data.theory || []};
    const cls = narrow ? 'compact' : '', height = narrow ? 985 : 885;
    const definitions = [
      ['Power sequence: βₙ = b n^α', 'λₙ = b² n^(2α − 1); α = ½ gives λₙ = b².'],
      ['Odd n: βₙ = b √n; even n: βₙ = b n^α', 'λₙ = b² on odd n; b² n^(2α − 1) on even n.'],
      ['Powers of 2: βₙ = b √n; otherwise βₙ = b n^α', 'λₙ = b² at powers of 2; b² n^(2α − 1) otherwise.']
    ][input.kind];
    let b = `<g data-regime-ready="${ready}">` + rect(0, 0, w, height, 'paper') + text(15, 25, 'From Luce cycle sizes to PD(1)', 'title');
    b += `<g data-sequence-definition="true">` + text(18, narrow ? 48 : 60, definitions[0], cls) +
      text(18, narrow ? 68 : 85, definitions[1], cls) + '</g>';
    const firstColor = '#2c736b', lastColor = '#956021';
    const legend = (x, y, label, color, dash = '') => `<line x1="${x}" y1="${y - 4}" x2="${x + 24}" y2="${y - 4}" stroke="${color}" stroke-width="2.5" stroke-dasharray="${dash}"/>` + text(x + 32, y, label, cls);
    const distributionLegend = (
      (!narrow ? text(18, 126, 'Distribution of the largest cycle fraction', 'title') : '') +
      legend(18, narrow ? 96 : 156, 'PD(1) theory (numerical)', 'var(--ink, #243832)', '1 5') +
      legend(narrow ? 18 : 300, narrow ? 116 : 156, 'Fast labels first', firstColor) +
      legend(narrow ? 205 : 530, narrow ? 116 : 156, 'Fast labels last', lastColor, '6 3'));
    const left = narrow ? 50 : 70, right = w - 25, top = narrow ? 145 : 190, bottom = narrow ? 285 : 370;
    const tx = x => left + (right - left) * x, ty = y => bottom - (bottom - top) * y;
    let distribution = '';
    for (const y of [0, .5, 1]) distribution += line(left, ty(y), right, ty(y), 'axis') + text(left - 8, ty(y) + 4, fmt(y), 'small', 'end');
    for (const x of [0, .25, .5, .75, 1]) distribution += line(tx(x), bottom, tx(x), bottom + 4, 'axis') + text(tx(x), bottom + 18, fmt(x), 'small', 'middle');
    distribution += `<text x="0" y="0" class="scale-text ${cls}" text-anchor="middle" transform="translate(14 ${(top + bottom) / 2}) rotate(-90)">Pr(fraction ≤ x)</text>` +
      text((left + right) / 2, bottom + 38, 'Largest cycle fraction x = L₁ / n', cls, 'middle');
    const empirical = (values, color, dash, name) => {
      let path = `M ${tx(0)} ${ty(0)}`, i = 0;
      while (i < values.length) {
        const x = values[i]; let j = i + 1;
        while (j < values.length && values[j] === x) j++;
        path += ` H ${tx(x)} V ${ty(j / values.length)}`; i = j;
      }
      path += ` H ${tx(1)}`;
      return `<path data-empirical="${name}" d="${path}" fill="none" stroke="${color}" stroke-width="2" stroke-dasharray="${dash}"/>`;
    };
    if (ready) distribution += empirical(sim.first, firstColor, '', 'first') + empirical(sim.last, lastColor, '6 3', 'last');
    distribution += `<path data-pd-cdf="true" d="${sim.theory.map((p, i) => `${i ? 'L' : 'M'} ${tx(p.x)} ${ty(p.y)}`).join(' ')}" fill="none" stroke="var(--ink, #243832)" stroke-width="2.5" stroke-dasharray="1 5" stroke-linecap="round"/>`;
    b += group('distribution', distributionLegend + distribution);
    b += text(18, narrow ? 344 : 430, ready ? `${sim.samples} simulations per arrangement · fixed seed` : (data.error || 'Updating simulations… controls remain available.'), cls);
    b += group('cursor', text(18, narrow ? 366 : 457, `n = ${v.n}; βₙ = ${fmt(v.beta)}; dₙ = ${fmt(v.d)}`, cls) +
      text(18, narrow ? 385 : 482, `βₙ / √n = ${fmt(v.ratio)}; λₙ = n dₙ² = ${fmt(v.lambda)}`, cls));
    const sweep = data.distanceTrend || {points: [], radius: 0};
    const gapTop = narrow ? 466 : 571, gapBottom = narrow ? 596 : 714;
    const gapLeft = narrow ? 64 : left, gapRight = narrow ? right : 343;
    const gapMax = ready ? Math.min(1, Math.max(.1, Math.ceil(Math.max(...sweep.points.flatMap(p => [p.first + sweep.radius, p.last + sweep.radius])) / .05) * .05)) : 1;
    const gx = n => gapLeft + (gapRight - gapLeft) * Math.log2(n / 16) / 6;
    const gy = gap => gapBottom - (gapBottom - gapTop) * gap / gapMax;
    let gaps = text(18, narrow ? 416 : 519, 'Distance to PD(1) as size grows', narrow ? 'title' : '') +
      text(18, narrow ? 438 : 541, `Fixed α = ${fmt(v.alpha)}, b = ${fmt(v.b)}`, cls);
    gaps += `<g data-distance-ymax="${gapMax}">`;
    for (const y of [0, gapMax / 2, gapMax]) gaps += line(gapLeft, gy(y), gapRight, gy(y), 'axis') + text(gapLeft - 8, gy(y) + 4, fmt(y), 'small', 'end');
    for (const n of [16, 64, 256, 1024]) gaps += text(gx(n), gapBottom + 18, n, 'small', 'middle');
    gaps += `<text data-axis-label="distance" x="0" y="0" class="scale-text ${cls}" text-anchor="middle" transform="translate(14 ${(gapTop + gapBottom) / 2}) rotate(-90)">Largest CDF gap</text>` +
      text((gapLeft + gapRight) / 2, gapBottom + 38, 'Size n (log scale)', cls, 'middle');
    if (ready) for (const [name, color, dash] of [['first', firstColor, ''], ['last', lastColor, '6 3']]) {
      gaps += `<path data-distance="${name}" d="${sweep.points.map((p, i) => `${i ? 'L' : 'M'} ${gx(p.n)} ${gy(p[name])}`).join(' ')}" fill="none" stroke="${color}" stroke-width="2" stroke-dasharray="${dash}"/>`;
      for (const p of sweep.points) {
        const x = gx(p.n), lo = gy(Math.max(0, p[name] - sweep.radius)), hi = gy(Math.min(1, p[name] + sweep.radius));
        gaps += `<g data-distance-point="${name}" data-n="${p.n}" data-gap="${p[name]}"><title>n=${p.n}; ${name === 'first' ? 'fast labels first' : 'fast labels last'}; estimated gap ${fmt(p[name])}; sampling guide ±${fmt(sweep.radius)}</title>` +
          `<path data-sampling-bar="${name}" d="M ${x} ${hi} V ${lo} M ${x - 3} ${hi} H ${x + 3} M ${x - 3} ${lo} H ${x + 3}" fill="none" stroke="${color}" stroke-opacity=".4"/>` +
          `<circle cx="${x}" cy="${gy(p[name])}" r="3" fill="${color}"/></g>`;
      }
    }
    gaps += line(gx(v.n), gapTop, gx(v.n), gapBottom, 'cursor') + '</g>';
    b += group('distance-trend', gaps);
    const lambdaLeft = narrow ? left : 428, lambdaRight = right;
    const base = narrow ? 834 : gapBottom, h = narrow ? 50 : gapBottom - gapTop;
    const max = Math.max(1, ...data.series.map(r => r.lambda));
    const nx = n => lambdaLeft + (lambdaRight - lambdaLeft) * Math.log2(n / 16) / 6;
    const ny = x => base - h * Math.log1p(x) / Math.log1p(max);
    let sequence = text(narrow ? 18 : 394, narrow ? 748 : 519, 'Input regime: λₙ = βₙ² / n', cls) +
      text(narrow ? 18 : 394, narrow ? 766 : 541, 'Vertical scale: log(1 + λ)', 'muted') +
      line(lambdaLeft, base, lambdaRight, base, 'axis') + line(lambdaLeft, base - h, lambdaLeft, base, 'axis') +
      `<text data-axis-label="lambda" x="0" y="0" class="scale-text ${cls}" text-anchor="middle" transform="translate(${narrow ? 14 : 383} ${base - h / 2}) rotate(-90)">λₙ</text>`;
    for (const y of [0, max]) sequence += text(lambdaLeft - 8, ny(y) + 4, fmt(y), 'small', 'end');
    sequence += data.series.map(r => `<circle cx="${nx(r.n)}" cy="${ny(r.lambda)}" r="1.8" class="scale-dot"/>`).join('');
    for (const n of (narrow ? [16, 1024] : [16, 64, 256, 1024])) sequence += text(nx(n), base + 18, n, 'small', 'middle');
    if (!narrow) sequence += text((lambdaLeft + lambdaRight) / 2, base + 38, 'Size n (log scale)', cls, 'middle');
    b += group('sequence', sequence);
    b += group('selected-size', line(nx(v.n), base - h, nx(v.n), base, 'cursor') +
      `<circle cx="${nx(v.n)}" cy="${ny(v.lambda)}" r="4" class="scale-affected"/>`);
    b += text(18, narrow ? 657 : 784, ready ? `Bars: 95% joint sampling guide, ±${fmt(sweep.radius)}.` : (data.error || 'Updating the distance estimates…'), cls) +
      text(18, narrow ? 678 : 805, '512 draws/size; iid model; theory error excluded.', cls);
    if (narrow) b += text(18, 699, 'Sizes include odd neighbours; lines guide the eye.', cls) +
      text(18, 720, input.kind === 0 ? 'α < ½: true gaps → 0; sample noise remains.' : 'Critical subsequences: no full PD limit asserted.', cls);
    else b += text(18, 826, 'Distance axis auto-scales; lines guide the eye; sample noise remains.', 'muted');
    b += group('iff', text(18, narrow ? 885 : 850, 'Ranked cycle laws → PD iff βₙ / √n → 0 iff λₙ → 0.', cls));
    if (narrow) b += text(18, 905, 'A finite size or a single marginal cannot establish this.', cls) +
      text(18, 935, 'Only the largest component is compared above.', 'muted');
    else b += text(18, 873, 'Largest component only; finite samples cannot establish the full limit.', 'muted');
    b += `<a href="https://www.math.kth.se/matstat/fofu/reports/PoiDir.pdf" target="_blank" rel="noopener">` +
      text(narrow ? 18 : 394, narrow ? 975 : 784, 'PD: Holst (2001), Proposition 3.1.', 'small') + '</a></g>';
    return out(w, b, height);
  }
  function odd(input, data, narrow) {
    const w = narrow ? 360 : size(false), h = narrow ? 636 : 397, v = data.numbers;
    const left = resultPanel(w, narrow), right = resultPanel(w, narrow, true, 362);
    const omega = resultAxes(left, {xTicks: data.oddLaw.map((_, i) => i), yTicks: [0, .5, 1],
      xMap: k => (k + .5) / (v.n + 1), yMap: p => p, xTitle: 'Number of odd-cycle points Ω'});
    const barWidth = .63 * (omega.right - omega.left) / (v.n + 1);
    let b = rect(0, 0, w, h, 'paper') + text(15, 25, 'Odd cycles · fast labels last', 'title');
    b += group('odd-law', left.label(15, 58, 'Probability of each odd-point count') + omega.drawing +
      data.oddLaw.map((p, k) => `<g data-odd-points="${k}"><title>Pr(Ω = ${k}) = ${fmt(p)}</title>` +
        rect(omega.tx(k) - barWidth / 2, omega.ty(p), barWidth, omega.end - omega.ty(p), 'bar') + '</g>').join('') +
      left.label(15, 222, `All permutations · Ω and O have the parity of ${v.n}.`, 'muted'));
    const mass = resultAxes(left, {xTicks: data.lengthMass.map((_, i) => i + 1), yTicks: [0, .5, 1],
      xMap: k => (k - .5) / v.n, yMap: p => p, top: 265, bottom: 338, xTitle: 'Cycle length · warm bars sum to E Ω/n'});
    const shareWidth = .63 * (mass.right - mass.left) / v.n;
    b += group('statistics', left.label(15, 247, 'Expected label fraction by cycle length') + mass.drawing +
      data.lengthMass.map((p, i) => {
        const k = i + 1;
        return `<g data-odd-length="${k}"><title>Length ${k}: expected fraction ${fmt(p)}</title>` +
          rect(mass.tx(k) - shareWidth / 2, mass.ty(p), shareWidth, mass.end - mass.ty(p), k % 2 ? 'affected' : 'bar') + '</g>';
      }).join('') +
      left.label(15, 390, `E Ω = ${fmt(v.expectedOdd)} points; E O = ${fmt(v.expectedOddCycles)} cycles · O ≤ Ω`, 'muted'));
    const curve = resultAxes(right, {xTicks: [.01, .1, 1, 10, 100], yTicks: [.01, 1, 100],
      xMap: lambda => logBetween(lambda, .005, 100), yMap: c => logBetween(c, .01, 200),
      xTitle: 'λ = n d²  (both axes logarithmic)'});
    b += group('domains', right.label(15, 58, 'Multiplier 1/λ in the odd-fraction bound') + curve.drawing +
      resultCurve(curve, 'odd-coefficient', lambda => 1 / lambda, .005, 100) +
      resultCursor(curve, 'odd-coefficient', v.nd2, 1 / v.nd2) +
      right.label(15, 222, 'Small d: E(Ω/n) ≤ C/λ; C and d* are symbolic.', 'muted') +
      right.label(15, 240, 'Fixed d: E Ω is bounded independently of n.', 'muted') +
      right.label(15, 259, 'As λ → ∞, Ω/n → 0 in probability.', 'compact'));
    return out(w, b, h);
  }
  function spectrum(input, data, narrow) {
    if (narrow) return compactSpectrum(input, data);
    const w = size(narrow), v = data.numbers;
    let b = shell(w, 'Bounded spectrum: how labels join the mark', 'Exact finite connection probabilities. D is d(n − 1), not n d.');
    b += group('spectrum', text(18, 126, `D = ${fmt(v.D)}; D₀ = ${fmt(v.D0)}`) +
      text(18, 152, v.inDomain ? 'The displayed span satisfies D ≤ D₀.' : 'Outside the selected span cap.'));
    b += bars(data.connection, 25, 200, w - 50, 145, 1, data.connection.map((_, i) => i + 1), 'connections');
    b += group('sum', text(18, 405, `Σ Pr(t ∈ Cₛ) = E |Cₛ| = ${fmt(v.expected)}`) + text(18, 433, `Marked label s = ${v.mark}`));
    b += group('cap', lines(18, 478, 'For each fixed D₀ the statement supplies c(D₀) > 0 uniformly in n, label and arrangement. No numerical c(D₀) is drawn.', narrow ? 43 : 86));
    return out(w, b);
  }
  function bands(input, data, narrow) {
    const w = size(narrow), v = data.numbers, tx = x => 25 + (w - 50) * x / v.D;
    const height = narrow ? 231 : 650;
    const title = 'Local bands: rank and clock coordinates';
    const span = v.spanEligible ? 'D ≥ 20 holds.' : 'D ≥ 20 fails.';
    let b = narrow
      ? rect(0, 0, w, height, 'paper') + text(15, 23, title, 'title') +
        text(15, 43, 'Illustrative γ. No probabilities or constants estimated.', 'compact')
      : shell(w, title, 'Geometry from the proof, with an illustrative γ. No connection probabilities or theorem constants are estimated.');
    const band = narrow ? 70 : 172, axis = narrow ? 91 : 230;
    b += text(18, narrow ? 61 : 127, data.branch, narrow ? 'compact' : '');
    b += group('bands', data.intervals.map(([a, z]) =>
      rect(tx(a), band, tx(z) - tx(a), narrow ? 16 : 45, 'piece')).join('') +
      line(25, axis, w - 25, axis, 'axis') +
      text(25, axis + (narrow ? 14 : 19), '0') + text(w - 25, axis + (narrow ? 14 : 19), fmt(v.D), narrow ? 'compact' : 'small', 'end'));
    b += group('coordinates', data.coordinates.map((x, i) => line(tx(x), band - (narrow ? 4 : 12), tx(x), axis + 2, i ? 'reference' : 'cursor')).join('') +
      text(18, narrow ? 125 : 286, `s = ${v.s}; rank and clock marks shown`, narrow ? 'compact' : ''));
    b += group('admissible', rect(tx(data.admissible[0]), narrow ? 137 : 318,
      tx(data.admissible[1]) - tx(data.admissible[0]), narrow ? 8 : 25, 'bar') +
      text(18, narrow ? 159 : 379, narrow ? `${v.count} admissible labels` : `${v.count} labels in the admissible interval`, narrow ? 'compact' : '') +
      text(narrow ? 182 : 18, narrow ? 159 : 405, `w = ${fmt(v.w)}; L = floor(γ w) = ${v.L}`, narrow ? 'compact' : ''));
    if (narrow) {
      b += group('conditions', text(18, 182, `${span} The drawing does not assert w ≥ W₀.`, 'compact') +
        text(18, 200, 'W₀ and the proof choice of γ are unspecified.', 'compact'));
      b += text(18, 222, 'At least c min(n,w²) candidates; each has chance ≥ c.', 'compact');
      return out(w, b, height);
    }
    b += group('conditions', lines(18, 455, `${span} W₀ and the proof choice of γ remain unspecified; this drawing does not assert w ≥ W₀.`, 86));
    b += lines(18, 553, 'The statement promises c min(n,w²) candidate labels, each with chance at least c; it does not join them deterministically.', 86, 'muted');
    return out(w, b, height);
  }
  function twoColourLaw(v, x, y, width, small) {
    const l = (x, y, value, anchor='start') => text(x, y, value, small ? 'compact' : 'small', anchor);
    const values = [[v.expected / v.n, 'Expected fraction E|C| / (2m)'],
      [v.tail, 'Pr(max layer − 1 ≥ L)']];
    return values.map(([value, label], i) => {
      const row = y + 39 * i, span = width - 64, at = x + span * value;
      return l(x, row, label) + line(x, row + 16, x + span, row + 16, 'axis') +
        rect(x, row + 11, span * value, 10, 'bar') +
        line(at, row + 9, at, row + 23, 'cursor') + l(x + width, row + 20, fmt(value), 'end');
    }).join('');
  }
  function twocolour(input, data, narrow) {
    if (narrow) return compactTwocolour(input, data);
    const w = size(narrow), v = data.numbers, m = v.m;
    let b = shell(w, 'Two colours: alternate U and reflected V', 'Edges use two supplied clock vectors. Probability readouts enumerate the independent product law exactly.');
    const x = i => i < m ? w * .25 : w * .75, y = i => 165 + 44 * (i % m);
    b += text(w * .25, 131, 'A', '', 'middle') + text(w * .75, 131, 'B', '', 'middle');
    b += group('edges', data.sigma.map((j, i) => `<path d="M ${x(i)} ${y(i)} Q ${w * .5} ${y(i) + (i < m ? -15 : 15)} ${x(j)} ${y(j)}" class="scale-edge" marker-end="url(#scale-arrow)"/>`).join(''));
    b += `<defs><marker id="scale-arrow" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="5" markerHeight="5" orient="auto-start-reverse"><path d="M0 0 L10 5 L0 10z" class="scale-tip"/></marker></defs>`;
    b += group('cycle', data.sigma.map((_, i) => `<circle cx="${x(i)}" cy="${y(i)}" r="12" class="scale-${data.c.includes(i) ? 'selected' : 'node'}"/>` + text(x(i), y(i) + 4, i % m + 1, 'small', 'middle')).join(''));
    b += group('excursion', text(18, 374, `Supplied cycle: length ${v.length}, max layer ${v.maxLayer}`) +
      text(18, 398, `Exact law, fixed 0–1 scales; L = ${v.L}; E |C| = ${fmt(v.expected)}`, 'small') +
      twoColourLaw(v, 24, 426, w - 52, false));
    b += group('envelope', lines(18, 532, 'The uniform summable envelope ψw(L) and C w² need sufficiently large w. The finite readouts do not identify that threshold.', narrow ? 43 : 86));
    return out(w, b);
  }
  function matrix(sigma, x, y, width, band, Q, name) {
    const n = sigma.length, s = width / n;
    let b = text(x, y - 12, name, 'small');
    for (let i = 0; i < n; i++) for (let j = 0; j < n; j++)
      b += rect(x + j * s, y + i * s, s, s, band.includes(j) ? 'band-cell' : 'cell');
    sigma.forEach((j, i) => { b += `<circle cx="${x + (j + .5) * s}" cy="${y + (i + .5) * s}" r="${s * .31}" class="scale-${Q.has(i) ? 'affected' : 'dot'}"/>`; });
    return b;
  }
  function clockCutoff(input, data, left, top, width, small) {
    const E = data.E, last = E.length - 1;
    const at = (e, i, d) => Math.log(e) + d * (last - i);
    // The domain covers every allowed spacing for this supplied vector, so d moves
    // individual clocks against a fixed scale rather than rescaling the ruler.
    const low = Math.floor(Math.min(...E.map((e, i) => at(e, i, .05))));
    const high = Math.ceil(Math.max(...E.map((e, i) => at(e, i, 1))));
    const x = value => left + width * (value - low) / (high - low);
    const cutoff = low + (high - low) * input.reveal, y = top + 29;
    const type = small ? 'compact' : 'small';
    return text(left, top, 'Supplied log clock times', type) +
      text(left + width, top, `Cutoff ${fmt(cutoff)}`, type, 'end') +
      line(left, y, left + width, y, 'axis') +
      E.map((e, i) => {
        const t = at(e, i, input.d), cy = y - 9 + 9 * (i % 3);
        return line(x(t), y, x(t), cy, 'edge') +
          `<circle cx="${x(t)}" cy="${cy}" r="3.5" class="scale-${t <= cutoff ? 'affected' : 'dot'}"><title>Label ${i + 1}</title></circle>`;
      }).join('') + line(x(cutoff), y - 15, x(cutoff), y + 13, 'cursor') +
      text(left, y + 22, low, type) + text(left + width, y + 22, high, type, 'end');
  }
  function comparison(input, data, narrow) {
    if (narrow) return compactComparison(input, data);
    const w = size(narrow), v = data.numbers, mw = (w - 65) / 2;
    let b = shell(w, 'One clock configuration, two completions', 'Source-defined coupling from supplied clocks. This configuration is not a random sample. Columns are ranks.');
    b += group('actual', matrix(data.sigma, 20, 142, mw, data.band, data.Q, 'Actual fast-last'));
    b += group('auxiliary', matrix(data.aux, 45 + mw, 142, mw, data.band, data.Q, 'Auxiliary'));
    const yy = 166 + mw;
    b += group('band', text(18, yy, `Minimal disagreement width M = ${v.M}`) + text(18, yy + 27, `Q contains ${v.qSize} points; Ω = ${v.oddPoints}`));
    b += group('owners', lines(18, yy + 58, 'Outside the shaded band owners agree. Orange matrix dots mark Q: auxiliary cycles meeting the band.', 86));
    b += group('tail-domain', lines(18, yy + 106, 'The M-tail bound requires C₀ w ≤ L < m. Only the expectation bounds in part (d) need large w.', 86));
    b += clockCutoff(input, data, 24, yy + 159, w - 48, false);
    b += text(24, yy + 230, 'Orange clock dots have passed the cutoff. Both matrices use all clocks.', 'small');
    return out(w, b, Math.max(650, yy + 246));
  }
  function fixed(input, data, narrow) {
    if (narrow) return compactFixed(input, data);
    const w = size(narrow), v = data.numbers;
    let b = shell(w, 'Fixed width: preserving cuts block cycles', 'Exact finite probabilities of preservation events; these are not the sufficient midpoint clock tests in the proof.');
    b += group('width', text(18, 128, `w = ${fmt(v.w)}; selected w* = ${fmt(v.wStar)}`) +
      text(18, 155, v.inDomain ? 'Inside 1 ≤ w ≤ w*.' : 'Outside the selected width strip.'));
    b += lines(18, 200, data.preserving.length ? (input.order ? 'Preserve the outer q labels on both sides' : 'Preserve the first q labels') : 'No nontrivial folded cut at this size.', narrow ? 43 : 86);
    b += bars(data.preserving.map(r => r.p), 25, 245, w - 50, 140, 1, data.preserving.map(r => r.q), 'cuts');
    b += group('bound', text(18, 449, `E |Cₛ| = ${fmt(v.expected)} at s = ${v.mark}`) +
      lines(18, 485, 'C(w*) is uniform in n, mark and arrangement when w* is fixed. It may depend on w*; this finite display does not compute it.', narrow ? 43 : 86));
    return out(w, b);
  }
  function oddCycleRing(data, cx, cy, radius, small) {
    const {sigma, oddLabels, Q} = data, n = sigma.length;
    const point = i => {
      const a = 2 * Math.PI * i / n - Math.PI / 2;
      return {x: cx + radius * Math.cos(a), y: cy + radius * Math.sin(a), a};
    };
    const arrow = '<defs><marker id="scale-cycle-tip" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="5" markerHeight="5" orient="auto"><path d="M0 0 L10 5 L0 10z" class="scale-tip"/></marker></defs>';
    return arrow + sigma.map((j, i) => {
      const a = point(i), b = point(j);
      if (i === j) {
        const u = a.x + 15 * Math.cos(a.a), v = a.y + 15 * Math.sin(a.a);
        return `<path d="M ${a.x-6} ${a.y} Q ${u-17} ${v-19} ${u} ${v} Q ${u+17} ${v+19} ${a.x+6} ${a.y}" class="scale-edge" marker-end="url(#scale-cycle-tip)"/>`;
      }
      const len = Math.hypot(b.x-a.x,b.y-a.y), dx = (b.x-a.x)/len, dy = (b.y-a.y)/len;
      const mx = (a.x+b.x)/2 - dy*9, my = (a.y+b.y)/2 + dx*9;
      return `<path d="M ${a.x+10*dx} ${a.y+10*dy} Q ${mx} ${my} ${b.x-12*dx} ${b.y-12*dy}" class="scale-edge" marker-end="url(#scale-cycle-tip)"/>`;
    }).join('') + sigma.map((_, i) => {
      const a = point(i), label = small ? 'compact' : 'small';
      const halo = Q.has(i) ? `<circle cx="${a.x}" cy="${a.y}" r="12" class="scale-selected"/>` : '';
      const odd = oddLabels.has(i) ? `<circle cx="${a.x}" cy="${a.y}" r="7" class="scale-affected"/>` :
        `<circle cx="${a.x}" cy="${a.y}" r="4" class="scale-dot"/>`;
      return halo + odd + text(a.x + 24*Math.cos(a.a), a.y + 24*Math.sin(a.a) + 4, i+1, label, 'middle');
    }).join('');
  }
  function propOdd(input, data, narrow) {
    const w = narrow ? 360 : size(false), v = data.numbers, type = narrow ? 'compact' : 'small';
    let b = narrow ? phoneStart('Odd points lie in the region Q','Directed cycles from the supplied clocks.',478) :
      shell(w, 'Odd points lie in the affected region Q', 'Directed cycles from the supplied clocks. The outer rings mark membership in auxiliary Q.');
    const ringY = narrow ? 181 : 226, ringRadius = narrow ? 70 : 94;
    b += group('odd-cycles', oddCycleRing(data, w/2, ringY, ringRadius, narrow));
    const y = narrow ? 282 : 370;
    b += group('containment', text(18, y, `Ω = ${v.oddPoints} ≤ |Q| = ${v.qSize}; O = ${v.oddCycles}`, type) +
      text(18, y+21, 'Orange: odd points. Outer rings: auxiliary Q.', type));
    b += clockCutoff(input, data, 20, y+52, w-40, narrow);
    b += group('domains', lines(18, y+126, 'Uniform on d ∈ [d*,1]: a bound depending on d*. Large w: C w², with absolute C. These bound expectations.', narrow ? 46 : 86, type));
    return out(w, b, narrow ? 478 : 650);
  }
  function corner(input, data, narrow) {
    if (narrow) return compactCorner(input, data);
    const w = size(narrow), v = data.numbers, side = Math.min(200, w - 70), cell = side / v.n;
    let b = shell(w, 'Conditional matching in the slow-label corner', 'Exact enumeration conditional on one positive-probability edge observation. Each completion bar is conditional.');
    b += group('corner', matrix(data.sigma, 25, 143, side, [], new Set(), input.order ? 'Slow labels first' : 'Slow labels last') +
      data.observation.map((j, i) => j === -1 ? rect(25, 143 + i * cell, (v.n - v.m) * cell, cell, 'hidden') : '').join(''));
    const yy = 164 + side;
    b += group('condition', text(18, yy, `${v.hidden} hidden edges; ${v.completions} completions`) +
      text(18, yy + 25, `Observation chance = ${fmt(v.event)}`));
    b += bars(data.probabilities, 25, yy + 55, w - 50, 65, Math.max(...data.probabilities, 1 / v.completions),
      data.probabilities.map((_, i) => i + 1), 'completions');
    const uniy = yy + 120 - 65 / v.completions / Math.max(...data.probabilities, 1 / v.completions);
    b += line(25, uniy, w - 25, uniy, 'reference');
    b += group('tv', text(18, yy + 174, `Conditional TV = ${fmt(v.tv)}`) + text(18, yy + 201, `Explicit upper bound = ${fmt(v.bound)}`));
    b += lines(18, yy + 242, 'Dashed line: uniform on these completions. No statement about full-permutation TV or open-path masses follows.', narrow ? 43 : 86, 'muted');
    return out(w, b, yy + 320);
  }
  // Compact phone drawings use the same model values and highlight groups.
  function phoneText(x, y, value, anchor='start') { return text(x, y, value, 'compact', anchor); }
  function phoneLines(y, value, max=45) { return lines(15, y, value, max, 'compact'); }
  function phoneStart(title, subtitle, height=430) {
    return rect(0,0,360,height,'paper') + phoneText(15,22,title) + phoneLines(44,subtitle);
  }
  function compactSpectrum(input,data) {
    const v=data.numbers;
    let b=phoneStart('Bounded spectrum: joining the mark','Exact finite connection probabilities. D = d(n − 1), not n d.');
    b+=group('spectrum',phoneText(15,95,`D = ${fmt(v.D)}; D₀ = ${fmt(v.D0)}`)+phoneText(15,116,v.inDomain?'Displayed span satisfies D ≤ D₀.':'Outside the selected span cap.'));
    b+=bars(data.connection,25,149,310,90,1,data.connection.map((_,i)=>i+1),'connections','bar','compact');
    b+=group('sum',phoneText(15,291,`Σ Pr(t ∈ Cₛ) = E |Cₛ| = ${fmt(v.expected)}`)+phoneText(15,313,`Marked label s = ${v.mark}`));
    b+=group('cap',phoneLines(350,'For each fixed D₀, c(D₀) > 0 is uniform in n, label and arrangement. No numerical c(D₀) is drawn.'));
    return out(360,b,430);
  }
  function compactTwocolour(input,data) {
    const v=data.numbers,m=v.m,x=i=>i<m?96:264,y=i=>108+34*(i%m);
    let b=phoneStart('Two colours: alternate U and reflected V','Supplied graph and exact independent product law.',440);
    b+=phoneText(96,88,'A','middle')+phoneText(264,88,'B','middle');
    b+=group('edges',data.sigma.map((j,i)=>`<path d="M ${x(i)} ${y(i)} Q 180 ${y(i)+(i<m?-12:12)} ${x(j)} ${y(j)}" class="scale-edge" marker-end="url(#scale-arrow)"/>`).join(''));
    b+='<defs><marker id="scale-arrow" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="5" markerHeight="5" orient="auto-start-reverse"><path d="M0 0 L10 5 L0 10z" class="scale-tip"/></marker></defs>';
    b+=group('cycle',data.sigma.map((_,i)=>`<circle cx="${x(i)}" cy="${y(i)}" r="12" class="scale-${data.c.includes(i)?'selected':'node'}"/>`+phoneText(x(i),y(i)+4,i%m+1,'middle')).join(''));
    b+=group('excursion',phoneText(15,235,`Supplied cycle: length ${v.length}, max layer ${v.maxLayer}`)+
      phoneText(15,257,`Exact law, fixed 0–1 scales; L = ${v.L}; E |C| = ${fmt(v.expected)}`)+twoColourLaw(v,15,280,330,true));
    b+=group('envelope',phoneLines(385,'The uniform summable envelope ψw(L) and C w² need sufficiently large w. These finite values do not identify that threshold.'));
    return out(360,b,440);
  }
  function compactComparison(input,data) {
    const v=data.numbers,mw=142;
    let b=phoneStart('One clock configuration, two completions','Supplied clocks, not a random sample. Columns are ranks.',485);
    b+=group('actual',matrix(data.sigma,20,104,mw,data.band,data.Q,'Actual fast-last'));
    b+=group('auxiliary',matrix(data.aux,198,104,mw,data.band,data.Q,'Auxiliary'));
    b+=group('band',phoneText(15,273,`Minimal disagreement width M = ${v.M}`)+phoneText(15,295,`|Q| = ${v.qSize}; Ω = ${v.oddPoints}`));
    b+=group('owners',phoneText(15,319,'Owners agree outside the band.')+
      phoneText(15,337,'Orange matrix dots: Q, the auxiliary cycles')+
      phoneText(15,355,'meeting the band.'));
    b+=group('tail-domain',phoneText(15,380,'M-tail: C₀ w ≤ L < m.')+
      phoneText(15,398,'Part (d) expectations need large w.'));
    b+=clockCutoff(input,data,20,421,320,true);
    // Matrix headings use the same readable phone type as all other labels.
    return out(360,b.replaceAll('scale-text small','scale-text compact'),485);
  }
  function compactFixed(input,data) {
    const v=data.numbers;
    let b=phoneStart('Fixed width: preserving cuts block cycles','Exact finite preservation probabilities, not the proof’s sufficient clock tests.',445);
    b+=group('width',phoneText(15,93,`w = ${fmt(v.w)}; selected w* = ${fmt(v.wStar)}`)+phoneText(15,115,v.inDomain?'Inside 1 ≤ w ≤ w*.':'Outside the selected width strip.'));
    b+=phoneLines(145,data.preserving.length?(input.order?'Preserve the outer q labels on both sides':'Preserve the first q labels'):'No nontrivial folded cut at this size.');
    b+=bars(data.preserving.map(r=>r.p),25,191,310,85,1,data.preserving.map(r=>r.q),'cuts','bar','compact');
    b+=group('bound',phoneText(15,329,`E |Cₛ| = ${fmt(v.expected)} at s = ${v.mark}`)+phoneLines(360,'For fixed w*, C(w*) is uniform in n, mark and arrangement. It may depend on w*; this display does not compute it.'));
    return out(360,b,445);
  }
  function compactCorner(input,data) {
    const v=data.numbers,side=122,cell=side/v.n;
    let b=phoneStart('Conditional matching in the slow corner','Exact law given one positive-probability edge observation.',455);
    b+=group('corner',matrix(data.sigma,25,100,side,[],new Set(),input.order?'Slow labels first':'Slow labels last')+data.observation.map((j,i)=>j===-1?rect(25,100+i*cell,(v.n-v.m)*cell,cell,'hidden'):'').join(''));
    b+=group('condition',phoneText(162,124,`${v.hidden} hidden edges`)+phoneText(162,146,`${v.completions} completions`)+phoneText(162,179,'Observation chance:')+phoneText(162,201,fmt(v.event)));
    const max=Math.max(...data.probabilities,1/v.completions);
    b+=bars(data.probabilities,25,255,310,55,max,data.probabilities.map((_,i)=>i+1),'completions','bar','compact');
    b+=line(25,310-55/v.completions/max,335,310-55/v.completions/max,'reference');
    b+=group('tv',phoneText(15,357,`Conditional TV = ${fmt(v.tv)}`)+phoneText(15,379,`Explicit upper bound = ${fmt(v.bound)}`));
    b+=phoneLines(411,'Dashed: uniform completions. No full-permutation TV or open-path mass claim.');
    return out(360,b.replaceAll('scale-text small','scale-text compact'),455);
  }

  root.LuceScaleFigures = {scale, micro, windowPartition, regime, odd, spectrum, bands, twocolour, comparison, fixed, propOdd, corner};
  if (typeof module !== 'undefined') module.exports = root.LuceScaleFigures;
})(globalThis);
