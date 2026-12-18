import { h0 } from "./jsx.js";

export function stars(rand, count, tint) {
  var out = [];
  for (var i = 0; i < count; i++) {
    out.push(
      h0("circle", { key: "star" + i, cx: rand(0, 240), cy: rand(0, 90), r: rand(0.4, 1.5), fill: tint || "#ffffff", opacity: rand(0.4, 1) }),
    );
  }
  return out;
}

function rocks(rand, count, fill) {
  var out = [];
  for (var i = 0; i < count; i++) {
    var x = rand(10, 230);
    out.push(h0("ellipse", { key: "rock" + i, cx: x, cy: rand(110, 118), rx: rand(4, 10), ry: rand(2, 4), fill: fill, opacity: 0.8 }));
  }
  return out;
}

export function grassBlades(rand, count, stroke) {
  var out = [];
  for (var i = 0; i < count; i++) {
    var x = rand(4, 236);
    out.push(
      h0("path", {
        key: "grass" + i,
        d: "M" + x + " 120 Q" + (x + rand(-3, 3)) + " " + rand(104, 112) + " " + (x + rand(-1, 1)) + " " + rand(100, 108),
        stroke: stroke,
        strokeWidth: 1.6,
        fill: "none",
        opacity: 0.8,
      }),
    );
  }
  return out;
}

export function treeProps(rand, count, fill) {
  var out = [];
  for (var i = 0; i < count; i++) {
    var x = rand(10, 230);
    var w = rand(10, 18);
    var ht = rand(22, 42);
    out.push(h0("path", { key: "tree" + i, d: "M" + x + " 120 L" + (x + w / 2) + " " + (120 - ht) + " L" + (x + w) + " 120 Z", fill: fill, opacity: rand(0.6, 0.95) }));
  }
  return out;
}

export function flowerDots(rand, count) {
  var out = [];
  var colors = ["#ff8fa3", "#ffd166", "#c792ea"];
  for (var i = 0; i < count; i++) {
    out.push(h0("circle", { key: "flower" + i, cx: rand(8, 232), cy: rand(106, 118), r: rand(1.2, 2.2), fill: colors[i % 3], opacity: 0.95 }));
  }
  return out;
}

export function fireflies(rand, count) {
  var out = [];
  for (var i = 0; i < count; i++) {
    out.push(h0("circle", { key: "fly" + i, cx: rand(10, 230), cy: rand(20, 100), r: rand(1, 2), fill: "#ffe9a3", opacity: rand(0.5, 1) }));
  }
  return out;
}

export function waves(rand, count) {
  var out = [];
  for (var i = 0; i < count; i++) {
    var y = 74 + i * (40 / Math.max(count, 1));
    out.push(
      h0("path", {
        key: "wave" + i,
        d: "M-5 " + y + " Q 30 " + (y - rand(2, 5)) + " 60 " + y + " T 125 " + y + " T 190 " + y + " T 255 " + y,
        stroke: "#dff2fb",
        strokeWidth: 1.4,
        fill: "none",
        opacity: 0.5,
      }),
    );
  }
  return out;
}

export function bubbles(rand, count) {
  var out = [];
  for (var i = 0; i < count; i++) {
    out.push(h0("circle", { key: "bub" + i, cx: rand(10, 230), cy: rand(8, 100), r: rand(1, 3.4), fill: "none", stroke: "#bfe7ff", strokeWidth: 1, opacity: rand(0.4, 0.9) }));
  }
  return out;
}

export function coral(rand, count) {
  var out = [];
  var colors = ["#ff8f6b", "#ff5fd2", "#ffd166"];
  for (var i = 0; i < count; i++) {
    var x = rand(10, 230);
    out.push(
      h0("path", {
        key: "coral" + i,
        d: "M" + x + " 120 Q" + (x - 4) + " " + rand(102, 110) + " " + x + " " + rand(94, 102) + " M" + x + " 120 Q" + (x + 5) + " " + rand(104, 112) + " " + (x + 3) + " " + rand(98, 106),
        stroke: colors[i % 3],
        strokeWidth: 2.4,
        strokeLinecap: "round",
        fill: "none",
        opacity: 0.85,
      }),
    );
  }
  return out;
}

export function hills(rand, count, fill) {
  var out = [];
  for (var i = 0; i < count; i++) {
    var x = rand(-20, 180);
    out.push(h0("path", { key: "hill" + i, d: "M" + x + " 120 Q" + (x + 45) + " " + rand(72, 92) + " " + (x + 90) + " 120 Z", fill: fill, opacity: 0.7 }));
  }
  return out;
}

export function mountains(rand, count, fill, withCaps) {
  var out = [];
  var x = -10;
  var i = 0;
  while (x < 230 && i < count) {
    var w = rand(60, 110);
    var peak = rand(18, 42);
    out.push(h0("path", { key: "mtn" + i, d: "M" + x + " 120 L" + (x + w / 2) + " " + peak + " L" + (x + w) + " 120 Z", fill: fill, opacity: 0.85 }));
    if (withCaps) {
      out.push(
        h0("path", {
          key: "mcap" + i,
          d: "M" + (x + w / 2 - 9) + " " + (peak + 12) + " L" + (x + w / 2) + " " + peak + " L" + (x + w / 2 + 9) + " " + (peak + 12) + " Z",
          fill: "#eef2fb",
          opacity: 0.95,
        }),
      );
    }
    x += w * 0.7;
    i++;
  }
  return out;
}

export function auroraRibbons(rand, count) {
  var out = [];
  for (var i = 0; i < count; i++) {
    var y = 14 + i * 14;
    out.push(
      h0("path", {
        key: "aur" + i,
        d: "M-10 " + (y + rand(0, 8)) + " Q 60 " + (y - rand(6, 16)) + " 120 " + (y + rand(0, 10)) + " T 250 " + (y - rand(0, 10)),
        stroke: i % 2 === 0 ? "#57f2b8" : "#7fd7ff",
        strokeWidth: rand(4, 8),
        strokeLinecap: "round",
        fill: "none",
        opacity: 0.35,
      }),
    );
  }
  return out;
}

// --- Early-scene furniture (phases 0-1) -----------------------------------
// Low levels used to render as a flat mud gradient with smudges. These
// helpers keep the scenes modest but pleasant: a soft dawn ground plane with
// a real horizon, a pale sun, and 2-4 tiny details with highlight + contact
// shadow so they read as objects. Still strictly less rich than phase 2+.

export function earlyGround(rand, far, near, haze) {
  var j = rand(-2, 2);
  var farTop =
    "M-5 " + (95 + j) + " Q60 " + (91 + j) + " 120 " + (93.5 + j) + " T 245 " + (92.5 + j);
  return [
    h0("path", { key: "gfar", d: farTop + " L245 125 L-5 125 Z", fill: far }),
    h0("path", { key: "ghaze", d: farTop, stroke: haze, strokeWidth: 2.4, fill: "none", opacity: 0.7 }),
    h0("path", {
      key: "gnear",
      d: "M-5 " + (106 + j) + " Q80 " + (102 + j) + " 160 " + (104.5 + j) + " T 245 " + (103.5 + j) + " L245 125 L-5 125 Z",
      fill: near,
      opacity: 0.9,
    }),
  ];
}

// At night the sun simply isn't drawn — sceneFor layers the moon on top of
// the night wash instead, so it glows over the tint rather than under it.
export function sunDisc(dayPhase, cx, cy, r, core, halo) {
  if (dayPhase === "night") return [];
  return [
    h0("circle", { key: "sunhalo", cx: cx, cy: cy, r: r * 2.1, fill: halo, opacity: 0.35 }),
    h0("circle", { key: "sundisc", cx: cx, cy: cy, r: r, fill: core, opacity: 0.95 }),
  ];
}

// moonDisc — the night sky's sun replacement: a soft-glow full moon with a
// few craters, drawn in the same top-right region the suns occupy.
export function moonDisc(cx, cy, r) {
  return [
    h0("circle", { key: "moonhalo", cx: cx, cy: cy, r: r * 2.6, fill: "#cfe0ff", opacity: 0.1 }),
    h0("circle", { key: "moonhalo2", cx: cx, cy: cy, r: r * 1.9, fill: "#d8e4ff", opacity: 0.14 }),
    h0("circle", { key: "moonhalo3", cx: cx, cy: cy, r: r * 1.4, fill: "#e2ebff", opacity: 0.2 }),
    h0("circle", { key: "moondisc", cx: cx, cy: cy, r: r, fill: "#eef3fb", opacity: 0.98 }),
    h0("circle", { key: "crater1", cx: cx - r * 0.35, cy: cy - r * 0.18, r: r * 0.22, fill: "#c9d4e8", opacity: 0.9 }),
    h0("circle", { key: "crater2", cx: cx + r * 0.3, cy: cy + r * 0.3, r: r * 0.16, fill: "#cfd9ea", opacity: 0.85 }),
    h0("circle", { key: "crater3", cx: cx + r * 0.14, cy: cy - r * 0.44, r: r * 0.11, fill: "#d6dfee", opacity: 0.8 }),
  ];
}

export function softStone(key, x, y, s, fill, hi) {
  return [
    h0("ellipse", { key: key + "sh", cx: x + s, cy: y + s * 2.2, rx: s * 4, ry: s * 1.1, fill: "#4a3f2f", opacity: 0.13 }),
    h0("ellipse", { key: key, cx: x, cy: y, rx: s * 3.4, ry: s * 2.4, fill: fill }),
    h0("ellipse", { key: key + "hi", cx: x - s, cy: y - s, rx: s * 1.5, ry: s * 0.8, fill: hi, opacity: 0.85 }),
  ];
}

export function sprout(rand, key, x, y, leaf, hi, stem) {
  return [
    h0("ellipse", { key: key + "sh", cx: x, cy: y + 1.4, rx: 4, ry: 1.1, fill: "#4a3f2f", opacity: 0.12 }),
    h0("path", {
      key: key + "st",
      d: "M" + x + " " + y + " Q" + (x + rand(-1.2, 1.2)) + " " + (y - 4) + " " + x + " " + (y - 6.5),
      stroke: stem,
      strokeWidth: 1.6,
      fill: "none",
      strokeLinecap: "round",
    }),
    h0("path", {
      key: key + "l1",
      d: "M" + x + " " + (y - 5.5) + " Q" + (x - 6.5) + " " + (y - 7.5) + " " + (x - 4.5) + " " + (y - 12) + " Q" + (x - 0.5) + " " + (y - 8.5) + " " + x + " " + (y - 5.5) + " Z",
      fill: leaf,
    }),
    h0("path", {
      key: key + "l2",
      d: "M" + x + " " + (y - 5.5) + " Q" + (x + 6.5) + " " + (y - 8.5) + " " + (x + 5) + " " + (y - 13) + " Q" + (x + 0.5) + " " + (y - 9) + " " + x + " " + (y - 5.5) + " Z",
      fill: hi,
    }),
  ];
}

export function sandRipples(rand, stroke) {
  var xs = [30, 168, 96];
  var ys = [104, 101, 113];
  var out = [];
  for (var i = 0; i < 3; i++) {
    var x = xs[i] + rand(-8, 8);
    var y = ys[i] + rand(-1.5, 1.5);
    out.push(
      h0("path", {
        key: "rip" + i,
        d: "M" + x + " " + y + " Q" + (x + 11) + " " + (y - 2.4) + " " + (x + 22) + " " + y,
        stroke: stroke,
        strokeWidth: 1.4,
        fill: "none",
        opacity: 0.7,
        strokeLinecap: "round",
      }),
    );
  }
  return out;
}

export function dawnPuddle(key, x, y) {
  return [
    h0("ellipse", { key: key + "rim", cx: x, cy: y, rx: 26, ry: 5.6, fill: "#cfe9f2", opacity: 0.9 }),
    h0("ellipse", { key: key, cx: x, cy: y, rx: 22, ry: 4.4, fill: "#a9d3e6" }),
    h0("path", {
      key: key + "gl",
      d: "M" + (x - 10) + " " + (y - 1) + " Q" + (x - 2) + " " + (y - 2.6) + " " + (x + 7) + " " + (y - 1.2),
      stroke: "#ffffff",
      strokeWidth: 1.1,
      fill: "none",
      opacity: 0.8,
    }),
  ];
}

export function tinyShell(key, x, y) {
  return [
    h0("ellipse", { key: key + "sh", cx: x, cy: y + 2, rx: 4.4, ry: 1.1, fill: "#4a3f2f", opacity: 0.12 }),
    h0("path", {
      key: key,
      d: "M" + (x - 3.6) + " " + (y + 1.5) + " Q" + x + " " + (y - 6.5) + " " + (x + 3.6) + " " + (y + 1.5) + " Z",
      fill: "#f6bcc8",
      stroke: "#d795a6",
      strokeWidth: 0.8,
    }),
    h0("path", {
      key: key + "r",
      d:
        "M" + x + " " + (y + 1.2) + " L" + x + " " + (y - 4.2) +
        " M" + (x - 2) + " " + (y + 1) + " L" + (x - 1.3) + " " + (y - 2.6) +
        " M" + (x + 2) + " " + (y + 1) + " L" + (x + 1.3) + " " + (y - 2.6),
      stroke: "#d795a6",
      strokeWidth: 0.7,
      opacity: 0.9,
    }),
  ];
}

export function pondReeds(rand, key, x) {
  var out = [];
  for (var i = 0; i < 2; i++) {
    var rx = x + i * 5 + rand(-1.5, 1.5);
    var top = 88 - rand(10, 16) - i * 4;
    out.push(h0("line", { key: key + "s" + i, x1: rx, y1: 112, x2: rx, y2: top, stroke: "#5e8a52", strokeWidth: 1.6 }));
    out.push(h0("ellipse", { key: key + "h" + i, cx: rx, cy: top - 3, rx: 1.9, ry: 4.6, fill: "#8a6b46" }));
  }
  return out;
}

export function lilypad(key, x, y) {
  return [
    h0("ellipse", { key: key, cx: x, cy: y, rx: 9, ry: 3, fill: "#6fae6a", opacity: 0.95 }),
    h0("path", { key: key + "n", d: "M" + x + " " + y + " L" + (x + 8) + " " + (y - 2.2), stroke: "#568c52", strokeWidth: 1.1 }),
    h0("ellipse", { key: key + "hi", cx: x - 2.5, cy: y - 1, rx: 3.4, ry: 1, fill: "#95c98e", opacity: 0.9 }),
  ];
}

export function distantPeaks(rand, fill, cap) {
  var xs = [18, 92, 170];
  var out = [];
  for (var i = 0; i < 3; i++) {
    var x = xs[i] + rand(-10, 10);
    var w = rand(52, 78);
    var peak = rand(58, 74);
    out.push(h0("path", { key: "fpk" + i, d: "M" + x + " 97 L" + (x + w / 2) + " " + peak + " L" + (x + w) + " 97 Z", fill: fill, opacity: 0.75 }));
    out.push(
      h0("path", {
        key: "fcap" + i,
        d: "M" + (x + w / 2 - 6) + " " + (peak + 7) + " L" + (x + w / 2) + " " + peak + " L" + (x + w / 2 + 6) + " " + (peak + 7) + " Z",
        fill: cap,
        opacity: 0.9,
      }),
    );
  }
  return out;
}

export function snowTuft(key, x, y) {
  return [
    h0("ellipse", { key: key + "sh", cx: x, cy: y + 2.4, rx: 6, ry: 1.4, fill: "#5a6a86", opacity: 0.16 }),
    h0("circle", { key: key + "a", cx: x - 3, cy: y, r: 2.6, fill: "#ffffff", opacity: 0.95 }),
    h0("circle", { key: key + "b", cx: x + 2.4, cy: y + 0.4, r: 3.2, fill: "#f4f8ff", opacity: 0.95 }),
    h0("circle", { key: key + "c", cx: x - 0.4, cy: y - 2, r: 2.2, fill: "#ffffff", opacity: 0.9 }),
  ];
}

export function emberSpark(key, x, y) {
  return [
    h0("circle", { key: key + "halo", cx: x, cy: y, r: 6.5, fill: "#ff9a4d", opacity: 0.26 }),
    h0("circle", { key: key, cx: x, cy: y, r: 2, fill: "#ff8a3d", opacity: 0.95 }),
    h0("circle", { key: key + "fl", cx: x + 2.6, cy: y - 4.4, r: 0.9, fill: "#ffc06e", opacity: 0.85 }),
  ];
}

export function cactusPebble(key, x, y) {
  return [
    h0("ellipse", { key: key + "sh", cx: x, cy: y + 4.4, rx: 4.6, ry: 1.2, fill: "#4a3f2f", opacity: 0.14 }),
    h0("ellipse", { key: key, cx: x, cy: y, rx: 3.4, ry: 5, fill: "#8fae6b" }),
    h0("path", {
      key: key + "hi",
      d: "M" + (x - 1.2) + " " + (y - 3.4) + " Q" + (x - 2.2) + " " + y + " " + (x - 1.2) + " " + (y + 3),
      stroke: "#b5cc8e",
      strokeWidth: 1,
      fill: "none",
      opacity: 0.9,
    }),
    h0("circle", { key: key + "fl", cx: x + 0.6, cy: y - 4.6, r: 1.1, fill: "#f6a6b8" }),
  ];
}

// --- Mid-scene furniture (phases 2-3) --------------------------------------
// Phases 2-3 used to drop back to flat single-gradient scenes with plain
// props — crossing 17->18 read as a visual DOWNGRADE. These helpers carry
// the phase 0-1 craft forward (haloed sun, layered skies, highlighted
// props) while stepping density and saturation UP: the same place, thriving.

export function waterGlints(rand, count) {
  var out = [];
  for (var i = 0; i < count; i++) {
    var x = rand(14, 226);
    var y = rand(80, 112);
    out.push(
      h0("path", {
        key: "glint" + i,
        d: "M" + x + " " + y + " q" + rand(3, 6) + " " + rand(-1.6, -0.6) + " " + rand(7, 11) + " 0",
        stroke: "#ffffff",
        strokeWidth: 1.1,
        strokeLinecap: "round",
        fill: "none",
        opacity: rand(0.45, 0.8),
      }),
    );
  }
  return out;
}

export function fishHop(key, x, y) {
  return [
    h0("path", {
      key: key,
      d: "M" + x + " " + y + " q4 -6 8 0 l3.4 -2.6 l-0.6 3.4 q-5 4.4 -10 0.6 Z",
      fill: "#ff9a66",
      stroke: "#e07a48",
      strokeWidth: 0.7,
    }),
    h0("circle", { key: key + "e", cx: x + 2.6, cy: y - 2.2, r: 0.55, fill: "#3a2418" }),
    h0("circle", { key: key + "d1", cx: x - 2.4, cy: y - 3.6, r: 0.8, fill: "#dff2fb", opacity: 0.9 }),
    h0("circle", { key: key + "d2", cx: x + 10.6, cy: y - 4.2, r: 0.6, fill: "#dff2fb", opacity: 0.8 }),
  ];
}

export function bushProp(key, x, y, fill, hi) {
  return [
    h0("ellipse", { key: key + "sh", cx: x, cy: y + 3.4, rx: 9, ry: 1.6, fill: "#2c3a24", opacity: 0.16 }),
    h0("circle", { key: key + "a", cx: x - 4.4, cy: y, r: 4.6, fill: fill }),
    h0("circle", { key: key + "b", cx: x + 4.2, cy: y + 0.4, r: 4.2, fill: fill }),
    h0("circle", { key: key + "c", cx: x, cy: y - 3, r: 4.8, fill: fill }),
    h0("circle", { key: key + "hi", cx: x - 2, cy: y - 4.4, r: 2.4, fill: hi, opacity: 0.9 }),
    h0("circle", { key: key + "f1", cx: x + 3.4, cy: y - 2.4, r: 1, fill: "#ff8fa3" }),
    h0("circle", { key: key + "f2", cx: x - 5.4, cy: y - 1.2, r: 0.9, fill: "#ffd166" }),
  ];
}

export function treesRich(rand, count, fill, hi) {
  var out = [];
  for (var i = 0; i < count; i++) {
    var x = rand(10, 222);
    var w = rand(11, 19);
    var ht = rand(24, 44);
    var top = 120 - ht;
    out.push(h0("ellipse", { key: "tsh" + i, cx: x + w / 2, cy: 119.4, rx: w * 0.62, ry: 1.7, fill: "#20301c", opacity: 0.16 }));
    out.push(h0("rect", { key: "ttr" + i, x: x + w / 2 - 1.1, y: 113, width: 2.2, height: 6.4, rx: 0.8, fill: "#6b4a30" }));
    out.push(h0("path", { key: "tree" + i, d: "M" + x + " 116 L" + (x + w / 2) + " " + top + " L" + (x + w) + " 116 Z", fill: fill, opacity: rand(0.85, 1) }));
    out.push(
      h0("path", {
        key: "thi" + i,
        d: "M" + (x + w / 2) + " " + top + " L" + (x + w * 0.24) + " " + (116 - ht * 0.22) + " L" + (x + w / 2) + " " + (116 - ht * 0.3) + " Z",
        fill: hi,
        opacity: 0.75,
      }),
    );
  }
  return out;
}

export function butterfly(key, x, y, color) {
  return [
    h0("ellipse", { key: key + "l", cx: x - 1.7, cy: y, rx: 1.9, ry: 1.2, fill: color, opacity: 0.95, transform: "rotate(-24 " + (x - 1.7) + " " + y + ")" }),
    h0("ellipse", { key: key + "r", cx: x + 1.7, cy: y, rx: 1.9, ry: 1.2, fill: color, opacity: 0.95, transform: "rotate(24 " + (x + 1.7) + " " + y + ")" }),
    h0("circle", { key: key + "b", cx: x, cy: y + 0.4, r: 0.55, fill: "#4a3a2c" }),
  ];
}

export function snowSparkles(rand, count) {
  var out = [];
  for (var i = 0; i < count; i++) {
    var x = rand(12, 228);
    var y = rand(30, 108);
    var s = rand(1.2, 2.2);
    out.push(
      h0("path", {
        key: "spk" + i,
        d: "M" + x + " " + (y - s) + " L" + x + " " + (y + s) + " M" + (x - s) + " " + y + " L" + (x + s) + " " + y,
        stroke: "#ffffff",
        strokeWidth: 0.9,
        strokeLinecap: "round",
        opacity: rand(0.5, 0.95),
      }),
    );
  }
  return out;
}

export function iceCrystal(key, x, y, s) {
  return [
    h0("ellipse", { key: key + "sh", cx: x, cy: y + 1.6, rx: s * 2.6, ry: 1.2, fill: "#3c4c6e", opacity: 0.18 }),
    h0("path", {
      key: key + "a",
      d: "M" + (x - s * 1.6) + " " + y + " L" + (x - s * 0.9) + " " + (y - s * 3.2) + " L" + (x - s * 0.1) + " " + y + " Z",
      fill: "#9fd8e8",
      opacity: 0.95,
    }),
    h0("path", {
      key: key + "b",
      d: "M" + (x - s * 0.4) + " " + y + " L" + (x + s * 0.5) + " " + (y - s * 4.4) + " L" + (x + s * 1.4) + " " + y + " Z",
      fill: "#c5ecf6",
      opacity: 0.95,
    }),
    h0("path", {
      key: key + "hi",
      d: "M" + (x + s * 0.3) + " " + (y - s * 1) + " L" + (x + s * 0.5) + " " + (y - s * 3.6) + "",
      stroke: "#ffffff",
      strokeWidth: 0.9,
      strokeLinecap: "round",
      opacity: 0.9,
    }),
  ];
}

export function craggyPeaks(rand, count, fill, faceHi) {
  var out = [];
  var x = -10;
  var i = 0;
  while (x < 230 && i < count) {
    var w = rand(60, 110);
    var peak = rand(18, 42);
    var apex = x + w / 2;
    out.push(h0("path", { key: "mtn" + i, d: "M" + x + " 120 L" + apex + " " + peak + " L" + (x + w) + " 120 Z", fill: fill, opacity: 0.9 }));
    out.push(
      h0("path", {
        key: "mface" + i,
        d: "M" + apex + " " + peak + " L" + (x + w * 0.68) + " 120 L" + (x + w) + " 120 Z",
        fill: faceHi,
        opacity: 0.4,
      }),
    );
    out.push(
      h0("path", {
        key: "mcap" + i,
        d:
          "M" + (apex - 10) + " " + (peak + 13) + " L" + apex + " " + peak + " L" + (apex + 10) + " " + (peak + 13) +
          " L" + (apex + 5) + " " + (peak + 10) + " L" + apex + " " + (peak + 14) + " L" + (apex - 5) + " " + (peak + 10) + " Z",
        fill: "#f2f6fd",
        opacity: 0.97,
      }),
    );
    x += w * 0.7;
    i++;
  }
  return out;
}

export function richMesas(rand, count) {
  var out = [];
  for (var i = 0; i < count; i++) {
    var x = rand(0, 200);
    var w = rand(26, 52);
    var ht = rand(30, 60);
    var top = 120 - ht;
    out.push(h0("rect", { key: "mesa" + i, x: x, y: top, width: w, height: ht, rx: 4, fill: "#a35a34", opacity: 0.9 }));
    out.push(h0("rect", { key: "mrim" + i, x: x, y: top, width: w, height: 3.4, rx: 1.7, fill: "#d98a54", opacity: 0.85 }));
    out.push(
      h0("path", {
        key: "mstr" + i,
        d:
          "M" + (x + 2) + " " + (top + ht * 0.42) + " H" + (x + w - 2) +
          " M" + (x + 2) + " " + (top + ht * 0.68) + " H" + (x + w - 2),
        stroke: "#7c3f22",
        strokeWidth: 1.4,
        opacity: 0.55,
      }),
    );
  }
  return out;
}

export function lavaStrata(rand) {
  return [
    h0("path", { key: "lstr1", d: "M-10 120 Q60 " + rand(94, 102) + " 130 112 T 250 106 L250 130 L-10 130 Z", fill: "#7c3a22", opacity: 0.92 }),
    h0("path", { key: "lstr2", d: "M-10 122 Q90 " + rand(106, 112) + " 250 118 L250 130 L-10 130 Z", fill: "#54241a", opacity: 0.92 }),
    h0("path", {
      key: "lvein",
      d: "M" + rand(26, 60) + " 120 Q" + rand(90, 120) + " " + rand(110, 115) + " " + rand(150, 200) + " 119",
      stroke: "#ff9a4d",
      strokeWidth: 1.5,
      strokeLinecap: "round",
      fill: "none",
      opacity: 0.8,
    }),
  ];
}

export function dunes(rand) {
  return [
    h0("path", { key: "dune1", d: "M-10 120 Q60 " + rand(78, 92) + " 130 112 T 250 104 L250 130 L-10 130 Z", fill: "#e0b96a", opacity: 0.9 }),
    h0("path", { key: "dune2", d: "M-10 120 Q90 " + rand(96, 106) + " 250 118 L250 130 L-10 130 Z", fill: "#c99b4e", opacity: 0.9 }),
  ];
}

function mesas(rand, count) {
  var out = [];
  for (var i = 0; i < count; i++) {
    var x = rand(0, 200);
    var w = rand(24, 50);
    var ht = rand(30, 60);
    out.push(h0("rect", { key: "mesa" + i, x: x, y: 120 - ht, width: w, height: ht, rx: 4, fill: "#a35a34", opacity: 0.8 }));
  }
  return out;
}

export function volcanoProps(rand, embersCount) {
  var out = [
    h0("path", { key: "cone", d: "M40 120 L95 30 L150 120 Z", fill: "#4a2b2b", opacity: 0.95 }),
    h0("path", { key: "lava", d: "M88 36 Q95 30 102 36 L98 58 L92 58 Z", fill: "#ff7b42", opacity: 0.95 }),
    h0("circle", { key: "vglow", cx: 95, cy: 32, r: 10, fill: "#ffb25e", opacity: 0.5 }),
  ];
  for (var i = 0; i < embersCount; i++) {
    out.push(h0("circle", { key: "ember" + i, cx: rand(60, 200), cy: rand(6, 50), r: rand(1, 1.8), fill: i % 2 ? "#ffc06e" : "#ff9457", opacity: rand(0.6, 1) }));
  }
  return out;
}
