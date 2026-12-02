(function (root) {
  'use strict';

  function uniforms(seed) {
    let counter = seed;
    return () => {
      counter = (counter + 0x6d2b79f5) | 0;
      let word = Math.imul(counter ^ (counter >>> 15), counter | 1);
      word ^= word + Math.imul(word ^ (word >>> 7), word | 61);
      return (((word ^ (word >>> 14)) >>> 0) + 0.5) / 2**32;
    };
  }

  const raceSeed = 12345;

  function race(n, d, order, noise) {
    const draw = uniforms(raceSeed);
    const E = noise || Array.from({length: n}, () => -Math.log1p(-draw()));
    const eta = E.map((_, i) => d * (order ? n - 1 - i : i));
    const theta = eta.map(v => Math.exp(-v));
    const T = E.map((e, i) => Math.exp(eta[i]) * e);
    const logT = T.map(Math.log);
    const finish = logT.map((_, i) => i + 1).sort((a, b) => logT[a - 1] - logT[b - 1] || a - b);
    const sigma = Array(n);
    finish.forEach((label, i) => { sigma[label - 1] = i + 1; });
    return {E, eta, theta, T, logT, finish, sigma, cycles: components(sigma).cycles};
  }

  function components(edges) {
    const paths = [];
    const cycles = [];
    const seen = new Set();
    function walk(start) {
      const labels = [];
      let label = start;
      while (label && !seen.has(label)) {
        labels.push(label);
        seen.add(label);
        label = edges[label - 1];
      }
      return labels;
    }
    const hasIncoming = new Set(edges);
    edges.forEach((_, index) => {
      const label = index + 1;
      if (!hasIncoming.has(label)) paths.push(walk(label));
    });
    edges.forEach((_, index) => {
      const label = index + 1;
      if (!seen.has(label)) cycles.push(walk(label));
    });
    return {paths, cycles};
  }

  function expectedCount(eta, u) {
    return eta.reduce((sum, shift) => sum - Math.expm1(-Math.exp(u - shift)), 0);
  }

  function exposure({d, u, order}) {
    const sample = race(8, d, order);
    const {finish, sigma, theta} = sample;
    const k = sample.logT.filter(t => t <= u).length;
    const undisclosed = finish.slice(k);
    const totalRate = undisclosed.reduce((sum, i) => sum + theta[i - 1], 0);
    const ranks = sigma.map(rank => rank <= k ? rank : 0);
    const p = ranks.map((rank, i) => rank ? 0 : theta[i] / totalRate);
    const logFinished = ranks.map((rank, i) => rank ? sample.logT[i] : 0);
    const {paths, cycles} = components(ranks);
    const D = d * 7;
    const numbers = {n: 8, d, u, D, expected: expectedCount(sample.eta, u), k, running: 8 - k, totalRate, openPaths: paths.length, closedCycles: cycles.length};
    ranks.forEach((rank, i) => {
      numbers['rank' + (i + 1)] = rank;
      numbers['p' + (i + 1)] = p[i];
      numbers['logTime' + (i + 1)] = logFinished[i];
    });
    return {sample, numbers, ranks, logFinished, p, paths, cycles};
  }

  function assignment({b, d, swap}) {
    return assignmentAt(race(8, d, 0), b, d, swap);
  }

  function assignmentAt(sample, b, d, swap, fromLeft = false) {
    const {T, theta, finish, sigma} = sample;
    const times = finish.map(label => T[label - 1]).filter(t => fromLeft ? t < b : t <= b);
    const labels = finish.slice(0, times.length).sort((a, c) => a - c);
    const [first, second] = labels;
    const original = labels.map(label => sigma[label - 1]);
    const shuffled = [original[1], original[0], ...original.slice(2)];
    function weight(slots) {
      return Math.exp(-labels.reduce((sum, label, i) => sum + theta[label - 1] * times[slots[i] - 1], 0));
    }
    const W0 = weight(original);
    const W1 = weight(shuffled);
    const factor = W1 / W0;
    const H = b * Math.max(...labels.map(i => theta[i - 1]));
    const ranks = swap ? shuffled : original;
    const numbers = {n: 8, b, d, swap, free: labels.length, H, W0, W1, factor,
      low: Math.exp(-H), high: Math.exp(H), logFactor: Math.log(factor), shownWeight: swap ? W1 : W0,
      swapLabel1: first, swapLabel2: second};
    times.forEach((time, i) => {
      numbers['slotTime' + (i + 1)] = time;
      numbers['matchedRank' + labels[i]] = ranks[i];
    });
    return {sample, numbers, labels, times, ranks, original, shuffled};
  }

  function rankedCycles({n, d, order}) {
    const sample = race(n, d, order);
    const lengths = sample.cycles.map(cycle => cycle.length).sort((a, b) => b - a);
    const ranked = Array.from({length: 6}, (_, j) => (lengths[j] || 0) / n);
    const draw = uniforms(40831);
    let remaining = 1;
    const breaks = Array.from({length: 16}, () => {
      const u = draw();
      const piece = remaining * u;
      remaining *= 1 - u;
      return piece;
    });
    const stick = breaks.slice().sort((a, b) => b - a).slice(0, ranked.length);
    const numbers = {n, d, order, nd2: n * d**2, cycleCount: lengths.length, stickRemainder: remaining};
    ranked.forEach((fraction, j) => {
      numbers['length' + (j + 1)] = lengths[j] || 0;
      numbers['cycle' + (j + 1)] = fraction;
      numbers['stick' + (j + 1)] = stick[j];
    });
    return {sample, numbers, lengths, ranked, breaks, stick, remaining};
  }

  function forwardSurvival({k, s, d, full}) {
    const n = 24;
    const sample = race(n, d, 0);
    const {sigma} = sample;
    const edges = sigma.slice(0, k).map(rank => rank <= k ? rank : 0);
    const {paths, cycles} = components(edges);
    const closed = cycles.find(labels => labels.includes(s));
    const chain = closed || paths.find(labels => labels.includes(s));
    const ring = sample.cycles.find(labels => labels.includes(s));
    const offset = ring.indexOf(s);
    const cycle = [...ring.slice(offset), ...ring.slice(0, offset)];
    const largest = Math.max(...ring);
    const numbers = {n, d, k, s, full, w: 1 / d, kept: k - paths.length, holes: paths.length,
      open: closed ? 0 : 1, chainLength: chain.length, cycleLength: ring.length, largest, reach: largest - s};
    return {sample, numbers, edges, chain, cycle};
  }

  root.LuceModel = {race, expectedCount, uniforms, exposure, assignment, assignmentAt, rankedCycles, forwardSurvival};
  if (typeof module !== 'undefined') module.exports = root.LuceModel;
})(globalThis);
