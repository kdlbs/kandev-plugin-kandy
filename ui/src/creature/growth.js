import { makeRand, pick } from "../utils/random.js";

function hsl(h, s, l) {
  return "hsl(" + (((h % 360) + 360) % 360) + ", " + s + "%, " + l + "%)";
}

var FAMILY_HUES = [130, 280, 45, 210, 5, 175, 320, 90, 250, 25, 190, 340];

// ---------------------------------------------------------------------------
// Growth ladder — mirrors the backend's growthUnlocks/growthFlags exactly.
// Every level 2..40 adds or upgrades exactly one element.
// ---------------------------------------------------------------------------

function countUnlocked(levels, level) {
  var n = 0;
  for (var i = 0; i < levels.length; i++) if (level >= levels[i]) n++;
  return n;
}

export function growthForLevel(level) {
  return {
    stage:
      level <= 1 ? 0 : level < 12 ? 1 : level < 30 ? 2 : level < 55 ? 3 : level < 80 ? 4 : 5,
    markings: countUnlocked([4, 9, 17, 23, 27, 34, 43, 53, 62, 72, 83, 93], level),
    sparkles: countUnlocked([40, 47, 52, 59, 67, 75, 81, 88, 95, 98], level),
    tail: countUnlocked([6, 20, 35, 57], level),
    horns: countUnlocked([8, 26, 42, 66], level),
    wings: countUnlocked([45, 54, 63, 86], level),
    aura: countUnlocked([60, 69, 77], level),
    companions: countUnlocked([28, 49, 74], level),
    crown: countUnlocked([25, 82], level),
    orbitStars: countUnlocked([64, 79, 90], level),
    mouth: level >= 3,
    blush: level >= 5,
    tufts: level >= 7,
    held: level >= 15,
    flag: level >= 22,
    glow: level >= 32,
    gem: level >= 38,
    halo: level >= 50,
    rays: level >= 70,
    starDiadem: level >= 85,
    lightPillars: level >= 91,
    constellation: level >= 97,
    burst: level >= 100,
  };
}

export const STAGE_SCALE = [1, 0.55, 0.68, 0.8, 0.9, 1.0];

// temperFor — the care system's (v0.3.0) render conditioning. The band and
// scarred flags come from the server (never a raw score); sign selects the
// kind-vs-wary variant styling at metamorphosis stages. Render-time only:
// DNA, growth and unlock tables are untouched, and a redeemed kandy
// visibly softens because the sign is read at render time.
export function temperFor(data) {
  var band = data.temperament_band || "neutral";
  var neg = band === "wary" || band === "fearful";
  return {
    band: band,
    sign: band === "beloved" || band === "content" ? 1 : neg ? -1 : 0,
    strong: band === "fearful",
    beloved: band === "beloved",
    scarred: !!data.scarred,
    counterfeit: !!data.counterfeit,
  };
}

export const TEMPER_NEUTRAL = { band: "neutral", sign: 0, strong: false, beloved: false, scarred: false, counterfeit: false };

// lineageStyle — the per-install identity picks, fixed for a lifetime.
export function lineageStyle(seed) {
  var r = makeRand(seed, 5);
  return {
    hueJitter: r(-8, 8),
    eyeStyle: pick(r, ["round", "wide", "sleepy"]),
    alienEyes: Math.floor(r(3, 5.99)),
    mouthStyle: pick(r, ["smile", "open", "fang", "wavy"]),
    hornStyle: pick(r, ["nubs", "curved", "antlers", "uni", "antenna"]),
    tailStyle: pick(r, ["curl", "spike", "fluff"]),
    markingStyle: pick(r, ["spots", "stripes", "patches"]),
    heldKind: pick(r, ["tool", "balloon"]),
  };
}

// Colors ramp dull -> vivid with level; the hue (family) never changes.
// A wary/fearful temperament desaturates the accent tints slightly.
export function lineageColors(family, level, sty, temper) {
  var hue = FAMILY_HUES[((family % 12) + 12) % 12] + sty.hueJitter;
  var sat = Math.min(24 + level * 1.15, 74);
  var light = 70 - Math.min(level, 50) * 0.25;
  var accSat = Math.min(sat + 10, 84);
  if (temper && temper.sign < 0) accSat = Math.max(accSat - (temper.strong ? 30 : 15), 10);
  return {
    hue: hue,
    body: hsl(hue, sat, light * 0.86),
    dark: hsl(hue, Math.max(sat - 10, 12), 34),
    light: hsl(hue, sat, Math.min(light + 14, 86)),
    accent: hsl(hue + 150, accSat, 62),
  };
}
