'use strict';
importScripts('regime_distribution.js');
self.onmessage = ({data: r}) => {
  try {
    const spike = r.kind === 1 ? r.n % 2 === 1 : r.kind === 2 && (r.n & (r.n - 1)) === 0;
    const beta = r.b * r.n ** (spike ? .5 : r.alpha);
    self.postMessage({key: r.key, result: {
      distribution: LuceRegimeDistribution.comparison(r.n, beta / r.n),
      distanceTrend: LuceRegimeDistribution.trend(r.alpha, r.b, r.kind)
    }});
  } catch (e) { self.postMessage({key: r.key, error: 'Simulation unavailable; reload to retry.'}); }
};
