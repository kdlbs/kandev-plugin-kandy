import {
  BONK_SCENE, bonkOverlay, burstSparkles, distrustOverlay, holdTipOverlay, petOverlay,
  sleepyPetOverlay,
} from "../activities/care.js";
import { WORK_LINES } from "../activities/desk.js";
import { beddingFor, beddingNight } from "../activities/sleep.js";
import { WORK_CUES } from "../activities/work.js";
import { isAsleep } from "../behavior/clock.js";
import { gaitFor } from "../behavior/motion.js";
import { greetArcsOverlay, speechBubble } from "../behavior/speech.js";
import { cryOverlay } from "../behavior/tears.js";
import { bigCelebration, generationSummary, kandyHelp, moodBadge } from "./status.js";
import { gazeAmpFor } from "../creature/face.js";
import { creatureSvg } from "../creature/render.js";
import { sceneFor } from "../scenes/habitat.js";
import { bondPanel } from "./bond.js";

// celebration: null, or {kind: "gain"|"levelup"} — joyful hops + sparkles;
// levelup also highlights the (new) stage name.
// care (dialog only): null, or {fx, onPet, bonkFx, distrustFx,
// onBonk, onPointerDown, onPointerUp, onPointerCancel, holdFx} — a plain
// click/tap on the creature pets it
// (two bites of a cookie, crumbs and hearts). A desktop
// right-click bonks it with a bucket of cold water (pour + splash +
// soaked shiver); a pet during distrust turns it away and the treat
// bounces off ignored ("..."). fx/bonkFx/distrustFx are nonces so repeats
// replay their overlay. Petting and bonking NEVER feed or drain XP.
//
// Layering rule (the v0.7.0 jump-to-center bug): a CSS transform animation
// REPLACES the element's base transform for its whole duration, so the
// always-on wiggle (rotate keyframes) was dropping the centering
// translateX(-50%) and cardhop was momentarily restoring it — the creature
// snapped horizontally on every pet/celebration. The outer div now owns the
// layout transform and carries NO animated class; the inner element (a real
// pet button in the dialog, a plain div in the tooltip) carries the
// animated classes and NO base transform. munch/soaked/turnaway follow the
// same rule: animation classes on the inner wrapper only.
//
// motion (v0.8.0, optional): {x, facing, walking, cry} — the widget's live
// wander/cry state. When provided, three extra wrappers nest inside the
// positioning div (wander translateX -> facing scaleX -> gait animation),
// all overlay anchors take motion.x, and motion.cry mounts the tears.
// Omitted (legacy callers, offline tooling), the card renders EXACTLY the
// pre-0.8.0 structure.
export function kandyCard(h, data, celebration, care, timeOfDay, season, speech, motion) {
  // Sleep is computed here from the seeded schedule + the passed clock so
  // every card agrees. Keep the bed mounted during a sleepy reaction.
  var reaction = care && data.level > 1 && (care.bonkFx ? "wet" : care.fx || care.sleepyFx ? "eat" : null);
  var work = care && data.level > 1 && !bigCelebration(celebration) &&
    !(motion && motion.transit) &&
    care.work;
  var inBed = work ? work === "nap" : data.level > 1 && isAsleep((data.lineage_seed || 1) >>> 0, timeOfDay);
  var sleepState = inBed ? (reaction ? "grumpy" : "asleep") : null;
  if (work) speech = null;
  // Park the furniture in the centre, without replacing the pet target.
  if ((work || sleepState) && motion) motion = { x: 0, facing: 1 };
  var shownData = data;
  if (work || sleepState || reaction) {
    shownData = Object.assign({}, data, {
      sleep_state: sleepState,
      bedding: sleepState ? beddingFor(data, beddingNight(new Date())) : null,
      reaction: reaction,
      reactionSeq: care && (care.bonkFx || care.fx || care.sleepyFx),
      work_pose: work || null,
      work_gear: care && care.gear,
      work_glasses: !!work && !sleepState,
      packing: care && care.packing,
    });
  }
  // Wander/cry state (v0.8.0). walking/crying only ever come from the
  // widget's motion clock, which already gates out sleep, eggs, reduced
  // motion, and mid-interaction starts — the checks here are belt.
  var wanderX = (motion && motion.x) || 0;
  // Facing persists after a stroll (it keeps looking where it walked), so
  // anchor mirroring applies while idle too.
  var mirrored = !!(motion && motion.facing < 0);
  var gaitInfo = gaitFor(data.archetype || 0);
  // A transit walk is a walk: the gait animates even though the motion
  // clock is not driving a wander leg.
  var walking = !!(motion && (motion.walking || motion.transit)) && sleepState === null;
  var crying =
    !!(motion && motion.cry) &&
    sleepState === null &&
    !celebration &&
    !(care && (care.fx || care.bonkFx || care.distrustFx || care.sleepyFx || care.holdFx));
  if (walking && !gaitInfo.keepBob) {
    shownData = Object.assign({}, shownData, { walk_suppress_bob: true });
  }
  var scene = sceneFor(
    data.biome || 0,
    data.level,
    (data.lineage_seed || 1) >>> 0,
    timeOfDay,
    season,
    data.ancestors,
  );
  // While walking the ambient wiggle yields (the gait wrapper is already
  // rotating); the sob-shudder class is declared after wiggle in the CSS
  // so it wins the animation shorthand when both are present.
  var animCls = sleepState === "asleep" || walking ? "" : "kandev-kandy-wiggle";
  if (crying) animCls += " kandev-kandy-sob";
  if (care && care.bonkFx) animCls += " kandev-kandy-soaked";
  else if (care && care.distrustFx) animCls += " kandev-kandy-turnaway";
  else if (care && care.fx) animCls += " kandev-kandy-munch";
  else if (celebration) animCls += " kandev-kandy-cardhop";
  // Arrival greeting: the wave-ish hop reuses the celebration hop on the
  // same animation-safe inner wrapper (never while asleep or mid-fx).
  else if (care && care.greetFx && sleepState !== "asleep") animCls += " kandev-kandy-cardhop";
  animCls = animCls.trim();
  // The speech bubble is content, but it never fights a celebration burst
  // or a care overlay for the same pixels.
  var showBubble =
    speech &&
    !celebration &&
    !(care && (care.fx || care.bonkFx || care.distrustFx || care.sleepyFx || care.holdFx));
  if (work || sleepState || reaction) animCls = "";
  var creature = creatureSvg(h, shownData, 92);
  var inner;
  if (care && care.onPet) {
    inner = h(
      "button",
      {
        id: "kandev-kandy-pet-zone",
        type: "button",
        "aria-label": "Pet your kandy",
        className: animCls,
        onClick: care.onPet,
        // Right-click = bonk (cold water). contextmenu is mouse-only by
        // policy: the handler checks the last pointer type and ignores
        // touch/pen long-presses (see triggerBonk) — coarse pointers bonk
        // via press-and-hold instead. It never also fires pet — onClick
        // only responds to the primary button.
        onContextMenu: function (e) {
          if (e && e.preventDefault) e.preventDefault();
          if (care.onBonk) care.onBonk();
        },
        // Hold-to-bonk (coarse pointers): down starts the hold, up/cancel
        // ends it (tap / hesitation / commit disambiguated in the widget).
        onPointerDown: care.onPointerDown,
        onPointerUp: care.onPointerUp,
        onPointerCancel: care.onPointerCancel,
        style: {
          display: "block",
          background: "transparent",
          border: "none",
          margin: 0,
          padding: "10px 14px 0",
          cursor: "pointer",
          color: "inherit",
          // touch-action none (was "manipulation"): the press-and-hold
          // must never turn into a scroll mid-hold, and pointer capture
          // needs the gesture to stay ours. The callout/user-select
          // suppression keeps iOS long-press from popping its magnifier.
          touchAction: "none",
          WebkitTouchCallout: "none",
          WebkitUserSelect: "none",
          userSelect: "none",
        },
      },
      creature,
    );
  } else {
    inner = h("div", { className: animCls }, creature);
  }
  // The motion wrapper stack (only when a motion state is supplied, so
  // legacy callers keep the exact pre-0.8.0 tree). Order matters:
  //   positioning div  — layout transform (left:50% + translateX(-50%)),
  //                      never animated (the layering rule);
  //   wander div       — state-driven inline translateX. The pet-zone
  //                      button lives INSIDE it, so the hit target tracks
  //                      the creature: clicking where it visually stands
  //                      works, clicking where it used to stand doesn't;
  //   facing div       — state-driven scaleX flip (direction changes);
  //   gait div         — CSS gait animation only, no base transform.
  var positioned = inner;
  if (motion) {
    positioned = h(
      "div",
      {
        className: "kandev-kandy-wander",
        // motion.wanderRef (when supplied) lets the widget drive the leg
        // position straight on this node, so a stroll does not re-render the
        // whole mascot tree ~25x/s. Legacy callers omit it and keep the
        // pure, state-only transform below.
        ref: motion.wanderRef,
        style: { transform: "translateX(" + wanderX + "px)" },
      },
      h(
        "div",
        { style: { transform: motion.facing < 0 ? "scaleX(-1)" : "none" } },
        h(
          "div",
          { className: (walking && gaitInfo.cls) || "" },
          motion.transit ? h("div", { className: motion.transit }, inner) : inner,
        ),
      ),
    );
  }
  var lineage = generationSummary(data);
  var flavorLine = data.flavor;
  if (celebration && celebration.kind === "rebirth") {
    flavorLine = "It steps back into the scene. A new egg settles in the grass.";
  }
  if (care && care.distrustFx) flavorLine = "It doesn't trust you right now.";
  else if (care && care.bonkFx) flavorLine = "Your kandy got drenched.";
  else if (care && care.sleepyFx) flavorLine = "Your kandy blinks at you sleepily.";
  else if (care && care.fx) flavorLine = "Your kandy munches happily.";
  else if (sleepState === "asleep") flavorLine = "Your kandy is fast asleep.";
  if (work && !reaction && !care.distrustFx) flavorLine = WORK_LINES[work];
  // Gaze tracking (v0.10.0): the scene reports pointer moves as unit
  // offsets on --kandy-gx/--kandy-gy; the pupils (kandev-kandy-pupil)
  // translate by them. Trust shapes it: a beloved kandy glances softly, a
  // wary/fearful one locks on and follows your hand — exactly what its
  // flavor text has always claimed. Asleep eyes are closed, so skip.
  var gazeAmp = sleepState ? 0 : gazeAmpFor(data.temperament_band);
  function onSceneMove(e) {
    if (!gazeAmp) return;
    var el = e.currentTarget;
    if (!el || !el.getBoundingClientRect) return;
    var r = el.getBoundingClientRect();
    if (!r.width || !r.height) return;
    // Aim from the creature's own spot (it walks), not the scene centre.
    var originX = r.left + r.width / 2 + wanderX * (r.width / BONK_SCENE.w);
    var originY = r.top + r.height * 0.55;
    var dx = (e.clientX - originX) / (r.width / 2);
    var dy = (e.clientY - originY) / (r.height / 2);
    var len = Math.sqrt(dx * dx + dy * dy) || 1;
    var k = Math.min(len, 1) / len;
    el.style.setProperty("--kandy-gx", (dx * k * gazeAmp).toFixed(3));
    el.style.setProperty("--kandy-gy", (dy * k * gazeAmp * 0.7).toFixed(3));
  }
  function onSceneLeave(e) {
    var el = e.currentTarget;
    if (!el || !el.style) return;
    el.style.setProperty("--kandy-gx", "0");
    el.style.setProperty("--kandy-gy", "0");
  }
  return h(
    "div",
    { style: { width: "248px" } },
    h(
      "div",
      {
        onPointerMove: onSceneMove,
        onPointerLeave: onSceneLeave,
        style: {
          position: "relative",
          height: "124px",
          background: scene.bg,
          overflow: "hidden",
        },
      },
      h(
        "svg",
        {
          width: "248",
          height: "124",
          viewBox: "0 0 240 120",
          preserveAspectRatio: "xMidYMax slice",
          style: { position: "absolute", inset: 0 },
          "aria-hidden": "true",
        },
        scene.props,
      ),
      h(
        "div",
        {
          style: {
            position: "absolute",
            left: "50%",
            bottom: "2px",
            transform: "translateX(-50%)",
          },
        },
        positioned,
      ),
      celebration ? burstSparkles(h, bigCelebration(celebration)) : null,
      care && care.fx ? petOverlay(h, care.fx, shownData, wanderX, mirrored) : null,
      care && care.bonkFx ? bonkOverlay(h, care.bonkFx, shownData, wanderX, mirrored) : null,
      care && care.distrustFx ? distrustOverlay(h, care.distrustFx, shownData, wanderX, mirrored) : null,
      care && care.sleepyFx ? sleepyPetOverlay(h, care.sleepyFx, shownData, wanderX, mirrored) : null,
      care && care.holdFx ? holdTipOverlay(h, care.holdFx, shownData, wanderX, mirrored) : null,
      care && care.greetFx && sleepState !== "asleep"
        ? greetArcsOverlay(h, care.greetFx, data, wanderX, mirrored)
        : null,
      crying ? cryOverlay(h, motion.cry, data, wanderX, mirrored) : null,
      showBubble ? speechBubble(h, speech, data, wanderX, mirrored) : null,
    ),
    h(
      "div",
      { style: { padding: "10px 12px 11px", display: "flex", flexDirection: "column", gap: "6px" } },
      // Header row: the name is the only child allowed to shrink/wrap — the
      // Lv pill and mood badge are nowrap + shrink-0, so a long stage name
      // ("Drowsy Sporeling") wraps within its own box instead of crushing
      // the pill into a two-line circle.
      h(
        "div",
        { style: { display: "flex", alignItems: "center", gap: "8px" } },
        h(
          "span",
          {
            className: bigCelebration(celebration) ? "kandev-kandy-namehl" : "",
            style: { fontSize: "13px", fontWeight: 600, flex: "1 1 auto", minWidth: 0, lineHeight: 1.25 },
          },
          data.stage_name,
        ),
        h(
          "span",
          {
            style: {
              fontSize: "10px",
              fontWeight: 600,
              padding: "1px 6px",
              borderRadius: "999px",
              background: "var(--muted)",
              opacity: 0.9,
              whiteSpace: "nowrap",
              flexShrink: 0,
            },
          },
          "Lv " + data.level,
        ),
        moodBadge(h, data.mood || "content"),
        kandyHelp(h),
      ),
      h(
        "div",
        { style: { display: "flex", flexDirection: "column", gap: "3px" } },
        h(
          "div",
          {
            style: {
              height: "6px",
              borderRadius: "999px",
              background: "color-mix(in oklch, var(--muted-foreground) 20%, transparent)",
              overflow: "hidden",
            },
          },
          h("div", {
            style: {
              width: Math.max(Math.min(data.progress_pct, 100), 0) + "%",
              height: "100%",
              borderRadius: "999px",
              background: "var(--primary)",
              transition: "width 0.5s ease",
            },
          }),
        ),
        h(
          "div",
          {
            style: {
              display: "flex",
              alignItems: "center",
              justifyContent: "space-between",
              gap: "8px",
            },
          },
          h(
            "span",
            {
              style: { fontSize: "10px", opacity: 0.65, fontVariantNumeric: "tabular-nums" },
              // The elder roster hangs off this line, which is where the
              // generation is named.
              title: lineage ? lineage.roster : undefined,
            },
            // progress_pct is completion WITHIN the current level — say so
            // plainly ("64% through level 12"), not "to next evolution",
            // which read as 64% remaining.
            (lineage ? lineage.label + " · " : "") +
              Math.floor(data.progress_pct) +
              "% through level " +
              data.level,
          ),
          bondPanel(h, data, care),
        ),
      ),
      h(
        "div",
        {
          style: { fontSize: "11px", opacity: 0.7, fontStyle: "italic" },
          title: work && care.gear?.cue && work !== "nap" ? WORK_CUES[care.gear.cue][0] : undefined,
        },
        flavorLine,
      ),
    ),
  );
}
