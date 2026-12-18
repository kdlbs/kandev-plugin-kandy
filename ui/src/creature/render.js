import { carePose, careScale } from "../activities/care.js";
import { workDesk, workGlasses } from "../activities/desk.js";
import { beddingFor, beddingNight, sleepingBed } from "../activities/sleep.js";
import { paperPose } from "../activities/work.js";
import { BODY_BUILDERS, eggSvg } from "./bodies.js";
import { contactShadow, effectParts, groundParts } from "./effects.js";
import { faceParts, snackParts, waterParts } from "./face.js";
import {
  counterfeitEggPatch, counterfeitPatch, hornParts, markingParts, prestigeInBody, tailPartsFor,
  temperScar, temperVariant, wingParts,
} from "./features.js";
import { STAGE_SCALE, growthForLevel, lineageColors, lineageStyle, temperFor } from "./growth.js";
import { makeRand } from "../utils/random.js";

export function creatureParts(h, data, portrait) {
  var level = data.level;
  if (level <= 1) {
    var egg = eggSvg(h, makeRand((data.lineage_seed || 1) >>> 0, 7));
    if (data.counterfeit) egg = egg.concat(counterfeitEggPatch(h, (data.lineage_seed || 1) >>> 0));
    return portrait ? egg : contactShadow(h, true, 85.5).concat(egg);
  }

  var lineage = (data.lineage_seed || 1) >>> 0;
  var g = growthForLevel(level);
  var sty = lineageStyle(lineage);
  var temper = temperFor(data);
  var C = lineageColors(data.family || 0, level, sty, temper);
  var arch = (((data.archetype || 0) % BODY_BUILDERS.length) + BODY_BUILDERS.length) % BODY_BUILDERS.length;

  // Lineage-stable geometry: the SAME rand stream at every level, so the
  // body only changes through stage scale/detail, never reshuffles.
  var body = BODY_BUILDERS[arch](h, makeRand(lineage, 6), C, g);

  // face_mood is a render-only override (celebrations): the expression goes
  // joyful while the badge keeps the server's mood.
  var mood = data.face_mood || data.mood || "content";
  // sleep_state is a render-only field the widget/card layer sets from the
  // seeded schedule + local clock: "asleep" (closed eyes, zzz) or "grumpy"
  // (half-woken squint). Never comes from the server.
  var sleep = data.sleep_state || null;
  var inner = [];

  inner = inner.concat(wingParts(h, C, body.top, g));
  inner = inner.concat(body.parts);
  inner = inner.concat(temperVariant(h, lineage, C, body, g, temper));
  inner = inner.concat(markingParts(h, lineage, C, body.mark, g, sty));
  inner = inner.concat(temperScar(h, lineage, C, body, temper));
  inner = inner.concat(counterfeitPatch(h, lineage, body, temper));
  if (data.reaction === "wet") inner.push(waterParts(h, body, data.reactionSeq));
  inner = inner.concat(faceParts(h, lineage, C, body.head, g, sty, mood, temper, sleep, data.reaction, data.reactionSeq));
  inner = inner.concat(hornParts(h, lineage, C, body.top, g, sty, mood, temper));
  if (body.grounded) inner = inner.concat(tailPartsFor(h, C, g, sty, temper));
  inner = inner.concat(prestigeInBody(h, C, body.top, g));
  if (mood === "gloomy") {
    // A tiny personal rain cloud — archetype-agnostic, above the head.
    inner.push(
      h(
        "g",
        { key: "raincloud", opacity: 0.92 },
        h("ellipse", { key: "c1", cx: body.top.x - 6, cy: body.top.y - 19, rx: 6, ry: 3.6, fill: "#9aa2ad" }),
        h("ellipse", { key: "c2", cx: body.top.x + 5, cy: body.top.y - 20, rx: 7, ry: 4.2, fill: "#8b94a1" }),
        h("ellipse", { key: "c3", cx: body.top.x, cy: body.top.y - 16.5, rx: 8.5, ry: 3.8, fill: "#a7aeb8" }),
      ),
    );
  }

  if (data.work_glasses && !sleep) {
    inner.push(h("g", { key: "frames", className: "kw-frames" },
      workGlasses(h, body.head, body.head.alien && g.stage >= 2 && sty.alienEyes > 2)));
  }
  if (data.reaction === "eat") inner.push(snackParts(h, C, body.head, data.reactionSeq));
  if (!portrait) {
    var pose = carePose(data, body, g.stage);
    var eating = data.reaction === "eat";
    inner = [h("g", { key: "lean", className: "kc-lean", style: {
      transformOrigin: body.head.cx + "px 88px",
      transform: data.reaction ? "translateY(-" + pose.lift + "px) scale(" + pose.zoom + ")" : "none",
    } }, h("g", { className: eating ? "kc-nod" : data.reaction === "wet" ? "kc-shake" : "" }, inner))];
    if (!data.work_pose && !sleep) {
      if (data.reaction === "wet") {
        inner.unshift(h("g", { key: "pool" + data.reactionSeq, className: "kc-puddle" },
          h("path", { d: "M20 88Q18 84 38 85Q50 81 71 86Q90 87 81 92Q72 96 53 94Q32 98 18 93Q11 91 20 88",
            stroke: "#d9f9ff", fill: "#45bcee", strokeWidth: 1.2 }),
          h("path", { d: "M24 91h10m28 0h8", stroke: "white", strokeLinecap: "round", strokeWidth: 1.6 })));
      }
      inner = contactShadow(h, body.grounded, 89).concat(inner);
    }
  }
  if (sleep) {
    var bed = data.bedding || beddingFor(data, beddingNight(new Date()));
    if (!portrait) return sleepingBed(h, bed, body, inner, C, sleep === "grumpy");
    // A folded edge of the same quilt stays legible at toolbar size.
    var chin = Math.min(83, body.head.cy + body.head.r * 0.62);
    inner.push(h("g", { key: "chip-quilt", transform: "translate(50 " + chin + ")" },
      h("rect", { x: -30, width: 60, height: 17, rx: 5, fill: bed.quilt, stroke: bed.edge, strokeWidth: 2 }),
      h("path", { d: "M-28 2Q0 6 28 2", stroke: bed.pillow, strokeWidth: 5, fill: "none" })));
  }
  if (data.work_pose && !portrait) {
    // All poses share a face-centred anchor. Only the seat moves when
    // switching from reading to typing. The desk stays fixed in scene space.
    var zoom = careScale(body, false);
    // Match the resting face in the original 92px viewport at both ends.
    var rest = STAGE_SCALE[g.stage] * 0.92;
    var homeX = 124 + (body.head.cx - 50) * rest;
    var homeY = 122 - 12 * 0.92 + (body.head.cy - 88) * rest;
    var homeScale = " scale(" + rest / zoom + ")";
    var seatStyle = {
      "--kw-home": "translate(" + homeX + "px," + homeY + "px)" + homeScale,
      "--kw-start": "translate(" + (homeX - (paperPose(data.work_pose) ? 119 : 105)) + "px," +
        (homeY - 65) + "px)" + homeScale,
    };
    return [
      h("svg", { key: "worker", width: 248, height: 124, overflow: "hidden", className: "kw-occupant" },
        h("g", { className: "kw-seat", style: seatStyle },
          h("g", { className: "kw-reach" },
            h("g", { transform: "scale(" + zoom + ") translate(" + -body.head.cx + " " + -body.head.cy + ")" },
              h("g", { className: "kw-focus" }, inner))))),
      h("g", { key: "desk", className: "kw-furniture", strokeLinecap: "round", strokeLinejoin: "round" }, workDesk(h, C, data.work_pose, data.work_gear)),
    ];
  }
  var s = portrait ? 1 : STAGE_SCALE[g.stage];
  var beingProps = {
    key: "being",
    transform: "translate(" + 50 * (1 - s) + " " + 88 * (1 - s) + ") scale(" + s + ")",
  };
  if (mood === "gloomy") {
    // Desaturate the creature only (scene and chrome stay full-color).
    beingProps.style = { filter: "saturate(0.6)" };
  }
  var scaled = h("g", beingProps, inner);

  var parts = [];
  if (!portrait) parts = parts.concat(effectParts(h, lineage, C, g, level));
  parts.push(scaled);
  if (!portrait) parts = parts.concat(groundParts(h, C, g, sty));
  return parts;
}

// zzzText — one floating "z" of the sleep bubble. The animated class sits
// directly on a text element positioned by x/y attributes with no layout
// transform (the layering rule), so the float loop is safe. Reduced motion:
// animation:none leaves the lead z visible at its base opacity and the
// trailing ones hidden — a static single z.

// isStatic renders a motionless portrait (top-bar icon): no bob wrapper, the
// kandev-kandy-static class kills descendant blink/wiggle animations, and the
// viewBox crops tight to the full-grown body (creatureParts portrait mode) so
// the icon fills its chip at every growth stage — all the life stays in the
// hover card.
export function creatureSvg(h, data, size, extraClass, isStatic) {
  var cls = (extraClass || "") + (isStatic ? " kandev-kandy-static" : "");
  var furnished = !isStatic && !!(data.work_pose || data.sleep_state);
  if (furnished) {
    cls = data.work_pose ? "kandev-kandy-work kw-" + data.work_pose + (paperPose(data.work_pose) ? " kw-paper" : "") : "kandev-kandy-sleep";
    if (data.packing) cls += " kw-leaving";
    if (data.reaction) cls += " kc-busy";
  }
  // Mood sets the idle-bob tempo: elated bounces faster, bored slows down,
  // sad/gloomy nearly stop. face_mood (celebration override) wins so the
  // creature bounces joyfully while the badge stays server-truth.
  var mood = data.face_mood || data.mood || "content";
  var bobCls = "kandev-kandy-bob";
  if (mood === "elated") bobCls += " kandev-kandy-bob-fast";
  else if (mood === "bored") bobCls += " kandev-kandy-bob-slow";
  else if (mood === "sad" || mood === "gloomy") bobCls = "kandev-kandy-bobsad";
  // Asleep (or grumpily half-woken): the idle bob stops — it's lying still.
  if (data.sleep_state || data.work_pose) bobCls = "";
  // Walking with a grounded gait (v0.8.0): the gait keyframes own vertical
  // motion; the idle bob yields for the stroll. Floaty archetypes keep the
  // bob — their hover-glide IS the bob (walk_suppress_bob is a render-only
  // field kandyCard sets from gaitFor().keepBob).
  if (data.walk_suppress_bob || data.reaction) bobCls = "";
  return h(
    "svg",
    {
      width: size,
      height: size,
      viewBox: isStatic ? "14 14 72 78" : furnished ? "78 30 92 92" : "0 0 100 100",
      className: cls.trim(),
      "aria-hidden": "true",
      style: { overflow: isStatic ? "hidden" : "visible", flexShrink: 0 },
    },
    h("g", { className: isStatic ? "" : bobCls }, creatureParts(h, data, !!isStatic)),
  );
}
