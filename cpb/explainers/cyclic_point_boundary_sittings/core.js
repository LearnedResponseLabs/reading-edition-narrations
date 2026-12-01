/* The scenes' one state each. A scene's variables are the controls of both panels: `sliders` here (under the exact
   panel) and its plot's `sliders` (geometry.js, under the plot). A variable listed in both is one variable with two
   controls. Its spec gives one range, its grid of exact steps, and for a continuous variable a fine lattice
   (numbers.js). `calculate(state)` gives the exact panel's numbers: exact rationals when every variable the panel
   uses is at an exact step, decimals otherwise. */
(function (root) {
  'use strict';
  const {q} = root.SeriesExact || require('./common/exact.js');
  const N = root.BoundaryNumbers || require('./numbers.js');
  const {exactField, decimalField, sum, gridPoints, onGrid, onLattice, maxOf} = N;
  const exact = x => N.rational(x);
  const labels = n => Array.from({length: n}, (_, i) => i + 1);
  const pairs = n => labels(n).flatMap(i => labels(n).slice(i).map(j => [i, j]));
  const sub = (matrix, rows, cols) => rows.map(i => cols.map(j => matrix[i - 1][j - 1]));
  const strings = (F, entries) => entries.map(x => F.str(x));
  const matrixStrings = (F, matrix) => matrix.map(row => strings(F, row));
  const sign = n => labels(n).map(i => labels(n).map(j => Math.sign(j-i)));
  const pairChoices = n => pairs(n).map(pair => [pair.join(','), '{'+pair.join(', ')+'}']);
  const split = choice => choice.split(',').map(Number);
  const SUBS = '₀₁₂₃₄₅₆₇₈₉';
  const subscript = n => String(n).split('').map(d => SUBS[d]).join('');
  // a weight: one range covering the earlier panels' ranges, exact steps of ½, a lattice of 0.01
  const weight = (i, min = 0.2, max = 3) => ({key: 's' + i, label: 's' + subscript(i), min, max, step: 0.5, fine: 0.01,
                                              group: 'weights'});

  // Part = (Σ Δ)² / Σ Δ², 0 when every minor vanishes; total is Σ Δ and squares Σ Δ² (reported since v0.6, for the
  // narrations; nothing draws them)
  function participation(F, minors) {
    const squares = sum(F, minors.map(x => x.mul(x)));
    const zero = F.isZero(squares);
    const total = sum(F, minors);
    return {
      part: F.str(zero ? F.int(0) : total.mul(total).div(squares)),
      support: String(minors.filter(x => !F.isZero(x)).length),
      zero,
      total: F.str(total),
      squares: F.str(squares)
    };
  }

  // S056: the columns the plot draws, in the order the matrix in view lists them. Column j of the endpoint is
  // (1, 0) in block 1 and (0, 1) in block 2; t spreads the angles towards the cyclic columns' (j − 1)π/n, and φ turns
  // every column clockwise. A column turned below angle 0 is shown negated (its angle plus a half-turn) and moves to
  // the end: the signed shift. The turn multiplies X by a rotation, so no minor changes.
  function shownColumns({n, left, t, phi}) {
    const theta = labels(n).map(j => (1 - t) * (j <= left ? 0 : Math.PI / 2) + t * (j - 1) * Math.PI / n);
    const turn = phi * Math.PI / 180;
    const turned = theta.map((a, i) => ({column: i + 1, angle: a - turn, passed: a - turn < 0}));
    return [...turned.filter(c => !c.passed), ...turned.filter(c => c.passed)]
      .map(c => ({...c, angle: c.passed ? c.angle + Math.PI : c.angle}));
  }
  // At an exact step (t = 0, φ = 0, 90 or 180) every shown angle is a multiple of a right angle.
  const UNIT = [[1, 0], [0, 1], [-1, 0], [0, -1]];
  function shownEntry(F, angle) {
    if (F.exact) {
      const k = ((Math.round(angle / (Math.PI / 2)) % 4) + 4) % 4;
      return UNIT[k].map(x => F.int(x));
    }
    // a unit vector's entries have scale 1: cos(π/2) in floating point is rounding noise, and prints as 0
    const unit = x => Number.isInteger(x) ? F.int(x) : new N.D(x, 1);
    return [unit(Math.cos(angle)), unit(Math.sin(angle))];
  }

  // ---- selections set by a click on the exact panel (sittings 1 to 3) ----
  // A clickable part carries data-select="kind:value". A scene's click(state, select, pending) gives what the click
  // does: {set} (a change of the selection, through the same transition as a drive of that key), {pending} (S009's
  // first column), or {refused} (a click the statement cannot honour, shown on the page). light names the part a tap
  // lights afterwards; hint(state, select, pending) is the text the page shows while the part is pointed at.
  const setText = value => '{' + split(value).sort((x, y) => x - y).join(', ') + '}';
  const sortedPair = value => split(value).sort((x, y) => x - y).join(',');
  // S025's label sets keep two labels each, the older first: a click on label k keeps the label clicked last and
  // drops the older one (k already in the set becomes the newer).
  const recent = (value, k) => {
    const [older, newer] = split(value);
    return k === newer ? value : k === older ? newer + ',' + older : newer + ',' + k;
  };
  const delta = pair => 'Δ' + pair.map(subscript).join('');
  const s009 = {
    initial: {entry: 1, scale: 1, minor: ''},
    labelKeys: ['selected.key'],
    sliders: [
      {key: 'entry', label: 'Column 3, row 1 · a', name: 'a', min: 0, max: 3, step: 0.5, fine: 0.01, mode: 'grid'},
      {key: 'scale', label: 'Row 2 scale · s', min: 0, max: 2, step: 0.5}
    ],
    // the selected minor: none at the opening (the opening lights no part), or one of the six Δᵢⱼ
    boxes: [{key: 'minor', label: 'Selected minor', error: 'No such minor.'}],
    choices: () => [['', 'none'], ...pairs(4).map(p => [p.join(','), delta(p)])],
    calculate({entry, scale, minor}, F) {
      const a = F.of(entry), s = F.of(scale), one = F.int(1), zero = F.int(0);
      const matrix = [[one, one, a, zero], [zero, zero, s, s]];
      const minors = pairs(4).map(cols => F.det(sub(matrix, [1, 2], cols)));
      // the selected minor written out: Δᵢⱼ = x₁ᵢ·x₂ⱼ − x₁ⱼ·x₂ᵢ, with the entries in view
      const pick = minor ? split(minor) : null, at = (r, c) => matrix[r][c - 1];
      const selected = pick && {key: pick.join(''), cols: pick.map(String),
        entries: strings(F, [at(0, pick[0]), at(1, pick[1]), at(0, pick[1]), at(1, pick[0])]),
        value: F.str(minors[pairs(4).findIndex(p => p.join(',') === minor)])};
      return {matrix: matrixStrings(F, matrix), minors: strings(F, minors), ...participation(F, minors), selected};
    },
    // a bar selects its minor; two columns clicked in turn select the minor on them (the first is pending)
    click(st, select, pending) {
      const [kind, value] = select.split(':');
      if (kind === 'minor') return {set: {minor: value}, pending: null, light: select};
      const j = Number(value);
      if (kind !== 'column' || !(Number.isInteger(j) && j >= 1 && j <= 4)) return {refused: 'Refused: no such column'};
      if (pending === null || pending === undefined) return {pending: j};
      if (pending === j) return {pending: null};
      const pair = [pending, j].sort((x, y) => x - y).join(',');
      return {set: {minor: pair}, pending: null, light: 'minor:' + pair};
    },
    hint(st, select, pending) {
      const [kind, value] = select.split(':');
      if (kind === 'minor') return value === st.minor ? delta(split(value)) + ' is selected' : 'Click: select ' + delta(split(value));
      const j = Number(value);
      if (pending === null || pending === undefined) return 'Click: pick column ' + j + ', then another';
      if (pending === j) return 'Click: drop column ' + j;
      return 'Click: select ' + delta([pending, j].sort((x, y) => x - y));
    },
    pendingNote: j => 'Column ' + j + ' picked: click a second column',
    note: () => 'Click a bar, or two columns'
  };
  const s056 = {
    initial: {n: 4, left: 2, t: 0, phi: 0},
    sliders: [
      {key: 'n', label: 'Total columns', min: 3, max: 6, step: 1},
      {key: 'left', label: 'Block 1 size', min: 1, max: ({n}) => n-1, step: 1}
    ],
    adjust(next, changes, strict) {
      if (!strict || !Object.hasOwn(changes, 'left')) next.left = Math.min(next.left, next.n-1);
    },
    calculate(st, F) {
      const {n, left} = st;
      const shown = shownColumns(st), cols = shown.map(c => shownEntry(F, c.angle));
      const matrix = [cols.map(c => c[0]), cols.map(c => c[1])];
      const minors = pairs(n).map(p => F.det(sub(matrix, [1, 2], p)));
      return {matrix: matrixStrings(F, matrix), minors: strings(F, minors), ...participation(F, minors),
              sizes: [String(left), String(n-left)], product: String(left * (n-left)),
              vanishing: String(minors.filter(x => F.isZero(x)).length)};
    },
    // A click on a column of the matrix in view ends block 1 at that column of the statement: a column headed −j
    // (moved to the end and negated by the signed shift) is column j, so it sets left = j. Blocks are nonempty
    // (OrderedBlocks: block is onto), so left runs from 1 to n − 1 and a click on column n is refused.
    click(st, select) {
      const [kind, value] = select.split(':'), j = Number(value);
      if (kind !== 'column' || !(Number.isInteger(j) && j >= 1 && j <= st.n)) return {refused: 'Refused: no such column'};
      if (j === st.n) return {refused: 'Refused: block 2 would be empty'};
      return {set: {left: j}, light: select};
    },
    hint(st, select) {
      const j = Number(select.split(':')[1]);
      if (j === st.n) return 'Column ' + j + ' is last: it cannot end block 1';
      if (j === st.left) return 'Block 1 already ends at column ' + j;
      const moved = shownColumns(st).find(c => c.column === j).passed;
      return (moved ? '−' + j + ' is column ' + j + ': ' : 'Click: ') + 'block 1 = ' + (j === 1 ? 'column 1' : 'columns 1–' + j);
    },
    note: () => 'Click a column to end block 1 there'
  };
  const s025 = {
    initial: {n: 3, rows: '1,2', cols: '1,3', s1: 1, s2: 1, s3: 1, s4: 1, s5: 1},
    sliders: [{key: 'n', label: 'Matrix size n', min: 3, max: 5, step: 1}],
    boxes: [{key: 'rows', label: 'Rows I'}, {key: 'cols', label: 'Columns J'}],
    choices(_key, {n}) { return pairChoices(n); },
    // a label set is two labels of 1 … n, the older first ('3,1' is I = {1, 3} with 3 to go next); the box lists
    // each set once, in increasing order
    accepts(_key, value, {n}) {
      const m = typeof value === 'string' && /^(\d),(\d)$/.exec(value);
      return !!m && m[1] !== m[2] && [m[1], m[2]].every(k => Number(k) >= 1 && Number(k) <= n);
    },
    boxValue: (key, st) => sortedPair(st[key]),
    uses: (key, {n}) => !/^s\d$/.test(key) || Number(key.slice(1)) <= n,
    // a cell (i, j) puts row i into I and column j into J; a row label changes I only, a column label J only
    click(st, select) {
      const [kind, value] = select.split(':'), ks = split(value);
      const past = ks.find(k => !(Number.isInteger(k) && k >= 1 && k <= st.n));
      if (past !== undefined || !['cell', 'row', 'col'].includes(kind)) {
        return {refused: 'Refused: label ' + (past ?? value) + ' is past n = ' + st.n};
      }
      const set = kind === 'cell' ? {rows: recent(st.rows, ks[0]), cols: recent(st.cols, ks[1])}
                : kind === 'row' ? {rows: recent(st.rows, ks[0])} : {cols: recent(st.cols, ks[0])};
      return {set, light: select};
    },
    hint(st, select) {
      const [kind, value] = select.split(':'), ks = split(value);
      const past = ks.find(k => !(k >= 1 && k <= st.n));
      if (past !== undefined) return 'Label ' + past + ' is past n = ' + st.n;
      const change = (name, current, k) => {
        const next = recent(current, k);
        return setText(next) === setText(current) ? name + ' stays ' + setText(current)
                                                  : name + ' ' + setText(current) + ' → ' + setText(next);
      };
      const parts = kind === 'cell' ? [change('I', st.rows, ks[0]), change('J', st.cols, ks[1])]
                  : kind === 'row' ? [change('I', st.rows, ks[0])] : [change('J', st.cols, ks[0])];
      return 'Click: ' + parts.join(', ');
    },
    note: st => 'Goes next: row ' + split(st.rows)[0] + ' from I, column ' + split(st.cols)[0] + ' from J',
    calculate(st, F) {
      const {n, rows, cols} = st;
      const s = labels(n).map(i => F.of(st['s'+i]));
      const A = sign(n).map(row => row.map(x => F.int(x)));
      const M = A.map((row, i) => row.map((x, j) => s[i].mul(x).mul(s[j])));
      // I and J in increasing order: the minor on rows I and columns J (the older-first order only says which goes)
      const i = split(sortedPair(rows)), j = split(sortedPair(cols));
      const block = sub(M, i, j), signBlock = sub(A, i, j);
      const weightsI = i.map(k => s[k-1]), weightsJ = j.map(k => s[k-1]);
      return {matrix: matrixStrings(F, M), block: matrixStrings(F, block),
              rows: i.map(String), cols: j.map(String), determinant: F.str(F.det(block)),
              signDet: exactField.det(sub(sign(n), i, j)).toString(),
              factor: F.str([...weightsI, ...weightsJ].reduce((acc, v) => acc.mul(v), F.int(1)))};
    }
  };
  const s047 = {
    initial: {n: 5, s1: 1, s2: 1, s3: 1, s4: 1, s5: 1, s6: 1},
    sliders: [{key: 'n', label: 'Labels n', min: 3, max: 6, step: 1}],
    // the exact panel shows I = J = {1, 2, 3}: it uses s₁, s₂, s₃ only
    uses: key => !/^s\d$/.test(key) || Number(key.slice(1)) <= 3,
    calculate(st, F) {
      const weights = [st.s1, st.s2, st.s3].map(x => F.of(x));
      const indices = labels(3), base = sign(3).map(row => row.map(x => F.int(x)));
      // the star border is a matrix of integers: its determinant is exact in either field
      const border = [[0,1,1,1], [-1,0,1,1], [-1,-1,0,1], [-1,-1,-1,0]].map(row => row.map(x => F.int(x)));
      const weighted = base.map((row,a) => row.map((value,b) => weights[a].mul(weights[b]).mul(value)));
      const remaining = deleted => indices.filter(i => i !== deleted);
      const terms = indices.map((i,a) => indices.map((j,b) =>
        F.det(sub(weighted, remaining(i), remaining(j)))
          .mul(weights[a]).mul(weights[b]).mul(F.int((a+b)%2 ? -1 : 1))));
      const borderDet = F.int(Number(exactField.det(border.map(row => row.map(x => F.str(x)))).n));
      const product = weights.reduce((acc,v) => acc.mul(v), F.int(1)), factor = product.mul(product);
      return {
        border: matrixStrings(F, border), weights: strings(F, weights), cofactors: matrixStrings(F, terms),
        borderDet: F.str(borderDet), factor: F.str(factor),
        contracted: F.str(sum(F, terms.flat())), factored: F.str(factor.mul(borderDet))
      };
    }
  };
  const scenes = {'s01-S009': s009, 's02-S056': s056, 's03-S025': s025, 's04-S047': s047};

  // ---- the one state ----
  // Every variable of a scene, once: the exact panel's controls, then the plot's (a key in both is one variable).
  function variables(scene) {
    const out = new Map();
    for (const spec of [...scene.sliders, ...(scene.plot ? scene.plot.sliders : [])]) {
      if (!out.has(spec.key)) out.set(spec.key, spec);
    }
    return [...out.values()];
  }
  const maxFor = (spec, state) => maxOf(spec, state);
  const onRange = (spec, state) => {
    const value = state[spec.key];
    if (spec.fine) return onLattice(spec, value, state) !== null && Math.abs(onLattice(spec, value, state) - value) < 1e-9;
    return typeof value === 'number' && value >= spec.min && value <= maxFor(spec, state) &&
      Number.isInteger((value - spec.min) / spec.step);
  };
  // The variables a panel's numbers depend on that are off their grid: none means the exact panel is exact.
  function offGrid(scene, state) {
    return variables(scene).filter(spec => spec.fine && (!scene.uses || scene.uses(spec.key, state)) &&
                                           !onGrid(spec, state[spec.key], state)).map(spec => spec.key);
  }
  const fieldFor = (scene, state) => offGrid(scene, state).length ? decimalField : exactField;

  function transition(scene, current, changes, strict = true) {
    if (changes === null || typeof changes !== 'object' || Array.isArray(changes)) throw Error('Use slider values.');
    const vars = variables(scene), keys = vars.map(s => s.key);
    keys.push(...(scene.boxes || []).map(box => box.key));
    for (const key of Object.keys(changes)) {
      if (key !== 'initial' && !keys.includes(key)) throw Error('No such slider.');
    }
    const next = {...(changes.initial ? scene.initial : current)};
    for (const key of keys) if (Object.hasOwn(changes, key)) next[key] = changes[key];
    if (scene.adjust) scene.adjust(next, changes, strict);
    for (const spec of vars) {
      if (spec.fine) {
        const value = onLattice(spec, next[spec.key], next);
        if (value === null) throw Error('Slider value is outside its range.');
        next[spec.key] = value;
      } else if (!onRange(spec, next)) throw Error('Slider value is outside its range.');
    }
    for (const {key, error} of scene.boxes || []) {
      const ok = scene.accepts ? scene.accepts(key, next[key], next)
                               : scene.choices(key, next).some(([value]) => value === next[key]);
      if (ok) continue;
      if (Object.hasOwn(changes, key)) throw Error(error || 'No such label set.');
      next[key] = scene.initial[key];
    }
    return next;
  }

  // ---- numbers a narration can check (v0.6) ----
  // The narrated player reads cp-state's `numbers` with JavaScript arithmetic, where an exact fraction ("9/2") or a
  // power of ten ("7.5×10⁻³") is NaN. So every number the exact panel reports, at any depth, is given again as a
  // JavaScript number, under `num.` and its path in `numbers`: `num.part`, `num.minors.5` (positions from 0, as in
  // the arrays), `num.terms.1.value`. Its value is the number as the page prints it: on the grid the exact value (a
  // fraction p/q as the double nearest to it), off the grid the printed decimal. The printed keys stay as they were.
  // A scene's `labelKeys` name the paths of strings that are labels, not numbers (S042's edges "01", "02", "12";
  // S009's selected.key "13", the name of Δ₁₃).
  const SUPER = '⁰¹²³⁴⁵⁶⁷⁸⁹';
  const PRINTED = /^([-−]?\d+)(?:\/(\d+))?$|^([-−]?\d+\.\d+)$|^([-−]?\d+(?:\.\d+)?)×10(⁻?)([⁰¹²³⁴⁵⁶⁷⁸⁹]+)$/;
  function printedNumber(text) {
    const m = PRINTED.exec(text);
    if (!m) return null;
    const plain = s => s.replace('−', '-');
    if (m[1] !== undefined) return m[2] === undefined ? Number(plain(m[1])) : Number(plain(m[1])) / Number(m[2]);
    if (m[3] !== undefined) return Number(plain(m[3]));
    const e = [...m[6]].map(ch => SUPER.indexOf(ch)).join('');
    return Number(plain(m[4]) + 'e' + (m[5] ? '-' : '') + e);
  }
  function readable(numbers, labelKeys = []) {
    const out = {};
    const walk = (value, path) => {
      if (labelKeys.includes(path.join('.'))) return;
      if (typeof value === 'number') { if (Number.isFinite(value)) out['num.' + path.join('.')] = value; return; }
      if (typeof value === 'string') {
        const x = printedNumber(value);
        if (x !== null && Number.isFinite(x)) out['num.' + path.join('.')] = x;
        return;
      }
      if (Array.isArray(value)) { value.forEach((v, i) => walk(v, [...path, i])); return; }
      if (value && typeof value === 'object') for (const [k, v] of Object.entries(value)) walk(v, [...path, k]);
    };
    for (const [key, value] of Object.entries(numbers)) {
      if (!key.startsWith('num.')) walk(value, [key]);
    }
    return Object.assign(numbers, out);
  }

  // Each scene's calculate is given the field its state calls for; callers pass the state alone. Its numbers carry
  // their readable twins (above).
  function withField(scene) {
    const raw = scene.calculate;
    scene.calculate = state => readable(raw.call(scene, state, fieldFor(scene, state)), scene.labelKeys);
    return scene;
  }
  Object.values(scenes).forEach(withField);

  const api = {scenes, exact, pairs, labels, maxFor, onRange, transition, variables, offGrid, fieldFor, withField,
               shownColumns, weight, subscript, gridPoints, participation, recent, sortedPair, setText, readable,
               printedNumber};
  root.BoundaryCore = api;
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
})(globalThis);
