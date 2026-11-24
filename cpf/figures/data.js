globalThis.CyclicSittingData = {
  "title": "Figures for the narrated comparisons",
  "sittings": [
    {
      "number": 4,
      "title": "The spectrum of the sign kernel",
      "items": [
        "INT7",
        "S10",
        "S11",
        "S13",
        "S14",
        "S15",
        "S17",
        "S38",
        "S39"
      ]
    },
    {
      "number": 5,
      "title": "Normal forms, interlacing and the Wirtinger lemma",
      "items": [
        "H5",
        "H6",
        "INT6",
        "S18",
        "S19",
        "S20",
        "S21"
      ]
    },
    {
      "number": 6,
      "title": "Restriction and the wedge-line lemma",
      "items": [
        "H4",
        "H8",
        "INT8",
        "S24",
        "S25",
        "S26",
        "S27",
        "S29",
        "S30",
        "S31"
      ]
    },
    {
      "number": 7,
      "title": "The comass of the all-ones form",
      "items": [
        "H9",
        "S32",
        "S33"
      ]
    }
  ],
  "scenes": [
    {
      "id": "s04-gram",
      "sitting": 4,
      "module": "s04-gram.js",
      "api": "CyclicSceneGram",
      "covers": [
        "S13",
        "S17",
        "INT7"
      ]
    },
    {
      "id": "s04-frame",
      "sitting": 4,
      "module": "s04-frame.js",
      "api": "CyclicSceneFrame",
      "covers": [
        "S10",
        "S14"
      ]
    },
    {
      "id": "s04-block",
      "sitting": 4,
      "module": "s04-block.js",
      "api": "CyclicSceneBlock",
      "covers": [
        "S11",
        "S15",
        "S38",
        "S39"
      ]
    },
    {
      "id": "s05-normal",
      "sitting": 5,
      "module": "s05-normal.js",
      "api": "CyclicSceneNormal",
      "covers": [
        "S18",
        "H5",
        "INT6"
      ]
    },
    {
      "id": "s05-interlace",
      "sitting": 5,
      "module": "s05-interlace.js",
      "api": "CyclicSceneInterlace",
      "covers": [
        "S19",
        "S20",
        "H6"
      ]
    },
    {
      "id": "s05-pfaffian",
      "sitting": 5,
      "module": "s05-pfaffian.js",
      "api": "CyclicScenePfaffian",
      "covers": [
        "S21"
      ]
    },
    {
      "id": "s06-restrict",
      "sitting": 6,
      "module": "s06-restrict.js",
      "api": "CyclicSceneRestrict",
      "covers": [
        "S24",
        "S25",
        "S26",
        "H8"
      ]
    },
    {
      "id": "s06-laplace",
      "sitting": 6,
      "module": "s06-laplace.js",
      "api": "CyclicSceneLaplace",
      "covers": [
        "S27"
      ]
    },
    {
      "id": "s06-wedge",
      "sitting": 6,
      "module": "s06-wedge.js",
      "api": "CyclicSceneWedge",
      "covers": [
        "S29",
        "S30",
        "H4",
        "INT8"
      ]
    },
    {
      "id": "s06-perp",
      "sitting": 6,
      "module": "s06-perp.js",
      "api": "CyclicScenePerp",
      "covers": [
        "S31"
      ]
    },
    {
      "id": "s07-comass",
      "sitting": 7,
      "module": "s07-comass.js",
      "api": "CyclicSceneComass",
      "covers": [
        "S32",
        "S33",
        "H9"
      ]
    }
  ]
};
