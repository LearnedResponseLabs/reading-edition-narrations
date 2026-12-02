/* A reusable tab frame: native anchors remain useful before enhancement. */
(function (root) {
  'use strict';
  function hashId(hash, ids, fallback) {
    const value = hash.replace(/^#/, '');
    return ids.includes(value) ? value : fallback;
  }
  function nextIndex(key, index, count) {
    if (key === 'Home') return 0;
    if (key === 'End') return count - 1;
    if (key === 'ArrowRight' || key === 'ArrowDown') return (index + 1) % count;
    if (key === 'ArrowLeft' || key === 'ArrowUp') return (index + count - 1) % count;
    return null;
  }
  function mount(doc, win) {
    const tabs = [...doc.querySelectorAll('[role="tab"]')];
    const ids = tabs.map(tab => tab.getAttribute('aria-controls'));
    const panels = ids.map(id => doc.getElementById(id));
    const fallback = ids.includes('ep01') ? 'ep01' : ids[0];
    function activate(id, focus) {
      tabs.forEach((tab, i) => {
        const selected = ids[i] === id;
        tab.setAttribute('aria-selected', String(selected));
        tab.tabIndex = selected ? 0 : -1;
        panels[i].hidden = !selected;
        if (selected && focus) tab.focus();
      });
    }
    tabs.forEach((tab, i) => {
      tab.addEventListener('click', event => {
        if (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey || event.button > 0) return;
        event.preventDefault();
        activate(ids[i], true);
        // pushState, not location.hash: assigning the hash moves focus to the panel and breaks arrow/Home/End.
        if (win.location.hash !== `#${ids[i]}`) win.history.pushState(null, '', `#${ids[i]}`);
      });
      tab.addEventListener('keydown', event => {
        const j = nextIndex(event.key, i, tabs.length);
        if (j === null && event.key !== ' ') return;
        event.preventDefault(); tabs[j === null ? i : j].click();
      });
    });
    win.addEventListener('hashchange', () => {
      if (win.location.hash !== '#episodes') activate(hashId(win.location.hash, ids, fallback), false);
    });
    activate(hashId(win.location.hash, ids, fallback), false);
    const theme = doc.getElementById('theme');
    theme.addEventListener('change', () => { doc.documentElement.dataset.theme = theme.value; });
    const mobile = win.matchMedia('(max-width: 760px)');
    const orientation = () => doc.querySelector('[role="tablist"]').setAttribute('aria-orientation', mobile.matches ? 'horizontal' : 'vertical');
    mobile.addEventListener('change', orientation); orientation();
    return {activate};
  }
  root.SeriesFrame = {hashId, nextIndex, mount};
  if (typeof module !== 'undefined' && module.exports) module.exports = root.SeriesFrame;
  if (typeof document !== 'undefined') mount(document, root);
})(globalThis);
