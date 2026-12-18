import { careScale } from "./care.js";
import { makeRand } from "../utils/random.js";

// Noon is the boundary between nights. Use a civil date (not elapsed hours)
// so midnight and daylight saving changes never swap a sleeping Kandy's quilt.
export function beddingNight(date) {
  return Date.UTC(date.getFullYear(), date.getMonth(), date.getDate() - (date.getHours() < 12 ? 1 : 0)) / 86400000;
}

// Frame, shadow, trim, then three coordinated quilt/pillow/embroidery sets.
var BED_STYLES = [
  ["#996440", "#512f2e", "#c5e78d", [
    ["#398065", "#fff1bd", "#b9edaa"], ["#62753b", "#fff4db", "#ffd577"], ["#9a4868", "#ffead6", "#ffc9b1"],
  ]],
  ["#558da9", "#234562", "#90f0e2", [
    ["#116d8a", "#d9fff6", "#89ebf0"], ["#605299", "#f7e3ff", "#d2c3ff"], ["#b44c69", "#ffefdf", "#ffd3b4"],
  ]],
  ["#806153", "#423141", "#e7f7ff", [
    ["#345688", "#f1f8ff", "#a9eaff"], ["#ae3e50", "#fff4e0", "#ffcfa1"], ["#3c6b75", "#e2f5ff", "#d2ffef"],
  ]],
  ["#a54f38", "#582e40", "#ffcb62", [
    ["#9b393e", "#fff1cb", "#ffb552"], ["#664385", "#fae7ff", "#ffbe7b"], ["#b65028", "#ffefcd", "#ffdf70"],
  ]],
];

export function beddingFor(data, night) {
  var biome = ((data.biome || 0) % BED_STYLES.length + BED_STYLES.length) % BED_STYLES.length;
  var frame = BED_STYLES[biome];
  var seed = (data.lineage_seed || 1) >>> 0;
  var roll = makeRand(seed ^ biome, 231);
  // Rotate through all three fabrics before repeating. The weave is rolled
  // separately so a familiar colour can return with different stitching.
  var fabric = (night * (roll(0, 1) < 0.5 ? 1 : 2) + Math.floor(roll(0, 3))) % 3;
  var weave = Math.floor(makeRand(seed ^ night, 232 + biome)(0, 3));
  var cloth = frame[3][fabric];
  return { biome: biome, fabric: fabric, weave: weave, wood: frame[0], edge: frame[1], trim: frame[2],
    quilt: cloth[0], pillow: cloth[1], thread: cloth[2] };
}

export function sleepingBed(h, bed, body, inner, colors, grumpy) {
  var head = body.head;
  function path(d, fill, stroke, width) {
    return h("path", { d: d, fill: fill || "none", stroke: stroke, strokeWidth: width });
  }
  function dot(cx, cy, r, fill, stroke) {
    return h("circle", { cx: cx, cy: cy, r: r, fill: fill, stroke: stroke, strokeWidth: 1.2 });
  }
  function box(x, y, width, height, rx, fill, stroke) {
    return h("rect", { x: x, y: y, width: width, height: height, rx: rx, fill: fill, stroke: stroke, strokeWidth: 1.6 });
  }
  var edge = bed.edge;
  var trim = bed.trim;
  var thread = bed.thread;
  var biome = bed.biome;
  // Leaf, scallop shell, snowflake and sun. Repeat the carving in the linen.
  function motif(x, y, scale, ink, key) {
    var shape;
    if (biome === 0) shape = path("M-4 4Q-9 -5 5 -6Q7 6 -4 4M-5 6L2 -3M-1 1L-2 -2M-1 1H3", null, ink, 1.5);
    if (biome === 1) shape = path("M-2 5Q-10 -2 -5 -4Q-3 -7 0 -5Q3 -7 5 -4Q10 -2 2 5ZM-4 -3L-1 4M0 -4V4M4 -3L1 4", null, ink, 1.35);
    if (biome === 2) shape = path("M0 -6V6M-5 -3L5 3M5 -3L-5 3M-2 -5L0 -3L2 -5M-2 5L0 3L2 5M-5 0L-3 2V4M5 0L3 2V4", null, ink, 1.35);
    if (biome === 3) shape = h("g", null, dot(0, 0, 3, ink),
      path("M0 -6V-5M0 5V6M-6 0H-5M5 0H6M-4 -4L-3 -3M4 4L3 3M-4 4L-3 3M4 -4L3 -3", null, ink, 1.5));
    return h("g", { key: key, transform: "translate(" + x + " " + y + ") scale(" + scale + ")" }, shape);
  }
  var headboards = [
    "M50 96V65Q42 47 61 48Q71 29 82 48Q101 48 90 66V96Z",
    "M50 96V68Q35 53 51 49Q56 37 69 44Q82 37 87 49Q102 53 90 68V96Z",
    "M50 96V57L63 43L68 49L79 36L94 57V96Z",
    "M50 96V61Q50 52 59 50Q65 48 71 38Q76 48 83 50Q93 53 93 61V96Z",
  ];
  var seams = [
    "M90 90L105 104L120 90L135 104L150 90L165 104L180 90M90 104L105 90L120 104L135 90L150 104L165 90L180 104",
    "M87 94Q96 100 105 94T123 94T141 94T159 94T177 94T195 94M87 100Q96 106 105 100T123 100T141 100T159 100T177 100T195 100",
    "M92 88V104M101 88V104M118 88V104M127 88V104M144 88V104M153 88V104M170 88V104M179 88V104M88 96H190M88 100H190",
  ];
  var scale = careScale(body, true);
  var motifs = [];
  if (bed.weave === 0) {
    for (var n = 0; n < 3; n++) motifs.push(motif(105 + n * 30, 96, 0.78, thread, "stitch" + n));
  } else if (bed.weave === 1) {
    motifs.push(motif(146, 94, 1.15, bed.pillow, "crest"));
  } else {
    for (var k = 0; k < 4; k++) motifs.push(motif(99 + k * 26, 96, 0.78, bed.pillow, "tile" + k));
  }
  return h("g", { key: "bed", className: "kw-bed", "data-bedding": [biome, bed.fabric, bed.weave].join("-"),
    strokeLinejoin: "round", strokeLinecap: "round" },
    h("g", { className: "kw-frame" },
      h("ellipse", { cx: 124, cy: 116, rx: 90, ry: 5, fill: "#211729", opacity: 0.25 }),
      box(53, 103, 10, 15, 2, bed.wood, edge), box(183, 103, 10, 15, 2, bed.wood, edge),
      path(headboards[biome], bed.wood, edge, 2),
      motif(70, 56, 1.25, trim, "carving"),
      biome === 2 ? path("M51 57L63 43L68 49L79 36L94 57L80 49L76 54L69 56L63 51Z", trim, edge, 1) : null,
      box(51, 84, 146, 21, 9, bed.pillow, edge),
      box(49, 99, 150, 12, 4, bed.wood, edge),
      path("M56 107H191", null, trim, 1.4),
      h("g", { transform: "rotate(-13 92 77)" },
        path("M60 63Q63 59 68 63Q93 55 116 62Q125 58 124 66Q127 76 123 85Q127 92 118 90Q87 96 65 90Q55 94 60 85Q56 73 60 68Z", bed.pillow, edge, 1.4),
        path("M65 70Q74 76 65 82M71 66Q92 61 111 66", null, bed.thread, 2)),
    ),
    // The quilt occludes long legs and tails without relying on global
    // SVG clip-path ids (tooltip, dialog and photo can coexist).
    h("svg", { width: 248, height: 90, overflow: "hidden" },
      h("g", { className: "kw-tuck" },
        h("g", { transform: "translate(112 70) rotate(-10) scale(" + scale + ") translate(" + -head.cx + " " + -head.cy + ")" },
          h("g", { className: "kw-doze" }, inner)))),
    h("g", { className: "kw-cover", key: "cover-" + bed.fabric + bed.weave },
      path("M82 84Q104 87 133 81Q159 72 175 78Q195 79 195 94L194 104Q143 108 85 104Z", bed.quilt, edge, 1.7),
      h("g", { opacity: bed.weave === 1 ? 0.65 : 0.32 }, path(seams[bed.weave], null, thread, bed.weave === 2 ? 3.2 : 1.3)),
      motifs,
      path("M82 84Q104 87 133 81Q159 72 175 78Q195 79 195 94Q182 81 163 84Q111 94 82 90Z", bed.pillow, edge, 1.2),
      path("M89 102Q135 106 190 102", null, thread, 1.3),
      h("ellipse", { cx: 105, cy: 85, rx: 6, ry: 3.8, fill: colors.body, stroke: colors.dark, strokeWidth: 1.4 }),
      box(48, 62, 8, 48, 3, bed.wood, edge), dot(52, 61, 5, trim, edge),
      box(189, 74, 9, 36, 3, bed.wood, edge), dot(193.5, 73, 5.5, trim, edge)),
    grumpy ? null : h("g", { key: "zzz" },
      zzzText(h, "z1", 151, 59, 10, "kandev-kandy-zzz kandev-kandy-zzz-lead", "0ms"),
      zzzText(h, "z2", 159, 51, 8, "kandev-kandy-zzz", "900ms"),
      zzzText(h, "z3", 165, 44, 6, "kandev-kandy-zzz", "1800ms")),
  );
}

function zzzText(h, key, x, y, size, cls, delay) {
  return h(
    "text",
    {
      key: key,
      x: x,
      y: y,
      fontSize: size,
      fontStyle: "italic",
      fontWeight: 700,
      fontFamily: "system-ui, sans-serif",
      // Pale fill + thin dark outline (painted under the fill) so the zzz
      // reads on both the night sky and a bright dawn scene.
      fill: "#e8eefc",
      stroke: "#3d4a66",
      strokeWidth: 0.5,
      paintOrder: "stroke",
      className: cls,
      style: { animationDelay: delay, transformBox: "fill-box", transformOrigin: "center" },
    },
    "z",
  );
}
