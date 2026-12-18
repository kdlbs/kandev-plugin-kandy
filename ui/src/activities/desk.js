import { paperPose } from "./work.js";

export const WORK_LINES = {
  inspect: "“one more little detail…”",
  list: "“check. check. snack.”",
  ask: "“a little help, please?”",
  watch: "“keeping an eye on things.”",
  plans: "“i have a plan. it folds.”",
  typing: "“it works on my machine.”",
  rush: "“i could use another pair of paws.”",
  nap: "“five more minutes…”",
};

// Draw lenses inside the face transform, including on the tiny toolbar icon.
// Multi-eyed gazers wear a single visor rather than overlapping frames.
export function workGlasses(h, head, visor) {
  var r = head.r;
  var stroke = "#29243b";
  var lens = { fill: "#86d9ff", fillOpacity: 0.1, stroke: stroke, strokeWidth: 1.65 };
  return h("g", { key: "glasses", transform: "translate(" + head.cx + " " + head.cy + ")" },
    visor ? h("rect", Object.assign({ x: -r, y: -9, width: 2 * r, height: 15, rx: 5 }, lens)) : [
      h("path", { key: "arms", d: "M" + (-r * 1.08) + " -1h" + (r * 0.18) + " M-2 0q2 -2 4 0 M" + (r * 0.9) + " -1h" + (r * 0.18), stroke: stroke, strokeWidth: 2, fill: "none" }),
      h("circle", Object.assign({ key: "left", cx: -r / 2, r: r * 0.43 }, lens)),
      h("circle", Object.assign({ key: "right", cx: r / 2, r: r * 0.43 }, lens)),
    ],
  );
}

export function workDesk(h, C, mode, gear) {
  var deskId = gear ? gear.desk : 0;
  var paperMode = paperPose(mode) ? mode : gear && gear.otherMode;
  var screenMode = paperPose(mode) ? gear && gear.otherMode : mode;
  var variant = gear && (paperPose(mode) ? gear.variant : gear.otherVariant) || 0;
  function path(d, fill, stroke, width, cls) {
    return h("path", { d: d, fill: fill || "none", stroke: stroke, strokeWidth: width, className: cls });
  }
  function box(x, y, w, height, radius, fill, stroke) {
    return h("rect", { x: x, y: y, width: w, height: height, rx: radius, fill: fill, stroke: stroke });
  }
  function group(transform) {
    return h.apply(null, ["g", { transform: transform }].concat(Array.prototype.slice.call(arguments, 1)));
  }
  function shadow(x, y, w) {
    return h("ellipse", { cx: x, cy: y, rx: w, ry: 2.5, fill: "#301a29", opacity: 0.25 });
  }
  function paw(x, y, angle, cls) {
    return group("translate(" + x + " " + y + ") rotate(" + angle + ")",
      h("g", { className: cls },
        h("ellipse", { rx: 6.2, ry: 4.4, fill: C.body, stroke: C.dark, strokeWidth: 1.45 }),
        path("M-3 -1q2 -2 4 -1", null, C.light, 1.2),
      ),
    );
  }
  var tones = [
    ["#61392f", "#ba6942", "#f3b577", "#ffcf89"],
    ["#353351", "#635882", "#a79dce", "#e7dafa"],
    ["#533043", "#9d5361", "#eb9785", "#ffcfac"],
  ][Math.floor(deskId / 3)];
  var wood = tones[0];
  var desk = group(null,
    shadow(124, 121, 94),
    path("M42 101h164v23H42z", tones[1], wood, 1.3),
    path("M51 111h146v14H51z", wood, wood, 1.3),
    path("M31 102l8 -12h170l8 12v5q0 2 -2 2H33q-2 0 -2 -2z", tones[1], wood, 1.3),
    path("M31 102l8 -12h170l8 12z", tones[2], wood, 1.3),
    path("M33 103h182", null, tones[3], 1.1),
    path("M44 106h11m120 0h19m4 0h6M67 106h12", null, wood, 0.9),
  );
  var mug = group("translate(57 94)", shadow(0, 2, 12),
    path("M-6 -11q-10 -2 -6 5q2 3 6 3", null, "#904a33", 4),
    path("M-6 -11q-10 -2 -6 5q2 3 6 3", null, "#ffdd89", 2),
    path("M-8 -13h16l-1 11q0 5 -14 1z", "#ffb237", "#974635", 1.3),
    h("ellipse", { cy: -13, rx: 8, ry: 2.4, fill: "#542f32", stroke: "#ffe096", strokeWidth: 1.5 }),
    path("M0 -7c-3 -4 -6 0 0 3.5c6 -3.5 3 -7.5 0 -3.5", "#fff5ce"),
    path("M-2 -18c-5 -6 4 -6 0 -12 M3 -17q3 -3 1 -6", null, "#fff", 1.5, "kw-steam"),
  );
  if (deskId % 3 === 1) {
    mug = group("translate(55 94)", shadow(0, 2, 12),
      path("M0 -9q-13 -2 -12 -12 8 0 10 5Q-5 -25 0 -29q6 6 3 13 3 -6 10 -6 -1 11 -13 13", "#58c599", "#265555", 1.4),
      path("M0 -11v-10m1 9 7 -6m-8 7 -7 -6", null, "#ccf699", 1),
      path("M-8 -11h16l-2 12H-6z", "#e68153", wood, 1.4),
      box(-10, -13, 20, 5, 2, "#ffbd72", wood));
  } else if (deskId % 3 === 2) {
    mug = group("translate(56 94)", shadow(0, 2, 12),
      path("M0 -17l4 -13h6", null, "#884b69", 3.5),
      path("M-9 -17h18L6 0H-6z", "#fa99b7", "#814353", 1.3),
      box(-10, -20, 20, 4, 2, "#fff2dd", "#814353"),
      path("M-4 -4h.1m4 0h.1m4 0h.1m-6 -4h.1m4 0h.1", null, "#623747", 3));
  }
  var books = group("translate(189 95)", shadow(0, 1, 16),
    box(-14, -6, 28, 6, 1.5, "#ca5056", wood), box(-17, -12, 28, 6, 1.5, "#3c7994", wood),
    box(-13, -18, 28, 6, 1.5, "#ffc34b", wood),
    path("M-13 -3h21M-16 -9h21M-12 -15h21", null, "#fff0d6", 3),
  );
  var paper = ["#3171c1", "#24847f", "#765398"][variant];
  var edge = ["#84c2ff", "#83e5bd", "#dbb2fa"][variant];
  function roll(x) {
    return group("translate(" + x + " 78)", box(-3, 0, 6, 26, 2.5, edge, "#224b84"),
      h("ellipse", { cy: 1, rx: 2.6, ry: 1.2, fill: "#ddf4ff", stroke: "#224b84" }));
  }
  var plans = h("g", { key: "plans", className: "kw-swap" }, books, shadow(119, 100, 47),
      group("rotate(-3 119 92)",
        box(78, 80, 82, 22, 2, paper, "#214575"),
        path("M82 84h72v15H82zM83 91h70M108 84v15M126 84v15", null, "#9cdaf7", 0.6),
        path("M92 91l8 -5 8 5m-14 -1v6h12v-6m-7 6v-4h3v4M112 87h11v9h-11zM114 87v4h8m-4 0v5M129 87h11m-11 3h15m-15 3h8m-8 3h12", null, "#f1fdff", 1),
        roll(78), roll(159), paw(83, 83, -12), paw(154, 82, 8)),
      group("translate(148 96) rotate(-52)",
        h("g", { className: "kw-pencil" },
          path("M0 0l6 -2h22v4H6z", "#ffe1a3", "#7d4d36", 1),
          path("M6 -2h18v4H6", "#ffab31"), path("M24 -2h4v4h-4", "#ea6b72"), path("M0 0l3 -1v2", "#272638"))),
    );
  if (paperMode === "list" || paperMode === "inspect" || paperMode === "ask") {
    var ink = "#694536";
    var accent = ["#239481", "#cd566b", "#586bc1"][variant];
    var sheet = group("rotate(-6 118 92)",
      box(92, 75, 54, 27, 2, "#f7daa7", ink),
      box(90, 72, 54, 27, 2, "#fff7e2", ink),
      box(107, 69, 18, 5, 2, accent, ink),
      path("M103 80h28m-28 6h21m-21 6h25", null, "#a68771", 1.6),
      path("M95 79l2 2 3 -4m-5 8 2 2 3 -4", null, accent, 1.7),
      box(95, 90, 4, 4, .5, "none", accent), paw(90, 88, -15));
    var tool;
    if (paperMode === "inspect") {
      tool = h("g", { className: "kw-scan" },
        path("M131 85l15 10", null, ink, 6), path("M131 85l15 10", null, "#ffb83d", 3.5),
        h("circle", { cx: 124, cy: 80, r: 10, fill: "#91eaff", fillOpacity: .62, stroke: ink, strokeWidth: 3 }),
        path("M117 79q1 -5 6 -6", null, "white", 2),
        paw(144, 94, 24));
    } else if (paperMode === "ask") {
      tool = h("g", { className: "kw-query" },
        path("M155 72v20", null, ink, 4),
        box(140, 45, 30, 30, 8, "#ffce55", ink),
        path("M150 55c0 -7 12 -7 10 0q0 3 -5 5v2m0 5v.3", null, ink, 3.6),
        paw(155, 90, -15));
    } else {
      tool = h("g", { className: "kw-pencil" },
        path("M123 92l4 -6 22 -12 3 5 -23 12z", "#ffd282", ink, 1.2),
        path("M128 88l21 -11", null, accent, 3), paw(142, 82, -16));
    }
    plans = h("g", { key: paperMode, className: "kw-swap" }, books, shadow(119, 100, 40), sheet, tool);
  }
  variant = gear && (paperPose(mode) ? gear.otherVariant : gear.variant) || 0;
  var screen;
  if (screenMode === "watch") {
    screen = group(null,
      h("circle", { cx: 169, cy: 70, r: 12, stroke: "#409495", fill: "#163947" }),
      h("circle", { cx: 169, cy: 70, r: 6, stroke: "#409495", fill: "none" }),
      path("M154 70h30M169 57v26", null, "#409495", .8),
      path("M169 70l-7 -9q4 -4 7 -3z", "#43b696", "#99ffca", 1, "kw-radar"),
      path("M176 66h.2M163 74h.2", null, "#ffd253", 3, "kw-cursor"));
  } else if (variant === 1) {
    screen = group(null,
      box(148, 59, 12, 20, 1, "#554a79"),
      path("M151 62h6m-6 4h4m-4 4h6M165 61h16m-12 5h8", null, "#e1caff", 1.7),
      path("M169 71h20m-24 5h8", null, "#67eed9", 1.7),
      path("M176 76h4", null, "#ffcf7e", 2, "kw-cursor"));
  } else if (variant === 2) {
    screen = group(null,
      path("M149 61l2 2 4 -4m-6 9 2 2 4 -4m-6 9 2 2 4 -4", null, "#83fdae", 1.8),
      path("M160 62h17m-17 7h28m-28 7h12", null, "#c2d4ff", 1.9),
      path("M177 76h4", null, "#ffcf7e", 2, "kw-cursor"));
  } else {
    screen = group(null,
      path("M149 61l3 2 -3 2m6 0h4", null, "#88ffda", 1.7),
      path("M149 70h10m3 0h6m-15 8h6", null, "#d6acff", 1.7),
      path("M153 74h13m4 0h9m-17 4h12", null, "#68dbdf", 1.7),
      path("M172 70h10M178 78h3", null, "#ffd679", 1.7, "kw-cursor"));
  }
  var computer = h("g", { key: screenMode || "typing", className: "kw-swap" }, shadow(109, 99, 36),
    path("M82 88h51l5 11H77z", "#b9c9de", "#334159", 1.6),
    h("path", { d: "M84 90h48M83 93h48M82 96h48", stroke: "#45577a", strokeWidth: 1.8, strokeDasharray: "2 3" }),
    paw(92, 91, -12, "kw-left"), paw(120, 91, 9, "kw-right"),
    shadow(172, 98, 25), path("M167 83h10v12l6 2h-26l9 -3z", "#97a6be", "#252742", 1.6),
    group("rotate(5 170 69)",
      box(144, 52, 56, 37, 3, "#91a2ba", "#252742"), box(141, 52, 56, 37, 3, ["#50546d", "#8f5380", "#438589"][variant], "#252742"),
      box(144, 55, 50, 29, 1.5, "#21223f", "#252742"),
      screen),
  );
  // Keep the table in place while the two tool trays crossfade.
  return h("g", { className: "kw-table" }, desk, h("g", { className: "kw-mug" }, mug),
    h("g", { className: "kw-grip" }, paw(43, 92, -10), paw(70, 93, 8)),
    h("g", { className: "kw-tray" }, h("g", { className: "kw-tools" },
      h("g", { className: "kw-plans-kit" }, plans),
      h("g", { className: "kw-computer" }, computer))));
}
