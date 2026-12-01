(function (root) {
  'use strict';
  const {pairs, labels, shownColumns, scenes} = root.BoundaryCore || require('./core.js');
  const {parse} = root.BoundaryNumbers || require('./numbers.js');
  const escape = s => String(s).replace(/[&<>"']/g, c => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
  })[c]);
  const txt = (id, x, y, value, cls = '', align = 'start', integer = false, extra = '') =>
    `<text id="${id}" x="${x}" y="${y}" text-anchor="${align}" class="${cls}"${integer ? ' data-integer=""' : ''}${extra}>${escape(value)}</text>`;
  // A decimal (off the exact steps) carries the class `decimal`, which the page marks.
  const isDecimal = value => /\.\d|×10/.test(String(value));
  // A matrix cell's number, centred in a cell `room` wide. A small decimal printed as m.m×10ᵉ takes a smaller face
  // (`exp-number`); a number whose characters (monospace, about 0.61 em each) would still run past the cell is drawn
  // squeezed to the cell's width, so it never runs into its neighbour. size: 'number' (12 px), 'compact' (10.5 px),
  // 'small' (9.5 px, the plot's small matrices, which are not marked decimal: the plot's values are all decimals).
  function cell(id, cx, cy, value, room, size = 'number', mark = true) {
    const s = String(value), exp = /×10/.test(s);
    const px = exp ? 9 : {number: 12, compact: 10.5, small: 9.5}[size];
    const width = s.length * (0.61 * px - (exp ? 0.4 : 0));
    const cls = 'number' + (size === 'compact' ? ' compact-number' : size === 'small' ? ' small-number' : '') +
                (mark && isDecimal(s) ? ' decimal' : '') + (exp ? ' exp-number' : '');
    return txt(id, cx, cy, s, cls, 'middle', mark && /^-?\d+$/.test(s),
               width > room ? ` textLength="${room}" lengthAdjust="spacingAndGlyphs"` : '');
  }
  const number = (id, x, y, value, align = 'middle') =>
    txt(id, x, y, value, 'number' + (isDecimal(value) ? ' decimal' : ''), align, /^-?\d+$/.test(value));
  const rect = (x, y, w, h, label, cls, attrs = '') =>
    `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="3" aria-labelledby="${label}" class="${cls}" ${attrs}/>`;
  const group = (id, region, shapes) =>
    `<g data-geometry-group="${id}" data-region="${region}">${shapes}</g>`;

  // A part a click selects (sittings 1 to 3): data-select names its action (core.js, scene.click), the scene's note
  // describes it, and `tab` makes it a stop in the Tab order (one stop per action; Enter and Space act).
  const pick = (select, note, tab) =>
    ` data-select="${select}" role="button" aria-describedby="${note}"` + (tab ? ' tabindex="0"' : '');
  // The note the page shows beside a clickable panel: the state's text (data-default), replaced while a part is
  // pointed at (what its click does), while a column is pending, or after a refused click.
  const selectNote = (id, x, y, text, align) =>
    txt(id, x, y, text, 'axis select-note', align, false, ` data-default="${escape(text)}" aria-live="polite"`);
  // A box round column j of a matrix drawn by matrix(): solid when the column is in the selection; the page marks a
  // pending column (S009) or a refused one (S056) on it.
  const columnBox = ({x, y, dx, dy}, rowCount, j, column, label, cls = '') =>
    `<rect x="${x+(j+1)*dx+3}" y="${y+10}" width="${dx-6}" height="${22+rowCount*dy}" rx="4" aria-labelledby="${label}" ` +
    `class="col-box${cls ? ' '+cls : ''}" data-column-box="${column}"/>`;

  // rowKeys and colKeys name the cells (`id-row-col`) when the printed labels differ; link(i, j) lists the names of the
  // parts of the other panel a cell is drawn as. pickCell(i, j), pickCol(j) and pickRow(i) make a cell, a column
  // header or a row label clickable ({select, tab, part, cls}; a header or label gets a box behind its text).
  function matrix(id, title, values, {x, y, dx, dy, rows, cols, rowKeys = rows, colKeys = cols, shade = () => '',
                                      compact = false, link = null, note = '', pickCell = null, pickCol = null,
                                      pickRow = null}) {
    let svg = txt(id+'-heading', x, y, title, 'heading');
    const hit = (bx, by, w, h, label, p) => rect(bx, by, w, h, label, 'head-hit' + (p.cls ? ' '+p.cls : ''),
      pick(p.select, note, true).trim() + (p.part ? ` data-part="${p.part}"` : ''));
    cols.forEach((col, j) => {
      const p = pickCol && pickCol(j);
      if (p) svg += hit(x+(j+1)*dx+1, y+9, dx-2, 18, id+'-col-'+j, p);
      svg += txt(id+'-col-'+j, x+(j+1.5)*dx, y+18, col, 'axis', 'middle');
    });
    values.forEach((row, i) => {
      const cy = y+31+(i+0.5)*dy;
      const p = pickRow && pickRow(i);
      if (p) svg += hit(x+1, cy-dy/2+1, dx-2, dy-2, id+'-row-'+i, p);
      svg += txt(id+'-row-'+i, x+dx*0.48, cy, rows[i], 'axis', 'middle');
      row.forEach((value, j) => {
        if (value === null) return;
        const cx = x+(j+1.5)*dx;
        const lid = id+'-cell-'+i+'-'+j;
        const shape = id+'-'+rowKeys[i]+'-'+colKeys[j];
        const linked = link ? link(i, j) : '';
        const c = pickCell && pickCell(i, j);
        svg += rect(cx-dx/2+1, cy-dy/2+1, dx-2, dy-2, lid, 'cell '+shade(i,j),
                    `data-geometry="${shape}"` + (linked ? ` data-link="${linked}"` : '') +
                    (c ? pick(c.select, note, c.tab) : ''));
        svg += cell(lid, cx, cy, value, dx - 4, compact ? 'compact' : 'number');
      });
    });
    return group(id, 'geometry', svg);
  }

  // pickBar: (key, i) => {select, picked} makes each minor's column (its value, bar and label) one clickable part; the
  // selected minor's column is boxed.
  function bars(keys, values, pickBar = null, note = '') {
    const fullScale = 6;
    const cols = 336/keys.length;
    let svg = txt('bars-heading', 12, 115, 'Maximal minors', 'heading');
    keys.forEach((key, i) => {
      const cx = 12 + cols*(i+0.5);
      const height = Math.abs(parse(values[i]))/fullScale*37;
      const name = 'bar-label-'+i;
      const p = pickBar && pickBar(key, i);
      if (p) svg += rect(cx-cols/2+2, 124, cols-4, 82, name, 'bar-hit' + (p.picked ? ' picked' : ''),
                         pick(p.select, note, true).trim() + ` data-part="minor-${key}"`);
      svg += txt(name, cx, 197, 'Δ'+key, 'axis', 'middle');
      // a clickable minor's value is boxed with its bar, so it is drawn as a cell's number: a small decimal in the
      // smaller face, and nothing wider than its box
      svg += p ? cell('bar-value-'+i, cx, 135, values[i], cols - 10) : number('bar-value-'+i, cx, 135, values[i]);
      svg += rect(cx-15, 184-Math.max(1.5, height), 30, Math.max(1.5, height), name,
        'bar', `data-bar="minor-${key}" data-minor-index="${i}" data-number="${values[i]}" data-value-label="bar-value-${i}"` +
        (p ? pick(p.select, note, false) : ''));
    });
    return group('minors', 'bars', svg);
  }

  function metric(id, x, y, label, value, width = 161, link = '') {
    const tag = id+'-label';
    return group(id, 'values',
      rect(x, y, width, 36, tag, 'metric', `data-geometry="${id}"` + (link ? ` data-link="${link}"` : '')) +
      txt(tag, x+10, y+18, label, 'axis') +
      number(id+'-value', x+width-10, y+18, value, 'end'));
  }

  // S056: the matrix in view lists the columns the plot draws, in its order (core.shownColumns); a column passed by the
  // turn is listed negated (−j) at the end. Its cells and minors are named by position.
  function drawEndpoint(o, st) {
    const {n, left} = st, shown = shownColumns(st);
    const dx = 336/(n+1), heads = shown.map(c => (c.passed ? '−' : '') + c.column), pos = labels(n);
    const byPair = new Map(pairs(n).map((p,i) => [p.join(','), o.minors[i]]));
    const rows = labels(n-1), cols = labels(n).slice(1);
    const minorTable = rows.map(i => cols.map(j => byPair.get(i+','+j) ?? null));
    const block = j => shown[j].column <= left ? 1 : 2;
    let runs = '';
    for (let j = 0; j < n;) {
      let k = j;
      while (k + 1 < n && block(k + 1) === block(j)) k++;
      const text = (k - j + 1)*dx >= 56 ? 'Block '+block(j) : 'B'+block(j);
      runs += txt('block-run-'+j, 12+(1+(j+k+1)/2)*dx, 106, text, 'axis', 'middle');
      j = k + 1;
    }
    const zero = v => v === '0';
    // the minors take the full width (at most 56 a column), so a small minor's m.m×10ᵉ fits its cell; Part and the
    // counts sit in a row below them
    const tdx = Math.min(56, 336/n), my = 250;
    // a click on a column (a cell or its header) ends block 1 at the statement's column it shows (−j is column j);
    // the column that ends block 1 is boxed
    const note = 's02-note', at = {x: 12, y: 17, dx, dy: 23};
    const boxes = shown.map((c, j) => columnBox(at, 2, j, c.column, 'endpoint-col-'+j, c.column === left ? 'picked' : '')).join('');
    return matrix('endpoint', 'Matrix in view', o.matrix, {
      ...at, rows: [1, 2], cols: heads, colKeys: pos, note,
      shade: (_,j) => block(j) === 1 ? 'chosen' : 'alternate', link: (_, j) => 'vector-'+shown[j].column,
      pickCell: (_, j) => ({select: 'column:'+shown[j].column, tab: false}),
      pickCol: j => ({select: 'column:'+shown[j].column, part: 'endpoint-1-'+(j+1)})
    }) + boxes + selectNote(note, 348, 17, scenes['s02-S056'].note(st), 'end') + runs +
    matrix('transversals', 'Maximal minors Δᵢⱼ', minorTable, {
      x: 12, y: 128, dx: tdx, dy: 17, rows: rows.map(i => heads[i-1]), cols: cols.map(j => heads[j-1]),
      rowKeys: rows, colKeys: cols, compact: true,
      shade: (i,j) => minorTable[i][j] !== null && !zero(minorTable[i][j]) ? 'chosen' : '',
      link: (i, j) => 'vector-'+shown[rows[i]-1].column+' vector-'+shown[cols[j]-1].column
    }) +
    txt('endpoint-product', 218, 128, 't = 0: '+o.sizes.join(' × ')+' = '+o.product, 'heading') +
    metric('endpoint-part', 12, my, 'Part(X)', o.part, 108, 'point') +
    metric('endpoint-support', 126, my, 'Surviving', o.support, 108) +
    metric('endpoint-zero', 240, my, 'Zero minors', o.vanishing, 108);
  }

  // S025: SÂS with S = diag(s), the matrix whose top pair the plot draws; at s = 𝟙 it is the sign matrix Âₙ.
  // A click on a cell (i, j) of SÂS puts row i into I and column j into J; a row label changes I only, a column label
  // J only. Each set keeps the two labels clicked last: the older one (dashed) goes next.
  function drawSign(o, st) {
    const axis = labels(o.matrix.length).map(String);
    const n = axis.length, dx = n <= 4 ? 40 : 34, X2 = 224, note = 's03-note';
    const older = {rows: st.rows.split(',')[0], cols: st.cols.split(',')[0]};
    const mark = (set, key, label) => (o[set].includes(label) ? 'member' : '') + (older[set] === label ? ' older' : '');
    const picture = matrix('sign', 'SÂS, S = diag(s)', o.matrix, {
      x: 12, y: 17, dx, dy: 22, rows: axis, cols: axis, compact: true, note,
      shade: (i,j) => {
        const row = o.rows.includes(axis[i]), col = o.cols.includes(axis[j]);
        return row && col ? 'chosen' : row || col ? 'related' : '';
      },
      link: (i, j) => i === j ? 'point-'+(i+1) : 'point-'+(i+1)+' point-'+(j+1),
      pickCell: (i, j) => ({select: 'cell:'+axis[i]+','+axis[j], tab: true}),
      pickRow: i => ({select: 'row:'+axis[i], part: 'label-'+axis[i], cls: mark('rows', i, axis[i]).trim()}),
      pickCol: j => ({select: 'col:'+axis[j], part: 'label-'+axis[j], cls: mark('cols', j, axis[j]).trim()})
    }) + selectNote(note, 12, 258, scenes['s03-S025'].note(st), 'start') +
    matrix('selected', 'Selected minor', o.block, {
      x: X2, y: 17, dx: 41, dy: 22, rows: o.rows, cols: o.cols, compact: true,
      shade: () => 'chosen'
    }) + metric('sign-det', X2, 103, 'det', o.determinant, 124, 'compound') +
    group('sign-factor', 'values', txt('sign-factor-1', X2, 152, 'det Â(I, J) = '+o.signDet.replace(/^-/, '−'), 'axis') +
      txt('sign-factor-2', X2, 168, '∏ s on I, J: '+o.factor, 'axis'));
    let order = txt('order-heading', 12, 181, 'Row and column labels', 'heading');
    const step = 336/axis.length;
    axis.forEach((label, i) => {
      const cx = 12+step*(i+.5);
      const row = o.rows.includes(label), col = o.cols.includes(label);
      const code = row && col ? 'I, J' : row ? 'I' : col ? 'J' : '—';
      const id = 'order-label-'+i;
      order += rect(cx-step/2+2, 195, step-4, 47, id, 'cell '+(row || col ? 'chosen' : ''),
                    `data-geometry="label-${label}" data-link="point-${label}"`) +
               number(id, cx, 208, label) +
               txt('order-side-'+i, cx, 228, code, 'axis', 'middle');
    });
    return picture + group('labels', 'geometry', order);
  }

  function drawOdd(o) {
    const bordered = ['★', ...labels(3)];
    return matrix('star', 'Star-bordered Â', o.border, {
      x: 12, y: 17, dx: 32, dy: 24, rows: bordered, cols: bordered,
      shade: (i,j) => i === 0 ? 'chosen' : j === 0 ? 'alternate' : ''
    }) + matrix('cofactors', 'Signed cofactor terms', o.cofactors, {
      x: 182, y: 17, dx: 41, dy: 24, rows: labels(3), cols: labels(3), compact: true,
      shade: (i,j) => o.cofactors[i][j].startsWith('-') ? 'alternate' : 'chosen',
      link: (i, j) => i === j ? 'vertex-'+(i+1) : 'vertex-'+(i+1)+' vertex-'+(j+1)
    }) +
    metric('border-det', 12, 157, 'Border determinant', o.borderDet) +
    metric('weight-factor', 187, 157, '(s₁s₂s₃)²', o.factor) +
    metric('cofactor-sum', 12, 204, 'Cofactor sum', o.contracted, 161, 'entry') +
    metric('factored-entry', 187, 204, 'Factored entry', o.factored, 161, 'entry');
  }

  // S009: X, its six maximal minors and Part. A click on a minor's bar selects it; two columns clicked in turn select
  // the minor on them. The selected minor's columns are boxed and its 2 × 2 determinant is written out below.
  function drawClean(o, st) {
    const box = {x: 12, y: 17, dx: 67, dy: 24}, chosen = o.selected ? o.selected.cols.map(Number) : [];
    const note = 's01-note';
    let svg = matrix('matrix', 'Matrix X', o.matrix, {
      ...box, rows: [1, 2], cols: labels(4), note,
      shade: (_,j) => j===2 ? 'chosen' : '', link: (_, j) => 'vector-'+(j+1),
      pickCell: (_, j) => ({select: 'column:'+(j+1), tab: false}),
      pickCol: j => ({select: 'column:'+(j+1), part: 'matrix-1-'+(j+1)})
    });
    labels(4).forEach((c, j) => {
      svg += columnBox(box, 2, j, c, 'matrix-col-'+j, chosen.includes(c) ? 'picked' : '');
    });
    svg += selectNote(note, 348, 17, scenes['s01-S009'].note(st), 'end');
    svg += bars(pairs(4).map(p => p.join('')), o.minors,
                (key, i) => ({select: 'minor:'+pairs(4)[i].join(','), picked: !!o.selected && o.selected.key === key}), note);
    svg += metric('part', 12, 207, 'Part(X)', o.part, 161, 'point') + metric('support', 184, 207, 'Support count', o.support);
    if (o.selected) {
      const [x1i, x2j, x1j, x2i] = o.selected.entries, s = o.selected;
      const text = 'Δ'+s.cols.map(c => '₀₁₂₃₄₅₆₇₈₉'[c]).join('')+' = '+x1i+' × '+x2j+' − '+x1j+' × '+x2i+' = '+s.value;
      svg += group('selected-minor', 'values', txt('s01-det', 12, 258, text, 'number det-line' + (isDecimal(text) ? ' decimal' : '')));
    } else {
      svg += group('selected-minor', 'values', txt('s01-det', 12, 258, 'No minor selected', 'axis'));
    }
    return svg;
  }

  const drawings = {
    's01-S009': drawClean,
    's02-S056': drawEndpoint,
    's03-S025': drawSign,
    's04-S047': drawOdd
  };

  const badges = numbers => numbers.zero
    ? '<span class="badge">Part = 0 by convention when all maximal minors vanish.</span>' : '';
  const api = {drawings, badges, escape, txt, rect, number, cell, matrix, group, metric, isDecimal};
  root.BoundaryVisual = api;
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
})(globalThis);
