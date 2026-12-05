(function (root) {
  'use strict';
  // Exact finite laws and supplied configurations; regime() also provides labeled Monte Carlo CDFs.
  const Distribution = root.LuceRegimeDistribution || require('./regime_distribution.js');
  const int = (v, lo, hi, name) => {
    if (!Number.isInteger(v) || v < lo || v > hi) throw Error('Invalid ' + name + '.');
    return v;
  };
  const real = (v, lo, hi, name) => {
    if (!Number.isFinite(v) || v < lo || v > hi) throw Error('Invalid ' + name + '.');
    return v;
  };
  const sum = xs => xs.reduce((a, b) => a + b, 0);
  function permutations(n) {
    const out = [];
    function add(prefix, rest) {
      if (!rest.length) out.push(prefix);
      rest.forEach((v, j) => add([...prefix, v], rest.filter((_, k) => k !== j)));
    }
    add([], Array.from({length: n}, (_, i) => i));
    return out;
  }
  function cycles(sigma) {
    const seen = new Set(), out = [];
    sigma.forEach((_, s) => {
      if (seen.has(s)) return;
      const c = []; let i = s;
      do { seen.add(i); c.push(i); i = sigma[i]; } while (i !== s);
      out.push(c);
    });
    return out;
  }
  const inverse = pi => { const out = []; pi.forEach((i, j) => { out[i] = j; }); return out; };
  const skeletons = new Map(), laws = new Map();
  function law(n, d, order) {
    int(n, 1, 7, 'enumeration size'); real(d, 0, 2, 'slope'); int(order, 0, 1, 'arrangement');
    const key = [n, d, order].join(':');
    if (laws.has(key)) return laws.get(key);
    if (!skeletons.has(n)) skeletons.set(n, permutations(n).map(pi => {
      const sigma = inverse(pi), cs = cycles(sigma), lengths = Array(n).fill(0), same = Array(n).fill(0);
      cs.forEach(c => c.forEach(i => { lengths[i] = c.length; same[i] = c.reduce((mask, j) => mask | 1 << j, 0); }));
      return {pi, sigma, cs, lengths, same, largest: Math.max(...lengths),
        square: sum(cs.map(c => c.length ** 2)), odd: sum(cs.filter(c => c.length % 2).map(c => c.length)),
        oddCount: cs.filter(c => c.length % 2).length};
    }));
    const rates = Array.from({length: n}, (_, i) => Math.exp(-d * (order ? n - 1 - i : i)));
    const rows = skeletons.get(n).map(row => {
      // Reverse summation of the rates avoids subtractive loss in the final denominator.
      let denom = 0, p = 1;
      for (let j = n - 1; j >= 0; j--) { denom += rates[row.pi[j]]; p *= rates[row.pi[j]] / denom; }
      return {...row, p};
    });
    if (laws.size > 24) laws.delete(laws.keys().next().value);
    laws.set(key, rows);
    return rows;
  }
  function finite(input) {
    const {n, d} = input, order = input.order ?? 1;
    real(d, .001, 1, 'finite-law slope');
    if (input.mark !== undefined) int(input.mark, 0, 2, 'marked-label choice');
    const rows = law(n, d, order);
    const mark = input.mark === 1 ? Math.floor((n - 1) / 2) : input.mark === 2 ? n - 1 : 0;
    const means = Array.from({length: n}, (_, i) => sum(rows.map(r => r.p * r.lengths[i])));
    const connection = Array.from({length: n}, (_, i) => sum(rows.filter(r => r.same[mark] & 1 << i).map(r => r.p)));
    const oddLaw = Array.from({length: n + 1}, (_, k) => sum(rows.filter(r => r.odd === k).map(r => r.p)));
    const nrs = {n, d, w: 1 / d, D: d * (n - 1), nd2: n * d * d, scale: Math.min(n, 1 / d ** 2),
      mark: mark + 1, expected: means[mark], total: sum(rows.map(r => r.p)),
      expectedOdd: sum(rows.map(r => r.p * r.odd)), expectedOddCycles: sum(rows.map(r => r.p * r.oddCount)),
      meanSquare: sum(rows.map(r => r.p * r.square / n ** 2))};
    if (input.epsilon !== undefined) {
      real(input.epsilon, .01, 1, 'epsilon');
      nrs.epsilon = input.epsilon;
      nrs.tail = sum(rows.filter(r => r.largest > input.epsilon * n).map(r => r.p));
      nrs.coefficient = 1 / (input.epsilon ** 2 * n * d ** 2);
      // A supplied partition is an identity illustration, not a draw from this law.
      const parts = n === 1 ? [1] : [Math.ceil(n / 2), Math.floor(n / 2)];
      nrs.exampleLargestSquared = Math.max(...parts) ** 2;
      nrs.exampleSquareSum = sum(parts.map(x => x * x));
      nrs.exampleLabelSum = nrs.exampleSquareSum;
    }
    if (input.D0 !== undefined) {
      real(input.D0, 0, 8, 'span cap'); nrs.D0 = input.D0; nrs.inDomain = +(nrs.D <= input.D0);
    }
    if (input.wStar !== undefined) {
      real(input.wStar, 1, 20, 'width cap'); nrs.wStar = input.wStar; nrs.inDomain = +(nrs.w <= input.wStar);
    }
    const preserving = [];
    for (let q = 1; q < (order ? Math.ceil(n / 2) : n); q++) {
      const kept = i => order ? i < q || n - q <= i : i < q;
      preserving.push({q, p: sum(rows.filter(r => r.sigma.every((j, i) => kept(i) === kept(j))).map(r => r.p))});
    }
    return {numbers: nrs, rows, means, connection, oddLaw, preserving};
  }
  function oddFinite(input) {
    const data = finite({...input, order: 1});
    const {n} = data.numbers;
    const lengthMass = Array(n).fill(0);
    for (const {cs, p} of data.rows) {
      for (const cycle of cs) lengthMass[cycle.length - 1] += p * cycle.length / n;
    }
    return {...data, lengthMass};
  }
  function windowPartition(input) {
    const kappa = real(input.kappa, .25, 5, 'kappa'), r = real(input.mass, .2, .8, 'partition coordinate');
    const parts = [r, .6 * (1 - r), .4 * (1 - r)].sort((a, b) => b - a);
    return {parts, numbers: {kappa, lambda: kappa ** 2, totalMass: sum(parts),
      psi: sum(parts.map(x => x * x)), largest: parts[0], coefficient: 1 / kappa ** 2}};
  }
  function regime(input) {
    const n = int(input.n, 16, 1024, 'size'), alpha = real(input.alpha, .1, 1.25, 'power');
    const b = real(input.b, .25, 3, 'coefficient'), kind = int(input.kind, 0, 2, 'sequence');
    const at = n => {
      const spike = kind === 1 ? n % 2 === 1 : kind === 2 && (n & n - 1) === 0;
      const beta = b * n ** (spike ? .5 : alpha);
      return {n, beta, d: beta / n, ratio: beta / Math.sqrt(n), lambda: beta ** 2 / n};
    };
    return {series: Array.from({length: 1009}, (_, i) => at(i + 16)), numbers: {...at(n), alpha, b, kind}, ...Distribution.view(n, alpha, b, kind)};
  }
  function bands(input) {
    const n = int(input.n, 100, 1000, 'size'), d = real(input.d, .01, .1, 'slope');
    const gamma = real(input.gamma, .1, .4, 'illustrative gamma');
    const order = int(input.order, 0, 1, 'arrangement'), mark = int(input.mark, 0, 2, 'mark');
    const s = mark === 0 ? 1 : mark === 1 ? Math.floor(n / 4) : Math.floor(n / 2);
    const w = 1 / d, D = d * (n - 1), L = Math.floor(gamma * w + 1e-12), v = d * (s - 1);
    let intervals, admissible, branch;
    if (D <= 8 * L) { intervals = [[0, D]]; admissible = [0, D]; branch = 'Full spectrum'; }
    else if (!order) {
      const a = Math.max(0, Math.min(v - L, D - 2 * L));
      intervals = [[a, a + 2 * L]]; admissible = [a + L / 2, a + 3 * L / 2]; branch = 'Fast-first band';
    } else {
      const u = Math.min(v, D - v);
      if (u <= L) {
        intervals = [[0, 2 * L], [D - 2 * L, D]]; admissible = [L / 2, L]; branch = 'Reflected endpoint bands';
      } else if (u < D / 2 - L) {
        intervals = [[u - L / 2, u + L / 2], [D - u - L / 2, D - u + L / 2]];
        admissible = [u - L / 4, u + L / 4]; branch = 'Two reflected interior bands';
      } else {
        intervals = [[D / 2 - 2 * L, D / 2 + 2 * L]];
        admissible = [D / 2 - L, D / 2 + L]; branch = 'One central band';
      }
    }
    const labels = Array.from({length: n}, (_, i) => i + 1).filter(t => {
      const x = d * (t - 1); return admissible[0] - 1e-10 <= x && x <= admissible[1] + 1e-10;
    });
    return {intervals, admissible, labels, branch, coordinates: [v, order ? D - v : v],
      numbers: {n, d, w, D, L, s, gamma, count: labels.length, scale: Math.min(n, w * w), spanEligible: +(D >= 20)}};
  }
  const supplied = [.2, 1.4, .7, 2.3, .1, 1.8, .45, 3.1, .9, .31, 1.13, .62, 2.7];
  const second = [1.1, .16, 2.4, .6];
  const rankClocks = (e, d, last = false) => inverse(e.map((_, i) => i).sort((i, j) =>
    (Math.log(e[i]) + d * (last ? e.length - 1 - i : i)) -
    (Math.log(e[j]) + d * (last ? e.length - 1 - j : j)) || i - j));
  function twoColour(U, V) {
    const m = U.length, sigma = Array(2 * m);
    for (let i = 0; i < m; i++) { sigma[m + i] = U[i]; sigma[i] = m + (m - 1 - V[m - 1 - i]); }
    return sigma;
  }
  function twocolour(input) {
    const m = int(input.m, 2, 4, 'layer count'), d = real(input.d, .05, 1, 'slope');
    const L = int(input.L, 1, 4, 'excursion'), mark = int(input.mark, 0, 1, 'marked colour');
    const s = mark * m, U = rankClocks(supplied.slice(0, m), d), V = rankClocks(second.slice(0, m), d);
    const sigma = twoColour(U, V), cs = cycles(sigma), c = cs.find(c => c.includes(s));
    let expected = 0, tail = 0;
    for (const u of law(m, d, 0)) for (const v of law(m, d, 0)) {
      const part = cycles(twoColour(u.sigma, v.sigma)).find(c => c.includes(s));
      const p = u.p * v.p; expected += p * part.length;
      if (Math.max(...part.map(i => i % m)) >= L) tail += p;
    }
    return {sigma, cs, c, U, V, numbers: {m, n: 2 * m, d, w: 1 / d, L, mark: s,
      maxLayer: 1 + Math.max(...c.map(i => i % m)), layer: 1, length: c.length, expected, tail}};
  }
  function coupling(input) {
    const n = input.parity === 0 ? 12 : 13;
    int(input.parity, 0, 1, 'size choice'); real(input.d, .05, 1, 'slope');
    real(input.reveal, 0, 1, 'edge opacity');
    const d = input.d, m = Math.floor(n / 2), E = supplied.slice(0, n);
    const sigma = rankClocks(E, d, true), pi = inverse(sigma), aux = Array(n);
    const B = Array.from({length: m}, (_, i) => n - 1 - i), A = Array.from({length: m}, (_, i) => i);
    const logT = i => Math.log(E[i]) + d * (n - 1 - i);
    B.sort((a, b) => logT(a) - logT(b) || a - b).forEach((i, j) => { aux[i] = j; });
    A.sort((a, b) => logT(a) - logT(b) || a - b).forEach((i, j) => { aux[i] = n - m + j; });
    if (n % 2) aux[m] = m;
    const pa = inverse(aux), inside = (j, M) => m - M <= j && j < n - m + M;
    let M = 0;
    while (M < m && pi.some((i, j) => !inside(j, M) && i !== pa[j])) M++;
    const band = Array.from({length: n}, (_, i) => i).filter(i => inside(i, M));
    const auxCycles = cycles(aux), actualCycles = cycles(sigma);
    const Q = new Set(auxCycles.filter(c => c.some(i => inside(i, M))).flat());
    const odd = actualCycles.filter(c => c.length % 2), oddLabels = new Set(odd.flat());
    return {sigma, aux, actualCycles, auxCycles, pi, pa, band, Q, oddLabels, E,
      numbers: {n, m, d, w: 1 / d, M, qSize: Q.size, oddPoints: oddLabels.size, oddCycles: odd.length,
        oddFraction: oddLabels.size / n, middle: n % 2, reveal: input.reveal}};
  }
  function corner(input) {
    const n = int(input.n, 2, 7, 'size'), m = int(input.m, 1, n, 'slow-label count');
    const d = real(input.d, .001, 1, 'slope'), order = int(input.order, 0, 1, 'arrangement');
    // Positive-probability observation: the slow labels finish first, in reverse order.
    const ff = [...Array.from({length: m}, (_, i) => n - 1 - i), ...Array.from({length: n - m}, (_, i) => i)];
    const pi = order ? ff.map(i => n - 1 - i) : ff, sigma = inverse(pi);
    const slow = i => order ? i < m : n - m <= i;
    const hidden = (i, j) => slow(i) && j < n - m;
    const observation = sigma.map((j, i) => hidden(i, j) ? -1 : j);
    const same = row => row.sigma.every((j, i) => observation[i] === -1 ? hidden(i, j) : j === observation[i]);
    const selected = law(n, d, order).filter(same), event = sum(selected.map(r => r.p));
    const probabilities = selected.map(r => r.p / event), uniform = 1 / selected.length;
    const tv = .5 * sum(probabilities.map(p => Math.abs(p - uniform)));
    const exponent = m * Math.expm1(d * m) * (1 + Math.log(n));
    return {sigma, observation, selected, probabilities, numbers: {n, m, d, order, event,
      hidden: observation.filter(x => x === -1).length, completions: selected.length,
      tv, exponent, bound: -Math.expm1(-exponent),
      logRatio: Math.log(Math.max(...probabilities) / Math.min(...probabilities))}};
  }
  root.LuceScaleModel = {law, finite, oddFinite, windowPartition, regime, bands, twocolour, coupling, corner,
    cycles, inverse, twoColour, rankClocks, supplied, second};
  if (typeof module !== 'undefined') module.exports = root.LuceScaleModel;
})(globalThis);
