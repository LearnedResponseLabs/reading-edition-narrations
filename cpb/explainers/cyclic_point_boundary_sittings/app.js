(function (root) {
  'use strict';
  const {scenes, maxFor, transition, variables, offGrid} = root.BoundaryCore || require('./core.js');
  const N = root.BoundaryNumbers || require('./numbers.js');
  const {drawings, badges} = root.BoundaryVisual || require('./visual.js');
  const {plots} = root.BoundaryGeometry || require('./geometry.js');
  const {plotDrawings} = root.BoundaryPlots || require('./plots.js');

  function route(hash, data) {
    const plain = hash.replace(/^#/, '');
    const scene = plain.startsWith('scene=') ? plain.slice(6) : plain;
    if (data.scenes.some(s => s.id === scene)) return scene;
    const item = /^item=((?:S\d{3}|INT\d+|H\d+|UF-\d+))$/.exec(plain);
    if (item) {
      const direct = data.scenes.find(s => s.item === item[1]);
      if (direct) return direct.id;
      const sitting = data.sittings.find(s => s.items.includes(item[1]));
      if (sitting) {
        const own = data.scenes.find(s => s.sitting === sitting.number);
        return own ? own.id : preparation(sitting.number);
      }
    }
    return data.scenes[0].id;
  }

  const preparation = n => 'prep-'+String(n).padStart(2,'0');
  // A control's name in the compact fit's one-line controls: the symbol of a name "symbol · words" or "words · symbol",
  // a name from this list, or the name itself (s₁, H₀₁, X₀₀ are short already).
  const SHORT = {'Total columns': 'n', 'Block 1 size': 'block 1', 'Matrix size n': 'n', 'Labels n': 'n',
                 'Points n = 2m': 'n', 'Entry step c': 'c', 'Matching shown': 'matching', 'Term j': 'j', 'Columns n': 'n',
                 'Selected minor': 'minor', 'Rows I': 'I', 'Columns J': 'J'};
  const shortName = text => text.includes(' · ')
    ? text.split(' · ').reduce((a, b) => b.length < a.length ? b : a) : SHORT[text] || text;
  const SVG = 'http://www.w3.org/2000/svg';

  // A light names one kind of part and its name; it is looked up in every drawing of the scene (the exact panel and
  // the plot), and a name that is not drawn is refused.
  const TYPES = {bar: 'data-bar', shape: 'data-geometry', group: 'data-geometry-group', region: 'data-region'};
  const NAMED = Object.values(TYPES).map(a => '['+a+']').join(',');
  function target(svgs, light) {
    if (light === undefined || light === null) return [];
    const keys = Object.keys(light);
    if (keys.length !== 1 || !Object.hasOwn(TYPES, keys[0])) throw Error('No such light target.');
    const attr = TYPES[keys[0]];
    const matches = [svgs].flat().flatMap(svg =>
      [...svg.querySelectorAll('['+attr+']')].filter(el => el.getAttribute(attr) === light[keys[0]]));
    if (!matches.length) throw Error('No such light target.');
    return matches;
  }
  // The parts of both drawings linked to the given ones: a part lists, in data-link, the names of the parts of the
  // other panel it is drawn as (a matrix cell and its column vector, a minor and its parallelogram). A link is read
  // both ways, one step.
  const namesOf = el => Object.values(TYPES).map(a => el.getAttribute(a)).filter(Boolean);
  const linksOf = el => (el.getAttribute('data-link') || '').split(/\s+/).filter(Boolean);
  function linked(svgs, parts) {
    const names = new Set(parts.flatMap(linksOf)), own = new Set(parts.flatMap(namesOf));
    return [svgs].flat().flatMap(svg => [...svg.querySelectorAll(NAMED)]).filter(el =>
      !parts.includes(el) && (namesOf(el).some(n => names.has(n)) || linksOf(el).some(n => own.has(n))));
  }

  // A lit part's rectangle as a reader sees it: cut to its drawing's box (a zoomed drawing may crop part of it).
  function litBox(elements) {
    if (!elements.length) return null;
    const boxes = elements.map(e => {
      const r = e.getBoundingClientRect(), s = e.ownerSVGElement?.getBoundingClientRect();
      if (!s) return r;
      const left = Math.max(r.left, s.left), top = Math.max(r.top, s.top);
      return {left, top, right: Math.max(left, Math.min(r.right, s.right)), bottom: Math.max(top, Math.min(r.bottom, s.bottom))};
    });
    const x = Math.min(...boxes.map(b => b.left)), y = Math.min(...boxes.map(b => b.top));
    return {x, y, width: Math.max(...boxes.map(b => b.right))-x, height: Math.max(...boxes.map(b => b.bottom))-y};
  }

  // Zoom to the lit part on phones, the rule of the cyclic point page's frame: in fit mode, when the frame is narrower
  // than ZOOM_WIDTH and the drawing shows at under ZOOM_SCALE of its size, a drive that lights parts of a drawing
  // crops that drawing to them with a margin, at the drawing element's own
  // aspect ratio, centred on them and kept inside the whole where it fits. It enlarges to at most MAX_SCALE of the
  // drawing's size, and only when that gains at least ZOOM_GAIN. A reader's slider move, a reset or a drive that lights
  // nothing redraws the whole.
  const ZOOM_WIDTH = 600, ZOOM_SCALE = 0.75, MAX_SCALE = 1.2, ZOOM_MARGIN = 14, ZOOM_GAIN = 1.15;
  function zoom(win, svg, parts) {
    const vb = (svg.getAttribute('viewBox') || '').trim().split(/[\s,]+/).map(Number);
    if (vb.length !== 4 || !(vb[2] > 0 && vb[3] > 0)) return false;
    const R = svg.getBoundingClientRect();
    if (!(R.width > 0 && R.height > 0)) return false;
    const s0 = Math.min(R.width/vb[2], R.height/vb[3]);
    if (win.innerWidth >= ZOOM_WIDTH || s0 >= ZOOM_SCALE) return false;
    let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
    for (const p of parts) {
      if (!svg.contains(p) || !p.getBBox) continue;
      const b = p.getBBox();
      if (!(b.width > 0 || b.height > 0)) continue;
      x0 = Math.min(x0, b.x); y0 = Math.min(y0, b.y); x1 = Math.max(x1, b.x+b.width); y1 = Math.max(y1, b.y+b.height);
    }
    if (!(x1 >= x0 && y1 >= y0)) return false;
    const aspect = R.width/R.height;
    const w = Math.max(x1-x0+2*ZOOM_MARGIN, (y1-y0+2*ZOOM_MARGIN)*aspect, R.width/MAX_SCALE), h = w/aspect;
    if (R.width/w < s0*ZOOM_GAIN) return false;
    const place = (lo, size, a, b, len) => len <= size ? Math.max(lo, Math.min((a+b-len)/2, lo+size-len)) : lo+(size-len)/2;
    svg.setAttribute('viewBox', [place(vb[0], vb[2], x0, x1, w), place(vb[1], vb[3], y0, y1, h), w, h]
      .map(v => Math.round(v*100)/100).join(' '));
    return true;
  }

  function mount(doc, win, data) {
    const byId = id => doc.getElementById(id);
    const query = new URLSearchParams(win.location.search);
    const embedded = query.get('embed') === '1';
    doc.documentElement.dataset.embed = embedded ? '1' : '0';
    doc.documentElement.dataset.fit = embedded && query.get('fit') === '1' ? '1' : '0';
    const fit = doc.documentElement.dataset.fit === '1';
    for (const id of ['page-header', 'scene-index', ...data.scenes.map(s => 'source-'+s.id)]) byId(id).hidden = embedded;

    const index = byId('scene-index');
    const wide = win.matchMedia('(min-width: 900px)');
    const sizeIndex = () => { index.open = wide.matches; };
    sizeIndex();
    wide.addEventListener('change', sizeIndex);
    const sessions = {};
    // In a frame, the drawings shrink until the shown scene fits the frame's height, so that no slider falls below
    // the fold; a drawing keeps at least half its column's width. `grow` first restores their full width (a new scene,
    // or a new frame size). Only drawings shrink, so the controls under them keep their layout and the loop settles.
    // A narration's frame (fit) in which the scene does not fit at its drawings' full width, a phone's above all
    // (372 × 312 pinned, 356 × 558 in the page), may take the compact fit instead (data-compact, page.css): one line per
    // control, the drawings in what is left, side by side ("row") or one above the other ("column"). It does when the
    // scene overflows the frame even with its drawings shrunk, or, in a frame narrow enough that the panels stack, when
    // it draws them over a tenth larger than they are shrunk. A frame where the scene fits keeps index.html's layout, as
    // does a wide one where it fits shrunk. `grow` decides it again.
    const scaleOf = svg => {
      const vb = (svg.dataset.whole || svg.getAttribute('viewBox')).split(/[\s,]+/).map(Number), r = svg.getBoundingClientRect();
      return Math.min(r.width/vb[2], r.height/vb[3]);
    };
    const compact = svgs => {
      let best = null;
      for (const arrangement of ['row', 'column']) {
        doc.documentElement.dataset.compact = arrangement;
        const scale = Math.min(...svgs.map(scaleOf));
        if (!best || scale > best.scale + 1e-6) best = {arrangement, scale};
      }
      doc.documentElement.dataset.compact = best.arrangement;
      return best.scale;
    };
    const fitFrame = grow => {
      if (!embedded) return;
      const section = [...byId('episodes').children].find(s => !s.hidden && s.querySelector('figure'));
      if (!section) return;
      const svgs = [...section.querySelectorAll('.picture svg')];
      if (grow) {
        for (const svg of svgs) svg.style.maxWidth = '';
        if (fit) delete doc.documentElement.dataset.compact;
      }
      if (doc.documentElement.dataset.compact) return;
      let fits = false;
      for (let round = 0; round <= 6; round++) {
        const over = doc.documentElement.scrollHeight - win.innerHeight;
        if (over <= 0) { fits = true; break; }
        if (round === 6) break;
        const boxes = svgs.map(svg => svg.getBoundingClientRect());
        const stacked = boxes.length > 1 && boxes[1].top >= boxes[0].bottom - 1;
        const total = stacked ? boxes.reduce((a, b) => a + b.height, 0) : Math.max(...boxes.map(b => b.height));
        if (!(total > 0)) break;
        const factor = (total - over - 1)/total;
        svgs.forEach((svg, i) => {
          const floor = svg.parentElement.getBoundingClientRect().width/2;
          svg.style.maxWidth = Math.max(floor, boxes[i].width*factor).toFixed(1)+'px';
        });
      }
      const widths = svgs.map(svg => svg.style.maxWidth), boxes = svgs.map(svg => svg.getBoundingClientRect());
      const stacked = boxes.length > 1 && boxes[1].top >= boxes[0].bottom - 1;
      if (!fit || (fits && (!widths.some(Boolean) || !stacked))) return;
      const shrunk = fits ? Math.min(...svgs.map(scaleOf)) : 0;
      for (const svg of svgs) svg.style.maxWidth = '';
      if (compact(svgs) > shrunk * 1.1 || !fits) return;
      delete doc.documentElement.dataset.compact;
      svgs.forEach((svg, i) => { svg.style.maxWidth = widths[i]; });
    };
    const show = id => {
      for (const sitting of data.sittings) byId(preparation(sitting.number)).hidden = preparation(sitting.number) !== id;
      for (const scene of data.scenes) {
        const on = scene.id === id;
        byId(scene.id).hidden = !on;
        const tab = byId('tab-'+scene.id);
        tab.setAttribute('aria-selected', String(on));
        tab.tabIndex = on ? 0 : -1;
      }
      fitFrame(true);
    };
    const activate = () => show(route(win.location.hash, data));

    const node = (type, attrs, text) => {
      const el = doc.createElement(type);
      for (const [key, value] of Object.entries(attrs)) el.setAttribute(key, value);
      if (text !== undefined) el.textContent = text;
      return el;
    };

    for (const entry of data.scenes) {
      const id = entry.id, scene = scenes[id], svg = byId('drawing-'+id), plot = plots[id];
      const ui = {input: {...scene.initial}, result: null, plotResult: null, sliders: {}, plotSliders: {}, boxes: {}, svg,
                  hot: null};
      sessions[id] = ui;
      const whole = svg.getAttribute('viewBox');
      const controls = byId('controls-'+id);
      const specs = variables(scene);
      const specOf = key => specs.find(v => v.key === key);

      // The plot: a second drawing beside (or under) the exact one. Both draw the scene's one state.
      const panels = byId(id).querySelector('.panels');
      const plotPanel = node('div', {class:'panel plot-panel'});
      const plotPicture = node('div', {class:'picture'});
      const plotSvg = doc.createElementNS(SVG, 'svg');
      const plotWhole = '0 0 '+plot.viewBox.join(' ');
      for (const [key, value] of Object.entries({id:'plot-'+id, viewBox:plotWhole, role:'img', 'aria-label':plot.label})) {
        plotSvg.setAttribute(key, value);
      }
      const plotControls = node('div', {class:'controls plot-controls', id:'plot-controls-'+id});
      plotPicture.append(plotSvg);
      plotPanel.append(plotPicture, plotControls);
      panels.append(plotPanel);
      ui.plotSvg = plotSvg;
      // The exact panel says whether its numbers are exact (every variable it uses at an exact step) or decimals.
      const modeLine = node('p', {class:'mode', id:'mode-'+id, 'aria-live':'polite'});
      svg.parentElement.insertBefore(modeLine, svg);
      // In a narration's frame (fit) the figure takes the structure the narrated player's fitFigure reads (player.js,
      // the names of the cyclic point page): the drawings (.cp-picture>svg, the taller of the two, which sets the height
      // of their row), above them the values (.cp-metrics: the item line, the question, the mode line and the badge),
      // and under them the controls (.cp-controls: each panel's, under its drawing). The explore panel and the page
      // keep the structure of index.html.
      if (fit) {
        const figure = byId(id).querySelector('figure');
        figure.classList.add('fit');
        const head = node('div', {class:'fit-head cp-metrics'});
        head.append(byId(id).querySelector('.item-line'), byId(id).querySelector('.question'), modeLine,
                    byId('computed-'+id));
        figure.prepend(head);
        const below = node('div', {class:'cp-controls'});
        below.append(controls, plotControls);
        panels.after(below);
        const aspect = box => { const v = box.split(/\s+/).map(Number); return v[3]/v[2]; };
        const [a, b] = [aspect(whole), aspect(plotWhole)];
        (a >= b ? svg : plotSvg).parentElement.classList.add('cp-picture');
        svg.dataset.whole = whole;
        plotSvg.dataset.whole = plotWhole;
        figure.style.setProperty('--rows-a', a.toFixed(4)+'fr');
        figure.style.setProperty('--rows-b', b.toFixed(4)+'fr');
      }

      const changed = () => {
        if (embedded && win.parent !== win) win.parent.postMessage({kind:'cp-changed', scene:id}, '*');
      };
      const prepare = next => {
        const numbers = scene.calculate(next);
        const plotNumbers = plot.calculate(next);
        return {numbers, off: offGrid(scene, next), drawing: drawings[id](numbers, next),
                plot: {numbers: plotNumbers, drawing: plotDrawings[id](plotNumbers, next)}};
      };
      const showVar = (spec, next) => N.show(spec, next[spec.key], next);
      const rangeText = (spec, next) => {
        const max = maxFor(spec, next), at = x => N.show(spec, x, next);
        if (!spec.fine) return at(spec.min)+' to '+at(max)+' · step '+N.rational(spec.step);
        const grid = N.gridPoints(spec, next);
        return at(spec.min)+' to '+at(max)+' · exact at '+(spec.points ? grid.map(at).join(', ') : 'steps of '+N.rational(spec.step));
      };
      const modeText = (off, next) => {
        if (!off.length) return 'Exact values';
        const named = off.slice(0, 2).map(key => (specOf(key).name || specOf(key).label)+' = '+showVar(specOf(key), next));
        return 'Decimals, 2 places · '+named.join(', ')+(off.length > 2 ? ' and '+(off.length-2)+' more' : '');
      };
      // Every control of a variable shows its one value; a control whose variable the state does not use is dimmed.
      const refreshControls = next => {
        for (const [owner, table] of [[scene, ui.sliders], [plot, ui.plotSliders]]) {
          for (const [key, {input, readout, range, wrap, spec}] of Object.entries(table)) {
            const used = owner.used ? owner.used(key, next) : true;
            input.disabled = !used;
            wrap.classList.toggle('unused', !used);
            input.max = String(maxFor(spec, next));
            input.value = String(next[key]);
            const shown = showVar(spec, next);
            input.setAttribute('aria-valuetext', used ? shown : shown+', not used here');
            readout.textContent = shown;
            readout.toggleAttribute('data-integer', /^-?\d+$/.test(shown));
            readout.classList.toggle('decimal', !N.onGrid(spec, next[key], next));
            if (range) range.textContent = rangeText(spec, next);
          }
        }
      };
      ui.commit = (next, rendered) => {
        ui.input = next;
        ui.result = rendered.numbers;
        ui.plotResult = rendered.plot.numbers;
        ui.off = rendered.off;
        refreshControls(next);
        for (const [key, select] of Object.entries(ui.boxes)) {
          select.replaceChildren(...scene.choices(key, next).map(([value, label]) =>
            node('option', {value}, label)));
          select.value = scene.boxValue ? scene.boxValue(key, next) : next[key];
        }
        svg.innerHTML = rendered.drawing;
        svg.setAttribute('viewBox', whole);
        svg.dataset.mode = rendered.off.length ? 'decimal' : 'exact';
        modeLine.textContent = modeText(rendered.off, next);
        modeLine.classList.toggle('decimal', rendered.off.length > 0);
        byId('computed-'+id).innerHTML = badges(rendered.numbers);
        plotSvg.innerHTML = rendered.plot.drawing;
        plotSvg.setAttribute('viewBox', plotWhole);
        // a new state ends a refusal's message and a hint; a pending column (S009) stays until it is used or dropped
        ui.flash = null; ui.refused = null; ui.hint = null; ui.hoverSelect = null;
        marks();
        if (ui.hot) heat(ui.hot);
        if (!byId(id).hidden) fitFrame(false);
      };
      ui.prepare = prepare;
      const update = (changes, keepPending = false) => {
        const next = transition(scene, ui.input, changes, false);
        if (!keepPending) ui.pending = null;
        ui.commit(next, prepare(next));
        changed();
      };

      // ---- clicks on the exact panel (sittings 1 to 3) ----
      // A part with data-select is clickable: a click (a tap, or Enter or Space on it) asks the scene what it does
      // (core.js, scene.click). A selection goes through the same transition as a narration's drive of that key, so a
      // click and a drive leave the same state and page; nothing but the selection changes. A refusal changes nothing
      // and says why in the scene's note. Pointing at a part (hover, or keyboard focus) shows in the note what its click
      // would do.
      ui.pending = null; ui.flash = null; ui.refused = null; ui.hint = null; ui.hoverSelect = null; ui.tapCleared = false;
      const partName = el => el ? el.getAttribute('data-geometry') || el.getAttribute('data-bar') || el.getAttribute('data-part') : null;
      const selectable = value => [...svg.querySelectorAll('[data-select]')].find(el => el.dataset.select === value);
      // the page's marks of the moment: the scene's note, the pending column, the refused column
      function marks() {
        const note = svg.querySelector('.select-note');
        if (!note) return;
        const pendingText = ui.pending !== null && scene.pendingNote ? scene.pendingNote(ui.pending) : null;
        note.textContent = ui.flash || ui.hint || pendingText || note.dataset.default;
        note.classList.toggle('refused', !!ui.flash);
        note.classList.toggle('pending', !ui.flash && !ui.hint && !!pendingText);
        for (const box of svg.querySelectorAll('[data-column-box]')) {
          box.classList.toggle('pending', String(ui.pending) === box.dataset.columnBox);
          box.classList.toggle('refused', ui.refused !== null && String(ui.refused) === box.dataset.columnBox);
        }
      }
      const pointAt = value => {
        if (value === ui.hoverSelect) return;
        ui.hoverSelect = value;
        if (value !== null) { ui.flash = null; ui.refused = null; }
        ui.hint = value !== null && scene.hint ? scene.hint(ui.input, value, ui.pending) : null;
        marks();
      };
      const act = (value, how) => {
        if (!scene.click) return;
        const r = scene.click(ui.input, value, ui.pending);
        if (r.refused) {
          ui.hint = null; ui.flash = r.refused; ui.refused = value.split(':')[1];
          marks();
          return;
        }
        if (Object.hasOwn(r, 'pending')) ui.pending = r.pending;
        if (r.set) {
          const next = transition(scene, ui.input, r.set);
          ui.commit(next, prepare(next));
          changed();
        } else {
          ui.hint = null; ui.hoverSelect = null;
          marks();
        }
        // a tap lights the selection (a second tap on a lit part has just cleared it); a key keeps the focus on the
        // part it acted on, which its focus lights
        if (how === 'touch' && r.light && !ui.tapCleared) heat(partName(selectable(r.light)));
        if (how === 'key') {
          const el = selectable(value);
          if (el) el.focus({preventScroll: true});
        }
      };
      svg.addEventListener('click', e => {
        const el = e.target.closest && e.target.closest('[data-select]');
        if (!el) return;
        const type = e.pointerType || ui.lastPointer || 'mouse';
        act(el.dataset.select, type === 'mouse' ? 'mouse' : 'touch');
      });
      svg.addEventListener('pointerdown', e => { ui.lastPointer = e.pointerType; });
      svg.addEventListener('keydown', e => {
        if (e.key !== 'Enter' && e.key !== ' ') return;
        const el = e.target.closest && e.target.closest('[data-select]');
        if (!el) return;
        e.preventDefault();
        act(el.dataset.select, 'key');
      });
      svg.addEventListener('focusin', e => {
        const el = e.target.closest && e.target.closest('[data-select]');
        if (!el) return;
        pointAt(el.dataset.select);
        heat(partName(el));
      });
      svg.addEventListener('focusout', e => {
        const el = e.target.closest && e.target.closest('[data-select]');
        if (!el || !el.isConnected) return;
        if (ui.hoverSelect === el.dataset.select) pointAt(null);
        if (ui.hot === partName(el)) heat(null);
      });

      // Pointing at a part (hover, or a tap on a touch screen) lights it and its linked parts in both drawings, with
      // the class `hot`; a narration's drive uses `lit`.
      const heat = name => {
        for (const el of [...svg.querySelectorAll('.hot'), ...plotSvg.querySelectorAll('.hot')]) el.classList.remove('hot');
        ui.hot = null;
        if (!name) return;
        const parts = [svg, plotSvg].flatMap(d => [...d.querySelectorAll(NAMED)]).filter(el =>
          el.getAttribute('data-geometry') === name || el.getAttribute('data-bar') === name);
        if (!parts.length) return;
        ui.hot = name;
        [...parts, ...linked([svg, plotSvg], parts)].forEach(el => el.classList.add('hot'));
      };
      // a clickable header, label or bar column with no part of its own (data-part) lights the part it stands for
      const partAt = el => {
        const part = el && el.closest && el.closest('[data-geometry],[data-bar],[data-part]');
        return part ? part.getAttribute('data-geometry') || part.getAttribute('data-bar') || part.getAttribute('data-part') : null;
      };
      const selectAt = el => {
        const part = el && el.closest && el.closest('[data-select]');
        return part ? part.dataset.select : null;
      };
      for (const drawing of [svg, plotSvg]) {
        drawing.addEventListener('pointermove', e => {
          if (e.pointerType !== 'mouse') return;
          const name = partAt(e.target);
          if (name !== ui.hot) heat(name);
          if (drawing === svg) pointAt(selectAt(e.target));
        });
        drawing.addEventListener('pointerleave', e => {
          if (e.pointerType !== 'mouse') return;
          heat(null);
          if (drawing === svg) pointAt(null);
        });
        drawing.addEventListener('pointerup', e => {
          if (e.pointerType === 'mouse') return;
          const name = partAt(e.target);
          ui.tapCleared = name !== null && name === ui.hot;
          heat(name === ui.hot ? null : name);
        });
      }

      // A slider of a discrete variable steps on its grid. A continuous variable's slider steps on its fine lattice
      // and, while dragged, snaps to an exact step within 1.5 % of its range; Page Up and Page Down go to the next
      // exact step. A grid-mode slider of a continuous variable (S009's exact panel) steps only between exact steps,
      // and shows an off-grid value where it is.
      const gridStep = (spec, value, dir) => {
        const grid = N.gridPoints(spec, ui.input);
        const next = dir > 0 ? grid.find(p => p > value + 1e-9) : [...grid].reverse().find(p => p < value - 1e-9);
        return next === undefined ? value : next;
      };
      const nearest = (spec, value) => N.gridPoints(spec, ui.input).reduce((a, b) => Math.abs(b - value) < Math.abs(a - value) ? b : a);
      const places = spec => (String(spec.fine).split('.')[1] || '').length;
      const addControl = (spec, panel, container, table) => {
        const prefix = panel === 'plot' ? 'plot-' : '';
        const sid = prefix+'slider-'+id+'-'+spec.key;
        const kind = !spec.fine ? 'discrete' : spec.mode === 'grid' ? 'grid' : 'fine';
        const wrap = node('div', {class:'control'+(spec.group ? ' weight' : '')});
        const label = node('label', {for:sid});
        const readout = node('output', {id:prefix+'value-'+id+'-'+spec.key, for:sid});
        const input = node('input', {id:sid, type:'range', min:spec.min, max:maxFor(spec, ui.input),
          step: kind === 'discrete' ? spec.step : kind === 'grid' ? 'any' : spec.fine, 'aria-label':spec.label,
          'data-kind': kind});
        const range = spec.group ? null : node('small', {});
        label.append(node('span', {}, spec.label), readout);
        wrap.append(label, input);
        if (range) wrap.append(range);
        container.append(wrap);
        table[spec.key] = {input, readout, range, wrap, spec};
        let dragging = false;
        input.addEventListener('pointerdown', () => { dragging = true; });
        for (const end of ['pointerup', 'pointercancel', 'blur']) input.addEventListener(end, () => { dragging = false; });
        input.addEventListener('input', () => {
          let value = Number(input.value);
          if (kind === 'grid') value = nearest(spec, value);
          else if (kind === 'fine') {
            value = Number(value.toFixed(places(spec)));
            const p = nearest(spec, value);
            if (dragging && Math.abs(p - value) <= 0.015 * (spec.max - spec.min)) value = p;
          }
          update({[spec.key]: value}, true);
        });
        if (kind !== 'discrete') input.addEventListener('keydown', e => {
          const value = ui.input[spec.key], grid = N.gridPoints(spec, ui.input);
          const keys = kind === 'grid'
            ? {ArrowRight: 1, ArrowUp: 1, PageUp: 1, ArrowLeft: -1, ArrowDown: -1, PageDown: -1}
            : {PageUp: 1, PageDown: -1};
          let next = null;
          if (Object.hasOwn(keys, e.key)) next = gridStep(spec, value, keys[e.key]);
          else if (kind === 'grid' && e.key === 'Home') next = grid[0];
          else if (kind === 'grid' && e.key === 'End') next = grid[grid.length - 1];
          if (next === null) return;
          e.preventDefault();
          if (next !== value) update({[spec.key]: next}, true);
        });
      };

      for (const spec of scene.sliders) addControl(spec, 'exact', controls, ui.sliders);
      for (const {key, label} of scene.boxes || []) {
        const bid = 'choice-'+id+'-'+key;
        const wrap = node('div', {class:'control'});
        const select = node('select', {id:bid});
        wrap.append(node('label', {for:bid}, label), select);
        controls.append(wrap);
        ui.boxes[key] = select;
        select.addEventListener('change', () => update({[key]:select.value}));
      }
      const reset = node('button', {type:'button', class:'reset'}, 'Reset figure');
      reset.addEventListener('click', () => update({initial:true}));
      controls.append(reset);

      for (const spec of plot.sliders) addControl(spec, 'plot', plotControls, ui.plotSliders);
      const weights = plot.sliders.filter(s => s.group);
      if (weights.length) {
        const [first, last] = [weights[0], weights[weights.length - 1]];
        plotControls.append(node('small', {class:'weights-note'}, plot.weightsNote ||
          ('Weights '+first.label+' to '+last.label+', '+first.min+' to '+first.max+', exact at steps of '+N.rational(first.step)+
           (plot.used ? '; past n, unused' : ''))));
      }
      plotControls.hidden = !plot.sliders.length;
      // a control's short name for the one-line controls of the compact fit (the full name is its title there)
      if (fit) for (const wrap of [...controls.children, ...plotControls.children]) {
        const label = wrap.querySelector('label');
        if (!label) continue;
        const span = label.firstElementChild && label.firstElementChild.tagName === 'SPAN' ? label.firstElementChild : null;
        const text = span ? span.textContent : label.textContent;
        if (!span) label.replaceChildren(node('span', {}, text));
        label.firstElementChild.classList.add('full');
        label.firstElementChild.after(node('span', {class:'short', 'aria-hidden':'true'}, shortName(text)));
        wrap.title = text;
      }
      if (fit) {
        reset.replaceChildren(node('span', {class:'full'}, 'Reset figure'), node('span', {class:'short'}, 'Reset'));
        reset.title = 'Reset figure';
      }
      ui.commit(ui.input, prepare(ui.input));

      const badge = byId(id).querySelector('.note-badge');
      const note = byId('note-'+id);
      const openNote = on => {
        note.hidden = !on;
        badge.setAttribute('aria-expanded', String(on));
      };
      badge.addEventListener('click', () => openNote(note.hidden));
      byId(id).addEventListener('keydown', e => {
        if (e.key === 'Escape' && !note.hidden) { openNote(false); badge.focus(); }
      });
      doc.addEventListener('click', e => {
        if (e.target !== badge && !note.contains(e.target)) openNote(false);
      });
      byId('tab-'+id).addEventListener('click', () => {
        for (const sitting of data.sittings) byId(preparation(sitting.number)).hidden = true;
        if (!wide.matches) index.open = false;
      });
    }

    index.querySelectorAll('.later').forEach(link => {
      link.addEventListener('click', () => { if (!wide.matches) index.open = false; });
    });
    win.addEventListener('hashchange', activate);
    win.addEventListener('popstate', activate);
    win.addEventListener('resize', () => fitFrame(true));
    activate();

    if (embedded) win.addEventListener('message', event => {
      const m = event.data;
      if (!event.source || !m || m.kind !== 'cp-drive') return;
      const reply = {kind:'cp-state', id:m.id, scene:m.scene, error:'', state:null, lit:null};
      try {
        if (!Object.hasOwn(sessions, m.scene)) throw Error('No such scene.');
        const ui = sessions[m.scene];
        const next = transition(scenes[m.scene], ui.input, m.set === undefined ? {} : m.set);
        const rendered = ui.prepare(next);
        const draft = doc.createElementNS(SVG, 'svg');
        draft.innerHTML = rendered.drawing + rendered.plot.drawing;
        target(draft, m.light);
        ui.pending = null;
        ui.commit(next, rendered);
        show(m.scene);
        const elements = target([ui.svg, ui.plotSvg], m.light);
        const others = elements.length ? linked([ui.svg, ui.plotSvg], elements) : [];
        [...elements, ...others].forEach(el => el.classList.add('lit'));
        const drawing = elements.length ? elements[0].ownerSVGElement : ui.svg;
        if (elements.length && doc.documentElement.dataset.fit === '1') zoom(win, drawing, elements);
        reply.lit = litBox(elements);
        reply.linked = others.map(el => namesOf(el)[0]);
        // the lit drawing's viewBox and box as it answers, for the zoom's checks
        const box = drawing.getBoundingClientRect();
        reply.view = drawing.getAttribute('viewBox');
        reply.box = {x:box.left, y:box.top, r:box.right, b:box.bottom};
        reply.drawing = drawing === ui.svg ? 'exact' : 'plot';
        reply.mode = ui.off.length ? 'decimal' : 'exact';
        reply.state = {...ui.input, numbers:ui.result};
        reply.plot = {...ui.input, numbers:ui.plotResult};
      } catch (error) {
        reply.error = error.message;
      }
      event.source.postMessage(reply, '*');
    });
    return sessions;
  }

  const api = {route, mount, zoom, target, linked};
  root.BoundarySittings = api;
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  if (typeof document !== 'undefined') api.sessions = mount(document, root, root.BoundarySittingData);
})(globalThis);
