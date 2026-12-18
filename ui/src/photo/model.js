import { TIME_OF_DAY_DEFAULT, dayPhaseFor, isAsleep } from "../behavior/clock.js";
import { EGG_PLACEHOLDER } from "../creature/egg.js";
import { ANCESTOR_SPOTS } from "../scenes/habitat.js";

// ---------------------------------------------------------------------------
// Photo Booth — a dedicated, static SVG artboard. Clipboard copy rasterizes
// this SVG only: no app DOM, task text, account data, upload, or external service.
// ---------------------------------------------------------------------------

export const PHOTO_VIEWBOX = { width: 800, height: 1000 };
export const PHOTO_EXPORT = { width: 1600, height: 2000, mimeType: "image/png" };
var PHOTO_HABITATS = ["Verdant", "Aquatic", "Alpine", "Ember"];
// The portrait frames the 240x120 scene viewBox into a 696x516 window with
// `slice`, so only the middle ~162 units survive the crop. Elders are placed
// inside that window instead of the card's full width — otherwise the
// outermost ones are sawn in half by the frame.
export const PHOTO_SCENE_BOUNDS = { min: 46, max: 194 };
var PHOTO_MOODS = { elated: true, happy: true, content: true, bored: true, sad: true, gloomy: true };
var PHOTO_TEMPERAMENTS = { beloved: true, content: true, neutral: true, wary: true, fearful: true };

function photoInt(value, fallback) {
  var n = Number(value);
  return isFinite(n) ? Math.floor(n) : fallback;
}

export function photoLabel(value) {
  var s = String(value || "");
  return s ? s.charAt(0).toUpperCase() + s.slice(1) : "";
}

// photoModelFor is an explicit allowlist. The webhook response may grow over
// time, but portrait output can only see the presentation fields below. In
// particular, raw temperament, XP bookkeeping, flavor timestamps, and host
// data have no path into the shareable image.
export function photoModelFor(data, timeOfDay) {
  data = data || EGG_PLACEHOLDER;
  var level = Math.max(photoInt(data.level, 1), 1);
  var archetype = photoInt(data.archetype, 0);
  var family = photoInt(data.family, 0);
  var biome = ((photoInt(data.biome, 0) % PHOTO_HABITATS.length) + PHOTO_HABITATS.length) % PHOTO_HABITATS.length;
  var lineageSeed = photoInt(data.lineage_seed, 1) >>> 0;
  if (!lineageSeed) lineageSeed = 1;
  var stageName = typeof data.stage_name === "string" ? data.stage_name.trim().slice(0, 80) : "";
  if (!stageName) stageName = "Kandy";
  var mood = PHOTO_MOODS[data.mood] ? data.mood : "content";
  var temperamentBand = PHOTO_TEMPERAMENTS[data.temperament_band]
    ? data.temperament_band
    : "neutral";
  var dayPhase = dayPhaseFor(timeOfDay);
  return {
    level: level,
    archetype: archetype,
    family: family,
    biome: biome,
    lineageSeed: lineageSeed,
    stageName: stageName,
    mood: mood,
    temperamentBand: temperamentBand,
    scarred: !!data.scarred,
    counterfeit: !!data.counterfeit,
    dayPhase: dayPhase,
    habitat: PHOTO_HABITATS[biome],
    sleepState: level > 1 && isAsleep(lineageSeed, timeOfDay) ? "asleep" : null,
    generation: Math.max(photoInt(data.generation, 1), 1),
    ancestors: photoAncestorsFor(data.ancestors),
  };
}

// photoAncestorsFor sanitizes the elders the same way as the living kandy:
// derived DNA and level only, bounded to what the scene can stand, so a
// shareable portrait can never carry more than the card already shows.
export function photoAncestorsFor(ancestors) {
  if (!ancestors || !ancestors.length) return [];
  var out = [];
  var start = Math.max(0, ancestors.length - ANCESTOR_SPOTS.length);
  for (var i = start; i < ancestors.length; i++) {
    var a = ancestors[i] || {};
    out.push({
      level: Math.max(photoInt(a.level, 100), 2),
      archetype: photoInt(a.archetype, 0),
      family: photoInt(a.family, 0),
      lineage_seed: (photoInt(a.lineage_seed, 1) >>> 0) || 1,
      scarred: !!a.scarred,
    });
  }
  return out;
}

export function photoExportPlan() {
  return { width: PHOTO_EXPORT.width, height: PHOTO_EXPORT.height, mimeType: PHOTO_EXPORT.mimeType };
}

// Fixed SVG colors make the exported file self-contained. Theme variables
// remain useful for the surrounding dialog, but never leak into the image or
// disappear when a standalone PNG is opened elsewhere.
export function photoPaletteFor(theme) {
  if (theme === "dark") {
    return {
      background: "#090e1a",
      surface: "#151d2e",
      text: "#f8fafc",
      muted: "#b7c0d1",
      accent: "#f4c96f",
      chip: "#242f47",
      divider: "#344058",
      outline: "rgba(255,255,255,0.10)",
    };
  }
  return {
    background: "#eee6da",
    surface: "#fffdf9",
    text: "#28202d",
    muted: "#675f6d",
    accent: "#9a641c",
    chip: "#f2ece4",
    divider: "#ddd2c5",
    outline: "rgba(0,0,0,0.10)",
  };
}

export function currentPhotoTheme() {
  if (
    typeof document !== "undefined" &&
    document.documentElement &&
    document.documentElement.classList &&
    document.documentElement.classList.contains("dark")
  ) {
    return "dark";
  }
  if (typeof window !== "undefined" && window.matchMedia) {
    return window.matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light";
  }
  return "light";
}

export function photoPhaseHour(dayPhase) {
  if (dayPhase === "dawn") return 7;
  if (dayPhase === "dusk") return 19;
  if (dayPhase === "night") return 1;
  return TIME_OF_DAY_DEFAULT;
}
