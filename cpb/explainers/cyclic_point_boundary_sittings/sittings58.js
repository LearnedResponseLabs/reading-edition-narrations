/* Sittings 5 to 8: the exact panels. Each scene's sliders, its opening state and its exact numbers, and the drawing of
   them. Labels run from 0 to n − 1, as in Lean. The scenes are added to the tables of core.js and visual.js, so the
   app mounts them like the first four. */
(function (root) {
  'use strict';
  const {q} = root.SeriesExact || require('./common/exact.js');
  const core = root.BoundaryCore || require('./core.js');
  const visual = root.BoundaryVisual || require('./visual.js');
  const N = root.BoundaryNumbers || require('./numbers.js');
  const {weight, subscript} = core;
  const {txt, rect, number, cell, isDecimal} = visual;
  const {exactField, parse} = N;
  const sumF = (F, xs) => xs.reduce((a, b) => a.add(b), F.int(0));
  const range = n => Array.from({length: n}, (_, i) => i);
  const sub = n => String(n).split('').map(d => '₀₁₂₃₄₅₆₇₈₉'[d]).join('');
  const minus = s => String(s).replace(/^-/, '−');
  const region = (name, body) => `<g data-geometry-group="${name}" data-region="${name}">${body}</g>`;

  // ---- exact algebra from the Lean definitions ----
  // pf: the first-row recursion of PG.LinearAlgebra.pf. For a 2(m+1) × 2(m+1) matrix, the sum over j = 0, …, 2m of
  // (−1)^j · A 0 (j+1) · pf of A on the labels pfDelete j (i ↦ i + 1 below j, i + 2 from j on); the empty Pfaffian is 1.
  const pfDelete = (j, i) => i < j ? i + 1 : i + 2;
  // Entries are numbers of one field F (exact rationals or decimals, numbers.js); plain integers are taken exactly.
  function pfTerms(A, F = exactField) {
    const n = A.length, at = x => typeof x === 'number' ? F.int(x) : x;
    return range(n - 1).map(j => {
      const rest = range(n - 2).map(i => pfDelete(j, i));
      return {j, partner: j + 1, rest, pivot: at(A[0][j + 1]), minor: pf(rest.map(r => rest.map(c => A[r][c])), F)};
    });
  }
  function pf(A, F = exactField) {
    if (A.length === 0) return F.int(1);
    return sumF(F, pfTerms(A, F).map(t => t.j % 2 ? t.pivot.mul(t.minor).mul(F.int(-1)) : t.pivot.mul(t.minor)));
  }
  // PfMatching (m + 1) = Fin (2m + 1) × PfMatching m: point 0 is paired with j + 1, and a matching of the other 2m
  // points is carried over by pfDelete j. matchingParity adds the offsets j. Listed by the partner of point 0.
  function matchings(m) {
    if (m === 0) return [{pairs: [], offsets: [], parity: 0}];
    const out = [];
    for (let j = 0; j < 2 * m - 1; j++) {
      for (const rest of matchings(m - 1)) {
        out.push({pairs: [[0, j + 1], ...rest.pairs.map(([a, b]) => [pfDelete(j, a), pfDelete(j, b)])],
                  offsets: [j, ...rest.offsets], parity: j + rest.parity});
      }
    }
    return out;
  }
  // Chords of points placed in label order around a circle cross when their ends interleave.
  const crossings = pairs => pairs.reduce((acc, [a, b], i) => acc + pairs.slice(i + 1)
    .filter(([c, d]) => (a < c && c < b && b < d) || (c < a && a < d && d < b)).length, 0);
  const count = m => matchings(m).length;

  // ---- drawing helpers: label ids carry the scene prefix; light names do not ----
  function grid(prefix, name, title, values, {x, y, dx, dy, rows, cols, keys = cols, shade = () => '', compact = false,
                                             link = null, rowKeys = rows, rowClass = 'axis'}) {
    let svg = txt(prefix + '-heading', x, y, title, 'heading');
    cols.forEach((col, j) => { svg += txt(`${prefix}-col-${j}`, x + (j + 1.5) * dx, y + 18, col, 'axis', 'middle'); });
    values.forEach((row, i) => {
      const cy = y + 31 + (i + 0.5) * dy;
      svg += txt(`${prefix}-row-${i}`, x + dx * 0.48, cy, rows[i], rowClass, 'middle');
      row.forEach((value, j) => {
        const cx = x + (j + 1.5) * dx, lid = `${prefix}-cell-${i}-${j}`;
        if (value === null) return;
        const linked = link ? link(i, j) : '';
        svg += rect(cx - dx / 2 + 1, cy - dy / 2 + 1, dx - 2, dy - 2, lid, 'cell ' + shade(i, j),
                    `data-geometry="${name}-${rowKeys[i]}-${keys[j]}"` + (linked ? ` data-link="${linked}"` : ''));
        svg += cell(lid, cx, cy, value, dx - 4, compact ? 'compact' : 'number');
      });
    });
    return region(name, svg);
  }
  const cellBox = (x, y, dx, dy, i, j) => [x + (j + 1.5) * dx - dx / 2 + 1, y + 31 + (i + 0.5) * dy - dy / 2 + 1, dx - 2, dy - 2];
  function metric(prefix, name, x, y, label, value, w, h = 26, link = '') {
    return region(name, rect(x, y, w, h, prefix + '-label', 'metric', `data-geometry="${name}"` + (link ? ` data-link="${link}"` : '')) +
      txt(prefix + '-label', x + 8, y + h / 2, label, 'axis') + number(prefix + '-value', x + w - 8, y + h / 2, value, 'end'));
  }
  const line = (x1, y1, x2, y2, label, cls, name) =>
    `<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" aria-labelledby="${label}" class="${cls}"${name ? ` data-geometry="${name}"` : ''}/>`;
  const circle = (x, y, r, label, cls, name) =>
    `<circle cx="${x}" cy="${y}" r="${r}" aria-labelledby="${label}" class="${cls}"${name ? ` data-geometry="${name}"` : ''}/>`;
  const r2 = x => Math.round(x * 100) / 100;

  // ---------------- Sitting 5: the symmetric Perron theorem ----------------
  const edgeKeys = ['01', '02', '12'];
  const s042 = {
    initial: {h01: 1, h02: 1, h12: 1, x0: 1, x1: 1, x2: 1, s0: 1, s1: 1, s2: 1, s3: 1},
    sliders: [
      ...edgeKeys.map(k => ({key: 'h' + k, label: `H${sub(k[0])}${sub(k[1])}`, name: `H${sub(k[0])}${sub(k[1])}`,
                             min: 0, max: 3, step: 0.5, fine: 0.01, group: 'entries'})),
      ...range(3).map(i => ({key: 'x' + i, label: 'x' + sub(i), min: -2, max: 2, step: 1, group: 'entries'}))
    ],
    // the exact panel uses H and x; the compound view's weights belong to the plot
    uses: key => !/^s\d$/.test(key),
    // the edges with a positive entry are listed by label ("01"), not as numbers
    labelKeys: ['edges'],
    calculate(st, F) {
      const off = Object.fromEntries(edgeKeys.map(k => [k, F.of(st['h' + k])]));
      const H = range(3).map(i => range(3).map(j => i === j ? F.int(1) : off[Math.min(i, j) + '' + Math.max(i, j)]));
      const x = range(3).map(i => F.int(st['x' + i])), ax = x.map(v => v.abs());
      const apply = v => H.map(row => sumF(F, row.map((h, j) => h.mul(v[j]))));
      const quad = v => sumF(F, H.flatMap((row, i) => row.map((h, j) => h.mul(v[i]).mul(v[j]))));
      const Hx = apply(x), quadX = quad(x), quadAbs = quad(ax), norm = sumF(F, x.map(v => v.mul(v)));
      // Connected H: every label reached from 0 along adjacency (i ≠ j and 0 < H i j); H is symmetric here.
      const edges = edgeKeys.filter(k => F.sign(off[k]) > 0);
      const seen = new Set([0]);
      for (let pass = 0; pass < 3; pass++) {
        for (const k of edges) {
          const [a, b] = [Number(k[0]), Number(k[1])];
          if (seen.has(a) || seen.has(b)) { seen.add(a); seen.add(b); }
        }
      }
      // Eigen H λ x for a nonzero x: λ = xᵀHx/‖x‖² and Hx = λx in every coordinate.
      const empty = F.isZero(norm);
      let eigen = null;
      if (!empty) {
        const l = quadX.div(norm);
        if (Hx.every((v, i) => F.isZero(v.sub(l.mul(x[i]))))) eigen = F.str(l);
      }
      return {
        matrix: H.map(row => row.map(F.str)), entries: edgeKeys.map(k => F.str(off[k])), edges,
        connected: seen.size === 3, x: x.map(F.str), absx: ax.map(F.str), Hx: Hx.map(F.str),
        quadX: F.str(quadX), quadAbs: F.str(quadAbs), norm: F.str(norm), eigen,
        ratio: empty ? null : F.str(quadX.div(norm)), ratioAbs: empty ? null : F.str(quadAbs.div(norm)),
        allOnes: edgeKeys.every(k => F.isZero(off[k].sub(F.int(1))))
      };
    }
  };
  function drawS042(o) {
    let svg = grid('e5-H', 'H', 'Matrix H', o.matrix, {x: 12, y: 17, dx: 34, dy: 22, rows: ['0', '1', '2'], cols: ['0', '1', '2'],
      shade: (i, j) => i !== j && o.matrix[i][j] !== '0' ? 'chosen' : '', compact: true,
      link: (i, j) => i === j ? '' : 'edge-' + Math.min(i, j) + Math.max(i, j)});
    svg += txt('e5-caption', 12, 126, o.allOnes ? 'all ones: the second compound of Â₃' : 'diagonal entries stay 1', 'axis');
    // the graph of positive off-diagonal entries
    const N = [[272, 62], [222, 122], [322, 122]], mid = [[228, 84], [316, 84], [272, 138]];
    let graph = txt('e5-graph-heading', 196, 17, 'Graph of H', 'heading') +
      txt('e5-connected', 196, 35, o.connected ? 'Connected H: yes' : 'Connected H: no', 'value');
    edgeKeys.forEach((k, e) => {
      const [a, b] = [Number(k[0]), Number(k[1])], on = o.edges.includes(k);
      // the edge runs between the two node circles, not into them
      const len = Math.hypot(N[b][0] - N[a][0], N[b][1] - N[a][1]), ux = (N[b][0] - N[a][0]) / len, uy = (N[b][1] - N[a][1]) / len;
      graph += line(r2(N[a][0] + 11 * ux), r2(N[a][1] + 11 * uy), r2(N[b][0] - 11 * ux), r2(N[b][1] - 11 * uy),
                    `e5-edge-${k}`, on ? 'edge' : 'edge missing', 'edge-' + k);
      graph += number(`e5-edge-${k}`, mid[e][0], mid[e][1], o.entries[e]);
    });
    N.forEach(([x, y], i) => {
      graph += circle(x, y, 10, `e5-node-${i}`, 'node', 'node-' + i) + txt(`e5-node-${i}`, x, y, String(i), 'number', 'middle', true);
    });
    svg += region('graph', graph);
    svg += grid('e5-vec', 'vectors', 'x, |x| and Hx', o.x.map((v, i) => [v, o.absx[i], o.Hx[i]]),
      {x: 12, y: 144, dx: 38, dy: 20, rows: ['0', '1', '2'], cols: ['x', '|x|', 'Hx'], keys: ['x', 'abs', 'Hx'],
       shade: (i, j) => j === 0 && o.x[i].startsWith('-') ? 'alternate' : j === 1 ? 'chosen' : '', compact: true,
       link: () => 'test-vector'});
    svg += metric('e5-quad', 'quadratic-x', 184, 144, 'xᵀHx', o.quadX, 164, 24, 'quotient-x') +
           metric('e5-quad-abs', 'quadratic-abs', 184, 172, '|x|ᵀH|x|', o.quadAbs, 164, 24, 'quotient-abs') +
           metric('e5-norm', 'norm', 184, 200, '‖x‖²', o.norm, 164, 24);
    const eigen = o.norm === '0' ? 'x = 0: no eigenvector' : o.eigen !== null ? `Hx = ${minus(o.eigen)} · x` : 'Hx is not a multiple of x';
    svg += region('eigen', txt('e5-eigen', 184, 240, eigen, 'value'));
    svg += region('rayleigh', txt('e5-rayleigh', 12, 256, o.ratio === null ? 'x = 0: both quotients are undefined'
      : `xᵀHx/‖x‖² = ${minus(o.ratio)} ≤ |x|ᵀH|x|/‖x‖² = ${o.ratioAbs} ≤ L`, 'axis'));
    return svg;
  }

  // ---------------- Sitting 6: the Pfaffian core ----------------
  const upper4 = [[0, 1], [0, 2], [0, 3], [1, 2], [1, 3], [2, 3]];
  // An alternating matrix from its entries above the diagonal, in the field F.
  const alternating = (n, entry, F = exactField) => range(n).map(i => range(n).map(j => {
    if (i === j) return F.int(0);
    const v = i < j ? entry(i, j) : entry(j, i), x = typeof v === 'number' ? F.int(v) : v;
    return i < j ? x : x.mul(F.int(-1));
  }));
  const s063 = {
    initial: {a01: 1, a02: 2, a03: 3, a12: 4, a13: 5, a23: 6, term: 1, tau: 1.5, h: 0.5},
    sliders: [
      ...upper4.map(([i, j]) => ({key: `a${i}${j}`, label: `A${sub(i)}${sub(j)}`, name: `A${sub(i)}${sub(j)}`,
                                  min: -6, max: 6, step: 1, fine: 0.01, group: 'entries'})),
      {key: 'term', label: 'Term j', min: 0, max: 2, step: 1}
    ],
    // the exact panel shows A; B(τ, h) is the plot's
    uses: key => key !== 'tau' && key !== 'h',
    calculate(st, F) {
      const A = alternating(4, (i, j) => F.of(st[`a${i}${j}`]), F);
      const terms = pfTerms(A, F).map(t => {
        const value = t.pivot.mul(t.minor).mul(F.int(t.j % 2 ? -1 : 1));
        return {j: t.j, partner: t.partner, rest: t.rest, pivot: F.str(t.pivot), minor: F.str(t.minor), value: F.str(value)};
      });
      const p = pf(A, F), d = F.det(A);
      return {matrix: A.map(row => row.map(F.str)), terms, term: st.term, pf: F.str(p), det: F.str(d),
              pfSquare: F.str(p.mul(p))};
    }
  };
  function drawS063(o) {
    const t = o.terms[o.term], X = 12, Y = 17, DX = 34, DY = 24;
    const inRest = i => t.rest.includes(i);
    let svg = grid('e6-A', 'A', 'Alternating A', o.matrix, {x: X, y: Y, dx: DX, dy: DY, rows: ['0', '1', '2', '3'], cols: ['0', '1', '2', '3'],
      shade: (i, j) => i === 0 && j === t.partner ? 'chosen' : inRest(i) && inRest(j) && i !== j ? 'related' : '', compact: true,
      // the term's entry A₀,ⱼ₊₁ is the plot's variable: its cells are the points on the Pf line and the det parabola
      link: (i, j) => (i === 0 && j === t.partner) || (j === 0 && i === t.partner) ? 'pf-point det-point' : ''});
    // each term's cells (its entry A 0 (j+1) and the block on its remaining labels), outlined when a narration lights it
    let outlines = '';
    for (const term of o.terms) {
      const cells = [[0, term.partner], ...term.rest.flatMap(i => term.rest.map(j => [i, j]))];
      for (const [i, j] of cells) {
        const [x, y, w, h] = cellBox(X, Y, DX, DY, i, j);
        outlines += rect(x, y, w, h, `e6-bar-label-${term.j}`, 'outline', `data-geometry="term-${term.j}"`);
      }
    }
    svg += region('term-cells', outlines);
    // the three terms as signed bars
    const top = Math.max(1, ...o.terms.map(term => Math.abs(parse(term.value))));
    let bars = txt('e6-bars-heading', 196, 17, 'First-row terms', 'heading') + line(200, 84, 350, 84, 'e6-bars-heading', 'axis-line');
    o.terms.forEach((term, k) => {
      const v = parse(term.value), h = Math.max(1.5, 40 * Math.abs(v) / top), cx = 225 + 50 * k;
      const y = v >= 0 ? 84 - h : 84;
      const name = `e6-bar-label-${k}`;
      bars += rect(cx - 15, r2(y), 30, r2(h), name, (v >= 0 ? 'pbar' : 'nbar') + (k === o.term ? ' current' : ''),
                   `data-geometry="term-${k}" data-number="${term.value}"`);
      bars += number(`e6-bar-value-${k}`, cx, v >= 0 ? r2(y - 8) : r2(y + h + 8), term.value);
      const sign = k % 2 ? '−' : '+';
      bars += txt(name, cx, 148, 'j = ' + k, 'axis', 'middle');
      bars += txt(`e6-bar-term-${k}`, cx, 164, `${sign}A${sub(0)}${sub(term.partner)}A${sub(term.rest[0])}${sub(term.rest[1])}`, 'tiny', 'middle');
    });
    svg += region('terms', bars);
    svg += region('delete', txt('e6-delete', 12, 180, `j = ${t.j}: partner ${t.partner}, remaining labels ${t.rest.join(', ')}`, 'axis'));
    svg += metric('e6-pf', 'pf', 12, 193, 'Pf A', o.pf, 108, 28, 'pf-point slope-line') + metric('e6-det', 'det', 126, 193, 'det A', o.det, 108, 28, 'det-point') +
           metric('e6-pf-square', 'pf-square', 240, 193, '(Pf A)²', o.pfSquare, 108, 28);
    const written = o.terms.map((term, k) => (k === 0 ? minus(term.value) : (term.value.startsWith('-') ? ' − ' + term.value.slice(1) : ' + ' + term.value))).join('');
    svg += region('expansion', txt('e6-expansion', 12, 238, `Pf A = ${written} = ${minus(o.pf)}`, 'value'));
    return svg;
  }

  // ---------------- Sitting 7: matchings ----------------
  // The entries above the diagonal, row by row, are 1, 1 + c, 1 + 2c, …: c = 0 gives the sign matrix Â, and c = 1 with
  // four points gives the matrix with entries 1, …, 6 of EX09 and EX10.
  const entryOf = (n, c) => (i, j) => 1 + c * (range(i).reduce((acc, r) => acc + n - 1 - r, 0) + (j - i - 1));
  const s072 = {
    initial: {size: 4, c: 1, matching: 1, s0: 1, s1: 1, s2: 1, s3: 1, s4: 1, s5: 1},
    sliders: [
      {key: 'size', label: 'Points n = 2m', min: 4, max: 6, step: 2},
      {key: 'c', label: 'Entry step c', min: 0, max: 2, step: 1},
      {key: 'matching', label: 'Matching shown', min: 0, max: ({size}) => count(size / 2) - 1, step: 1}
    ],
    adjust(next, changes, strict) {
      if (!strict || !Object.hasOwn(changes, 'matching')) next.matching = Math.min(next.matching, count(next.size / 2) - 1);
    },
    uses: (key, st) => !/^s\d$/.test(key) || Number(key.slice(1)) < st.size,
    // M = DAD with D = diag(s): its matchings' terms are ∏ sᵢ times A's (S057), and at s = 𝟙 it is A.
    calculate(st, F) {
      const n = st.size, A = alternating(n, entryOf(n, st.c), F), s = range(n).map(i => F.of(st['s' + i]));
      const M = A.map((row, i) => row.map((v, j) => s[i].mul(v).mul(s[j])));
      const list = matchings(n / 2).map(P => {
        const product = P.pairs.reduce((acc, [a, b]) => acc.mul(M[a][b]), F.int(1));
        const cross = crossings(P.pairs);
        return {pairs: P.pairs, offsets: P.offsets, parity: P.parity, crossings: cross, sign: P.parity % 2 ? -1 : 1,
                crossSign: cross % 2 ? -1 : 1, product: F.str(product), term: F.str(product.mul(F.int(P.parity % 2 ? -1 : 1)))};
      });
      const total = sumF(F, list.map((P, k) => {
        const product = P.pairs.reduce((acc, [a, b]) => acc.mul(M[a][b]), F.int(1));
        return product.mul(F.int(P.sign));
      }));
      const weights = s.reduce((acc, v) => acc.mul(v), F.int(1));
      return {n, c: st.c, matching: st.matching, entries: upperEntries(M, F), list, sum: F.str(total), pf: F.str(pf(M, F)),
              plus: list.filter(P => P.sign > 0).length, minus: list.filter(P => P.sign < 0).length,
              pfA: F.str(pf(A, F)), product: F.str(weights)};
    }
  };
  const upperEntries = (A, F) => A.flatMap((row, i) => row.slice(i + 1).map(x => F.str(x)));
  const pairText = pairs => pairs.map(([a, b]) => `${a}${b}`).join('·');
  function drawS072(o) {
    const M = o.list[o.matching], cx = 92, cy = 104, R = 60;
    const at = p => { const a = Math.PI / 2 + Math.PI / o.n - 2 * Math.PI * p / o.n; return [cx + R * Math.cos(a), cy - R * Math.sin(a), a]; };
    let svg = txt('e7-heading', 12, 17, `Matching ${o.matching} · ${o.list.length} in all`, 'heading');
    let circleSvg = `<circle cx="${cx}" cy="${cy}" r="${R}" aria-labelledby="e7-heading" class="guide"/>`;
    for (const [a, b] of M.pairs) {
      const [x1, y1] = at(a), [x2, y2] = at(b);
      circleSvg += line(r2(x1), r2(y1), r2(x2), r2(y2), 'e7-pairs', 'chord', `chord-${a}${b}`);
    }
    range(o.n).forEach(p => {
      const [x, y, a] = at(p);
      circleSvg += circle(r2(x), r2(y), 4.5, `e7-point-${p}`, 'point', 'point-' + p) +
        txt(`e7-point-${p}`, r2(cx + (R + 13) * Math.cos(a)), r2(cy - (R + 13) * Math.sin(a)), String(p), 'number', 'middle', true);
    });
    svg += region('circle', circleSvg);
    const sign = M.sign > 0 ? '+' : '−', crossSign = M.crossSign > 0 ? '+' : '−';
    const product = M.pairs.map(([a, b]) => `M${sub(a)}${sub(b)}`).join('');
    svg += region('matching', txt('e7-pairs', 12, 182, 'pairs ' + M.pairs.map(([a, b]) => `${a}–${b}`).join(', '), 'axis') +
      txt('e7-parity', 12, 197, `parity ${M.offsets.join(' + ')} = ${M.parity}: sign ${sign}`, 'axis') +
      txt('e7-term', 12, 212, `term ${sign}${product} = ${minus(M.term)}`, 'value'));
    const sup = k => String(k).split('').map(d => '⁰¹²³⁴⁵⁶⁷⁸⁹'[d]).join('');
    svg += region('crossing', txt('e7-crossing', 12, 229, `crossings ${M.crossings}: (−1)${sup(M.crossings)} gives ${crossSign}`, 'axis') +
      txt('e7-crossing-note', 12, 243, 'compared by a script (EX14)', 'tiny'));
    // every matching's term as a signed bar
    const top = Math.max(1e-12, ...o.list.map(m => Math.abs(parse(m.term)))), w = 148 / o.list.length;
    let bars = txt('e7-bars-heading', 196, 17, 'Matching terms of M', 'heading') +
      txt('e7-sum', 196, 35, `sum ${minus(o.sum)}`, 'value') + txt('e7-pf', 196, 50, `Pf M = ${minus(o.pf)}`, 'axis') +
      line(200, 112, 350, 112, 'e7-bars-heading', 'axis-line');
    o.list.forEach((m, k) => {
      const v = parse(m.term), h = Math.max(1.5, 36 * Math.abs(v) / top), x = 202 + k * w;
      const name = o.list.length <= 3 ? `e7-bar-label-${k}` : 'e7-bars-heading';
      bars += rect(r2(x + 1), r2(v >= 0 ? 112 - h : 112), r2(w - 2), r2(h), name,
                   (v >= 0 ? 'pbar' : 'nbar') + (k === o.matching ? ' current' : ''),
                   `data-geometry="matching-${k}" data-number="${m.term}" data-link="scaled-${k}"`);
      if (o.list.length <= 3) {
        bars += txt(name, r2(x + w / 2), 184, pairText(m.pairs), 'tiny', 'middle');
        bars += number(`e7-bar-value-${k}`, r2(x + w / 2), r2(v >= 0 ? 112 - h - 8 : 112 + h + 8), m.term);
      }
    });
    bars += txt('e7-signs', 196, 201, `${o.plus} signed +, ${o.minus} signed −`, 'axis');
    const entries = o.c === 0 ? 'A = Â: entries 1 above the diagonal'
      : `A: entries ${[0, 1, 2].map(k => 1 + o.c * k).join(', ')}, … row by row`;
    bars += txt('e7-entries', 196, 216, entries, 'tiny');
    bars += txt('e7-product', 196, 232, `Pf A = ${minus(o.pfA)} · ∏ sᵢ = ${minus(o.product)}`, 'tiny');
    svg += region('terms', bars);
    // M = DAD above its diagonal, the entries the matchings multiply
    const rows = range(o.n - 1), cols = range(o.n).slice(1);
    let k = 0;
    const upper = rows.map(i => cols.map(j => j > i ? o.entries[k++] : null));
    svg += grid('e7-M', 'M', 'M = DAD, D = diag(s), above the diagonal', upper,
      {x: 12, y: 262, dx: 52, dy: 14, rows: rows.map(String), cols: cols.map(String), compact: true, rowClass: 'tiny',
       shade: (i, j) => M.pairs.some(([a, b]) => a === rows[i] && b === cols[j]) ? 'chosen' : '',
       link: (i, j) => `chord-${rows[i]}${cols[j]}`});
    return svg;
  }

  // ---------------- Sitting 8: the numerators ----------------
  const pairsOf = n => range(n).flatMap(i => range(n).filter(j => j > i).map(j => [i, j]));
  // X's entries: the opening is EX11's X = [[1, 1, 0], [0, 1, 1]], and a fourth column (−1, 1) when n = 4.
  const X0 = [[1, 1, 0, -1], [0, 1, 1, 1]];
  const s017 = {
    initial: {n: 3, ...Object.fromEntries([0, 1].flatMap(r => range(4).map(c => ['x' + r + c, X0[r][c]]))),
              s0: 1, s1: 1, s2: 1, s3: 1},
    sliders: [
      {key: 'n', label: 'Columns n', min: 3, max: 4, step: 1},
      ...[0, 1].flatMap(r => range(4).map(c => ({key: 'x' + r + c, label: `X${sub(r)}${sub(c)}`, name: `X${sub(r)}${sub(c)}`,
                                                  min: -2, max: 2, step: 1, fine: 0.01, group: 'entries'})))
    ],
    used: (key, st) => !/^x\d\d$/.test(key) || Number(key[2]) < st.n,
    uses: (key, st) => !/^[xs]\d/.test(key) || Number(key[key.length - 1]) < st.n,
    calculate(st, F) {
      const n = st.n, cols = range(n), s = cols.map(i => F.of(st['s' + i]));
      const X = [0, 1].map(r => cols.map(c => F.of(st['x' + r + c])));
      // weightedSign s = diag s · signMatrix · diag s, signMatrix i j = 1 for i < j, −1 for j < i, 0 on the diagonal
      const M = cols.map(i => cols.map(j => i === j ? F.int(0) : s[i].mul(s[j]).mul(F.int(i < j ? 1 : -1))));
      const rows = pairsOf(n).map(([i, j]) => {
        const coef = s[i].mul(s[j]), minor = F.det([[X[0][i], X[0][j]], [X[1][i], X[1][j]]]);
        return {pair: [i, j], coef: F.str(coef), minor: F.str(minor), product: F.str(coef.mul(minor)),
                block: F.str(pf([[M[i][i], M[i][j]], [M[j][i], M[j][j]]], F)), value: coef.mul(minor)};
      });
      const total = sumF(F, rows.map(r => r.value));
      rows.forEach(r => { delete r.value; });
      const form = X.map(xr => X.map(yr => sumF(F, cols.flatMap(i => cols.map(j => xr[i].mul(M[i][j]).mul(yr[j]))))));
      // the star-bordered block on {0, 1, 2}, the star first: row (0, s), column −s, then SÂS
      const star = [[F.int(0), ...s.slice(0, 3)], ...range(3).map(i => [s[i].mul(F.int(-1)), ...M[i].slice(0, 3)])];
      const product = s.slice(0, 3).reduce((acc, v) => acc.mul(v), F.int(1));
      return {n, X: X.map(r => r.map(F.str)), M: M.map(r => r.map(F.str)), rows, total: F.str(total),
              numerator: F.str(total.mul(total)), form: form.map(r => r.map(F.str)), det: F.str(F.det(form)),
              starPf: F.str(pf(star, F)), starDet: F.str(F.det(star)), product: F.str(product),
              productSquare: F.str(product.mul(product))};
    }
  };
  function drawS017(o) {
    const n = o.n, labels = range(n).map(String);
    let svg = grid('e8-X', 'X', 'X', o.X, {x: 12, y: 17, dx: 30, dy: 22, rows: ['0', '1'], cols: labels, compact: true,
      link: (_, j) => 'column-' + j});
    svg += grid('e8-M', 'SAS', 'SÂS', o.M, {x: 176, y: 17, dx: 34, dy: 20, rows: labels, cols: labels, compact: true,
      shade: (i, j) => i === j ? '' : i < j ? 'related' : 'alternate'});
    const keys = o.rows.map(r => r.pair.join(''));
    svg += grid('e8-pairs', 'pairs', 'Pairs I = {i, j}', o.rows.map(r => [r.coef, r.minor, r.product, r.block]),
      {x: 12, y: 136, dx: 44, dy: 18, rows: keys, cols: ['sᵢsⱼ', 'Δᵢⱼ(X)', 'product', 'Pf'],
       keys: ['coefficient', 'minor', 'product', 'block'], compact: true, shade: (_, j) => j === 2 ? 'chosen' : '',
       link: i => 'minor-' + keys[i]});
    svg += grid('e8-F', 'form', 'X SÂS Xᵀ', o.form, {x: 244, y: 136, dx: 34, dy: 20, rows: ['0', '1'], cols: ['0', '1'], compact: true});
    svg += region('sum', txt('e8-sum', 244, 224, `Σ sᵢsⱼΔᵢⱼ = ${minus(o.total)}`, 'axis'));
    svg += metric('e8-numerator', 'numerator', 12, 282, '(Σ sᵢsⱼΔᵢⱼ)²', o.numerator, 164, 30, 'area') +
           metric('e8-det', 'det-form', 184, 282, 'det(X SÂS Xᵀ)', o.det, 164, 30);
    svg += region('star', txt('e8-star', 12, 326, `Star-bordered SÂS on {0, 1, 2}: Pf = ${minus(o.starPf)}, s₀s₁s₂ = ${minus(o.product)}`, 'axis') +
      txt('e8-star-det', 12, 342, `its det = ${minus(o.starDet)} = (s₀s₁s₂)², S018 with X = 1₃`, 'axis'));
    return svg;
  }

  [s042, s063, s072, s017].forEach(core.withField);
  Object.assign(core.scenes, {'s05-S042': s042, 's06-S063': s063, 's07-S072': s072, 's08-S017': s017});
  Object.assign(visual.drawings, {'s05-S042': drawS042, 's06-S063': drawS063, 's07-S072': drawS072, 's08-S017': drawS017});
  const api = {pf, pfTerms, pfDelete, matchings, crossings, entryOf, alternating, pairsOf};
  root.BoundarySittings58 = api;
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
})(globalThis);
