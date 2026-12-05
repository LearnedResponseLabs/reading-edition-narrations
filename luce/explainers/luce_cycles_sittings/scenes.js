(function (root) {
  'use strict';
  const model = root.LuceModel || require('./model.js');
  const figures = root.LuceFigures || require('./figures.js');

  const scenes = [
    {
      id: 's01-exposure',
      sitting: 1,
      items: ["lem-exposure", "lem-bernoulli", "lem-centring", "prop-lag"],
      item: 'lem-exposure',
      label: 'Exposure',
      graphical: true,
      source: 'Lemma 3.1 · Exposure',
      question: 'Which clock is likely to finish next?',
      alt: 'Clock race with a log-time cursor, revealed edges, a count plot and next-finisher probabilities.',
      note: 'Move the log-time cursor across a finish mark to reveal an edge from that label to its rank. The chances condition on the identities of the first k finishers, in order. The shaded interval marks where the rank-centring lemma compares F(u) with u/d.',
      statement: 'Given the identities of the first k finishers, in order, the next finisher is chosen from the remaining labels with probability proportional to its rate θᵢ. If the kth finishing time is also given, the running clocks have independent exponential residual times with their original rates.',
      initial: {u: 1.26, d: 0.4, order: 0},
      // u's ends are multiples of its step, as every slider's are: the narration player rounds the values it sweeps
      // to multiples of the step, and the app takes only min + k*step (-3.2 + 0.06k held no multiple of 0.06).
      sliders: [['u', 'Log-time cursor u', -3.18, 8.76, 0.06], ['d', 'Rate spacing d', 0.1, 0.9, 0.004]],
      choices: [['order', 'Rate arrangement', ['Fast labels first', 'Fast labels last']]],
      calculate: model.exposure,
      draw: figures.exposure
    },
    {
      id: 's02-assignment',
      sitting: 1,
      items: ["lem-cond-assign", "lem-block", "lem-holdback", "lem-final", "lem-weighted"],
      item: 'lem-cond-assign',
      label: 'Conditional assignments',
      graphical: true,
      source: 'Lemma 4.1 · Conditional assignments',
      question: 'What changes when two labels swap slots?',
      alt: 'A matching over a clock-time interval and the swap factor on a logarithmic gauge and plot.',
      note: 'The cutoff b selects the free slots in [0, b]. The two marked labels can exchange slots while all clock values stay fixed. W₀ and W₁ multiply exp(−θᵢT) over the assignments. Here H is the interval length times the largest free rate.',
      statement: 'Given the ordered clock values, interval memberships and any assignments revealed by the rule in the lemma, the remaining assignments are independent across intervals. Within an interval the weight of each matching is the product of exp(−θᵢT) over its label–time assignments. If each free rate times the interval length is at most H, a swap changes the weight by a factor between e⁻ᴴ and eᴴ. Two possible slots for one label, or two possible owners of one slot, have conditional probabilities within a factor eᴴ.',
      initial: {b: 3.5, d: 0.35, swap: 0},
      sliders: [['b', 'Upper time b', 3, 5, 0.01], ['d', 'Rate spacing d', 0.1, 0.6, 0.0025]],
      choices: [['swap', 'Assignment shown', ['Original slots', 'Swap marked labels']]],
      calculate: model.assignment,
      draw: figures.assignment
    },
    {
      id: 's03-ranked-cycles',
      sitting: 2,
      items: ["lem-bins", "lem-external", "prop-central", "thm-pd"],
      item: 'thm-pd',
      label: 'Poisson–Dirichlet side',
      graphical: true,
      source: 'Theorem 2.2 · Poisson–Dirichlet side',
      question: 'How do the ranked lengths compare?',
      alt: 'Permutation matrix colored by cycle, two partitioned unit sticks and the six largest cycle fractions across rate spacings.',
      note: 'The matrix shows one race, with the same clock draws as d changes. The theorem concerns the distribution over draws. The broken stick is sampled separately. Each break takes a uniform fraction of what remains, then the pieces are sorted. The curves join sampled settings for the six largest ranks.',
      statement: 'For either arrangement, if 0 &lt; dₙ ≤ 1 and ndₙ² tends to zero, the ranked cycle lengths divided by n converge in distribution to Poisson–Dirichlet with parameter one in the space of decreasing sequences summing to one, with the ℓ¹ metric. For any deterministic sequence of labels, the length of the cycle through the chosen label divided by n converges in distribution to Uniform[0, 1].',
      initial: {n: 96, d: 0.03, order: 0},
      sliders: [['n', 'Number of labels n', 32, 256, 32], ['d', 'Rate spacing d', 0.01, 0.21, 0.001]],
      choices: [['order', 'Rate arrangement', ['Fast labels first', 'Fast labels last']]],
      calculate: model.rankedCycles,
      draw: figures.rankedCycles
    },
    {
      id: 's04-forward-survival',
      sitting: 3,
      items: ["lem-holes", "lem-encounters", "lem-irregular", "lem-forward"],
      item: 'lem-forward',
      label: 'Forward survival, fast first',
      graphical: true,
      source: 'Lemma 6.4 · Forward survival, fast first',
      question: 'When does the chosen path close?',
      alt: 'A matrix with an early square and diagonal band, beside directed arcs through the selected label.',
      note: 'The figure shows one race at moderate values of w. The lemma assumes w is above an unspecified constant. The shaded square keeps labels and ranks up to k. Show the full cycle to read its largest label Mₛ and its distance from s.',
      statement: 'For fast labels first and sufficiently large w = 1/d, let Mₛ be the largest label in the cycle through s. The probability that Mₛ − s is at least L is at most φ<sub>w</sub>(L), which depends only on w and L. Summed over positive integer L these bounds total at most Cw². The expected length of the cycle through s is at most Cw² uniformly in n and s.',
      initial: {k: 10, s: 8, d: 0.2, full: 0},
      sliders: [['k', 'Square size k', 10, 23, 1], ['s', 'Selected label s', 3, 10, 1], ['d', 'Rate spacing d', 0.08, 0.32, 0.001]],
      choices: [['full', 'Visible edges', ['Square only', 'Show full cycle']]],
      calculate: model.forwardSurvival,
      draw: figures.forwardSurvival
    }
  ];
  const scaleScenes = root.LuceScaleScenes || (typeof require !== 'undefined' ? require('./scale_scenes.js') : []);
  scenes.push(...scaleScenes);
  scenes.push(...(root.LuceCriticalScenes || require('./critical_scenes.js')));
  // Private registration extension; original four descriptors above are unchanged.
  scenes.push(...(root.LuceTailsScenes || require('./tails_scenes.js')));
  root.LuceScenes = scenes;
  if (typeof module !== 'undefined') module.exports = scenes;
})(globalThis);
