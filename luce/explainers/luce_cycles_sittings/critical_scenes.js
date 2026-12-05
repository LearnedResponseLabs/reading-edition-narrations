(function(root) {
  'use strict';
  const M=root.LuceCriticalModel||require('./critical_model.js');
  const F=root.LuceCriticalFigures||require('./critical_figures.js');
  const scenes=[
    {id:'c-thm-window',sitting:6,item:'thm-window',items:['thm-window'],label:'Second-moment gap',source:'Theorem 2.8 · No Poisson–Dirichlet limit in the window',question:'What does the second moment measure?',alt:'Constructed mass partition and squared masses with the PD mean benchmark.',note:'Continuous weights describe a constructed partition. Its second moment is the chance that two independent mass-weighted marks choose the same block. It is not a finite Luce sample or an estimate of the asymptotic gap. The theorem gives an unspecified positive gap for each positive κ.',statement:'The paper bounds the limiting upper mean of the squared cycle fractions strictly below one half in the critical window, for either arrangement. It excludes PD(1) subsequential limits without identifying a limit law.',initial:{x:2},sliders:[['x','First positive weight',.2,6,.01]],choices:[],calculate:M.partition,draw:F.partition,graphical:true},
    {
      id:'c-thm-nodust',sitting:7,item:'thm-nodust',items:['thm-nodust'],label:'Short-cycle mass',
      source:'Theorem 2.10 · No dust in the critical window',question:'How does mass in short cycles vanish?',
      alt:'A staircase of the label mass in cycles at most the cutoff in a constructed 16-label permutation, and the theorem power bound divided by its unspecified constant on a logarithmic cutoff axis.',
      note:'The cutoff ε selects whole cycles in the constructed partition, with equality included. The other slider sets a target q for the theorem bound divided by its unspecified constant Cκ. The bound is uniform in 0 &lt; ε ≤ 1 once n ≥ n₀, and its tiny proof exponent makes the cutoff scale very large. The finite example is supplied by hand. The bound gives ℓ¹ tightness and mass one in every coordinatewise subsequential distributional limit. The limiting law and its uniqueness remain open here.',
      statement:'When 0 &lt; dₙ ≤ 1 and ndₙ² → κ² with κ &gt; 0, for either arrangement take the size limsup of the expected short-cycle mass at fixed ε, then send ε ↓ 0. The Lean derivation assumes Lemma 10.13, and its bound constant and starting size are chosen after the slope sequence and arrangement.',
      initial:{epsilon:.125,shape:0,boundFraction:.5},
      sliders:[['epsilon','Cycle fraction cutoff ε',.001,1,.001],['boundFraction','Bound target q',.05,.95,.01]],
      choices:[['shape','Constructed cycle lengths',['8, 4, 2, 1, 1','4, 4, 4, 4']]],
      calculate:M.dust,draw:F.dust,graphical:true
    }
  ];
  const descriptors = [
  {
    "id": "c-lem-deadlines",
    "item": "lem-deadlines",
    "items": [
      "lem-deadlines"
    ],
    "sitting": 5,
    "label": "Lemma 10.1 · Matching with deadlines",
    "source": "Lemma 10.1 · Matching with deadlines",
    "question": "Which choices have equally many completions?",
    "alt": "Which choices have equally many completions? Exact enumeration of five-label admissible bijections. The time ticks move continuously; deadlines change at first-time crossings. Parts are independent only after row allotments are fixed. The two query modes reveal different histories.",
    "graphical": true,
    "initial": {
      "shift": 0,
      "cut": 3,
      "parts": 0,
      "query": 0
    },
    "sliders": [
      [
        "shift",
        "Second-time shift",
        0,
        1,
        0.005
      ],
      [
        "cut",
        "Query position",
        1,
        5,
        1
      ]
    ],
    "choices": [
      [
        "parts",
        "Rank partition",
        [
          "One part",
          "Two allotted parts"
        ]
      ],
      [
        "query",
        "Query order",
        [
          "Decreasing ranks",
          "Increasing deadlines"
        ]
      ]
    ],
    "note": "Exact enumeration of five-label admissible bijections. The time ticks move continuously; deadlines change at first-time crossings. Parts are independent only after row allotments are fixed. The two query modes reveal different histories.",
    "statement": "Exact enumeration of five-label admissible bijections. The time ticks move continuously; deadlines change at first-time crossings. Parts are independent only after row allotments are fixed. The two query modes reveal different histories.",
    "model": "deadlines"
  },
  {
    "id": "c-lem-switch",
    "item": "lem-switch",
    "items": [
      "lem-switch"
    ],
    "sitting": 5,
    "label": "Lemma 10.2 · The exact switch",
    "source": "Lemma 10.2 · The exact switch",
    "question": "When does swapping two heads preserve the law?",
    "alt": "When does swapping two heads preserve the law? Exact enumeration of completions of three open paths on six vertices. The theorem applies only when both marked heads can take every free rank of their common part. Low deadline settings deliberately fail that hypothesis; the display reports the actual count without applying the one-half claim. An omitted edge remains fixed by conditioning.",
    "graphical": true,
    "initial": {
      "slack": 4,
      "example": 0,
      "omitted": 0
    },
    "sliders": [
      [
        "slack",
        "Head h₁ (vertex 2) second-time shift",
        0,
        5,
        0.01
      ],
      [
        "example",
        "Completion index modulo admissible count",
        0,
        5,
        1
      ]
    ],
    "choices": [
      [
        "omitted",
        "Displayed graph",
        [
          "All fixed edges",
          "Omit known edge 5 to 6"
        ]
      ]
    ],
    "note": "Exact enumeration of completions of three open paths on six vertices. The theorem applies only when both marked heads can take every free rank of their common part. Low deadline settings deliberately fail that hypothesis; the display reports the actual count without applying the one-half claim. An omitted edge remains fixed by conditioning.",
    "statement": "Exact enumeration of completions of three open paths on six vertices. The theorem applies only when both marked heads can take every free rank of their common part. Low deadline settings deliberately fail that hypothesis; the display reports the actual count without applying the one-half claim. An omitted edge remains fixed by conditioning.",
    "model": "switching"
  },
  {
    "id": "c-lem-multiswitch",
    "item": "lem-multiswitch",
    "items": [
      "lem-multiswitch"
    ],
    "sitting": 5,
    "label": "Lemma 10.3 · Several eligible paths",
    "source": "Lemma 10.3 · Several eligible paths",
    "question": "Which specified blocks form cycles?",
    "alt": "Which specified blocks form cycles? The marked paths are contracted to singleton nodes with every head eligible. All r factorial induced permutations are enumerated. The probability is for the specified blocks of marks, with one factorial per block, not for the union of all partitions with those sizes.",
    "graphical": true,
    "initial": {
      "r": 4,
      "blocks": 2,
      "slack": 0.5
    },
    "sliders": [
      [
        "r",
        "Number of marked paths",
        2,
        5,
        1
      ],
      [
        "slack",
        "Second-time slack above the last rank",
        0.1,
        2,
        0.005
      ]
    ],
    "choices": [
      [
        "blocks",
        "Specified set partition",
        [
          "All singletons",
          "First pair, rest singletons",
          "Two consecutive blocks"
        ]
      ]
    ],
    "note": "The marked paths are contracted to singleton nodes with every head eligible. All r factorial induced permutations are enumerated. The probability is for the specified blocks of marks, with one factorial per block, not for the union of all partitions with those sizes.",
    "statement": "The marked paths are contracted to singleton nodes with every head eligible. All r factorial induced permutations are enumerated. The probability is for the specified blocks of marks, with one factorial per block, not for the union of all partitions with those sizes.",
    "model": "multiswitch"
  },
  {
    "id": "c-lem-clocks",
    "item": "lem-clocks",
    "items": [
      "lem-clocks"
    ],
    "sitting": 6,
    "label": "Lemma 10.4 · Clock estimates",
    "source": "Lemma 10.4 · Clock estimates",
    "question": "How does activity count deadlines?",
    "alt": "How does activity count deadlines? Constructed first times and positive second waits illustrate the exact identity at t_j. The cursor moves over the actual sample. The four large-w estimates retain symbolic constants and source ranges; this finite example does not test their probabilities.",
    "graphical": true,
    "initial": {
      "delay": 1,
      "j": 4,
      "u": 1,
      "clause": 1
    },
    "sliders": [
      [
        "delay",
        "Positive second-wait multiplier",
        0.5,
        2,
        0.005
      ],
      [
        "j",
        "Observed rank j",
        1,
        6,
        1
      ],
      [
        "u",
        "Log-time cursor u",
        -1,
        3,
        0.01
      ]
    ],
    "choices": [
      [
        "clause",
        "Source clause",
        [
          "Centring",
          "Active counts",
          "Displacements",
          "Deadlines"
        ]
      ]
    ],
    "note": "Constructed first times and positive second waits illustrate the exact identity at t_j. The cursor moves over the actual sample. The four large-w estimates retain symbolic constants and source ranges; this finite example does not test their probabilities.",
    "statement": "Constructed first times and positive second waits illustrate the exact identity at t_j. The cursor moves over the actual sample. The four large-w estimates retain symbolic constants and source ranges; this finite example does not test their probabilities.",
    "model": "clocks"
  },
  {
    "id": "c-lem-supply",
    "item": "lem-supply",
    "items": [
      "lem-supply"
    ],
    "sitting": 6,
    "label": "Lemma 10.5 · Supply of singletons",
    "source": "Lemma 10.5 · Supply of singletons",
    "question": "Which free candidates are useful singletons?",
    "alt": "Which free candidates are useful singletons? A constructed twelve-label history uses the source primary and secondary reveal rules. Counts and the required singleton subset are computed at the query. No value of p₀ or large-w threshold is fitted. The simultaneous asymptotic supply assertion is distinct from this finite history.",
    "graphical": true,
    "initial": {
      "shift": 0,
      "cut": 8,
      "order": 0,
      "query": 0
    },
    "sliders": [
      [
        "shift",
        "Second-wait shift",
        0,
        2,
        0.005
      ],
      [
        "cut",
        "Primary cut j",
        7,
        9,
        1
      ]
    ],
    "choices": [
      [
        "order",
        "Arrangement",
        [
          "Fast first",
          "Fast last"
        ]
      ],
      [
        "query",
        "Query panel",
        [
          "Primary query",
          "First secondary query when fast last"
        ]
      ]
    ],
    "note": "A constructed twelve-label history uses the source primary and secondary reveal rules. Counts and the required singleton subset are computed at the query. No value of p₀ or large-w threshold is fitted. The simultaneous asymptotic supply assertion is distinct from this finite history.",
    "statement": "A constructed twelve-label history uses the source primary and secondary reveal rules. Counts and the required singleton subset are computed at the query. No value of p₀ or large-w threshold is fitted. The simultaneous asymptotic supply assertion is distinct from this finite history.",
    "model": "supply"
  },
  {
    "id": "c-lem-twopaths",
    "item": "lem-twopaths",
    "items": [
      "lem-twopaths"
    ],
    "sitting": 6,
    "label": "Lemma 10.6 · Two marked paths",
    "source": "Lemma 10.6 · Two marked paths",
    "question": "How does early closure lower the comparison?",
    "alt": "How does early closure lower the comparison? Schematic algebra for the main term (1−P(F))/2, with the uniform o(1) left symbolic. It is not a probability sampler. The source requires N=floor(w^1.9), separation greater than 3R, and the full cut interval in the supply range.",
    "graphical": true,
    "initial": {
      "f": 0.2,
      "stop": 0
    },
    "sliders": [
      [
        "f",
        "Illustrative probability of early closure",
        0,
        1,
        0.005
      ]
    ],
    "choices": [
      [
        "stop",
        "Mechanism",
        [
          "Already closed event F",
          "Eligible switch",
          "Other stopping outcomes"
        ]
      ]
    ],
    "note": "Schematic algebra for the main term (1−P(F))/2, with the uniform o(1) left symbolic. It is not a probability sampler. The source requires N=floor(w^1.9), separation greater than 3R, and the full cut interval in the supply range.",
    "statement": "Schematic algebra for the main term (1−P(F))/2, with the uniform o(1) left symbolic. It is not a probability sampler. The source requires N=floor(w^1.9), separation greater than 3R, and the full cut interval in the supply range.",
    "model": "twoPaths"
  },
  {
    "id": "c-prop-nocut",
    "item": "prop-nocut",
    "items": [
      "prop-nocut"
    ],
    "sitting": 7,
    "label": "Proposition 10.7 · No preserved bulk cut",
    "source": "Proposition 10.7 · No preserved bulk cut",
    "question": "Does this set stay invariant?",
    "alt": "Does this set stay invariant? The matrix is a constructed permutation with two cycles. Separately, all 720 permutations of six labels are weighted by exact Plackett–Luce finishing-order masses, inverted to rank maps. The probability of any source-range preserved cut is an exact finite law calculation, not an asymptotic test. No preserved cut does not imply one cycle.",
    "graphical": true,
    "initial": {
      "d": 0.5,
      "epsilon": 0.1,
      "q": 2,
      "order": 0
    },
    "sliders": [
      [
        "d",
        "Rate spacing d",
        0.1,
        1,
        0.0025
      ],
      [
        "epsilon",
        "Bulk margin ε",
        0.05,
        0.24,
        0.0005
      ],
      [
        "q",
        "Cut q",
        1,
        2,
        1
      ]
    ],
    "choices": [
      [
        "order",
        "Cut geometry",
        [
          "Initial interval [q]",
          "Folded set Oq"
        ]
      ]
    ],
    "note": "The matrix is a constructed permutation with two cycles. Separately, all 720 permutations of six labels are weighted by exact Plackett–Luce finishing-order masses, inverted to rank maps. The probability of any source-range preserved cut is an exact finite law calculation, not an asymptotic test. No preserved cut does not imply one cycle.",
    "statement": "The matrix is a constructed permutation with two cycles. Separately, all 720 permutations of six labels are weighted by exact Plackett–Luce finishing-order masses, inverted to rank maps. The probability of any source-range preserved cut is an exact finite law calculation, not an asymptotic test. No preserved cut does not imply one cycle.",
    "model": "noCut"
  },
  {
    "id": "c-lem-nodust-completion",
    "item": "lem-nodust-completion",
    "items": [
      "lem-nodust-completion"
    ],
    "sitting": 7,
    "label": "Lemma 10.8 · Weighted completion",
    "source": "Lemma 10.8 · Weighted completion",
    "question": "What survives an inclusive weight cutoff?",
    "alt": "What survives an inclusive weight cutoff? All six uniform permutations of three positive weights are enumerated. The inequality bounds the expectation, not each individual completion. All weights in a completed cycle are added before applying the inclusive cutoff.",
    "graphical": true,
    "initial": {
      "a": 1,
      "t": 2,
      "example": 0
    },
    "sliders": [
      [
        "a",
        "Positive first path weight",
        0.25,
        4,
        0.005
      ],
      [
        "t",
        "Total cycle-weight cutoff t",
        0,
        7,
        0.01
      ],
      [
        "example",
        "Constructed permutation index",
        0,
        5,
        1
      ]
    ],
    "choices": [],
    "note": "All six uniform permutations of three positive weights are enumerated. The inequality bounds the expectation, not each individual completion. All weights in a completed cycle are added before applying the inclusive cutoff.",
    "statement": "All six uniform permutations of three positive weights are enumerated. The inequality bounds the expectation, not each individual completion. All weights in a completed cycle are added before applying the inclusive cutoff.",
    "model": "weighted"
  },
  {
    "id": "c-lem-nodust-parts",
    "item": "lem-nodust-parts",
    "items": [
      "lem-nodust-parts"
    ],
    "sitting": 7,
    "label": "Lemma 10.9 · Completing matching parts",
    "source": "Lemma 10.9 · Completing matching parts",
    "question": "How do separate parts contribute to short cycles?",
    "alt": "How do separate parts contribute to short cycles? Two independent uniform matching parts have two compatible full completions. A pre-existing closed two-cycle is excluded from newly completed mass. The mixture has actual total variation mix/2, computed against the product-uniform law. The TV correction uses the fixed cardinality of B.",
    "graphical": true,
    "initial": {
      "t": 2,
      "mix": 0,
      "B": 0
    },
    "sliders": [
      [
        "t",
        "Cycle-length cutoff t",
        0,
        8,
        0.01
      ],
      [
        "mix",
        "Mixture toward the first completion",
        0,
        1,
        0.005
      ]
    ],
    "choices": [
      [
        "B",
        "Fixed vertex set B",
        [
          "All eight labels",
          "First four labels"
        ]
      ]
    ],
    "note": "Two independent uniform matching parts have two compatible full completions. A pre-existing closed two-cycle is excluded from newly completed mass. The mixture has actual total variation mix/2, computed against the product-uniform law. The TV correction uses the fixed cardinality of B.",
    "statement": "Two independent uniform matching parts have two compatible full completions. A pre-existing closed two-cycle is excluded from newly completed mass. The mixture has actual total variation mix/2, computed against the product-uniform law. The TV correction uses the fixed cardinality of B.",
    "model": "parts"
  },
  {
    "id": "c-lem-nodust-holdback",
    "item": "lem-nodust-holdback",
    "items": [
      "lem-nodust-holdback"
    ],
    "sitting": 7,
    "label": "Lemma 10.10 · Holding back with other parts",
    "source": "Lemma 10.10 · Holding back with other parts",
    "question": "What closes before held slots are exposed?",
    "alt": "What closes before held slots are exposed? Forty-eight product-uniform completions are enumerated. Only non-held slots of part A are queried; part B remains unexposed. K is a declared valid upper bound at least one for this uniform example. The source closure estimate K/k remains conditional on the stated matching law.",
    "graphical": true,
    "initial": {
      "k": 2,
      "K": 1,
      "stage": 1,
      "example": 0
    },
    "sliders": [
      [
        "k",
        "Held slots in part A",
        1,
        3,
        1
      ],
      [
        "K",
        "Declared switch bound K (uniform law)",
        1,
        3,
        0.005
      ]
    ],
    "choices": [
      [
        "stage",
        "Exposure phase",
        [
          "Before any query",
          "All non-held slots queried"
        ]
      ],
      [
        "example",
        "Constructed completion",
        [
          "Identity",
          "Four-cycle in part A"
        ]
      ]
    ],
    "note": "Forty-eight product-uniform completions are enumerated. Only non-held slots of part A are queried; part B remains unexposed. K is a declared valid upper bound at least one for this uniform example. The source closure estimate K/k remains conditional on the stated matching law.",
    "statement": "Forty-eight product-uniform completions are enumerated. Only non-held slots of part A are queried; part B remains unexposed. K is a declared valid upper bound at least one for this uniform example. The source closure estimate K/k remains conditional on the stated matching law.",
    "model": "holdback"
  },
  {
    "id": "c-lem-nodust-external",
    "item": "lem-nodust-external",
    "items": [
      "lem-nodust-external"
    ],
    "sitting": 7,
    "label": "Lemma 10.11 · External slots in a region",
    "source": "Lemma 10.11 · External slots in a region",
    "question": "Why is the witness bin still unexposed?",
    "alt": "Why is the witness bin still unexposed? Exact deterministic shell geometry with compressed shell blocks and a later-bin witness. The external-slot lower bound on Γ and failure estimate remain symbolic. H₀,w₀,c,C are unspecified, so exploratory settings do not assert theorem eligibility. Q is even and D/Q at least twenty throughout the controls.",
    "graphical": true,
    "initial": {
      "logw": 8,
      "H": 4,
      "q": 0,
      "order": 0,
      "h": 0
    },
    "sliders": [
      [
        "logw",
        "Natural logarithm of width w",
        8,
        12,
        0.01
      ],
      [
        "H",
        "Exploratory H (threshold H₀ unknown)",
        1,
        20,
        0.05
      ],
      [
        "h",
        "Illustrated shell h",
        0,
        2,
        1
      ]
    ],
    "choices": [
      [
        "q",
        "Even number of pieces Q",
        [
          "2",
          "4",
          "8",
          "16"
        ]
      ],
      [
        "order",
        "Region arrangement",
        [
          "One piece, fast first",
          "Reflected pair, fast last"
        ]
      ]
    ],
    "note": "Exact deterministic shell geometry with compressed shell blocks and a later-bin witness. The external-slot lower bound on Γ and failure estimate remain symbolic. H₀,w₀,c,C are unspecified, so exploratory settings do not assert theorem eligibility. Q is even and D/Q at least twenty throughout the controls.",
    "statement": "Exact deterministic shell geometry with compressed shell blocks and a later-bin witness. The external-slot lower bound on Γ and failure estimate remain symbolic. H₀,w₀,c,C are unspecified, so exploratory settings do not assert theorem eligibility. Q is even and D/Q at least twenty throughout the controls.",
    "model": "external"
  },
  {
    "id": "c-lem-nodust-residual",
    "item": "lem-nodust-residual",
    "items": [
      "lem-nodust-residual"
    ],
    "sitting": 7,
    "label": "Lemma 10.12 · Reduction to residual matchings",
    "source": "Lemma 10.12 · Reduction to residual matchings",
    "question": "Which edges remain after the core exposure?",
    "alt": "Which edges remain after the core exposure? Deterministic shell geometry and normalized factors from the proof. The magnified held interval has relative width w^(−3/4); its actual random count is not invented. The good-label early-closure budget and residual-TV budget are separate, with unknown constants retained. Thresholds H₀,w₀ are unspecified.",
    "graphical": true,
    "initial": {
      "logw": 8,
      "H": 4,
      "q": 0,
      "order": 0,
      "phase": 0
    },
    "sliders": [
      [
        "logw",
        "Natural logarithm of width w",
        8,
        12,
        0.01
      ],
      [
        "H",
        "Exploratory H (threshold H₀ unknown)",
        1,
        20,
        0.05
      ]
    ],
    "choices": [
      [
        "q",
        "Even number of pieces Q",
        [
          "2",
          "4",
          "8",
          "16"
        ]
      ],
      [
        "order",
        "Region arrangement",
        [
          "One piece, fast first",
          "Reflected pair, fast last"
        ]
      ],
      [
        "phase",
        "Exposure phase",
        [
          "Shells",
          "Non-held core slots",
          "Residual parts"
        ]
      ]
    ],
    "note": "Deterministic shell geometry and normalized factors from the proof. The magnified held interval has relative width w^(−3/4); its actual random count is not invented. The good-label early-closure budget and residual-TV budget are separate, with unknown constants retained. Thresholds H₀,w₀ are unspecified.",
    "statement": "Deterministic shell geometry and normalized factors from the proof. The magnified held interval has relative width w^(−3/4); its actual random count is not invented. The good-label early-closure budget and residual-TV budget are separate, with unknown constants retained. Thresholds H₀,w₀ are unspecified.",
    "model": "residual"
  },
  {
    "id": "c-lem-nodust-bound",
    "item": "lem-nodust-bound",
    "items": [
      "lem-nodust-bound"
    ],
    "sitting": 7,
    "label": "Lemma 10.13 · The dust bound",
    "source": "Lemma 10.13 · The dust bound",
    "question": "Which error terms depend on each choice?",
    "alt": "Which error terms depend on each choice? Six component factors are evaluated without the unknown overall C. Bars use log(1+factor). The seventh term retains its unknown decay constant c and is not numerically evaluated. n=round(w²), d=1/w; Q is even and D/Q at least twenty. H₀,w₀ remain unspecified; no fitted numeric probability bound is supplied.",
    "graphical": true,
    "initial": {
      "logw": 8,
      "H": 4,
      "q": 0,
      "order": 0,
      "epsilon": 0.01
    },
    "sliders": [
      [
        "logw",
        "Natural logarithm of width w",
        8,
        12,
        0.01
      ],
      [
        "H",
        "Exploratory H (threshold H₀ unknown)",
        1,
        20,
        0.05
      ],
      [
        "epsilon",
        "Short-cycle cutoff ε",
        0.0001,
        0.05,
        0.0001
      ]
    ],
    "choices": [
      [
        "q",
        "Even number of pieces Q",
        [
          "2",
          "4",
          "8",
          "16"
        ]
      ],
      [
        "order",
        "Region arrangement",
        [
          "One piece, fast first",
          "Reflected pair, fast last"
        ]
      ]
    ],
    "note": "Six component factors are evaluated without the unknown overall C. Bars use log(1+factor). The seventh term retains its unknown decay constant c and is not numerically evaluated. n=round(w²), d=1/w; Q is even and D/Q at least twenty. H₀,w₀ remain unspecified; no fitted numeric probability bound is supplied.",
    "statement": "Six component factors are evaluated without the unknown overall C. Bars use log(1+factor). The seventh term retains its unknown decay constant c and is not numerically evaluated. n=round(w²), d=1/w; Q is even and D/Q at least twenty. H₀,w₀ remain unspecified; no fitted numeric probability bound is supplied.",
    "model": "budget"
  }
];
  for (const d of descriptors) { const key=d.model; delete d.model; scenes.push({...d,calculate:M[key],draw:F[key]}); }
  root.LuceCriticalScenes=scenes;
  if(typeof module!=='undefined') module.exports=scenes;
})(globalThis);
