import { BONK_SCENE, bonkContactFor } from "../activities/care.js";
import { CRY_BOUT_MS } from "./motion.js";
import { BODY_BUILDERS } from "../creature/bodies.js";
import { STAGE_SCALE, growthForLevel, lineageColors, lineageStyle, temperFor } from "../creature/growth.js";
import { makeRand } from "../utils/random.js";

// ---------------------------------------------------------------------------
// Crying (v0.8.0) — tears from the renderer's own face geometry.
// ---------------------------------------------------------------------------

// eyeAnchorsFor — the EXACT eye positions in scene px, derived from the
// same head math faceParts uses (builder geometry -> eye spots -> stage
// scale about (50,88) -> scene mapping), so tears well at the eyes of
// every archetype and stage — including each of a gazer's 3-5 eyes. The
// anchor sits just under the lower lid (cy+2) where a droplet forms.
// mirrored reflects the anchors with the facing flip, like bonkContactFor.
export function eyeAnchorsFor(data, wanderX, mirrored) {
  if (!data || !(data.level > 1)) return [];
  var lineage = (data.lineage_seed || 1) >>> 0;
  var g = growthForLevel(data.level);
  var sty = lineageStyle(lineage);
  var temper = temperFor(data);
  var C = lineageColors(data.family || 0, data.level, sty, temper);
  var arch =
    (((data.archetype || 0) % BODY_BUILDERS.length) + BODY_BUILDERS.length) % BODY_BUILDERS.length;
  var noop = function () {
    return null;
  };
  var body = BODY_BUILDERS[arch](noop, makeRand(lineage, 6), C, g);
  var head = body.head;
  var spots = [];
  var count = head.alien && g.stage >= 2 ? sty.alienEyes : 2;
  if (count === 2) {
    spots.push({ cx: head.cx - head.r * 0.5, cy: head.cy });
    spots.push({ cx: head.cx + head.r * 0.5, cy: head.cy });
  } else {
    for (var i = 0; i < count; i++) {
      var t = i / (count - 1) - 0.5;
      spots.push({ cx: head.cx + t * head.r * 1.3, cy: head.cy - Math.abs(t) * 3 - (i % 2) * 2 });
    }
  }
  var s = STAGE_SCALE[g.stage];
  var k = BONK_SCENE.svgPx / 100;
  return spots.map(function (sp) {
    var vx = 50 + ((mirrored ? 100 - sp.cx : sp.cx) - 50) * s;
    var vy = 88 - (88 - (sp.cy + 2)) * s;
    return {
      x: BONK_SCENE.w / 2 + (vx - 50) * k + (wanderX || 0),
      y: BONK_SCENE.h - BONK_SCENE.bottomPx - (100 - vy) * k,
    };
  });
}

// Tear phase offsets (ms): negative animation delays start each droplet
// mid-cycle so the eyes never weep in lockstep.
var TEAR_PHASE_MS = [0, 366, 640, 940];
var CRY_TEARS_PER_EYE = 2;
var CRY_MAX_TEARS = 8;

// cryOverlay — the bout visual: per-eye gravity-fall droplets (~1.1s
// cycles, CSS var --tearfall carries each eye's real fall distance) and a
// small capped puddle that grows through the bout and fades at its end
// (animationDuration = CRY_BOUT_MS inline). The sob-shudder itself lives
// on the creature's animation-safe inner wrapper (kandev-kandy-sob via
// kandyCard). Composes over the existing sad face; reduced motion shows
// nothing here (base opacity 0 + animation:none) — the static teardrop in
// faceParts stays the only tear.
export function cryOverlay(h, seq, data, wanderX, mirrored) {
  var eyes = eyeAnchorsFor(data, wanderX, mirrored);
  if (!eyes.length) return null;
  var floorY = BONK_SCENE.h - BONK_SCENE.bottomPx;
  var kids = [];
  var total = Math.min(eyes.length * CRY_TEARS_PER_EYE, CRY_MAX_TEARS);
  for (var i = 0; i < total; i++) {
    var eye = eyes[i % eyes.length];
    var fall = Math.max(floorY - eye.y - 2, 8);
    kids.push(
      h(
        "span",
        {
          key: "tear" + i,
          className: "kandev-kandy-tear",
          style: {
            left: eye.x - 2 + "px",
            top: eye.y + "px",
            width: "4px",
            height: "5px",
            animationDelay: -(TEAR_PHASE_MS[i % TEAR_PHASE_MS.length] + ((i * 137) % 300)) + "ms",
            "--tearfall": fall.toFixed(1) + "px",
          },
        },
        h("span", {
          style: {
            display: "block",
            width: "100%",
            height: "100%",
            background: "#7fd7ff",
            borderRadius: "50% 0 50% 50%",
            // Tail up: the square corner rotated to 12 o'clock (drip pose).
            transform: "rotate(-45deg)",
          },
        }),
      ),
    );
  }
  var c = bonkContactFor(data, wanderX, mirrored);
  kids.push(
    h("span", {
      key: "puddle",
      className: "kandev-kandy-puddle",
      style: {
        left: c.x - 22 + "px",
        top: floorY - 4 + "px",
        width: "44px",
        height: "6px",
        borderRadius: "50%",
        background: "#8fd0f0",
        animationDuration: CRY_BOUT_MS + "ms",
      },
    }),
  );
  return h(
    "div",
    { key: "cryfx" + seq, style: { position: "absolute", inset: 0, pointerEvents: "none" } },
    kids,
  );
}
