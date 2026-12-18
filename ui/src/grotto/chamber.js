import { grottoLinear, grottoPaths, grottoRef, grottoShapes, grottoStops } from "./scenery.js";

// --- Grotto scenery: chamber (the per-agent-type backdrop) -----------------
//
// Chambers are a different room from the hub: a torch-lit grotto with a stone
// floor. The piles are the content, so the floor carries no marked spots — the
// stones the model piles draw are the only thing standing on it.

var CHAMBER_ID = "kandev-kandy-chamber-";

var CHAMBER_BLOCKS = [
  "M260 170 C430 135 770 135 940 170",
  "M230 255 C420 218 780 218 970 255",
  "M220 350 C430 319 770 319 980 350",
  "M215 440 C430 415 770 415 985 440",
  "M345 125 L331 476",
  "M475 75 L468 479",
  "M600 48 L600 479",
  "M725 75 L732 479",
  "M855 125 L869 476",
];

var CHAMBER_BLOCK_SHAPES = grottoPaths(CHAMBER_BLOCKS);

var CHAMBER_STALACTITES = [
  "M84 35 C102 68 110 112 104 176 L137 89 L159 40 Z",
  "M244 35 C264 71 269 120 262 196 L292 112 L313 43 Z",
  "M403 25 C427 62 430 100 425 150 L452 82 L468 29 Z",
  "M732 29 L748 82 L775 150 C770 100 773 62 797 25 Z",
  "M887 43 L908 112 L938 196 C931 120 936 71 956 35 Z",
  "M1041 40 L1063 89 L1096 176 C1090 112 1098 68 1116 35 Z",
];

var CHAMBER_STALACTITE_SHAPES = grottoPaths(CHAMBER_STALACTITES);

var CHAMBER_TORCHES = [
  "translate(232 255) scale(1.05)",
  "translate(460 190) scale(0.95)",
  "translate(740 190) scale(0.95)",
  "translate(968 255) scale(1.05)",
];

var CHAMBER_TORCH_SHAPES = CHAMBER_TORCHES.map(function (transform) {
  return { href: "#" + CHAMBER_ID + "torch", transform: transform };
});

var CHAMBER_POOLS = [
  { cx: 250, cy: 275, rx: 245, ry: 235 },
  { cx: 500, cy: 235, rx: 245, ry: 225 },
  { cx: 700, cy: 235, rx: 245, ry: 225 },
  { cx: 950, cy: 275, rx: 245, ry: 235 },
];

var CHAMBER_POOL_SHAPES = CHAMBER_POOLS.map(function (pool) {
  return Object.assign({ fill: grottoRef(CHAMBER_ID, "torchlight"), filter: grottoRef(CHAMBER_ID, "largeglow") }, pool);
});

var CHAMBER_PERSPECTIVE = [
  "M600 455 L184 700",
  "M600 455 L365 700",
  "M600 455 L525 700",
  "M600 455 L675 700",
  "M600 455 L835 700",
  "M600 455 L1016 700",
  "M192 505 C403 487 797 487 1008 505",
  "M116 565 C371 539 829 539 1084 565",
  "M42 642 C340 607 860 607 1158 642",
];

var CHAMBER_PERSPECTIVE_SHAPES = grottoPaths(CHAMBER_PERSPECTIVE);

var CHAMBER_CRACKS = [
  "M81 526 L132 548 L109 580 L153 604",
  "M1088 514 L1047 541 L1072 574 L1026 602",
  "M570 505 L552 524 L567 544",
  "M630 566 L649 583 L637 607",
  "M378 629 L353 647 L370 672",
  "M824 620 L847 641 L832 667",
];

var CHAMBER_CRACK_SHAPES = grottoPaths(CHAMBER_CRACKS);

var CHAMBER_STONES = [
  { cx: 106, cy: 606, rx: 31, ry: 13 },
  { cx: 153, cy: 625, rx: 18, ry: 8 },
  { cx: 1093, cy: 602, rx: 32, ry: 13 },
  { cx: 1048, cy: 625, rx: 19, ry: 8 },
  { cx: 570, cy: 677, rx: 13, ry: 6 },
  { cx: 631, cy: 646, rx: 11, ry: 5 },
];

var CHAMBER_GROUND_LIGHT = [
  { cx: 278, cy: 529, rx: 235, ry: 95 },
  { cx: 922, cy: 529, rx: 235, ry: 95 },
  { cx: 600, cy: 520, rx: 280, ry: 110 },
];

function chamberTorch(h) {
  return h(
    "g",
    { id: CHAMBER_ID + "torch" },
    h("path", { d: "M-16 11 L16 11 L10 23 L-10 23 Z", fill: "#28211c", stroke: "#080909", strokeWidth: 4 }),
    h("rect", { x: -7, y: 17, width: 14, height: 58, rx: 4, fill: "#5a3820", stroke: "#18110c", strokeWidth: 4 }),
    h("path", { d: "M-9 38 L9 31", stroke: "#8c5c31", strokeWidth: 4, opacity: 0.7 }),
    h("path", { d: "M-9 55 L9 48", stroke: "#8c5c31", strokeWidth: 4, opacity: 0.7 }),
    h("ellipse", {
      cx: 0,
      cy: -15,
      rx: 34,
      ry: 48,
      fill: grottoRef(CHAMBER_ID, "flame-outer"),
      filter: grottoRef(CHAMBER_ID, "flameglow"),
      opacity: 0.85,
    }),
    h("path", { d: "M0 7 C-25 -8 -19 -31 -6 -48 C-7 -29 5 -27 8 -47 C28 -25 25 -4 0 7 Z", fill: "#ed5c19" }),
    h("path", {
      d: "M0 3 C-12 -7 -8 -23 1 -34 C2 -23 10 -18 7 -7 C5 -1 2 1 0 3 Z",
      fill: grottoRef(CHAMBER_ID, "flame-core"),
    }),
  );
}

export function chamberBackdrop(h) {
  return h(
    "svg",
    {
      className: "kandev-kandy-grotto-backdrop",
      viewBox: "0 0 1200 700",
      preserveAspectRatio: "xMidYMax slice",
      "aria-hidden": "true",
      focusable: "false",
    },
    h(
      "defs",
      null,
      h(
        "radialGradient",
        { id: CHAMBER_ID + "dark", cx: "50%", cy: "38%", r: "80%" },
        grottoStops(h, [
          ["0%", "#302a24"],
          ["48%", "#191817"],
          ["100%", "#07090a"],
        ]),
      ),
      grottoLinear(h, CHAMBER_ID, "rear", ["0", "0", "0", "1"], [
        ["0%", "#171819"],
        ["55%", "#282622"],
        ["100%", "#111315"],
      ]),
      grottoLinear(h, CHAMBER_ID, "wall-left", ["0", "0", "1", "0"], [
        ["0%", "#080a0b"],
        ["100%", "#302b25"],
      ]),
      grottoLinear(h, CHAMBER_ID, "wall-right", ["1", "0", "0", "0"], [
        ["0%", "#080a0b"],
        ["100%", "#302b25"],
      ]),
      grottoLinear(h, CHAMBER_ID, "floor", ["0", "0", "0", "1"], [
        ["0%", "#302d29"],
        ["50%", "#1d1d1c"],
        ["100%", "#090c0d"],
      ]),
      h(
        "radialGradient",
        { id: CHAMBER_ID + "flame-outer", cx: "50%", cy: "65%", r: "55%" },
        grottoStops(h, [
          ["0%", "#fff2a6"],
          ["38%", "#ffad35"],
          ["72%", "#e85518"],
          ["100%", "#7f170b", 0],
        ]),
      ),
      grottoLinear(h, CHAMBER_ID, "flame-core", ["0", "0", "0", "1"], [
        ["0%", "#fffbd1"],
        ["52%", "#ffd35b"],
        ["100%", "#ff731e"],
      ]),
      h(
        "radialGradient",
        { id: CHAMBER_ID + "torchlight", cx: "50%", cy: "45%", r: "55%" },
        grottoStops(h, [
          ["0%", "#ffca68", 0.62],
          ["35%", "#e98535", 0.28],
          ["72%", "#c34d1e", 0.08],
          ["100%", "#c34d1e", 0],
        ]),
      ),
      // Default region, for the reason given on the grotto's own rock filter.
      h(
        "filter",
        { id: CHAMBER_ID + "rock", x: "-10%", y: "-10%", width: "120%", height: "120%" },
        h("feTurbulence", { type: "fractalNoise", baseFrequency: "0.018", numOctaves: 4, seed: 21, result: "noise" }),
        h("feColorMatrix", {
          in: "noise",
          type: "matrix",
          values: "0 0 0 0 0.50 0 0 0 0 0.47 0 0 0 0 0.43 0 0 0 0.18 0",
          result: "texture",
        }),
        h("feBlend", { in: "SourceGraphic", in2: "texture", mode: "soft-light" }),
      ),
      h(
        "filter",
        { id: CHAMBER_ID + "largeglow", x: "-100%", y: "-100%", width: "300%", height: "300%" },
        h("feGaussianBlur", { stdDeviation: 28 }),
      ),
      h(
        "filter",
        { id: CHAMBER_ID + "flameglow", x: "-200%", y: "-200%", width: "500%", height: "500%" },
        h("feGaussianBlur", { stdDeviation: 7 }),
      ),
      chamberTorch(h),
    ),
    h("rect", { width: 1200, height: 700, fill: grottoRef(CHAMBER_ID, "dark") }),
    h("path", {
      d: "M205 490 L205 195 C210 95 364 33 600 27 C836 33 990 95 995 195 L995 490 Z",
      fill: grottoRef(CHAMBER_ID, "rear"),
      filter: grottoRef(CHAMBER_ID, "rock"),
    }),
    h("g", { fill: "none", stroke: "#49433b", strokeWidth: 3, opacity: 0.28 }, grottoShapes(h, "path", CHAMBER_BLOCK_SHAPES)),
    h("path", {
      d: "M0 0 H228 C209 83 187 144 190 211 C193 288 217 356 205 433 C196 493 163 544 130 590 L92 700 H0 Z",
      fill: grottoRef(CHAMBER_ID, "wall-left"),
      filter: grottoRef(CHAMBER_ID, "rock"),
    }),
    h("path", {
      d: "M1200 0 H972 C991 83 1013 144 1010 211 C1007 288 983 356 995 433 C1004 493 1037 544 1070 590 L1108 700 H1200 Z",
      fill: grottoRef(CHAMBER_ID, "wall-right"),
      filter: grottoRef(CHAMBER_ID, "rock"),
    }),
    h("path", {
      d: "M0 0 H1200 V73 C1086 49 996 92 902 74 C804 55 721 11 600 27 C479 11 396 55 298 74 C204 92 114 49 0 73 Z",
      fill: "#080a0b",
      filter: grottoRef(CHAMBER_ID, "rock"),
    }),
    h("g", { fill: "#101213" }, grottoShapes(h, "path", CHAMBER_STALACTITE_SHAPES)),
    h("g", null, grottoShapes(h, "ellipse", CHAMBER_POOL_SHAPES)),
    h("g", null, grottoShapes(h, "use", CHAMBER_TORCH_SHAPES)),
    h("path", {
      d: "M0 438 C169 421 326 435 455 452 C515 460 559 464 600 464 C641 464 685 460 745 452 C874 435 1031 421 1200 438 V700 H0 Z",
      fill: grottoRef(CHAMBER_ID, "floor"),
      filter: grottoRef(CHAMBER_ID, "rock"),
    }),
    h("g", { fill: "none", stroke: "#5a5146", strokeWidth: 2, opacity: 0.25 }, grottoShapes(h, "path", CHAMBER_PERSPECTIVE_SHAPES)),
    h("g", { fill: "none", stroke: "#080a0b", strokeWidth: 4, strokeLinecap: "round", opacity: 0.58 }, grottoShapes(h, "path", CHAMBER_CRACK_SHAPES)),
    h("g", { fill: "#34312d" }, grottoShapes(h, "ellipse", CHAMBER_STONES)),
    h("g", { fill: "#ffb65a", opacity: 0.08, filter: grottoRef(CHAMBER_ID, "largeglow") }, grottoShapes(h, "ellipse", CHAMBER_GROUND_LIGHT)),
    h("path", {
      d: "M0 660 C183 630 324 649 459 674 C515 685 558 689 600 689 C642 689 685 685 741 674 C876 649 1017 630 1200 660 V700 H0 Z",
      fill: "#040607",
      opacity: 0.42,
    }),
    h("rect", { width: 1200, height: 700, fill: "none", stroke: "#020303", strokeWidth: 64, opacity: 0.62 }),
  );
}
