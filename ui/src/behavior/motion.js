import { BONK_SCENE } from "../activities/care.js";
import { speechHash01 } from "./speech.js";
import { STAGE_SCALE, growthForLevel } from "../creature/growth.js";

// Wander (v0.8.0) — they walk now. Pure helpers here; the widget owns the
// clock. Layer order (kandyCard): the outer positioning div keeps the
// layout transform (left:50% + translateX(-50%)), the WANDER div carries a
// state-driven inline translateX (never a CSS animation — the layering
// rule), the FACING div carries a state-driven scaleX flip, and the GAIT
// div carries only transform keyframe animations with no base transform.
// ---------------------------------------------------------------------------

export const WANDER_MAX_PX = 35; // hard cap on how far a stroll may take it
var WANDER_EDGE_MARGIN_PX = 2; // spare px between body edge and scene edge
export const WANDER_MIN_DIST_PX = 14; // strolls shorter than this aren't worth it
export const WANDER_SPEED_PX_S = 22; // the unhurried cruising speed
var WANDER_MIN_LEG_MS = 600;
export const WANDER_BUCKET_MS = 10000; // gate granularity: one stroll vote per 10s
export const WANDER_FRAME_MS = 40; // ~25fps position updates while a leg plays
export const COG_STEP_PX = 3; // the cogling's discrete step size

// Mood-modulated stroll odds per 10s bucket (v0.8.1: roughly doubled —
// "it should move more often... feeling more alive"). Expected stroll
// cadence: elated ~12s, happy ~13s, content ~18s, bored ~40s, sad ~2min,
// gloomy ~4min. Asleep and eggs never vote at all (widget).
var WANDER_GATE_P = {
  elated: 0.85,
  happy: 0.75,
  content: 0.55,
  bored: 0.25,
  sad: 0.08,
  gloomy: 0.04,
};

// v0.8.1: strolls chain into small journeys (1-3 legs with brief pauses),
// and idle gaps get micro-life (a curious look-flip) so the creature never
// feels frozen between walks.
export const WANDER_CHAIN_PAUSE_MS = 550;
var LOOK_GATE_P = 0.35;
export const LOOK_HOLD_MS = 1600;

// Crying bouts (v0.8.0): sad ~every 4min of open-card time, gloomy ~2x.
export const CRY_BUCKET_MS = 15000;
export const CRY_BOUT_MS = 12000;
var CRY_GATE_P = { sad: 0.0625, gloomy: 0.125 };

// The widget's motion clock: gates are re-evaluated every 5s (buckets are
// deduped, so each 10s/15s bucket still votes at most once).
export const MOTION_TICK_MS = 5000;

// Per-archetype widest half-extent in viewBox units (body only — wide
// ambient effects deliberately excluded: the scene edge CLIPS them).
// Indexed like BODY_BUILDERS.
var BODY_HALF_W = [26, 23, 34, 36, 36, 20, 31, 25, 23, 12];

// Per-archetype gait: the CSS class animated on the dedicated gait wrapper
// while a leg plays (null = none), whether the wander X interpolation is
// STEPPED (cogling robotics), and whether the mood-tempo idle bob keeps
// running during the walk (floaty archetypes hover-glide on their bob;
// grounded steppers hand vertical motion to the gait keyframes).
var GAITS = [
  { cls: "kandev-kandy-gait-waddle", stepped: false, keepBob: false }, // blob
  { cls: "kandev-kandy-gait-stride", stepped: false, keepBob: false }, // willow
  { cls: "kandev-kandy-gait-waddle", stepped: false, keepBob: false }, // chonk
  { cls: "kandev-kandy-gait-slither", stepped: false, keepBob: false }, // noodle
  { cls: "kandev-kandy-gait-shuffle", stepped: false, keepBob: false }, // sporeling
  { cls: "kandev-kandy-gait-drift", stepped: false, keepBob: true }, // wisp
  { cls: "kandev-kandy-gait-hopskip", stepped: false, keepBob: false }, // shardling
  { cls: null, stepped: true, keepBob: false }, // cogling: stepped X is the gait
  { cls: "kandev-kandy-gait-glide", stepped: false, keepBob: true }, // gazer
  { cls: "kandev-kandy-gait-glide", stepped: false, keepBob: true }, // flitter
];

export function gaitFor(archetype) {
  return GAITS[(((archetype || 0) % GAITS.length) + GAITS.length) % GAITS.length];
}

// wanderGate / cryGate — the deterministic votes, same seeded-hash core as
// the speech gate (salts 5/6 keep the streams independent).
export function wanderGate(seed, bucket, mood) {
  var p = WANDER_GATE_P[mood];
  if (p === undefined) p = WANDER_GATE_P.content;
  return speechHash01(seed, bucket, 5) < p;
}

export function cryGate(seed, bucket, mood) {
  var p = CRY_GATE_P[mood] || 0;
  return p > 0 && speechHash01(seed, bucket, 6) < p;
}

// wanderLimitFor — the stroll amplitude: ±35px, additionally clamped so
// the body's widest extent (at its current stage scale) never crosses the
// scene edge. Wide high-level effects are NOT part of the clamp — the
// scene's overflow hidden clips them cleanly at the boundary instead.
export function wanderLimitFor(data) {
  var half = 15;
  if (data && data.level > 1) {
    var arch =
      (((data.archetype || 0) % BODY_HALF_W.length) + BODY_HALF_W.length) % BODY_HALF_W.length;
    half = BODY_HALF_W[arch] * STAGE_SCALE[growthForLevel(data.level).stage];
  }
  var bodyPx = half * (BONK_SCENE.svgPx / 100);
  return Math.max(0, Math.min(WANDER_MAX_PX, BONK_SCENE.w / 2 - bodyPx - WANDER_EDGE_MARGIN_PX));
}

// wanderTargetFor — a deterministic destination inside ±limit, nudged to
// be at least WANDER_MIN_DIST_PX away from where it stands (a two-pixel
// shuffle reads as jitter, not a stroll).
export function wanderTargetFor(seed, bucket, fromX, limit) {
  var u = speechHash01(seed, bucket, 7);
  var target = -limit + u * 2 * limit;
  if (Math.abs(target - fromX) < WANDER_MIN_DIST_PX) {
    // Head toward the side with more room, seeded stride length.
    target = fromX + (fromX <= 0 ? 1 : -1) * WANDER_MIN_DIST_PX * (1 + u);
  }
  return Math.min(Math.max(target, -limit), limit);
}

function smoothstep(p) {
  if (p <= 0) return 0;
  if (p >= 1) return 1;
  return p * p * (3 - 2 * p);
}

// wanderLegFor — the full stroll plan for a passed gate: destination and
// duration at the ~22px/s cruising feel.
export function wanderLegFor(data, bucket, fromX) {
  var seed = ((data && data.lineage_seed) || 1) >>> 0;
  var to = wanderTargetFor(seed, bucket, fromX, wanderLimitFor(data));
  return {
    from: fromX,
    to: to,
    durMs: Math.max(WANDER_MIN_LEG_MS, (Math.abs(to - fromX) / WANDER_SPEED_PX_S) * 1000),
    stepped: gaitFor(data && data.archetype).stepped,
  };
}

// wanderXAt — position along a leg after elapsedMs. Smoothstep easing for
// everyone except the cogling, which advances on LINEAR time in discrete
// 3px increments (no easing — robotic).
export function wanderXAt(leg, elapsedMs) {
  var p = leg.durMs > 0 ? elapsedMs / leg.durMs : 1;
  if (p >= 1) return leg.to;
  if (p < 0) p = 0;
  var dist = leg.to - leg.from;
  if (leg.stepped) {
    var steps = Math.floor((Math.abs(dist) * p) / COG_STEP_PX);
    return leg.from + (dist >= 0 ? 1 : -1) * steps * COG_STEP_PX;
  }
  return leg.from + dist * smoothstep(p);
}

// motionDecide — the pure per-tick decision core for walking AND crying;
// the widget owns timers/state and just applies the returned action.
//   state: { x, leg, cryUntil, cryPending, lastWanderBucket, lastCryBucket }
//   inp:   { now, data, asleep, reducedMotion, fxActive }
// Actions:
//   {type:"none"}        — nothing this tick
//   {type:"halt"}        — asleep/egg/reduced-motion: freeze any leg where
//                          it stands and cancel any bout (pending included)
//   {type:"start-cry"}   — begin a ~12s bout now (stationary only)
//   {type:"cry-pending"} — a bout came due mid-stroll; it waits for the
//                          stroll to finish (started by the leg's end)
//   {type:"start-leg", leg, facing} — begin a stroll
// Yield rules encoded here: interactions (fxActive) block NEW motion — the
// interaction handlers themselves freeze an in-flight leg the moment they
// fire (freezeMotionForInteraction), so this tick never sees that race.
export function motionDecide(state, inp) {
  var d = inp.data;
  var busy = state.leg || state.cryUntil > inp.now || state.cryPending;
  if (!d || !(d.level > 1) || inp.reducedMotion || inp.asleep) {
    return busy ? { type: "halt" } : { type: "none" };
  }
  if (inp.fxActive) return { type: "none" };
  var seed = (d.lineage_seed || 1) >>> 0;
  var mood = d.mood || "content";
  var crying = state.cryUntil > inp.now;
  if (!crying && !state.cryPending) {
    var cb = Math.floor(inp.now / CRY_BUCKET_MS);
    if (cb !== state.lastCryBucket && cryGate(seed, cb, mood)) {
      return state.leg ? { type: "cry-pending" } : { type: "start-cry" };
    }
  }
  if (state.cryPending && !state.leg) return { type: "start-cry" };
  if (!state.leg && !crying) {
    var wb = Math.floor(inp.now / WANDER_BUCKET_MS);
    if (wb !== state.lastWanderBucket && wanderGate(seed, wb, mood)) {
      var leg = wanderLegFor(d, wb, state.x);
      if (Math.abs(leg.to - leg.from) >= 1) {
        return {
          type: "start-leg",
          leg: leg,
          facing: leg.to >= leg.from ? 1 : -1,
          // 0-2 follow-up legs make the stroll a small journey.
          chain: Math.floor(speechHash01(seed, wb, 8) * 3),
        };
      }
    }
    // No stroll this bucket: maybe a bit of idle micro-life instead — a
    // curious look-flip keeps it feeling alive between walks.
    if (wb !== state.lastWanderBucket && speechHash01(seed, wb, 9) < LOOK_GATE_P) {
      return { type: "look" };
    }
  }
  return { type: "none" };
}
