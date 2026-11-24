globalThis.CyclicSittingData = {
  "title": "The regular cyclic point, by sitting",
  "sittings": [
    {
      "number": 1,
      "title": "The headline and the objects it is about",
      "items": [
        "S01",
        "S02",
        "S03",
        "S34",
        "S35",
        "INT1",
        "INT2",
        "INT5",
        "H1",
        "H2"
      ]
    },
    {
      "number": 2,
      "title": "The regular cyclic point and its minors",
      "items": [
        "S36",
        "S37",
        "S38",
        "S39",
        "S40",
        "S41",
        "S42",
        "INT3",
        "INT9"
      ]
    },
    {
      "number": 3,
      "title": "From participation to comass, and the exterior identities",
      "items": [
        "S04",
        "S05",
        "S06",
        "S07",
        "S08",
        "S09",
        "INT4",
        "H7"
      ]
    },
    {
      "number": 4,
      "title": "The spectrum of the sign kernel",
      "items": [
        "S10",
        "S11",
        "S12",
        "S13",
        "S14",
        "S15",
        "S16",
        "S17",
        "INT7"
      ]
    },
    {
      "number": 5,
      "title": "The Wirtinger lemma",
      "items": [
        "S18",
        "S19",
        "S20",
        "S21",
        "S22",
        "S23",
        "INT6",
        "H3",
        "H5",
        "H6"
      ]
    },
    {
      "number": 6,
      "title": "Restriction and the wedge-line lemma",
      "items": [
        "S24",
        "S25",
        "S26",
        "S27",
        "S28",
        "S29",
        "S30",
        "S31",
        "INT8",
        "H4",
        "H8"
      ]
    },
    {
      "number": 7,
      "title": "The comass values, and the two routes to the headline",
      "items": [
        "S32",
        "S33",
        "H9"
      ]
    },
    {
      "number": 8,
      "title": "What is not formalized, and the process note",
      "items": [
        "UF-1",
        "UF-2",
        "UF-3",
        "UF-4",
        "UF-5",
        "UF-6",
        "UF-7",
        "UF-8",
        "UF-9",
        "UF-10",
        "UF-11",
        "UF-12",
        "UF-13",
        "UF-14",
        "UF-15",
        "UF-16",
        "UF-17"
      ]
    }
  ],
  "scenes": [
    {
      "id": "s01-S01",
      "sitting": 1,
      "item": "S01",
      "covers": [
        "S01",
        "S02",
        "S03",
        "INT1",
        "INT5"
      ],
      "label": "Participation and its bound",
      "question": "How close is Part to its bound?",
      "look": "Reset to meet the bound. Move t to stretch columns; move an angle to turn a selected column. Columns may meet (Gr≥0): minors using both vanish; Part drops below the bound. Filled minors move against regular outlines. Equality depends on the row space, so nonregular angles alone do not imply a smaller Part. At k = n, Part stays 1.",
      "statement": "For 1 ≤ k ≤ n, every plane represented by a matrix with all maximal minors positive has Part at most the cotangent bound. The regular cyclic point attains it, and equality holds exactly for its row space.",
      "leanName": "CyclicPoint.Layer6.flagship",
      "source": "The Regular Cyclic Point Maximizes Plucker Participation on the Positive Grassmannian · Theorem 1 and Corollary 12",
      "readingTitle": "S01 · flagship — The headline and the objects it is about",
      "lectureTitle": "The Regular Cyclic Point in Lean, Sitting 1: The headline and the objects it is about",
      "module": "core.js",
      "api": "CyclicSittingCore",
      "figureTitle": "Columns, the matrix, and all its maximal minors",
      "figureDesc": "Circle marks show the column angles θ, for every k. Pointing at a minor draws its chords and works out its value from them. The matrix X lists every entry: column j is the rows at angle θⱼ, times that column's scale. Every bar is a maximal minor of X. Point at a minor to light its columns, or at a matrix column to light the minors that use it.",
      "caption": "Outlines: regular cyclic point. Filled bars: current minors.",
      "whyTitle": "Why a circle of angles?",
      "why": "A column is a single number for k = 1 and a vector in ℝᵏ for larger k, which can be drawn flat only for k = 2, so every k is drawn the same way, by its column angles θ. Every minor is a product of sines of half the angle differences, times the column scales, so the angles and the scales fix the minors; at the regular cyclic point the angles are evenly spaced around the circle. Angles spanning less than a full turn keep every minor positive. Pointing at a minor draws the chords among its k points. A chord between angles θₐ and θ_b has length 2 sin((θ_b − θₐ)/2), so each minor is the product of its chords, times its column scales, divided by 2 to the power ⌊k/2⌋. At k = 2 a minor is half its one chord, and at k = 3 it is twice the area of its triangle, which is shaded.",
      "sourceKey": "thm:main cor:uniqueness"
    },
    {
      "id": "s02-S40",
      "sitting": 2,
      "item": "S40",
      "covers": [
        "S40",
        "S41",
        "S42"
      ],
      "label": "Minors through a twisted shift",
      "question": "Why do the minors stay put when the columns shift?",
      "module": "s02-S40.js",
      "api": "CyclicScene02",
      "browserSlider": "shift",
      "figureTitle": "Columns shift while the minors keep their heights",
      "figureDesc": "Column arrows for rank two; column angles otherwise. The filled minors are compared with the original outlines.",
      "caption": "Outlines: before shifting. Filled bars: after shifting.",
      "look": "Step the twisted shift: columns move one place left, with a sign on the wrapped column. The arrows turn, but each filled minor stays on its outline. The shift changes the matrix while preserving its row space and every maximal minor.",
      "statement": "The regular cyclic matrix has the positive sine-product minors of Lemma 11. Its twisted shift is a change of row basis with determinant 1, so every maximal minor is unchanged.",
      "leanName": "CyclicPoint.Layer6.karp_minor",
      "source": "The Regular Cyclic Point Maximizes Plucker Participation on the Positive Grassmannian · Section 6, Lemma 11 and equation (3)",
      "sourceKey": "lem:fourier-minors eq:fourier-signed-wrap",
      "readingTitle": "S40 · karp_minor — The regular cyclic point and its minors",
      "lectureTitle": "The Regular Cyclic Point in Lean, Sitting 2: The regular cyclic point and its minors"
    },
    {
      "id": "s03-S05",
      "sitting": 3,
      "item": "S05",
      "covers": [
        "S04",
        "S05",
        "S06"
      ],
      "label": "From a moving plane to comass",
      "question": "How does comass bound the participation of a plane?",
      "module": "s03-S05.js",
      "api": "CyclicScene03",
      "browserSlider": "angle",
      "figureTitle": "A plane normal turns away from the equality direction",
      "figureDesc": "The two lines show the normal of the moving plane and the equality plane in their rotation plane. Below, signed participation is compared with the squared comass.",
      "caption": "Lines: normals in their rotation plane. Bars: signed participation and squared comass.",
      "look": "The moving line is the normal to a two-dimensional plane in ℝ³. Turn it away from the equality direction: Φ₂ on the unit plane decreases, and its square is signed participation. The squared comass stays at 3. This family meets that value only at angle zero.",
      "statement": "Proposition 2 writes participation as the square of Φₖ on a unit decomposable vector, and hence bounds it by the squared comass. Here k = 2 and n = 3; the comass is √3, as in the edition’s example.",
      "source": "The Regular Cyclic Point Maximizes Plucker Participation on the Positive Grassmannian · Proposition 2; example EX12",
      "sourceKey": "prop:comass-reduction EX12",
      "leanName": "CyclicPoint.Layer8b.part_le_sq_comass",
      "readingTitle": "S05 · part_le_sq_comass — From participation to comass, and the exterior identities",
      "lectureTitle": "The Regular Cyclic Point in Lean, Sitting 3: From participation to comass, and the exterior identities"
    },
    {
      "id": "s04-S12",
      "sitting": 4,
      "item": "S12",
      "covers": [
        "S10",
        "S11",
        "S12",
        "S14",
        "S15",
        "S16"
      ],
      "label": "The sign-kernel pair values",
      "question": "Which cotangents describe the sign kernel?",
      "module": "s04-S12.js",
      "api": "CyclicScene04",
      "browserSlider": "n",
      "figureTitle": "A sign kernel and its singular pair-values",
      "figureDesc": "The grid shows A or its n by n compression PAP. The bars evaluate its Fourier pairs, with outlines at the cotangent values.",
      "caption": "Grid: A or PAP, extended by zero on η. Bars: one value per singular pair; outlines: cotangents.",
      "look": "Change n, then switch from ℝⁿ to η⊥. The grid changes from A to PAP, where P projects away the all-ones vector η. Each pair-value occurs twice among the matrix’s singular values. Filled bars evaluate the Fourier pairs; cotangent outlines give the same heights, in decreasing order.",
      "statement": "Lemmas 4 and 5 give the positive singular pair-values λᵣ = cot((2r − 1)π/(2n)) on ℝⁿ and μᵣ = cot(rπ/n) on η⊥. Each list is strictly decreasing on its stated range. In the second view, the displayed n × n matrix also has η in its kernel.",
      "source": "The Regular Cyclic Point Maximizes Plucker Participation on the Positive Grassmannian · Lemmas 4 and 5",
      "sourceKey": "lem:spectrum-rn lem:spectrum-eta-perp",
      "leanName": "CyclicPoint.Layer6.evenPairs_order",
      "readingTitle": "S12 · evenPairs_order — The spectrum of the sign kernel",
      "lectureTitle": "The Regular Cyclic Point in Lean, Sitting 4: The spectrum of the sign kernel"
    },
    {
      "id": "s05-S22",
      "sitting": 5,
      "item": "S22",
      "covers": [
        "S21",
        "S22",
        "S23"
      ],
      "label": "The top-pair product",
      "question": "Why can a moving plane never pass the top-pair product?",
      "module": "s05-S22.js",
      "api": "CyclicScene05",
      "browserSlider": "angle",
      "figureTitle": "Ordered singular pairs and a turning unit plane",
      "figureDesc": "Four blocks show the ordered singular pairs. Two lines turn the last selected pair into the next pair, in two separate coordinate planes.",
      "caption": "Blocks: singular pairs, selected ones darker. Lines: the two simultaneous turns of the last selected pair.",
      "look": "The unit plane contains the first m − 1 pairs. Turn its last pair toward the next pair: the value of Θᵐ/m! never exceeds the top-m product. Angle zero selects the top pairs. Try a tie at the cutoff: equality can persist, which is why rigidity needs a strict gap.",
      "statement": "Lemma 6 gives ‖Θᵐ/m!‖* = σ₁⋯σₘ for ordered nonnegative singular pair-values, attained on the first m pairs. Its rigidity clause identifies that plane uniquely when the gap after the selected pairs is strict. The figure uses four pairs in ℝ⁸ and m = 1, 2 or 3.",
      "source": "The Regular Cyclic Point Maximizes Plucker Participation on the Positive Grassmannian · Lemma 6 and Remark 7",
      "sourceKey": "lem:wirtinger rem:rigidity-clause",
      "leanName": "CyclicPoint.Layer8.wirtinger_value",
      "readingTitle": "S22 · wirtinger_value — The Wirtinger lemma",
      "lectureTitle": "The Regular Cyclic Point in Lean, Sitting 5: The Wirtinger lemma"
    },
    {
      "id": "s06-S28",
      "sitting": 6,
      "item": "S28",
      "covers": [
        "S28",
        "S30"
      ],
      "label": "Wedging with a line",
      "question": "What does wedging with a line do to comass?",
      "module": "s06-S28.js",
      "api": "CyclicScene06",
      "browserSlider": "length",
      "figureTitle": "A line and a form on its orthogonal complement",
      "figureDesc": "From left to right, arrows show the unit vector u, the scaled vector η and the covector α supported on u perp, using the Euclidean metric.",
      "caption": "Left: unit u. Middle: η = ‖η‖u. Right: α on u⊥, with vectors and covectors identified by the metric.",
      "look": "Turn u: its complement turns too, and α stays on that complement. The first two bars keep the same height. Stretch η instead: its wedge scales by ‖η‖, not by its square. Setting a to zero also makes every wedge value zero; no equality classification is asserted there.",
      "statement": "Lemma 8 says that wedging a form on u⊥ with the covector of unit u preserves its comass. For a nonzero covector η, the wedge’s comass is ‖η‖ times the comass on η⊥. This figure uses a one-form on a line in ℝ².",
      "source": "The Regular Cyclic Point Maximizes Plucker Participation on the Positive Grassmannian · Lemma 8",
      "sourceKey": "lem:wedge-line",
      "leanName": "CyclicPoint.Layer8b.wedge_line_comass",
      "readingTitle": "S28 · wedge_line_comass — Restriction and the wedge-line lemma",
      "lectureTitle": "The Regular Cyclic Point in Lean, Sitting 6: Restriction and the wedge-line lemma"
    },
    {
      "id": "s07-S32",
      "sitting": 7,
      "item": "S32",
      "covers": [
        "S32",
        "S33"
      ],
      "label": "Comass products and the headline bound",
      "question": "How do the two comass products become the participation bounds?",
      "module": "s07-S32.js",
      "api": "CyclicScene07",
      "browserSlider": "n",
      "figureTitle": "Even and odd cotangent factors, their products and their squares",
      "figureDesc": "The top row gives even cotangent factors, the lower row odd factors. The products are comasses, with an additional square-root-of-n factor in odd degree. Their squares meet the participation bounds.",
      "caption": "Upper factors: even degree. Lower factors: odd degree. Squared-product bars meet the bound outlines.",
      "look": "Use the same m in both parities. Multiply the upper cotangents for the even comass; multiply the lower ones and √n for the odd comass. Squaring gives the two participation bounds. The regular cyclic matrices reach those same values.",
      "statement": "Proposition 9 gives the comass as ∏ cot((2r − 1)π/(2n)) in even degree and √n ∏ cot(rπ/n) in odd degree. Proposition 2 squares these values to bound participation, giving Theorem 1. Here both degrees are within n, with m ≥ 1.",
      "source": "The Regular Cyclic Point Maximizes Plucker Participation on the Positive Grassmannian · Proposition 9, Proposition 2 and Theorem 1",
      "sourceKey": "prop:comass-values prop:comass-reduction thm:main",
      "leanName": "CyclicPoint.Layer8b.comass_allOnes_even",
      "readingTitle": "S32 · comass_allOnes_even — The comass values, and the two routes to the headline",
      "lectureTitle": "The Regular Cyclic Point in Lean · Sitting 7"
    },
    {
      "id": "s08-UF-4",
      "sitting": 8,
      "item": "UF-4",
      "covers": [
        "UF-4"
      ],
      "label": "How evenly is the mass spread?",
      "question": "How many shares meaningfully contribute?",
      "module": "s08-UF-4.js",
      "api": "CyclicScene08",
      "browserSlider": "t",
      "figureTitle": "An abstract concentration model and the weights of a positive plane",
      "figureDesc": "Two panels compare normalized abstract weights with the normalized minors of a positive two by n cyclic matrix.",
      "caption": "Abstract concentration model: free positive weights. Plane: normalized positive minors; the cotangent bound applies to this panel.",
      "look": "Vary the first abstract weight; the others stay 1 before normalization. Equal shares reach N. Move t to scale the columns of a positive plane. Its shares come from actual minors and obey the cotangent bound. For n ≥ 4 that bound is below N; at regular n = 3 both are 3.",
      "statement": "For positive Plucker coordinates p, normalize w_I = p_I/Σ_J p_J. Then Part(p) = 1/Σ_I w_I²: the inverse Simpson concentration. Large values indicate that the Plucker mass is distributed as evenly as the Plucker relations allow. Free positive shares illustrate concentration; shares of a plane must also satisfy those relations.",
      "source": "The Regular Cyclic Point Maximizes Plucker Participation on the Positive Grassmannian · Introduction, definition of Part and inverse Simpson reading (UF-4; p. 2)",
      "sourceKey": "AA03 UF-4",
      "readingTitle": "UF-4 · Part(p) = ‖p‖₁²/‖p‖₂² = 1/Σ w_I² (inverse Simpson concentration) and the intuition paragraph",
      "leanName": null
    }
  ],
  "deformation": {
    "kind": "positive_exponential_columns",
    "column_index": "j = 0,...,n-1",
    "v": "2*j/(n-1)-1",
    "scale": "exp(t*v_j)",
    "n": {
      "min": 3,
      "max": 8,
      "step": 1
    },
    "k": {
      "min": 1,
      "max": "n",
      "step": 1
    },
    "t": {
      "min": -1,
      "max": 1,
      "step": 0.01
    },
    "opening": {
      "n": 4,
      "k": 2,
      "t": 0
    },
    "regular_minor": "2^(k*(k-1)/2-floor(k/2)) * product_{a<b} sin(pi*(I_b-I_a)/n)",
    "order": "lexicographic increasing k-subsets; labels displayed 1-based"
  },
  "angles": {
    "angle_unit": "turns",
    "min": 0,
    "max": 1,
    "step": "any",
    "minimum_gap": 0,
    "maximum_span": 1,
    "minimum_directions": "k",
    "direction_tolerance": 1e-09,
    "direction_classes": "chained by adjacent original-input gaps within the tolerance; each class snaps to its first angle. The first and last classes snap to 0 and 1 when their representative endpoints are each within the tolerance of 0 and 1, respectively.",
    "stop_short_of_rank_loss": 0.01,
    "n_min": 3,
    "n_max": 8,
    "t_min": -1,
    "t_max": 1,
    "t_step": 0.01,
    "selected_min": 0,
    "selected_max": "n-1"
  }
};
