(function (root) {
  'use strict';
  const M = root.LuceScaleModel || require('./scale_model.js');
  const F = root.LuceScaleFigures || require('./scale_figures.js');
  const d = ['d', 'Rate spacing d', .05, 1, .001];
  const n = ['n', 'Integer size n', 2, 7, 1];
  const arrangement = ['order', 'Arrangement', ['Fast labels first', 'Fast labels last']];
  const mark = ['mark', 'Marked label', ['First', 'Middle', 'Last']];
  function scene(item, sitting, family, label, initial, sliders, choices, calculate, draw, note) {
    return {id: `${family}-${item}`, item, items: [item], sitting, label, graphical: true,
      source: label, question: label, initial, sliders, choices, calculate, draw,
      alt: note, note, statement: 'Reading aid for the paired source statement. ' + note};
  }
  const couplingSliders = [d, ['reveal', 'Clock-time cutoff', 0, 1, .001]];
  const parity = ['parity', 'Supplied configuration size', ['12 labels', '13 labels']];
  const scenes = [
    scene('thm-scale', 4, 'f05-scale', 'Theorem 2.1 · Cycle scale',
      {n: 6, d: .5, order: 0, mark: 0}, [n, d], [arrangement, mark], M.finite, F.scale,
      'Exact expected lengths by label and the reference scale min(n,d⁻²). The normalized scale is flat for n d² ≤ 1 and falls as 1/(n d²) afterward; the absolute comparison constants stay symbolic.'),
    scene('thm-micro', 4, 'f05-scale', 'Theorem 2.3 · Microscopic side',
      {n: 6, d: .5, order: 0, epsilon: .5}, [n, d, ['epsilon', 'Macroscopic threshold ε', .05, 1, .001]], [arrangement], M.finite, F.micro,
      'An exact finite largest-cycle tail and the partition counting identity. The displayed coefficient must still be multiplied by A.'),
    scene('cor-window', 4, 'f05-scale', 'Corollary 2.7 · Critical window',
      {kappa: 2, mass: .5}, [['kappa', 'Critical coordinate κ', .25, 5, .001], ['mass', 'Supplied partition coordinate', .2, .8, .001]], [], M.windowPartition, F.windowPartition,
      'Square areas show Ψ for a supplied partition, and the coefficient curve shows why the positive lower bound persists at every finite κ. The example supplies neither numerical ε(κ) nor a critical law. D2 requires κ greater than an unspecified κ₀.'),
    scene('cor-pd-regime', 8, 'f05-scale', 'Corollary 2.9 · Poisson–Dirichlet regime',
      {n: 64, alpha: .25, b: 1, kind: 0}, [['n', 'Integer size cursor n', 16, 1024, 1], ['alpha', 'Power α', .1, 1.25, .001], ['b', 'Positive coefficient b', .25, 3, .001]],
      [['kind', 'Sequence', ['Power', 'Odd-size critical subsequence', 'Powers-of-two critical subsequence']]], M.regime, F.regime,
      'Largest-cycle empirical CDFs and their Kolmogorov distance (largest vertical gap) from numerical PD(1) theory. The size sweep holds α, b and sequence family fixed; 512 seeded samples per arrangement and size. Error bars use a 95% simultaneous DKW sampling guide under the iid model, not a certificate for the fixed seed; numerical theory error is excluded. The λ plot shows the input regime. One marginal and finite samples do not establish full PD convergence.'),
    scene('thm-odd', 4, 'f06-folded', 'Theorem 2.4 · Odd cycles, fast last',
      {n: 6, d: .5}, [n, d], [], M.oddFinite, F.odd,
      'Exact fast-last odd-point law and label mass by cycle length. The small-d bound uses the vanishing multiplier 1/(n d²); the bound for fixed d has its own constant.'),
    scene('lem-bounded-spectrum', 3, 'f05-scale', 'Lemma 7.1 · Bounded spectrum',
      {n: 6, d: .5, order: 0, mark: 0, D0: 3}, [n, d, ['D0', 'Selected spectrum cap D₀', .25, 8, .001]], [arrangement, mark], M.finite, F.spectrum,
      'Exact connection probabilities sum to the expected tagged length. Eligibility uses D=d(n−1); c(D₀) remains symbolic.'),
    scene('lem-bands', 3, 'f05-scale', 'Lemma 7.2 · Local bands',
      {n: 500, d: .1, gamma: .2, order: 1, mark: 1}, [['n', 'Integer size n', 100, 1000, 10], ['d', 'Rate spacing d', .01, .1, .001], ['gamma', 'Illustrative γ, not a proof constant', .1, .4, .001]],
      [arrangement, ['mark', 'Location of s', ['Endpoint', 'Quarter', 'Centre']]], M.bands, F.bands,
      'Source band geometry with L=floor(γw), reflected coordinates and admissible labels. W₀ and the valid proof choice of γ are unspecified.'),
    scene('lem-twocolour', 4, 'f06-folded', 'Lemma 8.1 · Two-colour law',
      {m: 3, d: .5, L: 1, mark: 0}, [['m', 'Integer number of layers m', 2, 4, 1], d, ['L', 'Integer excursion L', 1, 4, 1]], [['mark', 'Marked vertex in layer one', ['A', 'B']]], M.twocolour, F.twocolour,
      'Alternating U and rVr edges from supplied clocks, beside exact small product-law expectations and tails. No large-w envelope is fitted.'),
    scene('lem-comparison', 4, 'f06-folded', 'Lemma 8.2 · Comparison coupling',
      {d: .5, parity: 1, reveal: 1}, couplingSliders, [parity], M.coupling,
      F.comparison,
      'Actual and auxiliary completions use the same supplied clocks. M is calculated, and Q is a union of auxiliary cycles, never an independently sampled substitute.'),
    scene('lem-fixed-width', 4, 'f05-scale', 'Lemma 9.1 · Fixed-width upper bounds',
      {n: 6, d: .5, order: 1, mark: 0, wStar: 3}, [n, d, ['wStar', 'Selected width cap w*', 1, 20, .001]], [arrangement, mark], M.finite, F.fixed,
      'Preserving cuts and folded outer sets, with exact finite event probabilities. The expectation bound depends on w*.'),
    scene('prop-odd', 4, 'f06-folded', 'Proposition 9.2 · Bounding odd points',
      {d: .5, parity: 1, reveal: 1}, couplingSliders, [parity], M.coupling,
      F.propOdd,
      'Odd cycles in the source-defined supplied configuration lie in Q. The fixed lower slope cutoff and large-width expectation bounds are separate statements.'),
    scene('prop-corner', 4, 'f08-corner', 'Proposition 9.3 · Corner matching',
      {n: 6, m: 3, d: .02, order: 0}, [['n', 'Integer size n', 4, 7, 1], ['m', 'Integer slow-label count m', 1, 3, 1], ['d', 'Rate spacing d', .001, 1, .001]], [arrangement], M.corner, F.corner,
      'Exact small conditional completion probabilities and TV to uniform, after the specified arrangement-dependent reveal. The explicit bound can be vacuous.')
  ];
  root.LuceScaleScenes = scenes;
  if (typeof module !== 'undefined') module.exports = scenes;
})(globalThis);
