import { h0 } from "./jsx.js";

// skyOverlayFor — the composable day/night layer: a CSS gradient prepended
// onto the biome background plus an SVG wash rect laid over the props, so
// every biome and phase gets tinted without any biome rewrite. Celestial
// phases (4-5) are already dark/starry, so they only get a subtle shift.
//
// Both halves are tabled because the card is not the only surface wearing
// them. The grotto's cave mouth paints the same hour in SVG, and it cannot
// recover it from the scene: sceneBgStops reads hex colours only, so the base
// biome gradient survives the trip and this rgba layer does not. Stops are
// [offset, "r,g,b", alpha]; the CSS string is generated from the same rows the
// SVG gradient is built from, so the two surfaces cannot drift apart. Every
// alpha is hand-authored — the dim (celestial, phase 4-5) tier is its own set
// of values, not a scaling of the lit one.
var SKY_TINTS = {
  dawn: {
    lit: [["0%", "255,196,110", 0.3], ["55%", "255,172,118", 0.1], ["100%", "255,152,92", 0.16]],
    dim: [["0%", "255,196,110", 0.08], ["55%", "255,172,118", 0.03], ["100%", "255,152,92", 0.05]],
  },
  dusk: {
    lit: [["0%", "255,122,70", 0.3], ["55%", "226,92,150", 0.2], ["100%", "122,62,142", 0.18]],
    dim: [["0%", "255,122,70", 0.08], ["55%", "226,92,150", 0.05], ["100%", "122,62,142", 0.05]],
  },
  night: {
    lit: [["0%", "11,16,52", 0.62], ["55%", "9,13,44", 0.5], ["100%", "4,8,28", 0.6]],
    dim: [["0%", "10,16,50", 0.22], ["100%", "6,10,34", 0.2]],
  },
};

var SKY_WASHES = {
  dawn: { fill: "#ffb75e", lit: 0.13, dim: 0.05 },
  dusk: { fill: "#ff8a6b", lit: 0.15, dim: 0.06 },
  night: { fill: "#0b1238", lit: 0.3, dim: 0.1 },
};

export function skyTintFor(dayPhase, phase) {
  var tint = SKY_TINTS[dayPhase];
  if (!tint) return null;
  return phase >= 4 ? tint.dim : tint.lit;
}

export function skyWashFor(dayPhase, phase) {
  var wash = SKY_WASHES[dayPhase];
  if (!wash) return null;
  return { fill: wash.fill, opacity: phase >= 4 ? wash.dim : wash.lit };
}

function skyTintCss(stops) {
  return (
    "linear-gradient(to bottom, " +
    stops
      .map(function (stop) {
        return "rgba(" + stop[1] + "," + stop[2] + ") " + stop[0];
      })
      .join(", ") +
    ")"
  );
}

export function skyOverlayFor(dayPhase, phase) {
  var tint = skyTintFor(dayPhase, phase);
  if (!tint) return null;
  var washPaint = skyWashFor(dayPhase, phase);
  return {
    bg: skyTintCss(tint),
    wash: h0("rect", {
      key: "skywash",
      x: -10,
      y: -10,
      width: 260,
      height: 140,
      fill: washPaint.fill,
      opacity: washPaint.opacity,
    }),
  };
}

// Season tints — the composable v0.7.0 layer, same trick as skyOverlayFor:
// a CSS gradient prepended onto the (possibly night-washed) background plus
// seeded SVG particles layered over everything, so every biome and phase
// gets a season without any biome rewrite. `dim` variants are for the
// celestial/transcendent scenes (phase 4-5): space has no weather, so they
// get only the subtlest tint and never any particles.
var SEASON_TINTS = {
  winter: {
    bg: "linear-gradient(to bottom, rgba(172,206,236,0.34) 0%, rgba(203,226,246,0.20) 100%)",
    dim: "linear-gradient(to bottom, rgba(172,206,236,0.05) 0%, rgba(172,206,236,0.03) 100%)",
  },
  spring: {
    bg: "linear-gradient(to bottom, rgba(192,236,192,0.11) 0%, rgba(255,214,230,0.10) 100%)",
    dim: "linear-gradient(to bottom, rgba(192,236,192,0.04) 0%, rgba(255,214,230,0.03) 100%)",
  },
  summer: {
    bg: "linear-gradient(to bottom, rgba(255,214,120,0.14) 0%, rgba(255,240,182,0.06) 100%)",
    dim: "linear-gradient(to bottom, rgba(255,214,120,0.04) 0%, rgba(255,214,120,0.02) 100%)",
  },
  autumn: {
    bg: "linear-gradient(to bottom, rgba(235,162,82,0.15) 0%, rgba(201,122,62,0.10) 100%)",
    dim: "linear-gradient(to bottom, rgba(235,162,82,0.04) 0%, rgba(235,162,82,0.03) 100%)",
  },
};

var PETAL_FILLS = ["#ffc2d1", "#ffd7e0", "#ffb3c6"];
var LEAF_FILLS = ["#e8923e", "#c9702c", "#d8a13e"];

// Per-particle drift tempo: seeded delay/duration so the flurry never
// moves in lockstep, on animation-safe elements (positioned by attributes,
// no layout transform). Reduced motion: animation:none leaves the particle
// static at its seeded spot.
function seasonDriftStyle(rand) {
  return {
    animationDelay: (-rand(0, 6)).toFixed(2) + "s",
    animationDuration: rand(4.5, 8).toFixed(2) + "s",
    transformBox: "fill-box",
    transformOrigin: "center",
  };
}

// seasonOverlayFor(season, dayPhase, phase, rand) — null unless season is
// one of the four known names (unset stays byte-identical). Winter: cool
// wash + drifting snowflakes + white ground drifts; spring: petals + a
// fresh tint; summer: warm bright wash (+ pulsing fireflies at night);
// autumn: falling leaves + amber tint.
export function seasonOverlayFor(season, dayPhase, phase, rand) {
  if (!SEASON_TINTS[season]) return null;
  if (phase >= 4) return { bg: SEASON_TINTS[season].dim, props: [] };
  var props = [];
  var i;
  if (season === "winter") {
    for (i = 0; i < 12; i++) {
      props.push(
        h0("circle", {
          key: "snow" + i,
          className: "kandev-kandy-snow",
          style: seasonDriftStyle(rand),
          cx: rand(4, 236),
          cy: rand(4, 96),
          r: rand(0.8, 1.7),
          fill: "#ffffff",
          opacity: rand(0.55, 0.95),
        }),
      );
    }
    for (i = 0; i < 3; i++) {
      props.push(
        h0("ellipse", {
          key: "snowdriftpile" + i,
          cx: rand(14, 226),
          cy: rand(112, 118),
          rx: rand(13, 30),
          ry: rand(2.4, 3.8),
          fill: "#ffffff",
          opacity: rand(0.4, 0.62),
        }),
      );
    }
  } else if (season === "spring") {
    // Petals (and leaves below) keep their static rotate on the INNER
    // shape: the drift animation lives on a wrapper g with no base
    // transform, per the layering rule.
    for (i = 0; i < 9; i++) {
      var pStyle = seasonDriftStyle(rand);
      var px = rand(4, 236);
      var py = rand(8, 104);
      props.push(
        h0(
          "g",
          { key: "petal" + i, className: "kandev-kandy-petal", style: pStyle },
          h0("ellipse", {
            key: "shape",
            cx: px,
            cy: py,
            rx: rand(1.4, 2.2),
            ry: rand(0.9, 1.3),
            fill: PETAL_FILLS[i % 3],
            opacity: rand(0.65, 0.95),
            transform: "rotate(" + rand(-40, 40).toFixed(1) + " " + px.toFixed(1) + " " + py.toFixed(1) + ")",
          }),
        ),
      );
    }
  } else if (season === "summer") {
    if (dayPhase === "night") {
      for (i = 0; i < 6; i++) {
        props.push(
          h0("circle", {
            key: "sfly" + i,
            className: "kandev-kandy-firefly",
            style: seasonDriftStyle(rand),
            cx: rand(8, 232),
            cy: rand(22, 102),
            r: rand(1.1, 2),
            fill: "#ffe9a3",
            opacity: 0.8,
          }),
        );
      }
    }
  } else {
    for (i = 0; i < 9; i++) {
      var lStyle = seasonDriftStyle(rand);
      var lx = rand(4, 236);
      var ly = rand(8, 106);
      props.push(
        h0(
          "g",
          { key: "leaf" + i, className: "kandev-kandy-leaf", style: lStyle },
          h0("ellipse", {
            key: "shape",
            cx: lx,
            cy: ly,
            rx: rand(1.8, 2.6),
            ry: rand(1, 1.5),
            fill: LEAF_FILLS[i % 3],
            opacity: rand(0.7, 0.95),
            transform: "rotate(" + rand(-60, 60).toFixed(1) + " " + lx.toFixed(1) + " " + ly.toFixed(1) + ")",
          }),
        ),
      );
    }
  }
  return { bg: SEASON_TINTS[season].bg, props: props };
}
