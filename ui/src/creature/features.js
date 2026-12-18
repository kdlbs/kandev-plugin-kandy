import { sparkleShape } from "./effects.js";
import { TEMPER_NEUTRAL } from "./growth.js";
import { makeRand } from "../utils/random.js";

export function markingParts(h, lineage, C, region, g, sty) {
  var out = [];
  for (var i = 0; i < g.markings; i++) {
    var r = makeRand(lineage, 40 + i);
    var mx = region.cx + r(-region.rx, region.rx) * 0.8;
    var my = region.cy + r(-region.ry, region.ry) * 0.8;
    if (sty.markingStyle === "spots") {
      out.push(h("circle", { key: "mark" + i, cx: mx, cy: my, r: r(1.8, 3.2), fill: C.dark, opacity: 0.5 }));
    } else if (sty.markingStyle === "stripes") {
      out.push(
        h("path", {
          key: "mark" + i,
          d: "M" + (mx - 4) + " " + my + " Q" + mx + " " + (my + r(-3, 3)) + " " + (mx + 4) + " " + my,
          stroke: C.dark,
          strokeWidth: 1.8,
          strokeLinecap: "round",
          fill: "none",
          opacity: 0.55,
        }),
      );
    } else {
      out.push(h("ellipse", { key: "mark" + i, cx: mx, cy: my, rx: r(2.5, 4.5), ry: r(1.8, 3), fill: C.light, opacity: 0.8 }));
    }
  }
  return out;
}

export function hornParts(h, lineage, C, top, g, sty, mood, temper) {
  if (g.horns <= 0) return [];
  temper = temper || TEMPER_NEUTRAL;
  var rand = makeRand(lineage, 32);
  // Horns grow at each unlock; a beloved kandy carries them perkier.
  var s = (0.7 + g.horns * 0.3) * (temper.beloved ? 1.18 : 1);
  var droopy = mood === "sad" || mood === "gloomy" || temper.sign < 0;
  var out = [];
  var x = top.x;
  var y = top.y;
  if (sty.hornStyle === "antenna" && droopy) {
    // The antenna wilts when the kandy is sad.
    var wiltX = x + 7;
    out.push(
      h("path", { key: "antline", d: "M" + x + " " + (y + 1) + " Q" + (x + 3) + " " + (y - 8 * s) + " " + wiltX + " " + (y - 3), stroke: C.dark, strokeWidth: 2, fill: "none" }),
      h("circle", { key: "antball", cx: wiltX + 1, cy: y - 1.5, r: 2 + s * 0.8, fill: C.accent }),
    );
    return out;
  }
  if (sty.hornStyle === "nubs") {
    out.push(
      h("circle", { key: "nubL", cx: x - 7, cy: y - 2 * s, r: 2 + s, fill: C.accent, stroke: C.dark, strokeWidth: 1 }),
      h("circle", { key: "nubR", cx: x + 7, cy: y - 2 * s, r: 2 + s, fill: C.accent, stroke: C.dark, strokeWidth: 1 }),
    );
  } else if (sty.hornStyle === "curved") {
    out.push(
      h("path", { key: "hornL", d: "M" + (x - 8) + " " + (y + 2) + " Q" + (x - 8 - 7 * s) + " " + (y - 10 * s) + " " + (x - 9) + " " + (y - 13 * s), stroke: C.dark, strokeWidth: 3.4, strokeLinecap: "round", fill: "none" }),
      h("path", { key: "hornR", d: "M" + (x + 8) + " " + (y + 2) + " Q" + (x + 8 + 7 * s) + " " + (y - 10 * s) + " " + (x + 9) + " " + (y - 13 * s), stroke: C.dark, strokeWidth: 3.4, strokeLinecap: "round", fill: "none" }),
    );
  } else if (sty.hornStyle === "antlers") {
    out.push(
      h("path", { key: "antL", d: "M" + (x - 7) + " " + (y + 1) + " l-3 " + -9 * s + " m3 " + 4 * s + " l-6 " + -3 * s + " m3 -1 l-1 " + -6 * s, stroke: C.dark, strokeWidth: 2, strokeLinecap: "round", fill: "none" }),
      h("path", { key: "antR", d: "M" + (x + 7) + " " + (y + 1) + " l3 " + -9 * s + " m-3 " + 4 * s + " l6 " + -3 * s + " m-3 -1 l1 " + -6 * s, stroke: C.dark, strokeWidth: 2, strokeLinecap: "round", fill: "none" }),
    );
  } else if (sty.hornStyle === "uni") {
    out.push(h("path", { key: "uni", d: "M" + (x - 3) + " " + (y + 1) + " L" + x + " " + (y - 11 * s) + " L" + (x + 3) + " " + (y + 1) + " Z", fill: C.accent, stroke: C.dark, strokeWidth: 1.2 }));
  } else {
    var tip = x + rand(-4, 4);
    out.push(
      h("line", { key: "antline", x1: x, y1: y + 1, x2: tip, y2: y - 11 * s, stroke: C.dark, strokeWidth: 2 }),
      h("circle", { key: "antball", cx: tip, cy: y - 12 * s, r: 2 + s * 0.8, fill: C.accent }),
    );
  }
  return out;
}

export function tailPartsFor(h, C, g, sty, temper) {
  if (g.tail <= 0) return [];
  // Tail grows at each unlock; beloved kandys hold it perkier.
  var s = (0.6 + g.tail * 0.35) * (temper && temper.beloved ? 1.15 : 1);
  if (sty.tailStyle === "curl") {
    return [
      h("path", {
        key: "tail",
        d: "M74 78 Q" + (74 + 12 * s) + " " + (78 - 6 * s) + " " + (74 + 10 * s) + " " + (78 - 16 * s) + " Q" + (74 + 8 * s) + " " + (78 - 23 * s) + " " + (74 + 2 * s) + " " + (78 - 20 * s),
        stroke: C.dark,
        strokeWidth: 3.4,
        strokeLinecap: "round",
        fill: "none",
      }),
    ];
  }
  if (sty.tailStyle === "spike") {
    return [h("path", { key: "tail", d: "M73 78 L" + (73 + 15 * s) + " " + (78 - 8 * s) + " L78 82 Z", fill: C.accent, stroke: C.dark, strokeWidth: 1.4 })];
  }
  return [
    h("circle", { key: "tail1", cx: 79, cy: 74, r: 3.4 + 1.6 * s, fill: C.light, stroke: C.dark, strokeWidth: 1.2 }),
    h("circle", { key: "tail2", cx: 79 + 6 * s, cy: 74 - 4 * s, r: 2.2 + 1.2 * s, fill: C.light, stroke: C.dark, strokeWidth: 1 }),
  ];
}

// temperVariant — the metamorphosis conditioning: at maturity stages
// (levels 12/30/55/80) the stage-styled details pick a "kind" (softer,
// rounder) or "wary" (sharper, scruffier) variant from the CURRENT
// temperament sign at render time. Redemption visibly softens the
// creature; neglect roughens it. Sits above the body, under markings/face.
export function temperVariant(h, lineage, C, body, g, temper) {
  if (g.stage < 2 || temper.sign === 0) return [];
  var out = [];
  if (temper.sign < 0) {
    // Wary variant: scruffy spikes along the crown.
    var rs = makeRand(lineage, 78);
    var n = temper.strong ? 4 : 3;
    for (var i = 0; i < n; i++) {
      var px = body.top.x - 8 + (i * 16) / (n - 1) + rs(-1.5, 1.5);
      var py = body.top.y + 2 + rs(0, 1.5);
      out.push(
        h("path", {
          key: "scruff" + i,
          d: "M" + (px - 2.2) + " " + py + " L" + px + " " + (py - 4.6 - rs(0, 2)) + " L" + (px + 2.2) + " " + py + " Z",
          fill: C.dark,
          opacity: 0.8,
        }),
      );
    }
  } else {
    // Kind variant: a soft, rounder warm sheen around the head.
    out.push(
      h("ellipse", {
        key: "kindsheen",
        cx: body.head.cx,
        cy: body.head.cy - body.head.r * 0.3,
        rx: body.head.r * 1.5,
        ry: body.head.r * 1.1,
        fill: C.light,
        opacity: 0.16,
      }),
      h("ellipse", {
        key: "kindsheen2",
        cx: body.head.cx - body.head.r * 0.4,
        cy: body.head.cy - body.head.r * 0.6,
        rx: body.head.r * 0.5,
        ry: body.head.r * 0.28,
        fill: "#ffffff",
        opacity: 0.28,
      }),
    );
  }
  return out;
}

// temperScar — one small permanent mark, placed deterministically from the
// lineage seed, shown forever regardless of the current band.
export function temperScar(h, lineage, C, body, temper) {
  if (!temper.scarred) return [];
  var r = makeRand(lineage, 77);
  var sx = body.mark.cx + r(-0.5, 0.5) * body.mark.rx;
  var sy = body.mark.cy + r(-0.5, 0.5) * body.mark.ry;
  var rot = (r(-0.5, 0.5) * 44).toFixed(1);
  return [
    h(
      "g",
      { key: "scar", transform: "rotate(" + rot + " " + sx + " " + sy + ")", opacity: 0.85 },
      h("line", { key: "scarline", x1: sx - 3.4, y1: sy, x2: sx + 3.4, y2: sy, stroke: C.dark, strokeWidth: 1.3, strokeLinecap: "round" }),
      h("line", { key: "scart1", x1: sx - 1.8, y1: sy - 1.6, x2: sx - 1.8, y2: sy + 1.6, stroke: C.dark, strokeWidth: 1 }),
      h("line", { key: "scart2", x1: sx, y1: sy - 1.6, x2: sx, y2: sy + 1.6, stroke: C.dark, strokeWidth: 1 }),
      h("line", { key: "scart3", x1: sx + 1.8, y1: sy - 1.6, x2: sx + 1.8, y2: sy + 1.6, stroke: C.dark, strokeWidth: 1 }),
    ),
  ];
}

// counterfeitPatchAt — the stitched fabric patch itself: a slightly
// off-color square sewn on with little cross-stitch x's over a dashed
// border. Deliberately NOT the scar's single stitched line — this mark
// means "this body replaced one the audit rejected". Fixed fabric colors
// so the patch reads as foreign on every body color and on the eggshell.
function counterfeitPatchAt(h, cx, cy, rot, size) {
  var half = size / 2;
  var st = "#7a6852";
  var parts = [
    h("rect", {
      key: "cftfabric",
      x: cx - half,
      y: cy - half,
      width: size,
      height: size,
      fill: "#cdbd9d",
      stroke: st,
      strokeWidth: 0.8,
      strokeDasharray: "1.5 1.1",
    }),
  ];
  var edges = [
    [cx - half, cy],
    [cx + half, cy],
    [cx, cy - half],
    [cx, cy + half],
  ];
  for (var i = 0; i < edges.length; i++) {
    var ex = edges[i][0];
    var ey = edges[i][1];
    parts.push(
      h("line", { key: "cftx" + i + "a", x1: ex - 1, y1: ey - 1, x2: ex + 1, y2: ey + 1, stroke: st, strokeWidth: 0.7 }),
      h("line", { key: "cftx" + i + "b", x1: ex - 1, y1: ey + 1, x2: ex + 1, y2: ey - 1, stroke: st, strokeWidth: 0.7 }),
    );
  }
  return h("g", { key: "cftpatch", transform: "rotate(" + rot + " " + cx + " " + cy + ")", opacity: 0.95 }, parts);
}

// counterfeitPatch — the permanent tamper mark (v0.9.0). A rebirthed
// counterfeit kandy wears the stitched patch, placed deterministically from
// the lineage seed, at every band, mood and level forever — chip portrait
// and Photo Booth included. Subtle at a glance, unmistakable on inspection.
export function counterfeitPatch(h, lineage, body, temper) {
  if (!temper.counterfeit) return [];
  var r = makeRand(lineage, 78);
  var cx = body.mark.cx + r(-0.55, 0.55) * body.mark.rx;
  var cy = body.mark.cy + r(-0.55, 0.55) * body.mark.ry;
  return [counterfeitPatchAt(h, cx, cy, (r(-0.5, 0.5) * 40).toFixed(1), 6)];
}

// counterfeitEggPatch — even the egg wears the mark: a counterfeit rebirth
// hatches from a shell that was visibly patched on day one.
export function counterfeitEggPatch(h, lineage) {
  var r = makeRand(lineage, 78);
  return [counterfeitPatchAt(h, 50 + r(-7, 7), 62 + r(-6, 8), (r(-0.5, 0.5) * 40).toFixed(1), 5)];
}

export function wingParts(h, C, top, g) {
  if (g.wings <= 0) return [];
  var s = 0.6 + g.wings * 0.4; // wings grow
  var y = top.y + 16;
  return [
    h("ellipse", { key: "wingL", cx: 30, cy: y, rx: 12 * s, ry: 5 * s, fill: C.accent, opacity: 0.75, transform: "rotate(-32 30 " + y + ")" }),
    h("ellipse", { key: "wingR", cx: 70, cy: y, rx: 12 * s, ry: 5 * s, fill: C.accent, opacity: 0.75, transform: "rotate(32 70 " + y + ")" }),
  ];
}

export function prestigeInBody(h, C, top, g) {
  var out = [];
  if (g.gem) {
    out.push(h("path", { key: "chestgem", d: "M50 68 l3.2 4 L50 76 l-3.2 -4 Z", fill: C.accent, stroke: C.dark, strokeWidth: 1 }));
  }
  if (g.crown >= 1) {
    var cs = g.crown >= 2 ? 1.45 : 1;
    var y = top.y - 4;
    out.push(
      h("path", {
        key: "crown",
        d:
          "M" + (top.x - 7 * cs) + " " + y + " L" + (top.x - 7 * cs) + " " + (y - 5 * cs) +
          " L" + (top.x - 2.5 * cs) + " " + (y - 1.5 * cs) + " L" + top.x + " " + (y - 7 * cs) +
          " L" + (top.x + 2.5 * cs) + " " + (y - 1.5 * cs) + " L" + (top.x + 7 * cs) + " " + (y - 5 * cs) +
          " L" + (top.x + 7 * cs) + " " + y + " Z",
        fill: "#ffd166",
        stroke: "#c9971f",
        strokeWidth: 1.1,
      }),
    );
    if (g.crown >= 2) {
      out.push(
        h("circle", { key: "jewel1", cx: top.x, cy: y - 2.4, r: 1.5, fill: "#e6544f" }),
        h("circle", { key: "jewel2", cx: top.x - 4.6, cy: y - 1.6, r: 1.1, fill: "#3f7dd6" }),
        h("circle", { key: "jewel3", cx: top.x + 4.6, cy: y - 1.6, r: 1.1, fill: "#3f9c5f" }),
      );
    }
  }
  if (g.halo) {
    out.push(h("ellipse", { key: "halo", cx: top.x, cy: top.y - (g.crown >= 2 ? 19 : 15), rx: 11, ry: 3.2, fill: "none", stroke: "#ffe9a3", strokeWidth: 2, opacity: 0.95 }));
  }
  if (g.starDiadem) {
    // Endgame prestige: an arc of floating stars above the halo.
    var dy = top.y - (g.crown >= 2 ? 27 : 23);
    for (var dIdx = 0; dIdx < 5; dIdx++) {
      var dAng = Math.PI * (0.2 + (0.6 * dIdx) / 4);
      out.push(
        sparkleShape(h, "diadem" + dIdx, top.x - Math.cos(dAng) * 14, dy - Math.sin(dAng) * 6, dIdx === 2 ? 2.6 : 1.8, "#ffffff", 0.95),
      );
    }
  }
  return out;
}
