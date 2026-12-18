import { paperPose } from "./work.js";
import { BODY_BUILDERS } from "../creature/bodies.js";
import { STAGE_SCALE, growthForLevel, lineageColors, lineageStyle, temperFor } from "../creature/growth.js";
import { makeRand } from "../utils/random.js";

// Sit up for a bite in bed or at the table. On the ground, move
// closer while keeping the feet planted and the crown inside the card.
export function carePose(data, body, stage) {
  if (data.reaction === "wet") {
    // Leave room for the bucket above a full-grown head.
    var wetZoom = 63 / ((88 - body.top.y) * STAGE_SCALE[stage]);
    return { lift: 0, zoom: data.sleep_state || data.work_pose ? 1 : Math.max(1, Math.min(1.7, wetZoom)) };
  }
  if (data.sleep_state || data.work_pose) {
    return { lift: data.sleep_state ? 12 : 9, zoom: 1 };
  }
  var room = 96 / ((88 - body.top.y + 21) * STAGE_SCALE[stage]);
  return { lift: 0, zoom: Math.min(1.9, room) };
}

// Furniture and care overlays share the same scale about the face.
export function careScale(body, bed) {
  return Math.min(bed ? 1.48 : 1.42, (bed ? 20 : 21) / body.head.r,
    (bed ? 59 : 57) / (body.head.cy - body.top.y + 26));
}

// Layer the mattress and pillow behind the sleeper and the quilt in front.
// Coordinates match the 248 x 124 card. The portrait uses the same layers.

// ---------------------------------------------------------------------------
// Care overlays — the treat drop (pet) and the cold-water bucket (bonk).
// Both anchor every effect on bonkContactFor(data): the creature's true
// head/mouth point across stage scales and archetypes.
// ---------------------------------------------------------------------------

// TREAT_CATCH_MS: when the falling treat reaches the mouth — the treatfall
// keyframes put translateY(0) at 56% of 0.8s. The munch hop (CSS delay),
// crumbs, and hearts are all offset by this.
var TREAT_CATCH_MS = 450;

// POUR_HIT_MS: when the poured water reaches the head — the bucket tips at
// 420ms (28% of 1.5s) and the stream takes ~85ms to grow to the head. The
// splash, splat, soaked tint (CSS delay), and drips are offset by this.
var POUR_HIT_MS = 500;

// Hold-to-bonk (v0.6.5, coarse pointers only). A press shorter than
// HOLD_TAP_MAX_MS releases as a plain tap (= pet); holding through
// BONK_HOLD_MS commits the bonk; anything between is a hesitation and
// does NOTHING. HOLD_POUR_DEG matches buckettip's pouring pose so the
// committed hold hands off visually into the drench choreography.
export const BONK_HOLD_MS = 700;
export const HOLD_TAP_MAX_MS = 250;
export const HOLD_CANCEL_MS = 450;
export const HOLD_POUR_DEG = -104;

// careHintText — the discoverability line under the card: pointer-aware.
export function careHintText(coarse) {
  return coarse ? "Tap Kandy" : "Click Kandy";
}

// bonkContactFor — the effects' contact point in scene pixels, derived from
// the SAME values the renderer uses: the archetype builder's `top` anchor
// (the crown varies per archetype — a serpent's raised head, a sprite's
// hover height) and STAGE_SCALE scaling about the (50,88) anchor, so the
// treat and the water land on the head at every metamorphosis stage.
// Scene: 248x124 px; creature svg: 92px for viewBox 0 0 100 100, bottom-
// centered ~2px above the scene floor (plus the inline-svg baseline gap).
export const BONK_SCENE = { w: 248, h: 124, svgPx: 92, bottomPx: 5 };

// wanderX (v0.8.0, optional): the live wander-layer offset in scene px.
// EVERY consumer of the contact point passes it through so treats fall,
// buckets pour, bubbles point, and tears well wherever the creature has
// actually strolled to. mirrored (also v0.8.0): true while the facing
// wrapper holds scaleX(-1) — asymmetric bodies (the serpent's raised
// head) have their contact point reflected about the body center, so the
// bucket pours on the head it actually shows. Omitted args keep the
// legacy centered math exact.
export function bonkContactFor(data, wanderX, mirrored, mouth) {
  var vx = 50;
  var vy = 44; // egg: just under the shell's crown (cy 62 - ry 22 = 40)
  if (data && data.level > 1) {
    var lineage = (data.lineage_seed || 1) >>> 0;
    var g = growthForLevel(data.level);
    var sty = lineageStyle(lineage);
    var temper = temperFor(data);
    var C = lineageColors(data.family || 0, data.level, sty, temper);
    var arch =
      (((data.archetype || 0) % BODY_BUILDERS.length) + BODY_BUILDERS.length) % BODY_BUILDERS.length;
    // The builders only push h(...) results into arrays and never read
    // them back, so a no-op h recovers the geometry without rendering.
    var noop = function () {
      return null;
    };
    var body = BODY_BUILDERS[arch](noop, makeRand(lineage, 6), C, g);
    var s = STAGE_SCALE[g.stage];
    var head = body.head;
    var x = mouth ? head.cx : body.top.x;
    var y = mouth ? head.cy + head.r * 0.55 + 1 : body.top.y + 3;
    if (mouth || data.reaction === "wet") {
      var pose = carePose(data, body, g.stage);
      x = head.cx + (x - head.cx) * pose.zoom;
      y = 88 + (y - 88) * pose.zoom - pose.lift;
    }
    if (data.sleep_state || data.work_pose) {
      var bed = !!data.sleep_state;
      var scale = careScale(body, bed);
      var angle = bed ? -Math.PI / 18 : 0;
      var dx = (x - head.cx) * scale;
      var dy = (y - head.cy) * scale;
      return {
        x: (bed ? 112 : paperPose(data.work_pose) ? 119 : 105) + dx * Math.cos(angle) - dy * Math.sin(angle),
        y: (bed ? 70 : 65) + dx * Math.sin(angle) + dy * Math.cos(angle),
      };
    }
    vx = 50 + (x - 50) * s;
    vy = 88 - (88 - y) * s;
  }
  // The facing flip mirrors the drawn body about viewBox x=50 (the svg is
  // centered in its wrapper), so the contact point mirrors with it.
  if (mirrored) vx = 100 - vx;
  var k = BONK_SCENE.svgPx / 100;
  return {
    x: BONK_SCENE.w / 2 + (vx - 50) * k + (wanderX || 0),
    y: BONK_SCENE.h - BONK_SCENE.bottomPx - (100 - vy) * k,
  };
}

// ---------------------------------------------------------------------------

// fleckSpan — one generic burst particle (treat crumb, water splash).
// d = [peakDx, peakDy, endDx, endDy, sizePx, tear?, color, extraDelayMs]:
// outward/upward burst to the peak, then a slight gravity fall (end below
// peak). Teardrops point back toward the contact point (opposite the
// travel direction): the sharp border-radius corner sits at -45deg, so
// rotate it onto the back-vector. Static transform lives on the INNER
// span — the animated outer span must carry no base transform.
function fleckSpan(h, key, cls, c, d, baseDelay) {
  var sz = d[4];
  var backDeg = (Math.atan2(-d[1], -d[0]) * 180) / Math.PI + 45;
  return h(
    "span",
    {
      key: key,
      className: cls,
      style: {
        left: c.x - sz / 2 + "px",
        top: c.y - sz / 2 + "px",
        width: sz + "px",
        height: sz + "px",
        animationDelay: baseDelay + d[7] + "ms",
        "--kx": d[0] + "px",
        "--ky": d[1] + "px",
        "--fx": d[2] + "px",
        "--fy": d[3] + "px",
      },
    },
    h("span", {
      style: {
        display: "block",
        width: "100%",
        height: "100%",
        background: d[6],
        borderRadius: d[5] ? "50% 0 50% 50%" : "50%",
        transform: d[5] ? "rotate(" + backDeg.toFixed(1) + "deg)" : "none",
      },
    }),
  );
}

// treatSvg — a wrapped candy for the kandy (of course): pink striped body
// with twisted wrapper ends, readable at ~12px.
// Drawn centered on the contact point; the fall/bounce animation classes go
// on the svg itself (position via left/top only — no base transform).
function treatSvg(h, c, cls) {
  return h(
    "svg",
    {
      key: "treat",
      className: cls,
      width: 12,
      height: 12,
      viewBox: "0 0 12 12",
      style: { left: c.x - 6 + "px", top: c.y - 6.5 + "px", overflow: "visible" },
      "aria-hidden": "true",
    },
    // wrapper twist ends
    h("path", { key: "twl", d: "M2.4 6 L0.4 3.9 L0.9 6 L0.4 8.1 Z", fill: "#ff8fb0", stroke: "#c2597e", strokeWidth: 0.7, strokeLinejoin: "round" }),
    h("path", { key: "twr", d: "M9.6 6 L11.6 3.9 L11.1 6 L11.6 8.1 Z", fill: "#ff8fb0", stroke: "#c2597e", strokeWidth: 0.7, strokeLinejoin: "round" }),
    // candy body with stripes + a glossy highlight
    h("ellipse", { key: "tbody", cx: 6, cy: 6, rx: 3.9, ry: 3.3, fill: "#ff6d9d", stroke: "#c2436f", strokeWidth: 1 }),
    h("path", { key: "ts1", d: "M4.1 3.2 Q3.4 6 4.4 8.9", stroke: "#ffd1e0", strokeWidth: 1, fill: "none", strokeLinecap: "round" }),
    h("path", { key: "ts2", d: "M6.3 2.8 Q5.7 6 6.6 9.2", stroke: "#ffd1e0", strokeWidth: 1, fill: "none", strokeLinecap: "round" }),
    h("path", { key: "ts3", d: "M8.3 3.4 Q7.9 6 8.7 8.6", stroke: "#ffd1e0", strokeWidth: 1, fill: "none", strokeLinecap: "round" }),
    h("circle", { key: "thi", cx: 4.6, cy: 4.4, r: 0.9, fill: "#ffffff", opacity: 0.9 }),
  );
}

// Treat crumbs + a couple of sparkles at the catch moment.
var CRUMB_FLECKS = [
  [-10, -10, -13, -3, 2.5, 0, "#e8b04b", 0],
  [8, -12, 11, -5, 2, 0, "#c98a3e", 30],
  [-5, -15, -7, -8, 2, 0, "#f6d27e", 60],
  [12, -6, 15, 1, 2.5, 0, "#e8b04b", 20],
  [3, -9, 4, -2, 1.8, 0, "#ffffff", 80],
];

// 2-3 hearts, AFTER the munch — fewer than before, the treat is the star.
// [dx, dy, extraDelayMs] from the contact point.
var PET_HEART_SPOTS = [
  [-14, -22, 0],
  [10, -28, 150],
  [-2, -34, 300],
];

// The two jaw closures in the 2s bite sequence scatter crumbs at the
// mouth. Eggs keep their original falling treat until they hatch.
export function petOverlay(h, seq, data, wanderX, mirrored) {
  var c = bonkContactFor(data, wanderX, mirrored, true);
  var egg = data.level <= 1;
  var kids = egg ? [treatSvg(h, c, "kandev-kandy-treat")] : [];
  var bites = egg ? [TREAT_CATCH_MS] : [660, 1360];
  bites.forEach(function (delay, bite) {
    CRUMB_FLECKS.forEach(function (fleck, i) {
      kids.push(fleckSpan(h, "crumb" + bite + "-" + i, "kandev-kandy-crumb", c, fleck, delay));
    });
  });
  PET_HEART_SPOTS.forEach(function (s, j) {
    kids.push(
      h(
        "span",
        {
          key: "petheart" + j,
          className: "kandev-kandy-heartfloat",
          style: {
            left: c.x + s[0] + "px",
            top: c.y + s[1] + "px",
            animationDelay: (egg ? TREAT_CATCH_MS + 200 : 1350) + s[2] + "ms",
          },
        },
        "♥",
      ),
    );
  });
  return h("div", { key: "petfx" + seq, style: { position: "absolute", inset: 0, pointerEvents: "none" } }, kids);
}

// The bucket svg is drawn upright (rim up, handle over the top) and tips
// about its center. At the pouring pose (rotate(-104deg)) the rim's outer
// corner ends up at about (-6.4, +15.5) from the center, so BUCKET_OFF
// places the center so that tipped lip sits exactly on the pour stream's
// origin, straight above the contact point.
var BUCKET_OFF = { x: 7, y: -42 };

// bucketSvg — the shared water-bucket artwork (viewBox 0 0 44 44), used
// full-size by the drench choreography and small by the hold-to-tip
// progress indicator. Position/animation live on the passed style/class.
function bucketSvg(h, key, className, px, style) {
  return h(
    "svg",
    {
      key: key,
      className: className,
      width: px,
      height: px,
      viewBox: "0 0 44 44",
      style: style,
      "aria-hidden": "true",
    },
    h("path", { key: "bhandle", d: "M10 12 Q22 -1 34 12", stroke: "#5b7181", strokeWidth: 2, fill: "none" }),
    h("path", { key: "bbody", d: "M10 12 L34 12 L30 32 L14 32 Z", fill: "#8fa7b8", stroke: "#5b7181", strokeWidth: 1.6 }),
    h("ellipse", { key: "bwater", cx: 22, cy: 12.5, rx: 10.5, ry: 2.2, fill: "#7fd7ff" }),
    h("rect", { key: "brim", x: 8.5, y: 10, width: 27, height: 3.6, rx: 1.8, fill: "#a9bfcc", stroke: "#5b7181", strokeWidth: 1.2 }),
    h("line", { key: "bband", x1: 12.6, y1: 23, x2: 31.4, y2: 23, stroke: "#7d94a5", strokeWidth: 1.4 }),
  );
}

// holdTipOverlay — the hold-to-bonk progress visual: a small bucket
// hovering above the creature at the contact point, tilting from upright
// toward the pour pose in step with the hold. fx.mode:
//   "tilt"   — the progressive rotation (linear, duration = BONK_HOLD_MS);
//   "cancel" — released early: rights itself from fx.rot and fades;
//   "static" — reduced motion: a fixed tilted bucket shown from half-hold
//              as the "about to commit" signal (no progressive animation).
export function holdTipOverlay(h, fx, data, wanderX, mirrored) {
  var c = bonkContactFor(data, wanderX, mirrored);
  var size = 30;
  var style = {
    left: c.x - size / 2 + "px",
    top: Math.max(0, c.y - 36 - size / 2) + "px",
    transformOrigin: "50% 50%",
    overflow: "visible",
  };
  var cls = "kandev-kandy-holdtip";
  if (fx.mode === "static") {
    cls = "kandev-kandy-holdtip-static";
  } else if (fx.mode === "cancel") {
    cls = "kandev-kandy-holdcancel";
    style["--kandy-holdrot"] = (fx.rot || 0).toFixed(1) + "deg";
  } else {
    style.animationDuration = BONK_HOLD_MS + "ms";
  }
  return h(
    "div",
    { key: "holdfx" + fx.seq, style: { position: "absolute", inset: 0, pointerEvents: "none" } },
    bucketSvg(h, "holdbucket", cls, size, style),
  );
}

// Water splash at the pour's contact point: blues + one pale glint.
var SPLASH_FLECKS = [
  [-16, -12, -20, -2, 3, 1, "#7fd7ff", 0],
  [12, -16, 16, -6, 3, 1, "#38bdf8", 30],
  [-8, -20, -10, -10, 2.5, 1, "#bae6fd", 60],
  [20, -8, 25, 3, 2.5, 0, "#38bdf8", 40],
  [-24, -6, -29, 5, 2, 0, "#0ea5e9", 20],
  [5, -24, 6, -12, 3, 1, "#7fd7ff", 70],
  [26, -14, 32, -2, 2, 0, "#bae6fd", 90],
];

// Drips sliding off the soaked body: [halfWidthFrac, heightFrac,
// delayMs]. x spreads across the body width (scaled per stage), y sits
// between the head contact point and the scene floor.
var DRIP_SPOTS = [
  [-0.85, 0.45, 900],
  [-0.3, 0.75, 1250],
  [0.35, 0.55, 1450],
  [0.8, 0.8, 1650],
];

// bonkOverlay — the cold-water reaction: the bucket swings in, tips, pours
// a blue stream onto the head (bonkContactFor), the splash bursts at
// contact, and the being goes briefly soaked (wet tint + shiver via the
// CSS-delayed wrapper class) with drips falling off it.
export function bonkOverlay(h, seq, data, wanderX, mirrored) {
  var c = bonkContactFor(data, wanderX, mirrored);
  var kids = [];
  // Tall heads leave less sky. Keep the bucket visible and shorten
  // the stream to start at its tipped lip.
  var bucketY = Math.max(17, c.y + BUCKET_OFF.y);
  var lip = bucketY + 15;
  kids.push(
    bucketSvg(h, "bucket", "kandev-kandy-bucket", 44, {
      left: c.x + BUCKET_OFF.x - 22 + "px",
      top: bucketY - 20 + "px",
      transformOrigin: "22px 20px",
      overflow: "visible",
    }),
  );
  kids.push(
    h("span", {
      key: "pour",
      className: "kandev-kandy-pour",
      style: {
        left: c.x - 2.5 + "px",
        top: lip + "px",
        width: "5px",
        height: Math.max(4, c.y - lip + 2) + "px",
        boxShadow: "-2px 0 #b0efff, 2px 0 #39baff, 3px 0 #b0efff",
        borderRadius: "3px",
        background: "linear-gradient(180deg,#bae6fd,#38bdf8 55%,#0ea5e9)",
      },
    }),
  );
  // Splat: a low white flash where the water lands.
  kids.push(
    h("span", {
      key: "splat",
      className: "kandev-kandy-splat",
      style: {
        left: c.x - 9 + "px",
        top: c.y - 3 + "px",
        width: "18px",
        height: "6px",
        borderRadius: "50%",
        background: "#e0f2fe",
      },
    }),
  );
  for (var i = 0; i < SPLASH_FLECKS.length; i++) {
    kids.push(fleckSpan(h, "splash" + i, "kandev-kandy-splashdrop", c, SPLASH_FLECKS[i], POUR_HIT_MS));
  }
  // Drips: spread by the being's actual half-width at its stage scale so
  // hatchlings don't drip from thin air.
  var halfW = 15;
  if (data && data.level > 1) {
    halfW = 24 * STAGE_SCALE[growthForLevel(data.level).stage];
  }
  var floorY = BONK_SCENE.h - BONK_SCENE.bottomPx;
  DRIP_SPOTS.forEach(function (s, j) {
    var sz = 3;
    kids.push(
      h(
        "span",
        {
          key: "drip" + j,
          className: "kandev-kandy-drip",
          style: {
            left: c.x + s[0] * halfW * (BONK_SCENE.svgPx / 100) - sz / 2 + "px",
            top: c.y + (floorY - c.y) * s[1] + "px",
            width: sz + "px",
            height: sz + 1 + "px",
            animationDelay: s[2] + "ms",
          },
        },
        h("span", {
          style: {
            display: "block",
            width: "100%",
            height: "100%",
            background: "#38bdf8",
            borderRadius: "50% 0 50% 50%",
            // Tail up: the square corner (top-right) rotated to 12 o'clock.
            transform: "rotate(-45deg)",
          },
        }),
      ),
    );
  });
  return h("div", { key: "bonkfx" + seq, style: { position: "absolute", inset: 0, pointerEvents: "none" } }, kids);
}

// distrustOverlay — the refused-pet reaction: the treat still falls, but
// the kandy turns away (wrapper class) and lets it bounce off, landing
// ignored. No munch, no crumbs, no hearts — just a "..." bubble.
export function distrustOverlay(h, seq, data, wanderX, mirrored) {
  // The "..." keeps its legacy 58% spot when centered; a wandered creature
  // drags it along (the flinch happens where it stands).
  var dotsLeft = wanderX ? BONK_SCENE.w * 0.58 + wanderX + "px" : "58%";
  return h(
    "div",
    { key: "distrustfx" + seq, style: { position: "absolute", inset: 0, pointerEvents: "none" } },
    treatSvg(h, bonkContactFor(data, wanderX, mirrored), "kandev-kandy-treat-ignored"),
    h("span", { key: "dots", className: "kandev-kandy-dots", style: { left: dotsLeft, top: "20%" } }, "…"),
  );
}

// A sleepy nibble gets just one quiet heart before Kandy dozes off.
export function sleepyPetOverlay(h, seq, data, wanderX, mirrored) {
  var c = bonkContactFor(data, wanderX, mirrored);
  return h(
    "div",
    { key: "sleepyfx" + seq, style: { position: "absolute", inset: 0, pointerEvents: "none" } },
    h(
      "span",
      {
        key: "sleepyheart",
        className: "kandev-kandy-heartfloat",
        style: {
          left: c.x - 4 + "px",
          top: c.y - 26 + "px",
          fontSize: "11px",
          animationDelay: "1220ms",
        },
      },
      "♥",
    ),
  );
}

// burstSparkles renders the celebration particle burst over the scene.
var BURST_SPOTS = [
  [30, 30], [66, 18], [50, 55], [78, 45], [20, 60], [60, 72], [40, 12], [82, 68],
];

export function burstSparkles(h, big) {
  var count = big ? 8 : 6;
  var out = [];
  for (var i = 0; i < count; i++) {
    out.push(
      h(
        "span",
        {
          key: "burst" + i,
          className: "kandev-kandy-burst",
          style: {
            left: BURST_SPOTS[i][0] + "%",
            top: BURST_SPOTS[i][1] + "%",
            animationDelay: (i % 4) * 90 + "ms",
          },
        },
        "✦",
      ),
    );
  }
  return h("div", { key: "burstwrap", style: { position: "absolute", inset: 0, pointerEvents: "none" } }, out);
}
