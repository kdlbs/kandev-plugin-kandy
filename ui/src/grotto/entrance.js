import { dayPhaseFor } from "../behavior/clock.js";
import { grottoLinear, grottoPaths, grottoRef, grottoShapes, grottoStops } from "./scenery.js";
import { scenePhase } from "../scenes/biomes.js";
import { sceneBgStops, sceneFor } from "../scenes/habitat.js";
import { skyTintFor, skyWashFor } from "../scenes/weather.js";

// --- Grotto scenery: cave entrance (the hub backdrop) ----------------------

var GROTTO_ID = "kandev-kandy-grotto-";

var GROTTO_STALACTITES = [
  "M60 48 C88 69 104 100 103 172 L131 108 L151 62 Z",
  "M175 42 C208 73 217 123 211 224 L243 138 L268 59 Z",
  "M305 42 C337 78 343 111 338 176 L369 113 L394 55 Z",
  "M775 47 C800 78 810 116 807 199 L838 123 L855 58 Z",
  "M895 54 C922 80 940 127 936 231 L970 139 L996 61 Z",
  "M1050 35 C1091 80 1094 138 1087 194 L1124 110 L1150 44 Z",
];

var GROTTO_STALACTITE_SHAPES = grottoPaths(GROTTO_STALACTITES);

var GROTTO_PLANTS = [
  "M490 420 C480 360 500 315 512 280 C511 340 523 377 520 425 Z",
  "M522 425 C520 375 548 330 570 300 C551 359 557 393 555 430 Z",
  "M704 425 C700 367 720 324 740 288 C728 354 735 395 733 430 Z",
  "M739 430 C741 386 768 345 786 318 C769 373 770 405 771 433 Z",
];

var GROTTO_PLANT_SHAPES = grottoPaths(GROTTO_PLANTS);

var GROTTO_RIPPLES = [
  ["M438 534 C523 548 672 547 761 531", "#82bcb1", 4],
  ["M490 569 C557 579 650 579 719 568", "#5f9994", 3],
  ["M415 613 C520 628 694 628 795 611", "#315f64", 5],
  ["M118 548 C205 536 286 540 357 554", "#315b62", 3],
  ["M862 553 C942 536 1031 537 1112 549", "#315b62", 3],
  ["M52 652 C173 638 286 640 383 656", "#173640", 5],
  ["M817 655 C925 637 1065 639 1173 653", "#173640", 5],
];

var GROTTO_RIPPLE_SHAPES = GROTTO_RIPPLES.map(function (ripple) {
  return { d: ripple[0], stroke: ripple[1], strokeWidth: ripple[2] };
});

var GROTTO_PEBBLES = [
  { cx: 356, cy: 640, rx: 48, ry: 22 },
  { cx: 418, cy: 656, rx: 31, ry: 15 },
  { cx: 816, cy: 647, rx: 44, ry: 20 },
  { cx: 875, cy: 661, rx: 27, ry: 13 },
];

var GROTTO_MOTES = [
  { cx: 524, cy: 288, r: 3, opacity: 0.8 },
  { cx: 560, cy: 241, r: 2, opacity: 0.6 },
  { cx: 682, cy: 279, r: 2.5, opacity: 0.7 },
  { cx: 650, cy: 204, r: 2, opacity: 0.55 },
  { cx: 710, cy: 337, r: 3, opacity: 0.5 },
  { cx: 488, cy: 351, r: 2, opacity: 0.45 },
];

// The mouth is a window, not a coloured hole: the lineage's own surface scene
// is drawn inside the opening clip, so a volcano lineage looks out at its
// volcano and an alpine one at its peaks — the same habitat the card paints,
// at the same hour and season. The view box is the mouth's own bounds; the
// scene fits to its width and stands on its floor ("meet", bottom-anchored),
// which keeps every biome prop and the sun in frame instead of cropping them
// away as a cover-fit would.
var GROTTO_VIEW = { x: 450, y: 107, width: 316, height: 293 };

// The scene's own night wash only covers the scene's box (-10..130 in scene
// units), so the bare sky above it needs the same darkening laid over the
// opening or the hour stops at the horizon. Derived, never hardcoded, so it
// cannot drift from the card's wash.
var GROTTO_VIEW_SCALE = Math.min(GROTTO_VIEW.width / 240, GROTTO_VIEW.height / 120);
var GROTTO_VIEW_WASH_TOP = GROTTO_VIEW.y + GROTTO_VIEW.height - 130 * GROTTO_VIEW_SCALE;

// How far the outside light reaches into the rock. Midday floods the cave;
// after dark only a rumour of it gets past the mouth.
var GROTTO_GLOW_STRENGTH = { dawn: 0.8, day: 1, dusk: 0.76, night: 0.34 };

// What Kandy sees when it looks out. Reduces a full scene to what the mouth
// can show: the sky's gradient stops, the scene's props, and the hour that
// decides how much of that light lands on the cave walls.
export function grottoOutsideFor(biome, level, seed, timeOfDay, season) {
  var scene = sceneFor(biome, level, seed, timeOfDay, season);
  return {
    stops: sceneBgStops(scene),
    props: scene.props,
    dayPhase: dayPhaseFor(timeOfDay),
    phase: scenePhase(level),
  };
}

// outside omitted (offline tooling, old harnesses) keeps the original teal
// cave with its painted-on ridgelines, byte-identical.
export function grottoBackdrop(h, outside) {
  var sky = outside ? outside.stops : ["#b9e4cf", "#61a995", "#285e5c"];
  var glow = outside
    ? [sky[0], sky[1], sky[2], sky[2]]
    : ["#d8f4dc", "#78c5a5", "#2e6d68", "#16383a"];
  var glowStrength = outside ? GROTTO_GLOW_STRENGTH[outside.dayPhase] : 1;
  var viewTint = outside ? skyTintFor(outside.dayPhase, outside.phase) : null;
  var viewWash = outside ? skyWashFor(outside.dayPhase, outside.phase) : null;
  var tint = { sky: sky, glow: glow };
  return h(
    "svg",
    {
      className: "kandev-kandy-grotto-backdrop",
      viewBox: "0 0 1200 700",
      preserveAspectRatio: "xMidYMid slice",
      "aria-hidden": "true",
      focusable: "false",
    },
    h(
      "defs",
      null,
      grottoLinear(h, GROTTO_ID, "cave", ["0", "0", "0", "1"], [
        ["0%", "#10151d"],
        ["55%", "#17252b"],
        ["100%", "#0a1217"],
      ]),
      h(
        "radialGradient",
        { id: GROTTO_ID + "glow", cx: "50%", cy: "47%", r: "55%" },
        grottoStops(h, [
          ["0%", tint.glow[0], 0.95],
          ["28%", tint.glow[1], 0.75],
          ["65%", tint.glow[2], 0.25],
          ["100%", tint.glow[3], 0],
        ]),
      ),
      grottoLinear(h, GROTTO_ID, "sky", ["0", "0", "0", "1"], [
        ["0%", tint.sky[0]],
        ["55%", tint.sky[1]],
        ["100%", tint.sky[2]],
      ]),
      grottoLinear(h, GROTTO_ID, "far", ["0", "0", "1", "1"], [
        ["0%", "#304046"],
        ["55%", "#1d2b30"],
        ["100%", "#111a1e"],
      ]),
      grottoLinear(h, GROTTO_ID, "mid", ["0", "0", "1", "0"], [
        ["0%", "#11181d"],
        ["50%", "#263238"],
        ["100%", "#0c1216"],
      ]),
      grottoLinear(h, GROTTO_ID, "front", ["0", "0", "0.8", "1"], [
        ["0%", "#171b21"],
        ["45%", "#252c32"],
        ["100%", "#080b0f"],
      ]),
      grottoLinear(h, GROTTO_ID, "water", ["0", "0", "0", "1"], [
        ["0%", "#315f64"],
        ["20%", "#183b43"],
        ["100%", "#07161d"],
      ]),
      grottoLinear(h, GROTTO_ID, "reflection", ["0", "0", "0", "1"], [
        ["0%", "#a7e0c8", 0.5],
        ["100%", "#4b9790", 0],
      ]),
      h(
        "filter",
        { id: GROTTO_ID + "blurglow", x: "-50%", y: "-50%", width: "200%", height: "200%" },
        h("feGaussianBlur", { stdDeviation: 24 }),
      ),
      h(
        "filter",
        { id: GROTTO_ID + "softblur", x: "-20%", y: "-20%", width: "140%", height: "140%" },
        h("feGaussianBlur", { stdDeviation: 7 }),
      ),
      // Region and grouping here are load-bearing for APPEARANCE, not just
      // cost: a filter's region sets the raster grid its turbulence is sampled
      // on, so shrinking it (or merging filtered siblings under one filter)
      // re-rolls the rock grain. Measured: ~14% of pixels shift. Leave it.
      h(
        "filter",
        { id: GROTTO_ID + "rock", x: "-10%", y: "-10%", width: "120%", height: "120%" },
        h("feTurbulence", { type: "fractalNoise", baseFrequency: "0.018", numOctaves: 3, seed: 8, result: "noise" }),
        h("feColorMatrix", {
          in: "noise",
          type: "matrix",
          values: "0 0 0 0 0.45 0 0 0 0 0.48 0 0 0 0 0.50 0 0 0 0.22 0",
          result: "texture",
        }),
        h("feBlend", { in: "SourceGraphic", in2: "texture", mode: "soft-light" }),
      ),
      viewTint
        ? h(
            "linearGradient",
            { id: GROTTO_ID + "skytint", x1: "0", y1: "0", x2: "0", y2: "1" },
            grottoStops(
              h,
              viewTint.map(function (stop) {
                return [stop[0], "rgb(" + stop[1] + ")", stop[2]];
              }),
            ),
          )
        : null,
      h(
        "clipPath",
        { id: GROTTO_ID + "opening" },
        h("path", {
          d: "M474 405 C448 340 451 249 499 184 C535 135 579 105 624 111 C672 117 713 155 739 207 C770 270 765 347 735 410 C684 433 527 436 474 405 Z",
        }),
      ),
    ),
    h("rect", { width: 1200, height: 700, fill: grottoRef(GROTTO_ID, "cave") }),
    h("ellipse", {
      cx: 610,
      cy: 305,
      rx: 300,
      ry: 275,
      fill: grottoRef(GROTTO_ID, "glow"),
      filter: grottoRef(GROTTO_ID, "blurglow"),
      opacity: glowStrength === 1 ? undefined : glowStrength,
    }),
    // The world outside the mouth: the sky, then either the lineage's real
    // habitat or (legacy) the painted-on ridgelines, then the ferns growing at
    // the cave's lip, which stay in front of both.
    h(
      "g",
      { clipPath: grottoRef(GROTTO_ID, "opening") },
      // The biome's own sky, from the scene's hex stops...
      h("rect", { x: 430, y: 80, width: 370, height: 380, fill: grottoRef(GROTTO_ID, "sky") }),
      // ...then the hour over it, the rgba layer the stops could not carry.
      // Together these are the card's two background layers, in SVG.
      viewTint
        ? h("rect", { x: 430, y: 80, width: 370, height: 380, fill: grottoRef(GROTTO_ID, "skytint") })
        : null,
      outside
        ? h(
            "svg",
            {
              x: GROTTO_VIEW.x,
              y: GROTTO_VIEW.y,
              width: GROTTO_VIEW.width,
              height: GROTTO_VIEW.height,
              viewBox: "0 0 240 120",
              preserveAspectRatio: "xMidYMax meet",
            },
            outside.props,
          )
        : h("path", { d: "M410 370 L490 280 L540 325 L615 220 L690 310 L750 245 L825 365 Z", fill: "#396f68", opacity: 0.6 }),
      outside
        ? null
        : h("path", { d: "M400 405 L500 315 L575 360 L655 285 L735 350 L820 300 L845 420 Z", fill: "#234b4c", opacity: 0.8 }),
      // The hour, carried up over the sky the scene's own wash never reaches.
      viewWash
        ? h("rect", {
            x: 430,
            y: 80,
            width: 370,
            height: GROTTO_VIEW_WASH_TOP - 80,
            fill: viewWash.fill,
            opacity: viewWash.opacity,
          })
        : null,
      h("g", { fill: "#183f3d", opacity: 0.8 }, grottoShapes(h, "path", GROTTO_PLANT_SHAPES)),
    ),
    h("path", {
      d: "M0 0 H1200 V260 C1100 232 1035 236 956 275 C880 312 835 351 770 390 C740 300 759 221 715 150 C677 88 630 58 580 73 C526 90 476 140 450 208 C426 271 437 337 457 394 C370 354 303 302 230 278 C150 251 77 251 0 274 Z",
      fill: grottoRef(GROTTO_ID, "far"),
      filter: grottoRef(GROTTO_ID, "rock"),
    }),
    h("path", {
      d: "M0 0 H1200 V104 C1135 93 1100 127 1038 117 C977 107 947 67 882 79 C825 90 790 120 729 98 C672 77 645 35 578 57 C510 80 463 92 407 65 C341 32 304 70 245 78 C177 87 115 51 0 93 Z",
      fill: "#090d11",
    }),
    h("g", { fill: grottoRef(GROTTO_ID, "front"), filter: grottoRef(GROTTO_ID, "rock") }, grottoShapes(h, "path", GROTTO_STALACTITE_SHAPES)),
    h("path", {
      d: "M0 92 C80 119 144 166 188 229 C229 288 247 348 284 393 C317 433 363 456 425 475 L424 700 H0 Z",
      fill: grottoRef(GROTTO_ID, "mid"),
      filter: grottoRef(GROTTO_ID, "rock"),
    }),
    h("path", {
      d: "M1200 77 C1110 107 1049 156 1014 217 C979 278 962 341 920 390 C880 436 832 462 775 484 L775 700 H1200 Z",
      fill: grottoRef(GROTTO_ID, "mid"),
      filter: grottoRef(GROTTO_ID, "rock"),
    }),
    h("path", {
      d: "M0 402 C77 375 128 390 192 423 C244 449 296 455 356 474 C395 487 426 506 456 536 L454 700 H0 Z",
      fill: "#11171b",
    }),
    h("path", {
      d: "M1200 389 C1119 375 1067 405 1010 434 C957 460 908 469 848 487 C807 500 777 521 745 551 L748 700 H1200 Z",
      fill: "#101519",
    }),
    h("path", {
      d: "M0 505 C165 485 283 507 401 520 C526 534 660 518 789 518 C927 518 1066 492 1200 510 V700 H0 Z",
      fill: grottoRef(GROTTO_ID, "water"),
    }),
    h("path", {
      d: "M525 430 C560 420 653 420 693 432 C677 481 664 526 685 622 C646 642 568 642 525 620 C550 530 540 484 525 430 Z",
      fill: grottoRef(GROTTO_ID, "reflection"),
      filter: grottoRef(GROTTO_ID, "softblur"),
      opacity: glowStrength === 1 ? undefined : glowStrength,
    }),
    h(
      "g",
      { fill: "none", strokeLinecap: "round", opacity: 0.45 },
      grottoShapes(h, "path", GROTTO_RIPPLE_SHAPES),
    ),
    h("path", {
      d: "M0 590 C57 550 111 546 168 572 C222 597 263 603 333 588 C380 578 414 591 457 629 L488 700 H0 Z",
      fill: grottoRef(GROTTO_ID, "front"),
      filter: grottoRef(GROTTO_ID, "rock"),
    }),
    h("path", {
      d: "M1200 577 C1137 548 1080 553 1024 580 C968 607 924 606 868 590 C818 576 782 596 742 636 L714 700 H1200 Z",
      fill: grottoRef(GROTTO_ID, "front"),
      filter: grottoRef(GROTTO_ID, "rock"),
    }),
    h("g", { fill: "#242d31" }, grottoShapes(h, "ellipse", GROTTO_PEBBLES)),
    h(
      "g",
      { fill: "#c4eed7", opacity: glowStrength === 1 ? undefined : glowStrength },
      grottoShapes(h, "circle", GROTTO_MOTES),
    ),
    h("rect", { width: 1200, height: 700, fill: "none", stroke: "#020406", strokeWidth: 70, opacity: 0.42 }),
  );
}
