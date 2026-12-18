// --- Grotto scenery: shared SVG helpers ------------------------------------
//
// The backdrops are decorative inline SVG: they scale with the panel, need no
// asset pipeline, and keep an underground palette of their own instead of
// inheriting the surface theme. Each backdrop owns a namespaced id prefix and
// its own <defs> set — the host page carries SVG defs too, and a bare "water"
// or "softBlur" would collide with them and with the other backdrop.
//
// Geometry lives in flat const tables above each backdrop rather than inline
// in the tree: the tables are authored art, the function is the assembly.

export function grottoRef(prefix, id) {
  return "url(#" + prefix + id + ")";
}

export function grottoStops(h, stops) {
  return stops.map(function (stop, index) {
    return h("stop", {
      key: "stop" + index,
      offset: stop[0],
      stopColor: stop[1],
      stopOpacity: stop.length > 2 ? stop[2] : undefined,
    });
  });
}

export function grottoLinear(h, prefix, id, coords, stops) {
  return h(
    "linearGradient",
    { key: id, id: prefix + id, x1: coords[0], y1: coords[1], x2: coords[2], y2: coords[3] },
    grottoStops(h, stops),
  );
}

export function grottoShapes(h, tag, list) {
  return list.map(function (props, index) {
    return h(tag, Object.assign({ key: tag + index }, props));
  });
}

// The shape lists below are authored art: nothing about them varies per render,
// so each table is turned into its prop objects once at load instead of being
// remapped every time a backdrop is drawn.
export function grottoPaths(list) {
  return list.map(function (d) {
    return { d: d };
  });
}
