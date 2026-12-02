(function (root) {
  'use strict';

  const fmt = value => Number.isInteger(value) ? String(value) : String(Number(value.toPrecision(4))).replace('-', '−');
  const label = (x, y, s, classes = 'label', align = 'start', key = '') =>
    `<text x="${x}" y="${y}" class="${classes}" text-anchor="${align}"${key ? ` data-number="${key}"` : ''}>${s}</text>`;
  const line = (x1, y1, x2, y2, classes = 'axis') =>
    `<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" class="${classes}"/>`;
  const rect = (x, y, w, h, classes, rx = 0) =>
    `<rect x="${x}" y="${y}" width="${w}" height="${h}" class="${classes}" rx="${rx}"/>`;
  const dot = (x, y, r, classes) => `<circle cx="${x}" cy="${y}" r="${r}" class="${classes}"/>`;
  const group = (name, description, content, transform = '') =>
    `<g data-light="${name}" role="group" aria-label="${description}"${transform ? ` transform="${transform}"` : ''}>${content}</g>`;
  const move = (x, y, content) => `<g transform="translate(${x} ${y})">${content}</g>`;
  const tick = (x, y, value, align = 'middle') => label(x, y, fmt(value), 'tick', align);
  const svgSize = (width, height, drawing) => ({width, height, drawing});

  const model = root.LuceModel || require('./model.js');
  const palette = ['#287f70', '#cc6943', '#6768ae', '#397cb0', '#9c526c', '#898139', '#477f48', '#6d7579'];
  const attrs = values => Object.entries(values).map(([key, value]) => ` ${key}="${value}"`).join('');
  const element = (tag, values) => `<${tag}${attrs(values)}/>`;
  const path = (d, cls, mark = {}) => element('path', {d, class: cls, ...mark});
  const mark = (kind, key, values = {}) => ({'data-mark': kind, 'data-id': key, ...values});
  const linked = (key, content) => `<g data-link="${key}">${content}</g>`;
  const mapped = (min, max, start, end) => value => start + (value - min) / (max - min) * (end - start);
  const points = (a, b, steps) => Array.from({length: steps + 1}, (_, i) => a + (b - a) * i / steps);
  const trace = (coords, cls, kind, key) => element('polyline', {
    points: coords.map(pair => pair.join(',')).join(' '), class: 'trace ' + cls, ...mark(kind, key)
  });
  const circle = (cx, cy, r, cls, data) => element('circle', {cx, cy, r, class: cls, ...data});
  const block = (x, y, width, height, cls, data) =>
    element('rect', {x, y, width, height, class: cls, ...data});
  const segment = (x1, y1, x2, y2, cls, data) =>
    element('line', {x1, y1, x2, y2, class: cls, ...data});
  const canvas = (w, h, name, small = false) =>
    rect(0, 0, w, h, 'chart-paper', 8) + label(13, 25, name, 'plot-heading' + (small ? ' heading-small' : ''));
  const arrowhead = (x, y, dx, dy, cls, size = 1) => {
    const angle = Math.atan2(dy, dx) * 180 / Math.PI;
    const scale = size === 1 ? '' : ` scale(${size})`;
    return element('polygon', {points: '0,0 -9,-3.7 -9,3.7', transform: `translate(${x} ${y}) rotate(${angle})${scale}`, class: cls});
  };
  const rushMin = -3.2, rushMax = 8.8;

  function exposure(input, data, narrow) {
    const {sample, ranks, p, paths, cycles, numbers: v} = data;
    const left = narrow ? 364 : 532;
    const right = narrow ? 176 : 418;
    const raceHeight = narrow ? 242 : 298;
    const chartW = narrow ? 176 : left;
    const chartHeight = narrow ? 212 : 232;
    const chanceW = narrow ? left : right;
    const chanceHeight = narrow ? 97 : chartHeight;
    const bodyY = raceHeight + 10;
    const chartX = narrow ? 12 : 10;
    const chartY = bodyY + 10;
    const graphX = narrow ? 200 : left + 20;
    const graphY = narrow ? chartY : 10;
    const graphH = narrow ? chartHeight : raceHeight;
    const timeX = mapped(rushMin, rushMax, 47, left - 56);
    const rowY = i => 73 + i * (narrow ? 19 : 25);
    const railBottom = rowY(7) + 11;
    let clocks = canvas(left, raceHeight, 'The clock race');
    clocks += label(12, 48, 'Clock', 'tick') + label(left - 12, 48, 'Rank', 'tick', 'end');
    for (const t of [-3, 0, 3, 6, 8]) {
      clocks += line(timeX(t), 61, timeX(t), railBottom, 'guide') + tick(timeX(t), 56, t);
    }
    clocks += segment(timeX(v.u), 61, timeX(v.u), railBottom, 'cursor', mark('cursor', 'race'));
    sample.logT.forEach((t, i) => {
      const key = i + 1, y = rowY(i), rank = ranks[i];
      let row = rect(5, y - 9, left - 10, 18, 'hit') + label(22, y + 4, key, 'desk-number', 'middle');
      row += line(timeX(rushMin), y, timeX(rushMax), y, 'guide');
      row += segment(timeX(sample.eta[i]), y - 5, timeX(sample.eta[i]), y + 5, 'band-pin', mark('band', key));
      row += circle(timeX(t), y, 4, 'finish ' + (rank ? 'done' : 'pending'), mark('clock', key));
      if (rank) row += label(left - 24, y + 4, rank, 'desk-number', 'middle', 'rank' + key);
      clocks += group('label-' + key,
        `Clock ${key}, log-time ${fmt(t)}, η ${fmt(sample.eta[i])}, rate ${fmt(sample.theta[i])}` +
        (rank ? `, rank ${rank}` : ', running at the cursor'), linked('clock-' + key, row));
    });
    clocks += label(21, raceHeight - 9, '│ ηᵢ    ● finish by u    ○ later finish', 'tick');
    clocks += label(left - 14, raceHeight - 9, 'log-time', 'tick', 'end');

    let graph = canvas(right, graphH, 'Revealed edges', narrow);
    const cx = right / 2, cy = narrow ? 112 : 147, r = narrow ? 58 : 92;
    const node = i => {
      const angle = (i - 1) * Math.PI / 4 - Math.PI / 2;
      return [cx + r * Math.cos(angle), cy + r * Math.sin(angle)];
    };
    const dots = narrow ? 8 : 11;
    for (const [closed, sets] of [[false, paths], [true, cycles]]) {
      for (const members of sets) {
        let edges = '';
        for (const from of members) {
          const to = ranks[from - 1];
          if (!to) continue;
          const [ax, ay] = node(from), [bx, by] = node(to);
          const cls = closed ? 'closed' : 'open';
          let x0, y0, x1, y1, qx, qy, d;
          if (from === to) {
            const ux = (ax - cx) / r, uy = (ay - cy) / r;
            x0 = ax - uy * dots; y0 = ay + ux * dots;
            x1 = ax + uy * dots; y1 = ay - ux * dots;
            const bow = narrow ? 37 : 57;
            qx = ax + ux * bow; qy = ay + uy * bow;
            d = `M${x0},${y0} Q${qx},${qy} ${x1},${y1}`;
          } else {
            const dx = bx - ax, dy = by - ay, length = Math.hypot(dx, dy);
            qx = (ax + bx) / 2 - dy * .15; qy = (ay + by) / 2 + dx * .15;
            const a = Math.hypot(qx - ax, qy - ay), b = Math.hypot(qx - bx, qy - by);
            x0 = ax + (qx - ax) * dots / a; y0 = ay + (qy - ay) * dots / a;
            x1 = bx + (qx - bx) * dots / b; y1 = by + (qy - by) * dots / b;
            d = `M${x0},${y0} Q${qx},${qy} ${x1},${y1}`;
          }
          edges += linked('clock-' + from,
            path(d, cls + '-arrow', mark('exposure-edge', from, {'data-to': to, 'data-closed': Number(closed)})) +
            arrowhead(x1, y1, x1 - qx, y1 - qy, cls + '-tip'));
        }
        let nodes = '';
        for (const i of members) {
          const [x, y] = node(i);
          nodes += linked('clock-' + i, circle(x, y, dots, closed ? 'closed-node' : 'open-node', mark('node', i)) +
            label(x, y + 3.5, i, 'node-label', 'middle'));
        }
        graph += group((closed ? 'cycle-' : 'path-') + members[0],
          (closed ? 'Closed cycle ' : 'Open path ') + members.join(', '), edges + nodes);
      }
    }
    graph += label(13, graphH - 10, 'Paths', 'tick') +
      label(51, graphH - 10, v.openPaths, 'desk-number', 'start', 'openPaths') +
      label(right - 73, graphH - 10, 'Cycles', 'tick') +
      label(right - 14, graphH - 10, v.closedCycles, 'desk-number', 'end', 'closedCycles');

    const chartTime = mapped(rushMin, rushMax, 28, chartW - 15);
    const chartCount = mapped(0, 8, chartHeight - 48, 55);
    const getPoint = (u, count) => [chartTime(u), chartCount(count)];
    const mean = points(rushMin, rushMax, 40).map(u => getPoint(u, model.expectedCount(sample.eta, u)));
    const step = [getPoint(rushMin, 0)];
    sample.finish.forEach((i, k) => step.push(getPoint(sample.logT[i - 1], k), getPoint(sample.logT[i - 1], k + 1)));
    step.push(getPoint(rushMax, 8));
    let counts = canvas(chartW, chartHeight, narrow ? 'Clock counts' : 'How many clocks have finished?', narrow);
    counts += block(chartTime(0), 54, chartTime(v.D) - chartTime(0), chartCount(0) - 54, 'warm-wash', mark('centre-domain', 'D'));
    for (const k of [0, 4, 8]) {
      counts += line(28, chartCount(k), chartW - 15, chartCount(k), 'guide') +
        label(20, chartCount(k) + 4, k, 'tick', 'end');
    }
    for (const t of [-3, 0, 3, 6, 8]) counts += tick(chartTime(t), chartHeight - 31, t);
    counts += trace(step, 'observed', 'count-curve', 'sample') + trace(mean, 'mean', 'count-curve', 'expected');
    counts += trace([getPoint(0, 0), getPoint(v.D, 7)], 'centre', 'count-curve', 'centre');
    counts += segment(chartTime(v.u), 53, chartTime(v.u), chartCount(0), 'cursor', mark('cursor', 'count'));
    counts += circle(...getPoint(v.u, v.k), 3.8, 'done', mark('count-point', 'sample'));
    counts += circle(...getPoint(v.u, v.expected), 3.4, 'factor-dot', mark('count-point', 'expected'));
    counts += label(12, 44, 'Count', 'tick') + label(chartW - 11, 44, '0 ≤ u ≤ D', 'tick', 'end');
    const led = [12, narrow ? 67 : 120, narrow ? 125 : 231];
    for (const [i, name, cls] of [[0, 'Sample', 'observed'], [1, 'F(u)', 'mean'], [2, 'u/d', 'centre']]) {
      counts += line(led[i], chartHeight - 12, led[i] + 14, chartHeight - 12, 'trace ' + cls) +
        label(led[i] + 18, chartHeight - 8, name, 'tiny');
    }

    let chance = canvas(chanceW, chanceHeight, 'Next finisher', narrow);
    chance += label(13, 44, 'Given the identities of the first k finishers, in order', 'tick');
    chance += label(chanceW - 13, 25, 'k = ' + v.k, 'desk-number', 'end');
    const base = narrow ? 53 : 88, maxW = chanceW - 32, barH = narrow ? 19 : 37;
    let chanceX = 16;
    if (v.running) {
      p.forEach((prob, i) => {
        if (!prob) return;
        const id = i + 1, width = prob * maxW;
        const fill = palette[i];
        let ink = block(chanceX, base, width, barH, 'chance-segment', mark('probability', id, {fill}));
        if (width >= 12) ink += label(chanceX + width / 2, base + barH / 2 + 4, id, 'chance-label', 'middle');
        chance += group('chance-' + id, `Clock ${id}, next chance ${fmt(prob)}`, linked('clock-' + id, ink));
        chanceX += width;
      });
      chance += tick(16, base + barH + 16, 0, 'start') + tick(chanceW - 16, base + barH + 16, 1, 'end');
      if (!narrow) chance += label(16, 184, 'Chance by clock label', 'tick');
    } else {
      chance += label(16, base + 15, 'All clocks have finished.', 'label');
    }
    const width = narrow ? 388 : 980;
    const height = narrow ? chartY + chartHeight + chanceHeight + 20 : chartY + chartHeight + 10;
    return svgSize(width, height,
      move(narrow ? 12 : 10, 10, group('clocks', 'Clock race on log-time axes', clocks)) +
      move(graphX, graphY, group('components', 'Arrows from finishing labels to ranks', graph)) +
      move(chartX, chartY, group('counts', 'Clock counts against log-time', counts)) +
      move(narrow ? 12 : left + 20, narrow ? chartY + chartHeight + 10 : chartY,
        group('chances', 'Next finisher given the identities of the first k finishers, in order', chance)));
  }

  const assignmentPaths = new Map();
  function assignmentPath(sample, d) {
    if (assignmentPaths.has(d)) return assignmentPaths.get(d);
    const breaks = new Set(sample.T.filter(t => 3 < t && t <= 5));
    const ends = [...new Set([...points(3, 5, 40), ...breaks])].sort((a, b) => a - b);
    const curve = ends.flatMap(b => {
      const sides = breaks.has(b) ? [true, false] : [false];
      return sides.map(fromLeft => model.assignmentAt(sample, b, d, 0, fromLeft).numbers);
    });
    assignmentPaths.set(d, curve);
    return curve;
  }

  function assignment(input, data, narrow) {
    const {labels, times, ranks, sample, numbers: v} = data;
    const left = narrow ? 364 : 532, right = narrow ? 364 : 418;
    const matchH = narrow ? 276 : 538, compareH = narrow ? 320 : 538;
    const a = 27, b = left - 27;
    const labelX = mapped(1, 8, a + 4, b - 4);
    const timeX = mapped(0, 5, a, b);
    const top = narrow ? 75 : 111, bottom = narrow ? 210 : 419;
    let diagram = canvas(left, matchH, 'Labels and time slots');
    diagram += label(14, 47, 'Free labels · circle size shows rate', 'tick');
    diagram += label(left - 14, 47, '[0, ' + fmt(v.b) + ']', 'desk-number', 'end');
    diagram += block(a, bottom - 19, timeX(v.b) - a, 38, 'interval-fill', mark('assignment-interval', 'b'));
    diagram += line(a, bottom, b, bottom) + segment(timeX(v.b), bottom - 21, timeX(v.b), bottom + 20,
      'cursor', mark('assignment-cutoff', 'b'));
    for (let t = 0; t <= 5; t++) {
      diagram += line(timeX(t), bottom + 18, timeX(t), bottom + 23) + tick(timeX(t), bottom + 36, t);
    }
    if (!narrow) {
      diagram += label(15, matchH - 29, 'Free slots on the clock-time axis', 'label');
      diagram += label(15, matchH - 12, 'Colored links mark the two labels that can swap.', 'tick');
    } else {
      diagram += label(left - 12, matchH - 8, 'Free slots · clock time', 'tick', 'end');
    }

    const owners = new Map(ranks.map((rank, j) => [rank, labels[j]]));
    const special = new Map([[v.swapLabel1, 'swap-a'], [v.swapLabel2, 'swap-b']]);
    for (const [j, time] of times.entries()) {
      const rank = j + 1;
      const id = owners.get(rank);
      const color = special.get(id) || 'ordinary';
      const x = timeX(time);
      diagram += group('slot-' + rank, `Slot ${rank}, time ${fmt(time)}`, linked('match-' + id,
        segment(x, bottom - 7, x, bottom + 7, 'time-slot ' + color, mark('assignment-slot', rank)) +
        circle(x, bottom, 3.7, 'slot-mote ' + color, mark('assignment-slot-dot', rank))));
    }
    for (const [j, id] of labels.entries()) {
      const rate = sample.theta[id - 1];
      const rank = ranks[j], radius = 5 + 7 * Math.sqrt(rate);
      const x = labelX(id), y = top, to = timeX(times[rank - 1]);
      const color = special.get(id) || 'ordinary';
      const controlsY = y + (bottom - y) * .58;
      const d = `M${x},${y + radius} C${x},${controlsY} ${to},${controlsY} ${to},${bottom - 8}`;
      const curve = path(d, 'matching-curve ' + color, mark('assignment-link', id, {'data-to': rank}));
      const disk = circle(x, y, radius, 'rate-dot ' + color, mark('assignment-label', id));
      const numerals = label(x, y + 4, id, 'node-label', 'middle');
      diagram += group('match-' + id, `Label ${id}, rate ${fmt(rate)}, assigned to slot ${rank}`,
        linked('match-' + id, curve + disk + numerals));
    }

    let factor = canvas(right, compareH, 'The swap factor');
    const gaugeX = mapped(-1, 1, 26, right - 26);
    const gaugeY = narrow ? 70 : 93;
    const swapX = gaugeX(v.logFactor / v.H);
    let gauge = line(gaugeX(-1), gaugeY, gaugeX(1), gaugeY, 'range-line');
    for (const [k, name, key, align] of [[-1, 'e⁻ᴴ', 'low', 'start'], [0, '1', '', 'middle'], [1, 'eᴴ', 'high', 'end']]) {
      const x = gaugeX(k);
      gauge += line(x, gaugeY - 5, x, gaugeY + 6) + label(x, gaugeY + 19, name, 'tick', align);
      if (key) gauge += label(x, gaugeY + 37, fmt(v[key]), 'desk-number', align, key);
    }
    gauge += circle(swapX, gaugeY, 6, 'factor-dot', mark('assignment-gauge', 'factor'));
    factor += group('factor-range', 'Swap factor and its lower and upper bounds on a logarithmic axis', gauge);
    factor += label(13, 46, 'Log scale  ·  W₁/W₀', 'tick') +
      label(right - 13, 46, fmt(v.factor), 'desk-number', 'end', 'factor');

    const weightsY = gaugeY + (narrow ? 60 : 68);
    const width = right - 26;
    for (const [j, name, key] of [[0, 'W₀', 'W0'], [1, 'W₁', 'W1'], [2, 'H', 'H']]) {
      const x = 13 + j * width / 3;
      factor += group(key, name, label(x, weightsY, name, 'tick') +
        label(x + 20, weightsY, fmt(v[key]), 'desk-number', 'start', key));
    }

    const cx0 = 38, cx1 = right - 22;
    const cy0 = narrow ? 167 : 219, cy1 = compareH - 39;
    const curveX = mapped(3, 5, cx0, cx1);
    const curveY = mapped(-5, 5, cy1, cy0);
    let chart = label(cx0, cy0 - 12, 'Log factor against cutoff b', 'label');
    for (const t of [-5, 0, 5]) {
      chart += line(cx0, curveY(t), cx1, curveY(t), 'guide') + tick(cx0 - 8, curveY(t) + 4, t, 'end');
    }
    for (const t of [3, 4, 5]) chart += tick(curveX(t), cy1 + 17, t);
    const samples = assignmentPath(sample, input.d);
    for (const [key, kind, cls] of [['H', 'upper', 'bound'], ['H', 'lower', 'bound'], ['logFactor', 'ratio', 'mean']]) {
      const sign = kind === 'lower' ? -1 : 1;
      const xy = samples.map(p => [curveX(p.b), curveY(sign * p[key])]);
      chart += trace(xy, cls, 'assignment-curve', kind);
    }
    chart += segment(curveX(v.b), cy0, curveX(v.b), cy1, 'cursor', mark('assignment-cursor', 'b'));
    chart += circle(curveX(v.b), curveY(v.logFactor), 4.5, 'factor-dot', mark('assignment-factor', 'factor'));
    chart += label(12, compareH - 6, 'Orange log(W₁/W₀) · dashed ±H', 'tick');
    factor += group('factor-curve', 'Log swap factor and its bounds as the upper time changes', chart);
    return svgSize(narrow ? 388 : 980, narrow ? matchH + compareH + 30 : matchH + 20,
      move(narrow ? 12 : 10, 10, group('matching', 'Free labels and rank slots', diagram)) +
      move(narrow ? 12 : left + 20, narrow ? matchH + 20 : 10, group('weights', 'Swap factor and weights', factor)));
  }

  const spacingStart = .01, spacingEnd = .21;
  const rankedPaths = new Map();

  function rankedPath(n, order) {
    const key = n + ':' + order;
    if (rankedPaths.has(key)) return rankedPaths.get(key);
    const result = points(spacingStart, spacingEnd, 40).map(d => model.rankedCycles({n, d, order}).ranked);
    rankedPaths.set(key, result);
    return result;
  }

  function rankedCycles(input, data, narrow) {
    const {sample, breaks, ranked, remaining, numbers: v} = data;
    const cycles = sample.cycles.slice().sort((a, b) => b.length - a.length || a[0] - b[0]);
    const matrixW = narrow ? 364 : 406, matrixH = narrow ? 263 : 538;
    const right = narrow ? 364 : 544;
    const stickH = narrow ? 136 : 161;
    const curveH = narrow ? 173 : 367;
    const side = narrow ? 188 : 333;
    const squareX = (matrixW - side + 14) / 2, squareY = narrow ? 45 : 88;
    const squareEnd = squareY + side, cell = side / v.n;
    const locX = i => squareX + (i - .5) * cell;
    const locY = j => squareEnd - (j - .5) * cell;
    const cycleColor = i => palette[i] || `hsl(${i * 137.508 % 360} 42% 53%)`;
    let matrix = canvas(matrixW, matrixH, 'Permutation by cycle');
    matrix += rect(squareX, squareY, side, side, 'matrix-back', 2) +
      line(squareX, squareEnd, squareX + side, squareY, 'diagonal');
    const axes = [1, v.n / 4, v.n / 2, 3 * v.n / 4, v.n];
    for (const i of axes) {
      const x = locX(i), y = locY(i);
      matrix += line(x, squareEnd, x, squareEnd + 5) + tick(x, squareEnd + 17, i);
      matrix += line(squareX - 5, y, squareX, y) + tick(squareX - 8, y + 4, i, 'end');
    }
    matrix += label(13, narrow ? 50 : 68, 'Rank', 'tick');
    matrix += label(matrixW - 13, narrow ? 246 : 464, 'Label', 'tick', 'end');
    const radius = Math.min(4, Math.max(1.18, cell * .43));
    cycles.forEach((ring, j) => {
      const rank = j + 1, color = cycleColor(j);
      matrix += group('matrix-cycle-' + rank, `Cycle ${rank}, ${ring.length} labels`,
        ring.map(i => {
          const slot = sample.sigma[i - 1];
          return linked('cycle-rank-' + rank,
            circle(locX(i), locY(slot), radius, 'cycle-cell',
              mark('cycle-cell', i, {fill: color, 'data-slot': slot, 'data-cycle': rank})));
        }).join(''));
    });
    const countY = narrow ? 55 : 489;
    matrix += label(13, countY + (narrow ? 15 : 0), 'Cycles', 'tick') +
      label(56, countY + (narrow ? 15 : 0), v.cycleCount, 'desk-number', 'start', 'cycleCount');

    let sticks = canvas(right, stickH, 'Two unit sticks');
    const x0 = 14, barW = right - 28, barH = 19;
    const yRace = narrow ? 49 : 55, yStick = narrow ? 94 : 109;
    function stickPieces(name, y, values, color, link) {
      let x = x0;
      const pieces = values.map((fraction, index) => {
        const size = barW * fraction;
        const rank = index + 1;
        const cls = name === 'cycle' ? 'race-piece' : 'stick-piece';
        const segment = block(x, y, size, barH, cls, mark(name + '-piece', rank, {fill: color(index)}));
        let content = segment;
        if (name === 'cycle' && size >= 23) content += label(x + size / 2, y + 13, rank, 'chance-label', 'middle');
        x += size;
        const description = name === 'stick' && index === breaks.length ? 'Unbroken remainder' :
          (name === 'cycle' ? 'Cycle ' : 'Stick piece ') + rank;
        return group(name + '-' + rank, description + ', fraction ' + fmt(fraction), link ? linked('cycle-rank-' + rank, content) : content);
      }).join('');
      return pieces;
    }
    const racePieces = cycles.map(ring => ring.length / v.n);
    sticks += group('cycle-bars', 'Race cycle segments, ranked by length',
      label(x0, yRace - 6, 'Race cycles', 'tick') + stickPieces('cycle', yRace, racePieces, cycleColor, true));
    const broken = breaks.slice().sort((a, b) => b - a);
    sticks += group('stick-bars', 'Separate ranked stick-breaking sample',
      label(x0, yStick - 6, 'Separate broken stick', 'tick') +
      stickPieces('stick', yStick, [...broken, remaining],
        j => j === broken.length ? '#777d80' : ['#7e5846', '#a96840', '#bc8059', '#925e55'][j % 4], false));
    for (const t of [0, .5, 1]) {
      const x = x0 + barW*t;
      sticks += tick(x, yStick + barH + 15, t, t === 0 ? 'start' : t === 1 ? 'end' : 'middle');
    }

    const xl = 35, xr = right - 19, ceil = 53, floor = curveH - 39;
    const atD = mapped(spacingStart, spacingEnd, xl, xr);
    const atFraction = mapped(0, 1, floor, ceil);
    const spacings = points(spacingStart, spacingEnd, 40);
    const history = rankedPath(input.n, input.order);
    let plot = canvas(right, curveH, 'Cycle lengths as d changes');
    plot += label(right - 60, 25, 'nd²', 'tick', 'end') +
      label(right - 12, 25, fmt(v.nd2), 'desk-number', 'end', 'nd2');
    plot += label(xl, 42, 'Fraction of n', 'tick');
    for (const y of [0, .5, 1]) {
      plot += line(xl, atFraction(y), xr, atFraction(y), 'guide') + tick(xl - 16, atFraction(y) + 3, y, 'end');
    }
    for (const d of [.01, .06, .11, .16, .21]) plot += tick(atD(d), floor + 16, d);
    plot += segment(atD(v.d), ceil, atD(v.d), floor, 'cursor', mark('cycle-cursor', 'd'));
    for (let j = 5; j >= 0; j--) {
      const rank = j + 1, color = cycleColor(j);
      const xy = spacings.map((d, i) => [atD(d), atFraction(history[i][j])]);
      const stroke = element('polyline', {points: xy.map(pair => pair.join(',')).join(' '),
        class: 'rank-trace', stroke: color, ...mark('ranked-curve', rank)});
      const current = circle(atD(v.d), atFraction(ranked[j]), 3.3,
        'rank-point', mark('ranked-point', rank, {fill: color}));
      const x = 42 + j * (right - 65) / 6;
      const legend = block(x, curveH - 15, 13, 4, 'rank-key', mark('ranked-key', rank, {fill: color})) +
        label(x + 17, curveH - 10, rank, 'tiny');
      plot += group('curve-' + rank, `Cycle size rank ${rank}, fraction ${fmt(ranked[j])} at d ${fmt(v.d)}`,
        linked('cycle-rank-' + rank, stroke + current + legend));
    }
    plot += label(11, curveH - 10, 'Rank', 'tiny');
    const width = narrow ? 388 : 980;
    const height = narrow ? matrixH + stickH + curveH + 40 : 558;
    const xRight = narrow ? 12 : matrixW + 20;
    const yStickPanel = narrow ? matrixH + 20 : 10;
    return svgSize(width, height,
      move(narrow ? 12 : 10, 10, group('matrix', 'Permutation cells colored by cycle', matrix)) +
      move(xRight, yStickPanel, group('sticks', 'Partitioned unit sticks', sticks)) +
      move(xRight, yStickPanel + stickH + 10, group('cycle-curves', 'The six largest cycle fractions across rate spacings', plot)));
  }

  function forwardSurvival(input, data, narrow) {
    const {sample, edges, chain, cycle, numbers: v} = data;
    const left = narrow ? 364 : 478, right = narrow ? 364 : 472;
    const matrixH = narrow ? 320 : 538, arcH = narrow ? 252 : 538;
    const side = narrow ? 216 : 378, cell = side / v.n;
    const start = (left - side + 16) / 2;
    const top = narrow ? 55 : 69, base = top + side;
    const locX = i => start + (i - .5) * cell;
    const locY = j => base - (j - .5) * cell;
    const selected = v.full ? cycle : chain;
    const closed = v.full || !v.open;
    const edgeLabels = closed ? selected : selected.slice(0, -1);
    const traced = new Set(edgeLabels);
    const link = i => 'forward-' + i;
    const incoming = new Map(edgeLabels.map(i => [sample.sigma[i - 1], i]));
    let matrix = canvas(left, matrixH, 'The early square');
    matrix += rect(start, top, side, side, 'matrix-back', 2);
    const delta = v.w * cell;
    const x1 = start + side;
    const band = [[start, base], [start + delta, base], [x1, top + delta],
      [x1, top], [x1 - delta, top], [start, base - delta]];
    matrix += group('diagonal', 'Band within w of equal label and rank',
      element('polygon', {points: band.map(pair => pair.join(',')).join(' '), class: 'diagonal-band',
        ...mark('diagonal-band', 'w')}) + line(start, base, x1, top, 'diagonal'));
    matrix += group('early-square', `Labels and ranks at most ${v.k}`,
      block(start, base - v.k*cell, v.k*cell, v.k*cell, 'early-square',
        mark('forward-square', 'k')));
    matrix += label(13, 45, 'Rank', 'tick');
    matrix += label(left - 13, 25, fmt(v.w), 'desk-number', 'end', 'w') +
      label(left - 64, 25, 'Band · w =', 'tick', 'end');
    for (const i of [1, 6, 12, 18, 24]) {
      const x = locX(i), y = locY(i);
      matrix += line(start - 5, y, start, y) + tick(start - 8, y + 4, i, 'end');
      matrix += line(x, base, x, base + 5) + tick(x, base + 18, i);
    }
    matrix += label(left - 12, base + 35, 'Label', 'tick', 'end');
    const statsY = matrixH - 11;
    for (const [x, caption, key] of [[13, 'Kept edges', 'kept'], [113, 'Holes', 'holes'], [188, 'Square size k', 'k']]) {
      matrix += group(key, caption, label(x, statsY, caption, 'tick') +
        label(x + (key === 'kept' ? 69 : key === 'holes' ? 35 : 79), statsY, v[key], 'desk-number', 'start', key));
    }

    sample.sigma.forEach((rank, j) => {
      const i = j + 1, kept = Boolean(edges[j]), onPath = traced.has(i);
      if (!kept && !onPath) return;
      const x = locX(i), y = locY(rank);
      let entry = circle(x, y, 2.8, 'kept-edge', mark('forward-cell', i, {'data-rank': rank}));
      if (onPath) {
        const shape = kept ? 'marked-cell' : 'marked-cell later';
        const style = kept ? 'matrix-arrow' : 'matrix-arrow later';
        let stroke, tip;
        if (rank === i) {
          const endX = x + 3, endY = y - 3;
          const qx = x + cell * .8, qy = y - cell * .9;
          stroke = `M${x - 1},${y - 3} Q${qx},${qy} ${endX},${endY}`;
          tip = arrowhead(endX, endY, endX - qx, endY - qy, 'closed-tip', .65);
        } else {
          const target = locX(rank) - Math.sign(rank - i) * 2.5;
          stroke = `M${x},${locY(i)} L${x},${y} L${target},${y}`;
          tip = arrowhead(target, y, target - x, 0, 'closed-tip', .65);
        }
        entry = linked(link(i), path(stroke, style, mark('forward-matrix-arrow', i, {'data-to': rank})) + tip +
          block(x - 3.5, y - 3.5, 7, 7, shape, mark('forward-selected-cell', i, {'data-rank': rank})));
      }
      matrix += group('edge-' + i, `Label ${i} owns rank ${rank}`, entry);
    });

    let graph = canvas(right, arcH, v.full ? 'Cycle through s' : 'Path through s');
    const sText = label(right - 40, 25, 's =', 'tick', 'end') +
      label(right - 13, 25, v.s, 'desk-number', 'end', 's');
    graph += group('s', 'Selected label', sText);
    const status = v.open ? 'Open inside the square' : 'Closed inside the square';
    graph += group('path-status', status, label(13, 48, status, 'label'));
    graph += label(right - 13, 48, v.full ? 'Full cycle shown' : 'Arrows kept in the square', 'tick', 'end');

    const yAxis = narrow ? 114 : 243;
    const x = mapped(1, v.n, 25, right - 25);
    const axisLabels = narrow ? 165 : 323;
    graph += line(x(1), yAxis, x(v.n), yAxis, 'axis');
    for (let i = 1; i <= v.n; i++) {
      graph += line(x(i), yAxis - 3, x(i), yAxis + 3, 'guide');
    }
    for (const i of [1, 6, 12, 18, 24]) {
      graph += line(x(i), yAxis + 10, x(i), axisLabels - 14, 'guide') + tick(x(i), axisLabels, i);
    }
    graph += label(right - 13, axisLabels + 18, 'Label', 'tick', 'end');

    let arcs = '';
    for (const i of edgeLabels) {
      const j = sample.sigma[i - 1], direction = i === j ? 1 : Math.sign(j - i);
      const a = x(i) + (i === j ? -3.2 : direction * 3.2);
      const b = x(j) - (i === j ? -3.2 : direction * 4.1);
      const middle = (x(i) + x(j)) / 2;
      const depth = (narrow ? 23 : 41) + (narrow ? 55 : 125) * Math.sqrt(Math.abs(j-i) / (v.n - 1));
      const bend = yAxis - direction * depth;
      const cls = edges[i - 1] ? 'forward-arc' : 'forward-arc later';
      arcs += linked(link(i), path(`M${a},${yAxis} Q${middle},${bend} ${b},${yAxis}`,
        cls, mark('forward-arc', i, {'data-to': j})) + arrowhead(b, yAxis, b - middle, yAxis - bend, 'closed-tip'));
    }
    for (const i of selected) {
      const style = i === v.s ? 'arc-start' : 'arc-node';
      const id = traced.has(i) ? i : incoming.get(i) ?? i;
      arcs += linked(link(id), circle(x(i), yAxis, i === v.s ? 5.6 : 3.3, style, mark('forward-node', i)) +
        label(x(i), yAxis + 20, i, 'trace-label', 'middle'));
    }
    graph += group('path-chain', `Directed ${closed ? 'cycle' : 'path'} through ${v.s}, labels ${selected.join(', ')}`, arcs);

    if (v.full) {
      const y = narrow ? 202 : 412, a = x(v.s), b = x(v.largest);
      let bracket = segment(a, y, b, y, 'reach-bracket', mark('forward-reach', 'reach')) +
        line(a, y - 5, a, y + 7, 'reach-bracket') + line(b, y - 5, b, y + 7, 'reach-bracket');
      bracket += group('largest', 'Largest label in the cycle',
        label(16, y + 26, 'Mₛ =', 'tick') + label(43, y + 26, v.largest, 'desk-number', 'start', 'largest'));
      bracket += group('reach', 'Forward distance from the selected label',
        label(90, y + 26, 'Mₛ − s =', 'tick') + label(140, y + 26, v.reach, 'desk-number', 'start', 'reach'));
      bracket += group('cycleLength', 'Cycle length', label(right - 102, y + 26, 'Cycle length', 'tick') +
        label(right - 14, y + 26, v.cycleLength, 'desk-number', 'end', 'cycleLength'));
      graph += group('forward-reach', 'Distance from the selected label to the largest label in its cycle', bracket);
    } else {
      graph += label(13, narrow ? 233 : 472, 'Orange arrows trace the selected path.', 'tick');
    }
    return svgSize(narrow ? 388 : 980, narrow ? matrixH + arcH + 30 : matrixH + 20,
      move(narrow ? 12 : 10, 10, group('matrix', 'Permutation in the early square', matrix)) +
      move(narrow ? 12 : left + 20, narrow ? matrixH + 20 : 10,
        group('forward-view', 'Directed edges on the number line', graph)));
  }

  root.LuceFigures = {fmt, label, line, rect, dot, group, move, tick, svgSize, exposure, assignment, rankedCycles, forwardSurvival};
  if (typeof module !== 'undefined') module.exports = root.LuceFigures;
})(globalThis);
