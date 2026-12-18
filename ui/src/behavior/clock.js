import { makeRand } from "../utils/random.js";

// The widget re-reads the local clock on this tick so dusk (and bedtime)
// arrive on their own, without needing a refetch or a page interaction.
export const TIME_TICK_MS = 60000;

export function localHour() {
  var d = new Date();
  return d.getHours() + d.getMinutes() / 60;
}

// ---------------------------------------------------------------------------
// Day/night cycle + seeded sleep schedule (v0.5.0) — pure presentation.
// timeOfDay is an hour float 0-24 from the browser's local clock, threaded
// explicitly through sceneFor/kandyCard. Anywhere it isn't supplied it
// defaults to a fixed mid-day value, so offline tooling (the evolution
// posters, old harnesses) keeps producing today's exact renders.
// ---------------------------------------------------------------------------

export const TIME_OF_DAY_DEFAULT = 13; // fixed mid-day: "day" phase, zero overlays

export function dayPhaseFor(timeOfDay) {
  var t =
    typeof timeOfDay === "number" && isFinite(timeOfDay) ? timeOfDay : TIME_OF_DAY_DEFAULT;
  t = ((t % 24) + 24) % 24;
  if (t >= 6 && t < 8) return "dawn";
  if (t >= 8 && t < 18) return "day";
  if (t >= 18 && t < 20) return "dusk";
  return "night";
}

// Every kandy has its own bedtime and wake time seeded from the lineage —
// a DNA quirk fixed for the install's lifetime: bedtime lands in
// 21:30-23:30, wake in 06:30-08:00 (rand stream 21 is reserved for the
// sleep schedule).
export function sleepScheduleFor(seed) {
  var r = makeRand(seed, 21);
  return { bedtime: 21.5 + r(0, 2), wake: 6.5 + r(0, 1.5) };
}

export function isAsleep(seed, timeOfDay) {
  if (typeof timeOfDay !== "number" || !isFinite(timeOfDay)) return false;
  var s = sleepScheduleFor(seed);
  var t = ((timeOfDay % 24) + 24) % 24;
  return t >= s.bedtime || t < s.wake;
}

// kandyStationaryFor — the egg-stage extension of "asleep hides the
// creature and suppresses the grotto walk": an unhatched egg (level <= 1)
// gets the exact same stationary treatment as a sleeping kandy, since
// neither one has anywhere to walk to yet. Takes the already-computed
// asleep flag (isAsleep's result) rather than re-deriving it, so this stays
// a one-line combination, independently callable and testable without a
// lineage seed or clock.
export function kandyStationaryFor(asleep, level) {
  return asleep || !(level > 1);
}

// ---------------------------------------------------------------------------
// Seasons (v0.7.0) — derived from the client month, northern-hemisphere
// mapping (a deliberate simplification, noted in PLAN.md): Dec-Feb winter,
// Mar-May spring, Jun-Aug summer, Sep-Nov autumn. Threaded explicitly like
// timeOfDay; unset/unknown = NO season, so offline tooling and old callers
// keep byte-identical renders.
// ---------------------------------------------------------------------------

export const SEASONS = { winter: true, spring: true, summer: true, autumn: true };

export function seasonForMonth(month) {
  var m = ((Math.floor(month) % 12) + 12) % 12;
  if (m === 11 || m <= 1) return "winter";
  if (m <= 4) return "spring";
  if (m <= 7) return "summer";
  return "autumn";
}

export function currentSeason() {
  return seasonForMonth(new Date().getMonth());
}
