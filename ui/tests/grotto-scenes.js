"use strict";

const assert = require("node:assert/strict");
const test = require("node:test");
const { loadBundle, jsx, visit, findNode } = require("./harness.js");
const fs = require("node:fs");
const path = require("node:path");
const hubSource = fs.readFileSync(path.join(__dirname, "../src/grotto/hub.js"), "utf8");
const roomSource = fs.readFileSync(path.join(__dirname, "../src/grotto/room.js"), "utf8");

test("token grotto CSS uses vertical responsive grids without paging tracks", () => {
  const { document, plugin } = loadBundle();
  plugin.initialize(
    { registerComponent() {}, registerWsHandler() {} },
    { jsx, ui: {} },
  );
  const css = document.getElementById("kandev-kandy-style").textContent;

  assert.match(css, /\.kandev-kandy-grotto-panel\{[^}]*max-height:calc\(100vh - 32px\)[^}]*overflow:hidden/);
  assert.match(css, /\.kandev-kandy-grotto-bar\{[^}]*position:sticky[^}]*top:0/);
  assert.match(css, /\.kandev-kandy-grotto-scroll\{[^}]*overflow-y:auto[^}]*overflow-x:hidden/);
  // Chamber piles are placed on the floor art, not laid out in a grid, so
  // there is no pile grid left to reflow — and still no paging track.
  assert.doesNotMatch(css, /kandev-kandy-token-grid/);
  assert.match(css, /\.kandev-kandy-token-stage\{position:absolute;inset:0;z-index:1[^}]*pointer-events:none/);
  assert.match(css, /\.kandev-kandy-token-pile\{pointer-events:auto/);
  // Phones have no side walls to hang passages on.
  assert.match(css, /@media \(max-width:480px\)[^@]*\.kandev-kandy-grotto-hub\{grid-template-columns:1fr/);
  assert.match(css, /@media \(max-width:480px\)[^@]*\.kandev-kandy-grotto-hub>\*\{grid-column:1!important/);
  assert.match(css, /\.kandev-kandy-token-pile:hover \.kandev-kandy-grotto-exact/);
  assert.match(css, /\.kandev-kandy-token-pile:focus-visible \.kandev-kandy-grotto-exact/);
  assert.match(css, /\.kandev-kandy-token-pile\.is-revealed \.kandev-kandy-grotto-exact/);
  assert.match(css, /\.kandev-kandy-token-pile-hoard/);
  assert.match(css, /\.kandev-kandy-grotto-manifest-row\{display:flex;align-items:baseline;gap:7px\}/);
  assert.match(css, /\.kandev-kandy-grotto-manifest-count\{[^}]*white-space:nowrap/);
  assert.doesNotMatch(css, /\.kandev-kandy-token-pile-fragment\.is-chip/);
  assert.doesNotMatch(css, /grotto-(?:carousel|pager|track)/);

  // Piles are stone on a cave floor, not tiles: the pile rule carries no
  // plate, frame, or CSS-drawn mound — only the SVG stones show.
  const pileRule = css.match(/\.kandev-kandy-token-pile\{([^}]*)\}/)[1];
  assert.doesNotMatch(pileRule, /background|border|box-shadow|min-height/);
  assert.doesNotMatch(pileRule, /gradient/);
  assert.doesNotMatch(pileRule, /border:1px/);
  assert.doesNotMatch(pileRule, /box-shadow/);
  // The revealed count keeps a readable bubble of its own now that the tile
  // behind it is gone.
  assert.match(css, /\.kandev-kandy-grotto-exact\{[^}]*opacity:0;visibility:hidden\}/);
});

test("the grotto paints an inline cave behind every scene", () => {
  const { document, plugin } = loadBundle();
  const render = plugin.__render;
  plugin.initialize({ registerComponent() {}, registerWsHandler() {} }, { jsx, ui: {} });
  const css = document.getElementById("kandev-kandy-style").textContent;

  // Underground surfaces carry a local palette, so a dark surface theme cannot
  // reduce the scene to black-on-black.
  const panelRule = css.match(/\.kandev-kandy-grotto-panel\{([^}]*)\}/)[1];
  assert.match(panelRule, /--grotto-ink:#f4ede2/);
  assert.match(panelRule, /--grotto-ink-dim:/);
  assert.doesNotMatch(panelRule, /background:var\(--background\)/);

  // The backdrop paints the scene; the CSS keeps only a base colour under it
  // and clips whatever walks out of frame.
  const sceneRule = css.match(/\.kandev-kandy-grotto-scene\{([^}]*)\}/)[1];
  assert.match(sceneRule, /position:relative/);
  assert.match(sceneRule, /overflow:hidden/);
  assert.match(sceneRule, /background:#0d1418/);
  assert.match(css, /\.kandev-kandy-grotto-backdrop\{position:absolute;inset:0;z-index:0/);
  // The scene stacks top-down and its body stretches, so the creature row can
  // sit on the cave floor instead of floating in the middle.
  assert.match(sceneRule, /display:flex;flex-direction:column/);
  assert.match(css, /\.kandev-kandy-grotto-hub\{[^}]*flex:1[^}]*align-content:start/);
  assert.match(css, /\.kandev-kandy-grotto-room\{[^}]*flex:1/);
  // Content rides above the backdrop.
  assert.match(css, /\.kandev-kandy-grotto-hub\{position:relative;z-index:1/);
  assert.match(css, /\.kandev-kandy-grotto-room\{position:relative;z-index:1/);
  // Room Kandy sits above backdrop/stage; empty hub uses the same shore dock.
  assert.match(css, /\.kandev-kandy-grotto-kandy\{position:relative;z-index:2;pointer-events:none;/);
  assert.match(css, /\.kandev-kandy-token-stage\{position:absolute;inset:0;z-index:1/);
  assert.match(css, /\.kandev-kandy-grotto-backdrop\{position:absolute;inset:0;z-index:0/);
  assert.match(css, /\.kandev-kandy-grotto-empty\{position:relative;z-index:1;flex:1[^}]*justify-content:flex-end/);
  assert.doesNotMatch(css, /kandev-kandy-grotto-empty-(?:copy|door)/);

  const backdrop = render.grottoBackdrop(jsx);
  assert.equal(backdrop.type, "svg");
  assert.equal(backdrop.props.className, "kandev-kandy-grotto-backdrop");
  assert.equal(backdrop.props.viewBox, "0 0 1200 700");
  assert.equal(backdrop.props.preserveAspectRatio, "xMidYMid slice");
  // Decorative only: no role, no label, out of the accessibility tree and out
  // of the tab order.
  assert.equal(backdrop.props["aria-hidden"], "true");
  assert.equal(backdrop.props.focusable, "false");
  assert.equal(backdrop.props.role, undefined);

  // Every id is namespaced and every url(#...) resolves to one of them, so the
  // host page's own SVG defs can never capture a fill or clip path.
  const ids = [];
  const refs = [];
  visit(backdrop, (node) => {
    if (!node.props) return;
    if (node.props.id) ids.push(node.props.id);
    ["fill", "filter", "stroke", "clipPath"].forEach((key) => {
      const value = node.props[key];
      if (typeof value === "string" && value.startsWith("url(#")) refs.push(value.slice(5, -1));
    });
  });
  assert.ok(ids.length >= 11, "gradients, filters, and the opening clip are all declared");
  assert.ok(ids.every((id) => id.startsWith("kandev-kandy-grotto-")), ids.join(","));
  assert.ok(refs.length > 0);
  assert.ok(refs.every((ref) => ids.includes(ref)), refs.join(","));

  // The cave itself: daylight through the opening, water, and rock texture.
  assert.ok(findNode(backdrop, (node) => node.type === "clipPath"));
  assert.ok(findNode(backdrop, (node) => node.type === "feTurbulence"));
  assert.ok(findNode(backdrop, (node) => node.type === "radialGradient"));

  // The hub mounts the cave; chambers get their own torch-lit room.
  assert.equal(hubSource.match(/grottoBackdrop\(h, outside\),/g).length, 1);
  assert.equal(roomSource.match(/chamberBackdrop\(h\),/g).length, 1);

  // Text and chrome inside the grotto read against rock, not against the
  // surface theme's foreground.
  assert.match(css, /\.kandev-kandy-grotto-subtitle\{[^}]*color:var\(--grotto-ink-dim\)/);
  assert.match(css, /\.kandev-kandy-grotto-door\{[^}]*color:var\(--grotto-ink\)/);
  assert.match(css, /\.kandev-kandy-token-pile-compact\{fill:var\(--grotto-ink-dim\)/);
  assert.match(css, /\.kandev-kandy-grotto-empty-msg\{[^}]*color:var\(--grotto-ink-dim\)/);
});

test("the cave mouth looks out on the lineage's own habitat, at its own hour", () => {
  const render = loadBundle().plugin.__render;
  render.setJsx(jsx);

  const openingOf = (tree) => findNode(tree, (node) => node.props && node.props.clipPath);
  const viewOf = (tree) =>
    findNode(openingOf(tree), (node) => node.type === "svg" && node.props.viewBox === "0 0 240 120");

  // Omitted, the backdrop is still the original painted-on cave: no habitat is
  // mounted and the hand-drawn ridgelines stay.
  const legacy = render.grottoBackdrop(jsx);
  assert.equal(viewOf(legacy), null);
  assert.ok(findNode(legacy, (node) => node.props && node.props.fill === "#396f68"));

  // Given an outside, the mouth mounts the real scene and drops the painted
  // ridgelines it replaces.
  const emberDay = render.grottoOutsideFor(3, 40, 5150, 13);
  const day = render.grottoBackdrop(jsx, emberDay);
  const view = viewOf(day);
  assert.ok(view, "the habitat is mounted inside the opening clip");
  // Fitted to the mouth and stood on its floor, so no prop is cropped away.
  assert.equal(view.props.preserveAspectRatio, "xMidYMax meet");
  assert.equal(view.props.children, emberDay.props);
  assert.equal(findNode(day, (node) => node.props && node.props.fill === "#396f68"), null);

  // The habitat is the lineage's, not one shared cave: a different biome at the
  // same hour paints a different sky.
  const alpineDay = render.grottoOutsideFor(2, 40, 5150, 13);
  assert.notDeepEqual(alpineDay.stops, emberDay.stops);

  // sceneBgStops keeps hex only, so the stops carry the biome's sky but never
  // the hour's rgba layer — the mouth has to paint that itself, or night
  // renders as bright as noon.
  assert.ok(emberDay.stops.every((stop) => /^#[0-9a-f]{6}$/i.test(stop)));
  const tintOf = (tree) => findNode(tree, (node) => node.props && node.props.id === "kandev-kandy-grotto-skytint");
  const washOf = (tree) => {
    const opening = findNode(tree, (node) => node.props && node.props.clipPath);
    return findNode(opening, (node) => node.type === "rect" && node.props && node.props.fill === "#0b1238");
  };
  // Midday is the no-overlay case; every other hour tints the sky and dims the
  // light the cave gets.
  assert.equal(tintOf(day), null, "day has no tint");
  assert.equal(washOf(day), null, "day has no wash");
  const night = render.grottoBackdrop(jsx, render.grottoOutsideFor(3, 40, 5150, 1));
  assert.ok(tintOf(night), "night tints the sky");
  assert.ok(washOf(night), "night washes the habitat");
  const glowOpacity = (tree) =>
    findNode(tree, (node) => node.props && node.props.filter === "url(#kandev-kandy-grotto-blurglow)").props.opacity;
  assert.equal(glowOpacity(day), undefined);
  assert.ok(glowOpacity(night) < 0.5, "night dims the glow");

  // Every id the mouth adds stays namespaced and resolvable.
  const ids = [];
  const refs = [];
  visit(night, (node) => {
    if (!node.props) return;
    if (node.props.id) ids.push(node.props.id);
    ["fill", "filter", "stroke", "clipPath"].forEach((key) => {
      const value = node.props[key];
      if (typeof value === "string" && value.startsWith("url(#")) refs.push(value.slice(5, -1));
    });
  });
  assert.ok(ids.every((id) => id.startsWith("kandev-kandy-grotto-")), ids.join(","));
  assert.ok(refs.every((ref) => ids.includes(ref)), refs.join(","));
});
