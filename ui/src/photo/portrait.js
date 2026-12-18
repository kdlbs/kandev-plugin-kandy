import { BOND_HEARTS_BY_BAND, HEART_PATH, MOOD_COLORS, romanNumeral } from "../components/status.js";
import { creatureParts } from "../creature/render.js";
import { PHOTO_SCENE_BOUNDS, PHOTO_VIEWBOX, photoLabel, photoPaletteFor, photoPhaseHour } from "./model.js";
import { sceneBgStops, sceneFor } from "../scenes/habitat.js";

function photoNameSize(stageName) {
  var n = stageName.length;
  if (n <= 16) return 50;
  if (n <= 22) return 44;
  if (n <= 30) return 38;
  return 34;
}

function photoHeart(h, key, x, filled, cracked, palette) {
  return h(
    "g",
    { key: key, transform: "translate(" + x + " 856) scale(3.2)" },
    h("path", {
      d: HEART_PATH,
      fill: filled ? "#f43f5e" : "none",
      stroke: filled ? "#e11d48" : palette.muted,
      strokeWidth: 0.9,
      opacity: filled ? 1 : 0.42,
    }),
    cracked
      ? h("path", {
          d: "M5 1.6 L4.2 3.4 L5.4 5 L4.4 6.8 L5.2 8.4",
          fill: "none",
          stroke: "#7f1d1d",
          strokeWidth: 0.8,
          strokeLinecap: "round",
        })
      : null,
  );
}

export function photoPortraitSvg(h, model, theme, svgRef) {
  var palette = photoPaletteFor(theme);
  var renderData = {
    level: model.level,
    archetype: model.archetype,
    family: model.family,
    biome: model.biome,
    lineage_seed: model.lineageSeed,
    stage_name: model.stageName,
    mood: model.mood,
    temperament_band: model.temperamentBand,
    scarred: model.scarred,
    counterfeit: model.counterfeit,
  };
  if (model.sleepState) renderData.sleep_state = model.sleepState;
  var scene = sceneFor(
    model.biome,
    model.level,
    model.lineageSeed,
    photoPhaseHour(model.dayPhase),
    undefined,
    model.ancestors,
    PHOTO_SCENE_BOUNDS,
  );
  var stops = sceneBgStops(scene);
  var key = "kandy-photo-" + model.lineageSeed + "-" + model.level;
  var skyID = key + "-sky";
  var clipID = key + "-clip";
  var filled = BOND_HEARTS_BY_BAND[model.temperamentBand] || 3;
  var hearts = [];
  for (var i = 0; i < 5; i++) {
    hearts.push(photoHeart(h, "photo-heart-" + i, 82 + i * 46, i < filled, model.scarred && i === 4, palette));
  }
  var aria =
    "Photo Booth portrait of " +
    model.stageName +
    ", level " +
    model.level +
    ", mood " +
    model.mood +
    ", " +
    model.temperamentBand +
    " bond, " +
    model.habitat +
    " habitat at " +
    model.dayPhase;
  return h(
    "svg",
    {
      ref: svgRef,
      xmlns: "http://www.w3.org/2000/svg",
      width: PHOTO_VIEWBOX.width,
      height: PHOTO_VIEWBOX.height,
      viewBox: "0 0 800 1000",
      role: "img",
      "aria-label": aria,
      className: "kandev-kandy-static",
      style: {
        display: "block",
        width: "100%",
        height: "auto",
        background: palette.background,
        fontFamily: "Inter, ui-sans-serif, system-ui, -apple-system, sans-serif",
        WebkitFontSmoothing: "antialiased",
      },
    },
    h("title", { id: key + "-title" }, model.stageName + " — Kandy Photo Booth"),
    h(
      "desc",
      { id: key + "-desc" },
      "A local portrait showing current Kandy appearance, habitat, level, mood, and bond.",
    ),
    h(
      "defs",
      null,
      h(
        "linearGradient",
        { id: skyID, x1: "0", y1: "0", x2: "0", y2: "1" },
        h("stop", { offset: "0%", stopColor: stops[0] }),
        h("stop", { offset: "56%", stopColor: stops[1] }),
        h("stop", { offset: "100%", stopColor: stops[2] }),
      ),
      h("clipPath", { id: clipID }, h("rect", { x: 52, y: 52, width: 696, height: 516, rx: 28 })),
    ),
    h("rect", { width: 800, height: 1000, fill: palette.background }),
    h("rect", {
      x: 28,
      y: 28,
      width: 744,
      height: 944,
      rx: 52,
      fill: palette.surface,
      stroke: palette.outline,
      strokeWidth: 2,
    }),
    h(
      "g",
      { clipPath: "url(#" + clipID + ")" },
      h("rect", { x: 52, y: 52, width: 696, height: 516, fill: "url(#" + skyID + ")" }),
      h(
        "svg",
        {
          x: 52,
          y: 52,
          width: 696,
          height: 516,
          viewBox: "0 0 240 120",
          preserveAspectRatio: "xMidYMid slice",
          "aria-hidden": "true",
        },
        scene.props,
        h("g", { transform: model.sleepState ? "translate(0 1) scale(.96)" : "translate(70 14)" },
          creatureParts(h, renderData, false)),
      ),
    ),
    h("rect", {
      x: 52,
      y: 52,
      width: 696,
      height: 516,
      rx: 28,
      fill: "none",
      stroke: palette.outline,
      strokeWidth: 2,
    }),
    h(
      "text",
      { x: 80, y: 620, fill: palette.accent, fontSize: 15, fontWeight: 750, letterSpacing: 3.2 },
      "KANDY PHOTO BOOTH",
    ),
    // The lineage marker sits opposite the header, clear of the name and the
    // level chip below it. Omitted for a first-of-its-line kandy.
    model.generation > 1
      ? h(
          "text",
          {
            x: 720,
            y: 620,
            fill: palette.muted,
            fontSize: 15,
            fontWeight: 750,
            letterSpacing: 3.2,
            textAnchor: "end",
          },
          "GEN " + romanNumeral(model.generation),
        )
      : null,
    h(
      "text",
      {
        x: 80,
        y: 686,
        fill: palette.text,
        fontSize: photoNameSize(model.stageName),
        fontWeight: 760,
        letterSpacing: -1.2,
      },
      model.stageName,
    ),
    h("rect", { x: 620, y: 640, width: 98, height: 54, rx: 27, fill: palette.chip }),
    h(
      "text",
      {
        x: 669,
        y: 675,
        fill: palette.text,
        fontSize: 22,
        fontWeight: 700,
        textAnchor: "middle",
        style: { fontVariantNumeric: "tabular-nums" },
      },
      "Lv " + model.level,
    ),
    h("rect", { x: 80, y: 724, width: 176, height: 48, rx: 24, fill: palette.chip }),
    h("circle", { cx: 105, cy: 748, r: 7, fill: MOOD_COLORS[model.mood] || MOOD_COLORS.content }),
    h(
      "text",
      { x: 124, y: 756, fill: palette.text, fontSize: 20, fontWeight: 650 },
      photoLabel(model.mood),
    ),
    h("rect", { x: 274, y: 724, width: 310, height: 48, rx: 24, fill: palette.chip }),
    h(
      "text",
      { x: 298, y: 756, fill: palette.muted, fontSize: 19, fontWeight: 600 },
      model.habitat + " · " + photoLabel(model.dayPhase),
    ),
    h("line", { x1: 80, y1: 804, x2: 720, y2: 804, stroke: palette.divider, strokeWidth: 2 }),
    h("text", { x: 80, y: 842, fill: palette.muted, fontSize: 18, fontWeight: 650 }, "Bond"),
    h(
      "text",
      { x: 720, y: 842, fill: palette.muted, fontSize: 18, fontWeight: 650, textAnchor: "end" },
      photoLabel(model.temperamentBand) + (model.scarred ? " · Scarred" : ""),
    ),
    hearts,
    h(
      "text",
      { x: 80, y: 934, fill: palette.muted, fontSize: 15, fontWeight: 550, letterSpacing: 0.4 },
      "Raised in Kandev.",
    ),
  );
}
