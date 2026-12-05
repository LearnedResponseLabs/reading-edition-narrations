(function (root) {
  'use strict';
  const SVG = 'http://www.w3.org/2000/svg';

  const preparation = i => 'preparation-' + i;
  const illustrates = (scene, item) => scene.item === item || (scene.items || []).includes(item);

  function route(hash, scenes, sittings) {
    const plain = hash.replace(/^#/, '');
    const name = plain.startsWith('scene=') ? plain.slice(6) : plain;
    const exact = scenes.find(scene => scene.id === name);
    if (exact) return exact.id;
    if (plain.startsWith('item=')) {
      const item = plain.slice(5);
      const illustrated = scenes.find(scene => illustrates(scene, item));
      if (illustrated) return illustrated.id;
      const selected = sittings.findIndex(sitting => sitting.items.includes(item)) + 1;
      if (selected) return preparation(selected);
    }
    return scenes[0].id;
  }

  function validate(scene, current, set) {
    if (!set || typeof set !== 'object' || Array.isArray(set)) throw Error('Expected a set of values.');
    const next = {...(set.initial === true ? scene.initial : current)};
    for (const [key, value] of Object.entries(set)) {
      if (key === 'initial' && typeof value === 'boolean') continue;
      if (!Object.hasOwn(next, key)) throw Error('Unknown control.');
      const slider = scene.sliders.find(([name]) => name === key);
      const choice = scene.choices.find(([name]) => name === key);
      if (typeof value !== 'number' || !Number.isFinite(value)) throw Error('Expected a finite number.');
      if (slider) {
        const [, , min, max, step] = slider;
        const stepCount = (value - min) / step;
        const index = Math.round(stepCount);
        if (value < min - 1e-10 || value > max + 1e-10 || Math.abs(stepCount - index) > 1e-9) {
          throw Error('Outside the control range.');
        }
        const precision = Math.max(String(min).split('.')[1]?.length || 0, String(step).split('.')[1]?.length || 0);
        next[key] = Number((min + index * step).toFixed(precision));
      } else {
        if (!choice || !Number.isInteger(value) || value < 0 || value >= choice[2].length) {
          throw Error('Unknown choice.');
        }
        next[key] = value;
      }
    }
    return next;
  }

  function lightName(light) {
    if (light === undefined || light === null) return null;
    if (typeof light === 'string') return light;
    if (typeof light === 'object' && Object.keys(light).length === 1) {
      for (const kind of ['group', 'bar', 'shape', 'region']) {
        if (Object.hasOwn(light, kind) && typeof light[kind] === 'string') return light[kind];
      }
    }
    throw Error('Unknown highlight.');
  }

  function target(svg, name) {
    if (name === null) return null;
    const mark = [...svg.querySelectorAll('[data-light]')].find(element => element.dataset.light === name);
    if (!mark) throw Error('Unknown highlight.');
    return mark;
  }

  function applyHighlight(svg, name) {
    const mark = target(svg, name);
    if (!mark || !svg.getClientRects().length) return null;
    const box = mark.getBoundingClientRect();
    const inverse = svg.getScreenCTM().inverse();
    const start = new DOMPoint(box.left, box.top).matrixTransform(inverse);
    const end = new DOMPoint(box.right, box.bottom).matrixTransform(inverse);
    const border = svg.ownerDocument.createElementNS(SVG, 'rect');
    const pad = 3;
    const {width, height} = svg.viewBox.baseVal;
    const left = Math.max(2, start.x - pad);
    const top = Math.max(2, start.y - pad);
    const right = Math.min(width - 2, end.x + pad);
    const bottom = Math.min(height - 2, end.y + pad);
    for (const [key, value] of Object.entries({x: left, y: top, width: right - left, height: bottom - top, rx: 4})) {
      border.setAttribute(key, value);
    }
    border.setAttribute('class', 'lit');
    svg.append(border);
    const bounds = border.getBoundingClientRect();
    return {x: bounds.x, y: bounds.y, width: bounds.width, height: bounds.height};
  }

  function prepare(doc, scene, input, narrow) {
    const data = scene.calculate(input);
    const image = scene.draw(input, data, narrow);
    const draft = doc.createElementNS(SVG, 'svg');
    draft.innerHTML = image.drawing;
    return {data, image, draft};
  }

  function markup(doc, scenes, sittings) {
    const index = doc.querySelector('.sittings');
    const main = doc.getElementById('episodes');
    for (const [i, sitting] of sittings.entries()) {
      const n = i + 1;
      const own = scenes.filter(scene => scene.sitting === n);
      const uncovered = sitting.items.filter(item => !own.some(scene => illustrates(scene, item)));
      const list = own.length ? `<span>${sitting.title}</span><ul>${own.map(scene =>
        `<li><a href="#${scene.id}" role="tab" id="tab-${scene.id}" aria-controls="${scene.id}" aria-selected="false">${scene.label}</a></li>`
      ).join('')}</ul>${uncovered.length ? `<a href="#item=${uncovered[0]}">${uncovered.length} more results: figures in preparation</a>` : ''}`
        : `<a href="#item=${sitting.items[0]}">${sitting.title}</a><small>In preparation</small>`;
      index.insertAdjacentHTML('beforeend', `<li class="sitting"><span class="sitting-number">${n}</span><div>${list}</div></li>`);
      if (uncovered.length) {
        main.insertAdjacentHTML('beforeend', `<section id="${preparation(n)}" hidden>
          <div class="item-line">Sitting ${n}</div><h2>${sitting.title}</h2>
          <p>Interactive figures for ${uncovered.length} results in this sitting are in preparation.</p></section>`);
      }
      for (const scene of own) {
        const {id, source, question, note, statement} = scene;
        main.insertAdjacentHTML('beforeend', `<section id="${id}"${scene.graphical ? ' class="graphical"' : ''} role="tabpanel" aria-labelledby="tab-${id}" hidden>
          <div class="item-line cp-metrics"><span>Sitting ${n} · ${source}</span>
          <button type="button" class="note-badge" aria-controls="note-${id}" aria-expanded="false">
            <span class="note-icon" aria-hidden="true">i</span> What to look for
          </button></div>
          <h2 class="question">${question}</h2>
          <figure>
            <div class="cp-picture"></div>
            <div class="cp-controls"></div>
          </figure>
          <aside class="note" id="note-${id}" aria-label="What to look for" hidden><p>${note}</p></aside>
          <div class="statement"><h3>${source}</h3><p>${statement}</p></div>
        </section>`);
      }
    }
  }

  function mount(doc, win, scenes, sittings) {
    const query = new URLSearchParams(win.location.search);
    const embedded = query.get('embed') === '1';
    doc.documentElement.dataset.embed = embedded ? '1' : '0';
    const fit = embedded && query.get('fit') === '1';
    doc.documentElement.dataset.fit = fit ? '1' : '0';
    // A narration of another related result embeds this figure with ?for=<its id>; the heading then says whose
    // figure it is, so a reader of Lemma 4.2 is not shown "Lemma 4.1 · Conditional assignments" as if it were theirs.
    const shownFor = embedded ? query.get('for') : null;
    for (const scene of shownFor ? scenes : []) {
      const span = scene.item !== shownFor && illustrates(scene, shownFor)
        ? doc.querySelector(`#${scene.id} .item-line > span`) : null;
      if (span) span.textContent = `Sitting ${scene.sitting} · Figure of ${scene.source}`;
    }
    const index = doc.getElementById('scene-index');
    const main = doc.getElementById('episodes');
    const desktop = win.matchMedia('(min-width: 870px)');
    const sizeIndex = () => { index.open = desktop.matches; };
    desktop.addEventListener('change', sizeIndex);
    sizeIndex();
    const readingScenes = new Set([...(root.LuceScaleScenes || []), ...(root.LuceCriticalScenes || []), ...(root.LuceTailsScenes || [])]);
    const readingIds = new Set([...readingScenes].map(scene => scene.id));
    const sessions = new Map();
    let active;

    function select(id) {
      active = id;
      doc.documentElement.toggleAttribute('data-reading-figure', fit && readingIds.has(id));
      for (const section of main.children) section.hidden = section.id !== id;
      for (const tab of index.querySelectorAll('[role=tab]')) {
        const selected = tab.getAttribute('aria-controls') === id;
        tab.setAttribute('aria-selected', String(selected));
        tab.tabIndex = selected || id.startsWith('preparation-') && tab === index.querySelector('[role=tab]') ? 0 : -1;
      }
    }

    function isNarrow() {
      return main.clientWidth < 580;
    }

    for (const scene of scenes) {
      const section = doc.getElementById(scene.id);
      const controls = section.querySelector('.cp-controls');
      const picture = section.querySelector('.cp-picture');
      const adjustable = fit && readingScenes.has(scene);
      let adjustments;
      section.toggleAttribute('data-adjustable', adjustable);
      if (adjustable) {
        adjustments = doc.createElement('details');
        adjustments.className = 'cp-adjustments';
        const expand = doc.createElement('button');
        expand.className = 'cp-expand';
        expand.type = 'button';
        expand.textContent = 'Expand figure';
        expand.addEventListener('click', () => {
          if (win !== win.top && win.location.protocol !== 'file:') {
            win.parent.postMessage({kind: 'cp-expand-reading-figure'}, win.location.origin);
          }
        });
        section.querySelector('.item-line').append(expand);
        const summary = doc.createElement('summary');
        summary.textContent = 'Adjust the figure';
        controls.before(adjustments);
        adjustments.append(summary, controls);
        const compact = win.matchMedia('(max-width: 485px)');
        const setAdjustmentLayout = () => {
          adjustments.open = !compact.matches;
        };
        compact.addEventListener('change', setAdjustmentLayout);
        setAdjustmentLayout();
        const controlsOnly = win.matchMedia('(max-width: 485px) and (max-height: 260px)');
        const updateAdjustments = () => {
          section.toggleAttribute('data-adjusting', controlsOnly.matches && adjustments.open);
          fitFigure();
          notifyFigureChange();
        };
        controlsOnly.addEventListener('change', updateAdjustments);
        adjustments.addEventListener('toggle', updateAdjustments);
      }
      const svg = doc.createElementNS(SVG, 'svg');
      svg.setAttribute('role', 'img');
      svg.setAttribute('aria-label', scene.alt);
      picture.append(svg);
      let pointed = '';
      function clearPointing() {
        if (!pointed) return;
        svg.querySelectorAll('.corresponding').forEach(mark => mark.classList.remove('corresponding'));
        pointed = '';
      }
      svg.addEventListener('pointerover', event => {
        const key = event.target.closest('[data-link]')?.dataset.link || '';
        if (pointed === key) return;
        clearPointing();
        if (!key) return;
        pointed = key;
        svg.querySelectorAll('[data-link]').forEach(mark => {
          if (mark.dataset.link === key) mark.classList.add('corresponding');
        });
      });
      svg.addEventListener('pointerleave', clearPointing);
      let input = {...scene.initial};
      let data = scene.calculate(input);
      let highlight = null;
      let narrow;
      const sync = [];
      function state() {
        return {...input, numbers: data.numbers};
      }
      function fitFigure() {
        if (!fit || section.hidden) return;
        const gap = 9;
        const height = win.innerHeight - picture.getBoundingClientRect().top - win.scrollY - (adjustments || controls).offsetHeight - gap;
        section.style.setProperty('--picture-max-height', Math.max(50, height) + 'px');
      }
      function commit(next, plan, name) {
        input = next;
        data = plan.data;
        highlight = name;
        sync.forEach(update => update(input));
        const {width, height} = plan.image;
        svg.setAttribute('viewBox', `0 0 ${width} ${height}`);
        svg.setAttribute('width', width);
        svg.setAttribute('height', height);
        clearPointing();
        svg.replaceChildren(...plan.draft.childNodes);
        fitFigure();
        return applyHighlight(svg, name);
      }
      function interact(key, value) {
        const next = validate(scene, input, {[key]: value});
        narrow = isNarrow();
        const plan = prepare(doc, scene, next, narrow);
        try {
          target(plan.draft, highlight);
        } catch {
          highlight = null;
        }
        commit(next, plan, highlight);
        notifyFigureChange();
      }
      function notifyFigureChange() {
        if (!section.hidden && embedded && win !== win.top && win.location.protocol !== 'file:') {
          win.parent.postMessage({kind: 'cp-changed', scene: scene.id}, win.location.origin);
        }
      }
      for (const [key, title, min, max, step] of scene.sliders) {
        const id = scene.id + '-' + key;
        controls.insertAdjacentHTML('beforeend', `<label class="slider" for="${id}"><span>${title}<output for="${id}"></output></span>
          <input type="range" id="${id}" data-key="${key}" min="${min}" max="${max}" step="${step}"></label>`);
        const slider = doc.getElementById(id);
        const output = slider.previousElementSibling.querySelector('output');
        slider.addEventListener('input', () => interact(key, slider.valueAsNumber));
        sync.push(next => {
          slider.value = next[key];
          output.value = next[key];
        });
      }
      for (const [key, title, choices] of scene.choices) {
        const name = scene.id + '-' + key;
        controls.insertAdjacentHTML('beforeend', `<fieldset><legend class="sr-only">${title}</legend>${choices.map((text, i) =>
          `<label><input type="radio" name="${name}" data-key="${key}" value="${i}"><span>${text}</span></label>`).join('')}</fieldset>`);
        for (const choice of section.querySelectorAll(`input[name="${name}"]`)) {
          choice.addEventListener('change', () => interact(key, Number(choice.value)));
          sync.push(next => { choice.checked = Number(choice.value) === next[key]; });
        }
      }

      const badge = section.querySelector('.note-badge');
      const note = section.querySelector('.note');
      function openNote(open) {
        note.hidden = !open;
        badge.setAttribute('aria-expanded', String(open));
      }
      badge.addEventListener('click', () => openNote(note.hidden));
      doc.addEventListener('click', event => {
        if (!badge.contains(event.target) && !note.contains(event.target)) openNote(false);
      });
      section.addEventListener('keydown', event => {
        if (event.key === 'Escape' && !note.hidden) {
          openNote(false);
          badge.focus();
        }
      });
      if (scene.id === 'f05-scale-cor-pd-regime') {
        win.addEventListener('luce-regime-ready', () => {
          narrow = isNarrow();
          commit(input, prepare(doc, scene, input, narrow), highlight);
          notifyFigureChange();
        });
      }
      sessions.set(scene.id, {
        state,
        layout() {
          const small = isNarrow();
          if (small === narrow) {
            fitFigure();
            return;
          }
          narrow = small;
          commit(input, prepare(doc, scene, input, narrow), highlight);
        },
        drive(set, light) {
          const next = validate(scene, input, set);
          const name = lightName(light);
          const small = isNarrow();
          const plan = prepare(doc, scene, next, small);
          target(plan.draft, name);
          select(scene.id);
          narrow = small;
          return commit(next, plan, name);
        }
      });
    }

    function show(id) {
      select(id);
      sessions.get(id)?.layout();
    }

    function readRoute() {
      show(route(win.location.hash, scenes, sittings));
    }
    win.addEventListener('hashchange', readRoute);
    win.addEventListener('popstate', readRoute);
    for (const tab of index.querySelectorAll('[role=tab]')) {
      tab.addEventListener('click', event => {
        if (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey || event.button > 0) return;
        readRoute();
        if (!desktop.matches) index.open = false;
      });
    }
    for (const link of index.querySelectorAll('a:not([role=tab])')) {
      link.addEventListener('click', () => { if (!desktop.matches) index.open = false; });
    }
    const resize = () => sessions.get(active)?.layout();
    new ResizeObserver(resize).observe(main);
    win.addEventListener('resize', resize);
    readRoute();

    if (embedded) win.addEventListener('message', event => {
      const m = event.data;
      if (event.source !== win.parent || event.origin !== win.location.origin || m?.kind !== 'cp-drive') return;
      const ui = sessions.get(m.scene);
      const reply = {kind: 'cp-state', id: m.id, scene: m.scene, state: ui && ui.state() || null,
        lit: null, error: '', replayed: false};
      try {
        if (!ui) throw Error('Unknown scene.');
        reply.lit = ui.drive(m.set === undefined ? {} : m.set, m.light);
        reply.state = ui.state();
      } catch (error) {
        reply.error = error.message;
      }
      event.source.postMessage(reply, win.location.origin);
    });

    return {state: id => sessions.get(id)?.state()};
  }

  root.LuceApp = {route, validate, markup, mount};
  if (typeof module !== 'undefined') module.exports = root.LuceApp;
  if (typeof document !== 'undefined') markup(document, root.LuceScenes, root.LuceSittings);
})(globalThis);
