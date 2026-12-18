import { dayPhaseFor } from "../behavior/clock.js";
import { creatureParts } from "../creature/render.js";
import { BIOME_BGS, biomeProps, scenePhase } from "./biomes.js";
import { h0 } from "./jsx.js";
import { moonDisc, stars } from "./landscape.js";
import { seasonOverlayFor, skyOverlayFor } from "./weather.js";
import { makeRand } from "../utils/random.js";

// ---------------------------------------------------------------------------
// Ancestors (v0.13.0) — a kandy rests at level 100, then grows out of the
// band and retires: the server files it away and hatches a fresh egg with new
// DNA. The retired elders never leave. They stand at the back of every scene, drawn by the SAME
// creatureParts the living kandy uses (portrait mode: no ground plane, no
// effect layers, no contact shadow of their own), scaled down onto fixed
// far-ground spots and dimmed with distance.
//
// Placement rules that matter:
//   - the two NEAR spots sit clear of the wander corridor (±WANDER_MAX_PX
//     around the centre plus the widest body), so a strolling kandy never
//     ends up standing on top of the elder closest to the camera; the two
//     far spots sit deeper in the scene, where the living kandy passing in
//     front of them is the correct depth cue, not a collision;
//   - newest elder takes the nearest, largest, least faded spot — the
//     lineage recedes into the haze in order;
//   - they render inside the scene svg, BEFORE the day/night and season
//     washes, so dusk, night and snow fall over them like any other prop;
//   - they are kandev-kandy-static: an elder never bobs, blinks or walks.
// ---------------------------------------------------------------------------

export const ANCESTOR_SPOTS = [
  { x: 26, y: 103, scale: 0.42, opacity: 0.66 },
  { x: 214, y: 101, scale: 0.38, opacity: 0.56 },
  { x: 57, y: 97, scale: 0.3, opacity: 0.44 },
  { x: 186, y: 95.5, scale: 0.26, opacity: 0.36 },
];

// SCENE_W is the scene viewBox width the spots are expressed in.
var SCENE_W = 240;

// ancestorFigures renders the elders as scene props. `ancestors` is the
// webhook's list, oldest first; anything past ANCESTOR_SPOTS.length stays in
// the ledger but off the card (the scene has four believable back spots, and
// a crowd would read as noise).
//
// bounds ({min, max} in scene units, default the full width) is the visible
// horizontal window. The card shows the whole scene; the Photo Booth frames
// the same viewBox into a squarer box with `slice`, which crops the sides —
// without this the outermost elders would be sawn in half by the frame.
export function ancestorFigures(h, ancestors, bounds) {
  if (!ancestors || !ancestors.length) return [];
  var lo = bounds ? bounds.min : 0;
  var hi = bounds ? bounds.max : SCENE_W;
  var out = [];
  var shown = Math.min(ancestors.length, ANCESTOR_SPOTS.length);
  for (var i = 0; i < shown; i++) {
    var a = ancestors[ancestors.length - 1 - i] || {};
    var spot = ANCESTOR_SPOTS[i];
    var s = spot.scale;
    var x = lo + (spot.x / SCENE_W) * (hi - lo);
    // The elder's DNA only. Mood is fixed "content" — a memory has no mood,
    // and the living kandy's sadness must not spread across the treeline.
    var figure = creatureParts(
      h,
      {
        level: Math.max(Math.floor(Number(a.level) || 0), 2),
        archetype: Math.floor(Number(a.archetype) || 0),
        family: Math.floor(Number(a.family) || 0),
        lineage_seed: (Math.floor(Number(a.lineage_seed) || 1) >>> 0) || 1,
        scarred: !!a.scarred,
        mood: "content",
      },
      true,
    );
    out.push(
      h(
        "g",
        {
          key: "ancestor" + i,
          className: "kandev-kandy-static",
          opacity: spot.opacity,
          // Anchor the elder's FEET (50, 89 in creature space) on the spot.
          transform: "translate(" + (x - 50 * s) + " " + (spot.y - 89 * s) + ") scale(" + s + ")",
          "aria-hidden": "true",
        },
        figure,
      ),
    );
  }
  return out;
}

// sceneFor(biome, level, lineageSeed, timeOfDay, season, ancestors) — the
// lineage's habitat at this maturity, hour, and season. Layout re-rolls only
// at phase boundaries; the day/night layer composes on top and defaults to
// mid-day ("day": no overlay at all), the season layer composes above THAT
// and defaults to none, and the ancestors default to none — so 3-, 4- and
// 5-arg callers keep today's exact renders.
export function sceneFor(biome, level, seed, timeOfDay, season, ancestors, ancestorBounds) {
  var phase = scenePhase(level);
  var b = ((biome % BIOME_BGS.length) + BIOME_BGS.length) % BIOME_BGS.length;
  var dayPhase = dayPhaseFor(timeOfDay);
  var rand = makeRand((seed ^ (phase * 0x9e3779b9)) >>> 0, 11);
  // Phase 5 ("transcendent", 80+) is the celestial scene drifting further
  // out: same biome props with a golden star field layered on top.
  var props = biomeProps(b, Math.min(phase, 4), rand, level, dayPhase);
  if (phase === 5) {
    props = props.concat(stars(rand, Math.min(10 + (level - 79), 40), "#ffe9a3"));
  }
  // The elders join the scene's own props: behind the living kandy (which is
  // a separate layer above this svg) and beneath every wash added below.
  props = props.concat(ancestorFigures(h0, ancestors, ancestorBounds));
  var bg = BIOME_BGS[b][phase];
  var overlay = skyOverlayFor(dayPhase, phase);
  if (overlay) {
    bg = overlay.bg + ", " + bg;
    props = props.concat([overlay.wash]);
    if (dayPhase === "night" && phase < 4) {
      // Above the wash so they glow: extra stars (own rand stream, so the
      // base scene layout is untouched) and the moon where the sun was.
      var nrand = makeRand((seed ^ (phase * 0x9e3779b9)) >>> 0, 13);
      props = props.concat(stars(nrand, 14), moonDisc(203, 20, 8.5));
    }
  }
  // Season layer LAST: the tint sits above the day/night gradient and the
  // particles above the night wash so snow/petals/leaves stay visible
  // after dark (rand stream 17 — the base layout is untouched).
  var seasonOv = seasonOverlayFor(season, dayPhase, phase, makeRand((seed ^ (phase * 0x9e3779b9)) >>> 0, 17));
  if (seasonOv) {
    bg = seasonOv.bg + ", " + bg;
    props = props.concat(seasonOv.props);
  }
  return {
    bg: bg,
    props: props,
  };
}

export function sceneBgStops(scene) {
  var colors = String((scene && scene.bg) || "").match(/#[0-9a-f]{6}/gi) || [];
  if (colors.length >= 3) return colors.slice(-3);
  return ["#b9dcea", "#9bc78d", "#659e65"];
}
