import { isAsleep, localHour } from "./clock.js";
import {
  CRY_BOUT_MS, CRY_BUCKET_MS, LOOK_HOLD_MS, MOTION_TICK_MS, WANDER_BUCKET_MS, WANDER_CHAIN_PAUSE_MS,
  WANDER_FRAME_MS, motionDecide, wanderLegFor, wanderXAt,
} from "./motion.js";
import { prefersReducedMotion } from "../utils/media.js";

export function useMotion(React, mountedRef, liveRef) {
  // motionState (v0.8.0): the live wander/cry presentation snapshot for
  // kandyCard — {x, facing, walking, cry}. The source of truth lives in
  // motionRef (interval callbacks mutate it); this state mirror only
  // triggers renders.
  const [motionState, setMotionState] = React.useState({ x: 0, facing: 1, walking: false, cry: 0 });
  // Motion bookkeeping (v0.8.0): the wander/cry source of truth (leg =
  // the in-flight stroll incl. startedAt; cryUntil/crySeq = the active
  // bout; cryPending = a bout waiting for a stroll to finish; last*Bucket
  // dedupe the deterministic gates), plus the ~25fps leg-position timer
  // and the bout-end timer.
  var motionRef = React.useRef({
    x: 0,
    facing: 1,
    leg: null,
    cryUntil: 0,
    crySeq: 0,
    cryPending: false,
    lastWanderBucket: -1,
    lastCryBucket: -1,
  });
  var wanderFrameTimerRef = React.useRef(null);
  var cryEndTimerRef = React.useRef(null);
  var chainTimerRef = React.useRef(null);
  var lookTimerRef = React.useRef(null);
  // Wander perf: during a leg only x changes, so it is pushed straight to
  // the DOM (translateX on the wander wrapper) instead of re-rendering the
  // whole mascot tree ~25x/s. React state still mirrors motion at leg
  // boundaries (start/end, facing, cry). wanderNodesRef holds the live
  // wander nodes; wanderRefCb (a stable callback ref) registers them on
  // mount and, via the returned cleanup, unregisters them on unmount.
  var wanderNodesRef = React.useRef(null);
  if (!wanderNodesRef.current) {
    var wanderRegistry = { nodes: new Set() };
    wanderRegistry.cb = function (node) {
      if (!node) return undefined;
      wanderRegistry.nodes.add(node);
      // A card mounting mid-leg must not flash the stale boundary x.
      var live = motionRef.current;
      node.style.transform = "translateX(" + ((live && live.x) || 0) + "px)";
      return function () {
        wanderRegistry.nodes.delete(node);
      };
    };
    wanderNodesRef.current = wanderRegistry;
  }
  var wanderRefCb = wanderNodesRef.current.cb;
  // --- Wander + cry engine (v0.8.0) --------------------------------
  // The pure decisions live in motionDecide; everything here is clock
  // plumbing. publishMotion mirrors the ref into render state.

  function publishMotion() {
    var m = motionRef.current;
    if (!mountedRef.current) return;
    setMotionState({
      x: m.x,
      facing: m.facing,
      walking: !!m.leg,
      cry: m.cryUntil > Date.now() ? m.crySeq : 0,
    });
  }

  // applyWanderX: the imperative half of publishMotion. Writes just the
  // leg position onto every live wander node, with no React render.
  function applyWanderX(x) {
    var reg = wanderNodesRef.current;
    if (!reg) return;
    reg.nodes.forEach(function (node) {
      if (node && node.style) node.style.transform = "translateX(" + x + "px)";
    });
  }

  function stopWanderFrames() {
    if (wanderFrameTimerRef.current) {
      clearInterval(wanderFrameTimerRef.current);
      wanderFrameTimerRef.current = null;
    }
  }

  function startCryBout() {
    var m = motionRef.current;
    m.cryPending = false;
    m.crySeq = Date.now();
    m.cryUntil = m.crySeq + CRY_BOUT_MS;
    if (cryEndTimerRef.current) clearTimeout(cryEndTimerRef.current);
    cryEndTimerRef.current = setTimeout(function () {
      motionRef.current.cryUntil = 0;
      publishMotion();
    }, CRY_BOUT_MS);
    publishMotion();
  }

  function beginWanderFrames() {
    stopWanderFrames();
    wanderFrameTimerRef.current = setInterval(function () {
      var m = motionRef.current;
      if (!m.leg) {
        stopWanderFrames();
        return;
      }
      var elapsed = Date.now() - m.leg.startedAt;
      m.x = wanderXAt(m.leg, elapsed);
      if (elapsed >= m.leg.durMs) {
        m.x = m.leg.to;
        m.leg = null;
        stopWanderFrames();
        // A bout that came due mid-stroll starts the moment it lands.
        if (m.cryPending) {
          m.chainLeft = 0;
          startCryBout();
          return; // startCryBout already published
        }
        // v0.8.1: chained journeys — after a brief pause, amble on.
        if (m.chainLeft > 0) scheduleChainLeg();
        // Leg boundary: mirror walking=false and the final x into React.
        publishMotion();
        return;
      }
      // Mid-leg: only x moves. Push it straight to the wander node(s)
      // instead of re-rendering the whole mascot tree.
      applyWanderX(m.x);
    }, WANDER_FRAME_MS);
  }

  // scheduleChainLeg — the pause between journey legs. Skips silently if
  // anything intervened (fx froze motion and cleared chainLeft, a cry
  // started, or a fresh leg somehow began).
  function scheduleChainLeg() {
    if (chainTimerRef.current) clearTimeout(chainTimerRef.current);
    chainTimerRef.current = setTimeout(function () {
      if (!mountedRef.current) return;
      var m = motionRef.current;
      var live = liveRef.current;
      var fxActive = !!(
        live.celebration || live.petFx || live.bonkFx || live.distrustFx ||
        live.sleepyFx || live.holdFx || live.greetFx
      );
      if (m.chainLeft <= 0 || m.leg || m.cryUntil > Date.now() || m.cryPending || fxActive) return;
      var d = live.data;
      if (!d || !(d.level > 1) || prefersReducedMotion()) return;
      var seed = ((d && d.lineage_seed) || 1) >>> 0;
      if (isAsleep(seed, localHour())) return;
      var leg = wanderLegFor(d, Math.floor(Date.now() / 1000), m.x);
      if (Math.abs(leg.to - leg.from) < 1) { m.chainLeft = 0; return; }
      m.chainLeft--;
      m.leg = Object.assign({ startedAt: Date.now() }, leg);
      m.facing = leg.to >= leg.from ? 1 : -1;
      publishMotion();
      beginWanderFrames();
    }, WANDER_CHAIN_PAUSE_MS);
  }

  // doLookFlip — idle micro-life: face the other way for a beat, then
  // (fx permitting) turn back. A leg starting meanwhile owns facing.
  function doLookFlip() {
    var m = motionRef.current;
    m.facing = -m.facing;
    publishMotion();
    if (lookTimerRef.current) clearTimeout(lookTimerRef.current);
    lookTimerRef.current = setTimeout(function () {
      if (!mountedRef.current) return;
      var mm = motionRef.current;
      if (mm.leg) return; // the walk already re-owned facing
      var live = liveRef.current;
      var fxActive = !!(
        live.celebration || live.petFx || live.bonkFx || live.distrustFx ||
        live.sleepyFx || live.holdFx || live.greetFx
      );
      if (fxActive) return; // don't yank anchors mid-reaction
      mm.facing = -mm.facing;
      publishMotion();
    }, LOOK_HOLD_MS);
  }

  // haltMotion — freeze any in-flight leg exactly where it stands and
  // cancel any bout (active or pending). Used both by the "halt" action
  // (sleep/reduced-motion arrived) and by interactions.
  function haltMotion() {
    var m = motionRef.current;
    m.chainLeft = 0;
    if (chainTimerRef.current) clearTimeout(chainTimerRef.current);
    if (lookTimerRef.current) clearTimeout(lookTimerRef.current);
    if (m.leg) {
      m.x = wanderXAt(m.leg, Date.now() - m.leg.startedAt);
      m.leg = null;
      stopWanderFrames();
    }
    m.cryPending = false;
    if (m.cryUntil > 0) {
      m.cryUntil = 0;
      if (cryEndTimerRef.current) clearTimeout(cryEndTimerRef.current);
    }
    publishMotion();
  }

  // freezeMotionForInteraction — the yield rule, with these semantics:
  // the moment any care reaction / celebration / arrival hop begins, the
  // current stroll leg FREEZES in place (the creature stops mid-stride
  // and stays there — it does NOT resume the leg afterwards; the next
  // gated stroll simply starts from the frozen spot) and any crying bout
  // ends immediately (being interacted with beats weeping). While the fx
  // plays, motionDecide's fxActive input keeps new strolls/bouts gated
  // off. Freezing BEFORE the fx state is set means every overlay anchors
  // on the final, frozen wander offset — treat, bucket, and stars land
  // where the creature actually is.
  function freezeMotionForInteraction() {
    haltMotion();
  }

  function motionTick() {
    var live = liveRef.current;
    var m = motionRef.current;
    var now = Date.now();
    var d = live.data;
    var seed = ((d && d.lineage_seed) || 1) >>> 0;
    var action = motionDecide(
      {
        x: m.x,
        leg: m.leg,
        cryUntil: m.cryUntil,
        cryPending: m.cryPending,
        lastWanderBucket: m.lastWanderBucket,
        lastCryBucket: m.lastCryBucket,
      },
      {
        now: now,
        data: d,
        asleep: !!(d && d.level > 1 && isAsleep(seed, localHour())),
        reducedMotion: prefersReducedMotion(),
        fxActive: !!(
          live.working ||
          live.celebration ||
          live.petFx ||
          live.bonkFx ||
          live.distrustFx ||
          live.sleepyFx ||
          live.holdFx ||
          live.greetFx
        ),
      },
    );
    // Stamp the evaluated buckets (each votes at most once).
    m.lastCryBucket = Math.floor(now / CRY_BUCKET_MS);
    m.lastWanderBucket = Math.floor(now / WANDER_BUCKET_MS);
    if (action.type === "halt") {
      haltMotion();
    } else if (action.type === "start-cry") {
      startCryBout();
    } else if (action.type === "cry-pending") {
      m.cryPending = true;
    } else if (action.type === "start-leg") {
      m.chainLeft = action.chain || 0;
      m.leg = Object.assign({ startedAt: now }, action.leg);
      m.facing = action.facing;
      publishMotion();
      beginWanderFrames();
    } else if (action.type === "look") {
      doLookFlip();
    }
  }

  // Keep the imperative wander position correct across renders triggered
  // by anything other than the leg timer (data refresh, clock tick). After
  // each commit this reasserts the live x while a leg is in flight, so the
  // node never flashes back to the last boundary value.
  (React.useLayoutEffect || React.useEffect)(function () {
    var m = motionRef.current;
    if (m && m.leg) applyWanderX(m.x);
  });

  React.useEffect(() => {
    const timer = setInterval(motionTick, MOTION_TICK_MS);
    return () => {
      clearInterval(timer);
      stopWanderFrames();
      if (cryEndTimerRef.current) clearTimeout(cryEndTimerRef.current);
      if (chainTimerRef.current) clearTimeout(chainTimerRef.current);
      if (lookTimerRef.current) clearTimeout(lookTimerRef.current);
    };
  }, []);

  return { motionState, wanderRefCb, freezeMotionForInteraction };
}
