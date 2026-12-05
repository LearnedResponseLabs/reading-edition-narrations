(function (root) {
  'use strict';
  // PD(1) largest mass: F(x)=rho(1/x). Holst (2001), Proposition 3.1.
  // Numerical method of steps for u*rho'(u)=-rho(u-1), not empirical PD draws.
  function reference(resolution = 2048) {
    const H = resolution, end = 16 * H, rho = new Float64Array(end + 1);
    for (let i = 0; i <= H; i++) rho[i] = 1;
    for (let i = H + 1; i <= 2 * H; i++) rho[i] = 1 - Math.log(i / H);
    for (let i = 2 * H + 1; i <= end; i++) {
      const area = .5 * (rho[i - 1 - H] / (i - 1) + rho[i - H] / i);
      rho[i] = Math.max(0, rho[i - 1] - area);
    }
    return x => {
      if (x <= 0) return 0;
      if (x >= 1) return 1;
      if (x >= .5) return 1 + Math.log(x);
      const at = H / x;
      if (at >= end) return 0; // rho(16) <= 1/16!; below plotting precision.
      const i = Math.floor(at), t = at - i;
      return Math.max(0, Math.min(1, rho[i] * (1 - t) + rho[i + 1] * t));
    };
  }
  // Reproducible pseudo-random draws, never a proof or confidence certificate.
  function uniforms(seed) {
    let a = seed >>> 0;
    return () => {
      a = (a + 0x6D2B79F5) | 0;
      let t = Math.imul(a ^ a >>> 15, 1 | a);
      t = (t + Math.imul(t ^ t >>> 7, 61 | t)) ^ t;
      return ((t ^ t >>> 14) >>> 0) / 4294967296 + 1 / 8589934592;
    };
  }
  function largest(pi) {
    const seen = new Uint8Array(pi.length);
    let biggest = 0;
    for (let s = 0; s < pi.length; s++) {
      if (seen[s]) continue;
      let k = s, count = 0;
      do { seen[k] = 1; count++; k = pi[k]; } while (!seen[k]);
      biggest = Math.max(biggest, count);
    }
    return biggest / pi.length;
  }
  function draws(n, d, samples = 512, seed = 0x53A91F27) {
    if (!Number.isInteger(n) || n < 2 || n > 1024 || !Number.isFinite(d) || d < 0 || d > 32 ||
        !Number.isInteger(samples) || samples < 1 || samples > 100000) throw Error('Invalid simulation inputs.');
    const random = uniforms(seed), first = [], last = [], logE = new Float64Array(n);
    for (let s = 0; s < samples; s++) {
      for (let i = 0; i < n; i++) logE[i] = Math.log(-Math.log(random()));
      // Exponential race log clocks: log(E_i)+d*i for fast-first labels.
      // Fast-last uses log(E_i)-d*i; its omitted d*(n-1) is a common shift.
      // The order permutation and its inverse have identical cycle lengths.
      for (const [sign, output] of [[1, first], [-1, last]]) {
        const pi = Array.from({length: n}, (_, i) => i);
        pi.sort((i, j) => (logE[i] + sign * d * i) - (logE[j] + sign * d * j) || i - j);
        output.push(largest(pi));
      }
    }
    first.sort((a, b) => a - b); last.sort((a, b) => a - b);
    return {first, last, samples, seed};
  }
  const cdf = reference(), cache = new Map();
  const theory = Array.from({length: 201}, (_, i) => ({x: i / 200, y: cdf(i / 200)}));
  function comparison(n, d) {
    const key = n + ':' + d;
    if (!cache.has(key)) {
      if (cache.size >= 16) cache.delete(cache.keys().next().value);
      cache.set(key, {...draws(n, d), theory});
    }
    return cache.get(key);
  }
  // Exact supremum against a continuous CDF: test both sides of every jump.
  // Repeated observations are permitted; the extreme indices give the jump sides.
  function kolmogorov(sorted, target = cdf) {
    if (!sorted.length) throw Error('An empirical sample is required.');
    let gap = 0;
    for (let i = 0; i < sorted.length; i++) {
      if (!Number.isFinite(sorted[i]) || (i && sorted[i] < sorted[i - 1])) throw Error('Sorted finite samples required.');
      const f = target(sorted[i]);
      gap = Math.max(gap, Math.abs(i / sorted.length - f), Math.abs((i + 1) / sorted.length - f));
    }
    return gap;
  }
  // DKW + union bound over BOTH arrangements at each of K plotted sizes.
  // This is an iid Monte Carlo guide, not a guarantee about fixed PRNG output
  // or a bound on the numerical Dickman reference error.
  function samplingRadius(samples, sizes, failure = .05) {
    if (!(samples > 0 && sizes > 0 && failure > 0 && failure < 1)) throw Error('Invalid sampling guide.');
    return Math.sqrt(Math.log(4 * sizes / failure) / (2 * samples));
  }
  const trendCache = new Map();
  function trend(alpha, b, kind) {
    if (!Number.isFinite(alpha) || alpha < .1 || alpha > 1.25 || !Number.isFinite(b) || b < .25 || b > 3 || ![0, 1, 2].includes(kind)) throw Error('Invalid sequence inputs.');
    const key = [alpha, b, kind].join(':');
    if (!trendCache.has(key)) {
      // Odd neighbours ensure the two critical-subsequence examples are visible.
      const sizes = [16, 17, 32, 33, 64, 65, 128, 129, 256, 257, 512, 513, 1024];
      const samples = 512, radius = samplingRadius(samples, sizes.length);
      const points = sizes.map(n => {
        const spike = kind === 1 ? n % 2 === 1 : kind === 2 && (n & (n - 1)) === 0;
        const beta = b * n ** (spike ? .5 : alpha), d = beta / n;
        const sim = comparison(n, d);
        return {n, lambda: beta ** 2 / n, first: kolmogorov(sim.first), last: kolmogorov(sim.last)};
      });
      if (trendCache.size >= 8) trendCache.delete(trendCache.keys().next().value);
      trendCache.set(key, {points, samples, radius, failure: .05});
    }
    return trendCache.get(key);
  }
  // Browser-only background computation: one running job and one latest request.
  // Pure synchronous functions remain available to Node and the worker itself.
  const views = new Map();
  let worker, busy = false, queued = null, latest = '', failure = '';
  function view(n, alpha, b, kind) {
    if (typeof window === 'undefined' || typeof Worker === 'undefined' || location.protocol === 'file:') {
      const spike = kind === 1 ? n % 2 === 1 : kind === 2 && (n & (n - 1)) === 0;
      const beta = b * n ** (spike ? .5 : alpha);
      return {distribution: comparison(n, beta / n), distanceTrend: trend(alpha, b, kind)};
    }
    const key = [n, alpha, b, kind].join(':'); latest = key;
    if (views.has(key)) { queued = null; return views.get(key); }
    if (!failure && !worker) {
      try {
        worker = new Worker(new URL('regime_worker.js', document.baseURI));
        worker.onmessage = ({data}) => {
          busy = false;
          if (data.error) failure = data.error;
          else { if (views.size >= 16) views.delete(views.keys().next().value); views.set(data.key, data.result); }
          const next = queued; queued = null;
          if (next && next.key !== data.key && !failure) { busy = true; worker.postMessage(next); }
          if (data.key === latest || failure) window.dispatchEvent(new Event('luce-regime-ready'));
        };
        worker.onerror = () => { failure = 'Simulation unavailable; reload to retry.'; busy = false; queued = null; window.dispatchEvent(new Event('luce-regime-ready')); };
      } catch { failure = 'Simulation unavailable; reload to retry.'; }
    }
    if (!failure) {
      const request = {key, n, alpha, b, kind};
      if (busy) queued = request;
      else { busy = true; worker.postMessage(request); }
    }
    // Never label old results with new parameters while a job is pending.
    return {distribution: null, distanceTrend: null, pending: !failure, error: failure, theory};
  }
  const api = {comparison, reference, draws, largest, kolmogorov, samplingRadius, trend, view};
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  root.LuceRegimeDistribution = api;
})(typeof window !== 'undefined' ? window : globalThis);
