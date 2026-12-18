import { TEMPER_NEUTRAL } from "./growth.js";
import { makeRand } from "../utils/random.js";

// ---------------------------------------------------------------------------
// Additive parts — style fixed by the lineage, presence/size by growth.
// Placement seeds are lineage-stable per element index, so marking #1 stays
// put when marking #2 appears.
// ---------------------------------------------------------------------------

function eyeAt(h, rand, cx, cy, r, style, key, temper) {
  var out = [];
  if (style !== "dot") {
    out.push(h("circle", { key: key + "w", cx: cx, cy: cy, r: r, fill: "#ffffff" }));
  }
  // The pupil rides a gaze offset (--kandy-gx/--kandy-gy, set on the card
  // from the pointer) scaled by this eye's radius, so every archetype and
  // eye size tracks proportionally. Blink keeps its own transform on the
  // element; gaze is a translate composed in the same transform list.
  out.push(
    h("circle", {
      key: key + "p",
      cx: cx + rand(-0.6, 0.6),
      cy: cy,
      r: style === "dot" ? r * 0.55 : r * 0.45,
      fill: "#26232e",
      className: "kandev-kandy-blink kandev-kandy-pupil",
      style: {
        transformBox: "fill-box",
        transformOrigin: "center",
        "--kandy-gr": (r * 0.34).toFixed(2) + "px",
      },
    }),
  );
  if (temper && temper.beloved) {
    // Beloved: brighter eye highlights — a little extra sparkle.
    out.push(
      h("circle", {
        key: key + "gl",
        cx: cx - r * 0.22,
        cy: cy - r * 0.26,
        r: Math.max(r * 0.22, 0.7),
        fill: "#ffffff",
        opacity: 0.95,
      }),
    );
  }
  if (temper && temper.sign < 0 && style !== "sleepy") {
    // Wary/fearful: guarded, flattened eyes — a straight upper lid.
    var lidY = cy - r * (temper.strong ? 0.15 : 0.4);
    out.push(
      h("line", {
        key: key + "guard",
        x1: cx - r,
        y1: lidY,
        x2: cx + r,
        y2: lidY,
        stroke: "#26232e",
        strokeWidth: 1.4,
      }),
    );
  }
  if (style === "sleepy") {
    out.push(
      h("path", {
        key: key + "lid",
        d: "M" + (cx - r) + " " + (cy - r * 0.4) + " Q" + cx + " " + (cy - r * 1.1) + " " + (cx + r) + " " + (cy - r * 0.4),
        stroke: "#26232e",
        strokeWidth: 1.6,
        fill: "none",
      }),
    );
  }
  return out;
}

// sleepFaceParts — the asleep face: eyes as soft closed lids (no whites,
// no pupils — so there is no blink animation to suppress), a tiny relaxed
// mouth, the usual blush. Replaces the whole awake face while sleeping.
function sleepFaceParts(h, C, head, g, sty) {
  var out = [];
  var eyeR = (sty.eyeStyle === "wide" ? 4.8 : 3.9) * Math.min(head.r / 10, 1.4);
  function closedLid(cx, key) {
    return h("path", {
      key: key,
      d:
        "M" + (cx - eyeR) + " " + head.cy + " Q" + cx + " " + (head.cy + eyeR * 0.9) + " " + (cx + eyeR) + " " + head.cy,
      stroke: "#26232e",
      strokeWidth: 1.7,
      strokeLinecap: "round",
      fill: "none",
    });
  }
  var count = head.alien && g.stage >= 2 ? sty.alienEyes : 2;
  if (count === 2) {
    var dx = head.r * 0.5;
    out.push(closedLid(head.cx - dx, "slpL"), closedLid(head.cx + dx, "slpR"));
  } else {
    for (var i = 0; i < count; i++) {
      var t = i / (count - 1) - 0.5;
      out.push(closedLid(head.cx + t * head.r * 1.3, "slp" + i));
    }
  }
  if (g.mouth) {
    out.push(
      h("ellipse", {
        key: "mouth",
        cx: head.cx,
        cy: head.cy + head.r * 0.55,
        rx: 1.7,
        ry: 1.1,
        fill: C.dark,
        opacity: 0.85,
      }),
    );
  }
  if (g.blush) {
    out.push(
      h("circle", { key: "blushL", cx: head.cx - head.r * 0.85, cy: head.cy + head.r * 0.35, r: 2.4, fill: "#ff8fa3", opacity: 0.5 }),
      h("circle", { key: "blushR", cx: head.cx + head.r * 0.85, cy: head.cy + head.r * 0.35, r: 2.4, fill: "#ff8fa3", opacity: 0.5 }),
    );
  }
  return out;
}

// gazeAmpFor — how hard the eyes follow the pointer, by trust band. A
// beloved kandy glances (soft, unbothered); a fearful one tracks your hand
// almost fully. Neutral sits in between. Unit scalar in [0,1].
var GAZE_AMP_BY_BAND = {
  beloved: 0.55,
  content: 0.7,
  neutral: 0.8,
  wary: 0.95,
  fearful: 1,
};
export function gazeAmpFor(band) {
  var a = GAZE_AMP_BY_BAND[band];
  return a === undefined ? GAZE_AMP_BY_BAND.neutral : a;
}

// These layers live in the body's own coordinate system. Even a small,
// mirrored or sleeping Kandy holds the cookie against its actual mouth.
export function snackParts(h, C, head, seq) {
  function chip(x, y, r) {
    return h("circle", { cx: x, cy: y, r: r, fill: "#683626" });
  }
  function paw(x) {
    return h("g", { transform: "translate(" + x + " 6)" },
      h("ellipse", { rx: 4.7, ry: 3.8, fill: C.body, stroke: C.dark, strokeWidth: 1.4 }),
      h("path", { d: "M-2 -1Q0 -3 2 -1", stroke: C.light, strokeWidth: 1.2, fill: "none" }));
  }
  var y = head.cy + head.r * 0.55 + 1;
  return h("g", { key: "snack" + seq, transform: "translate(" + head.cx + " " + y + ") scale(" + Math.min(1.25, head.r / 14) + ")" },
    h("g", { className: "kc-cheeks" },
      h("ellipse", { cx: -10, rx: 4.5, ry: 3.1, fill: "#ff9394" }),
      h("ellipse", { cx: 10, rx: 4.5, ry: 3.1, fill: "#ff9394" })),
    h("g", { className: "kc-jaw" },
      h("ellipse", { rx: 6.4, ry: 5.2, fill: "#48212e", stroke: C.dark, strokeWidth: 1.2 }),
      h("ellipse", { cy: 2.6, rx: 4, ry: 1.9, fill: "#ff8c94" })),
    h("g", { className: "kc-hold" },
      h("g", { className: "kc-cookie", fill: "#ffbd56", stroke: "#814025", strokeWidth: 1.35 },
        // The edge left after the first bite has three tooth marks.
        h("path", { d: "M-8 -4Q-4 0 -2 -3Q1 1 4 -3Q7 -2 8 -5A9.2 9.2 0 1 1 -8 -4Z" }),
        h("g", { className: "kc-bite" },
          h("path", { d: "M-8 -4A9.2 9.2 0 0 1 8 -5L7 0H-7Z", stroke: "none" }),
          h("path", { d: "M-8 -4A9.2 9.2 0 0 1 8 -5", fill: "none" }),
          chip(-3, -5, 1.2), chip(3, -6, 1)),
        chip(0, 4.7, 1.2), chip(5, 1, 1.3), chip(-4, 0, 1.1)),
      paw(-8), paw(8)));
}

// Reuse the silhouette for the moving waterline. Only the body gets
// a blue wash, keeping the eyes, glasses, furniture and habitat clear.
export function waterParts(h, body, seq) {
  var head = body.head;
  var top = body.top;
  var drops = [-0.96, 0.12, 0.98].map(function (dx, i) {
    return h("g", { key: i, transform: "translate(" + (head.cx + dx * head.r) + " " + (head.cy - head.r * 0.55) + ")" },
      h("g", { className: "kc-bead", style: { animationDelay: 820 + i * 320 + "ms" } },
        h("path", { d: "M0 -5Q-6 3 0 3Q6 3 0 -5Z", fill: "#37b8fc", stroke: "#ddfaff", strokeWidth: 1 }),
        h("circle", { cx: -1, r: 0.85, fill: "#fff" })));
  });
  return h("g", { key: "wet" + seq, strokeLinecap: "round" },
    h("g", { className: "kc-wash" }, body.parts),
    h("g", { transform: "translate(" + top.x + " " + (top.y + 3) + ") scale(" + head.r / 17 + ")" },
      h("g", { className: "kc-runoff" },
        h("path", { d: "M-16 7Q-12 0 -6 0Q0 -5 7 0Q14 1 16 8Q16 14 13 10L11 6Q7 3 5 6V12Q3 16 1 12V6Q-3 3 -6 7Q-10 9 -10 6Q-12 5 -13 9Q-17 13 -16 7Z",
          fill: "#48bffc", stroke: "#b3efff", strokeWidth: 1 }),
        h("path", { d: "M-10 3Q-6 0 -2 1M4 2L8 3", stroke: "#fff", strokeWidth: 1.6, fill: "none" }))),
    drops);
}

export function faceParts(h, lineage, C, head, g, sty, mood, temper, sleep, reaction, seq) {
  if (sleep === "asleep") return sleepFaceParts(h, C, head, g, sty);
  var rand = makeRand(lineage, 30);
  var out = [];
  // Mood + temperament overlays are render-time only: they restyle the
  // face, they never touch DNA or growth. bored = half-lowered lids;
  // sad/gloomy = lids + frown + a single teardrop; wary/fearful =
  // guarded eyes + default frown + drooped tufts; beloved = rosier
  // cheeks + brighter highlights.
  temper = temper || TEMPER_NEUTRAL;
  var droopy = mood === "sad" || mood === "gloomy";
  var style = g.stage <= 1 ? "dot" : sty.eyeStyle;
  if (mood === "bored" || droopy) style = "sleepy";
  var eyeR =
    (style === "wide" ? 4.8 : 3.9) *
    Math.min(head.r / 10, 1.4) *
    (mood === "bored" || droopy ? 0.85 : 1) *
    (temper.sign < 0 ? (temper.strong ? 0.8 : 0.9) : 1);
  var count = head.alien && g.stage >= 2 ? sty.alienEyes : 2;
  var eyeSpots = [];
  if (count === 2) {
    var dx = head.r * 0.5;
    eyeSpots.push({ cx: head.cx - dx, cy: head.cy, r: eyeR, key: "eyeL" });
    eyeSpots.push({ cx: head.cx + dx, cy: head.cy, r: eyeR, key: "eyeR" });
    out = out.concat(eyeAt(h, rand, eyeSpots[0].cx, head.cy, eyeR, style, "eyeL", temper));
    out = out.concat(eyeAt(h, rand, eyeSpots[1].cx, head.cy, eyeR, style, "eyeR", temper));
  } else {
    for (var i = 0; i < count; i++) {
      var t = i / (count - 1) - 0.5;
      var spot = {
        cx: head.cx + t * head.r * 1.3,
        cy: head.cy - Math.abs(t) * 3 - (i % 2) * 2,
        r: eyeR * (0.7 + rand(0, 0.4)),
        key: "eye" + i,
      };
      eyeSpots.push(spot);
      out = out.concat(eyeAt(h, rand, spot.cx, spot.cy, spot.r, style, spot.key, temper));
    }
  }

  if (reaction) {
    out = [h("g", { key: "eyes" + seq, className: reaction === "wet" ? "kc-flinch" : "kc-eating" }, out)];
  }
  if (sleep === "grumpy") {
    // Half-woken grumpy squint: a heavy body-colored upper lid sags over
    // each eye, its dark edge drooping across most of the pupil.
    eyeSpots.forEach(function (sp) {
      out.push(
        h("path", {
          key: sp.key + "gdome",
          d:
            "M" + (sp.cx - sp.r) + " " + (sp.cy + sp.r * 0.05) + " Q" + sp.cx + " " + (sp.cy - sp.r * 1.4) + " " + (sp.cx + sp.r) + " " + (sp.cy + sp.r * 0.05) + " Z",
          fill: C.body,
        }),
        h("path", {
          key: sp.key + "gedge",
          d:
            "M" + (sp.cx - sp.r) + " " + (sp.cy + sp.r * 0.05) + " Q" + sp.cx + " " + (sp.cy + sp.r * 0.4) + " " + (sp.cx + sp.r) + " " + (sp.cy + sp.r * 0.05),
          stroke: "#26232e",
          strokeWidth: 1.5,
          strokeLinecap: "round",
          fill: "none",
        }),
      );
    });
  }

  if (droopy) {
    out.push(
      h("ellipse", {
        key: "tear",
        cx: head.cx - head.r * 0.5 - 1,
        cy: head.cy + eyeR + 4,
        rx: 1.3,
        ry: 2,
        fill: "#7fd7ff",
        opacity: 0.9,
      }),
    );
  }

  if (g.mouth && reaction !== "eat") {
    var mouthY = head.cy + head.r * 0.55;
    var mw = head.r * 0.55;
    // Wary/fearful default to a slight frown even in an okay mood; so does
    // a kandy grumpily half-woken from its sleep.
    var mouth = droopy || temper.sign < 0 || sleep === "grumpy" ? "frown" : sty.mouthStyle;
    if (mouth === "frown") {
      out.push(
        h("path", {
          key: "mouth",
          d: "M" + (head.cx - mw) + " " + (mouthY + 2) + " Q" + head.cx + " " + (mouthY - 3.5) + " " + (head.cx + mw) + " " + (mouthY + 2),
          stroke: C.dark,
          strokeWidth: 2,
          strokeLinecap: "round",
          fill: "none",
        }),
      );
    } else if (mouth === "smile") {
      out.push(h("path", { key: "mouth", d: "M" + (head.cx - mw) + " " + mouthY + " Q" + head.cx + " " + (mouthY + 5) + " " + (head.cx + mw) + " " + mouthY, stroke: C.dark, strokeWidth: 2, strokeLinecap: "round", fill: "none" }));
    } else if (mouth === "open") {
      out.push(h("ellipse", { key: "mouth", cx: head.cx, cy: mouthY + 1, rx: mw * 0.6, ry: 3, fill: C.dark }));
    } else if (mouth === "fang") {
      out.push(
        h("path", { key: "mouth", d: "M" + (head.cx - mw) + " " + mouthY + " Q" + head.cx + " " + (mouthY + 5) + " " + (head.cx + mw) + " " + mouthY, stroke: C.dark, strokeWidth: 2, strokeLinecap: "round", fill: "none" }),
        h("path", { key: "fang", d: "M" + (head.cx + mw * 0.4) + " " + (mouthY + 1.5) + " l2.4 4 l2.4 -4.6 Z", fill: "#ffffff", stroke: C.dark, strokeWidth: 0.6 }),
      );
    } else {
      out.push(h("path", { key: "mouth", d: "M" + (head.cx - mw) + " " + (mouthY + 1) + " q" + mw / 3 + " 3 " + (mw * 2) / 3 + " 0 q" + mw / 3 + " -3 " + (mw * 2) / 3 + " 0", stroke: C.dark, strokeWidth: 1.8, strokeLinecap: "round", fill: "none" }));
    }
  }
  if (g.blush || temper.beloved) {
    // Beloved kandys get rosier, bigger cheeks — even before the blush
    // growth unlock.
    var blushR = temper.beloved ? 3.1 : 2.4;
    var blushO = temper.beloved ? 0.72 : 0.5;
    var blushFill = temper.beloved ? "#ff7f9c" : "#ff8fa3";
    out.push(
      h("circle", { key: "blushL", cx: head.cx - head.r * 0.85, cy: head.cy + head.r * 0.35, r: blushR, fill: blushFill, opacity: blushO }),
      h("circle", { key: "blushR", cx: head.cx + head.r * 0.85, cy: head.cy + head.r * 0.35, r: blushR, fill: blushFill, opacity: blushO }),
    );
  }
  if (g.tufts) {
    // Droopy ears when sad/gloomy — or when the kandy is wary/fearful.
    var tuftDown = droopy || temper.sign < 0;
    var tuftDy = tuftDown ? 3 : -3;
    out.push(
      h("path", { key: "tuftL", d: "M" + (head.cx - head.r) + " " + (head.cy - head.r * 0.6) + " l-4 " + tuftDy + " l1.5 " + (tuftDown ? -4.5 : 4.5) + " Z", fill: C.light, stroke: C.dark, strokeWidth: 0.8 }),
      h("path", { key: "tuftR", d: "M" + (head.cx + head.r) + " " + (head.cy - head.r * 0.6) + " l4 " + tuftDy + " l-1.5 " + (tuftDown ? -4.5 : 4.5) + " Z", fill: C.light, stroke: C.dark, strokeWidth: 0.8 }),
    );
  }
  return out;
}
