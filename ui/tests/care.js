"use strict";

const assert = require("node:assert/strict");
const test = require("node:test");
const { loadBundle, sampleKandy, jsx, findNode, textContent, visit } = require("./harness.js");

test("hold-to-tip overlay renders tilt, cancel, and reduced-motion static buckets", () => {
  const render = loadBundle().plugin.__render;
  const data = sampleKandy();

  const tilt = render.holdTipOverlay(jsx, { seq: 1, mode: "tilt" }, data);
  const tiltBucket = findNode(tilt, (node) => node.type === "svg");
  assert.equal(tiltBucket.props.className, "kandev-kandy-holdtip");
  // Duration inline so the CSS stays a single linear ramp the JS can map
  // elapsed time back onto.
  assert.equal(tiltBucket.props.style.animationDuration, "700ms");
  assert.equal(tiltBucket.props.viewBox, "0 0 44 44");

  const cancel = render.holdTipOverlay(jsx, { seq: 2, mode: "cancel", rot: -52.34 }, data);
  const cancelBucket = findNode(cancel, (node) => node.type === "svg");
  assert.equal(cancelBucket.props.className, "kandev-kandy-holdcancel");
  assert.equal(cancelBucket.props.style["--kandy-holdrot"], "-52.3deg");

  const still = render.holdTipOverlay(jsx, { seq: 3, mode: "static" }, data);
  const stillBucket = findNode(still, (node) => node.type === "svg");
  assert.equal(stillBucket.props.className, "kandev-kandy-holdtip-static");
  assert.equal(stillBucket.props.style.animationDuration, undefined);

  // All three hover above the same creature contact point.
  const c = render.bonkContactFor(data);
  assert.equal(tiltBucket.props.style.left, c.x - 15 + "px");
  assert.equal(tiltBucket.props.style.top, c.y - 36 - 15 + "px");
});

test("care hint text is pointer-aware", () => {
  const render = loadBundle().plugin.__render;
  assert.equal(render.careHintText(false), "Click Kandy");
  assert.equal(render.careHintText(true), "Tap Kandy");
});

test("Kandy card explains care and growth from the info icon beside mood", () => {
  const render = loadBundle().plugin.__render;
  render.setJsx(jsx);
  const card = render.kandyCard(jsx, sampleKandy(), null, null, 13);
  const infoButton = findNode(
    card,
    (node) => node.type === "button" && node.props["aria-label"] === "How Kandy works",
  );
  const help = findNode(
    card,
    (node) => node.props && node.props.className === "kandev-kandy-helpcontent",
  );
  const helpText = textContent(help).replace(/\s+/g, " ");

  assert.ok(infoButton, "the card exposes a keyboard-focusable info control");
  assert.equal(infoButton.props.type, "button");
  assert.equal(infoButton.props["aria-describedby"], "kandev-kandy-help-text");
  assert.equal(help.props.role, "tooltip");
  assert.match(helpText, /Click or tap Kandy to give a treat and build trust/);
  assert.match(helpText, /Right-click or press and hold to splash Kandy. Water lowers trust/);
  assert.match(helpText, /Messages and completed agent turns and runs help it grow/);
  assert.match(helpText, /Select the hearts for bond tips/);
  assert.match(helpText, /One Kandy is shared across this Kandev instance/);
});

test("Kandy help opens on hover and keyboard focus within the card", () => {
  const { document, plugin } = loadBundle();
  plugin.initialize(
    {
      registerComponent() {},
      registerWsHandler() {},
    },
    { jsx, ui: {} },
  );

  const css = document.getElementById("kandev-kandy-style").textContent;
  assert.match(css, /\.kandev-kandy-help:hover \.kandev-kandy-helpcontent/);
  assert.match(css, /\.kandev-kandy-help:focus-within \.kandev-kandy-helpcontent/);
  assert.match(css, /\.kandev-kandy-helpcontent\{[^}]*width:214px/);
  assert.match(
    css,
    /\.kandev-kandy-tooltip:has\(\.kandev-kandy-help:hover\).*overflow:visible!important/,
    "hover preview releases its clipping while the help panel is open",
  );
  assert.match(
    css,
    /#kandev-kandy-dialog:has\(\.kandev-kandy-help:focus-within\).*overflow:visible!important/,
    "dialog releases its clipping for keyboard users",
  );

  plugin.destroy();
});

test("pet zone wires the coarse-pointer hold and blocks gesture stealing", () => {
  const cleanups = [];
  const React = {
    Fragment: "Fragment",
    useEffect(effect) {
      cleanups.push(effect());
    },
    useRef(value) {
      return { current: value };
    },
    useState(value) {
      return [typeof value === "function" ? value() : value, () => {}];
    },
  };
  let Widget = null;
  const runtime = loadBundle();
  runtime.plugin.initialize(
    {
      registerComponent(slot, component) {
        Widget = component;
      },
      registerWsHandler() {},
    },
    {
      React,
      api: {
        fetch() {
          return Promise.resolve({ json: () => Promise.resolve(sampleKandy()) });
        },
      },
      jsx,
      ui: {
        Dialog: "Dialog",
        DialogContent: "DialogContent",
        DialogTitle: "DialogTitle",
        Tooltip: "Tooltip",
        TooltipContent: "TooltipContent",
        TooltipTrigger: "TooltipTrigger",
      },
    },
  );

  const tree = Widget();
  const dialog = findNode(tree, (node) => node.type === "DialogContent");
  const petZone = findNode(
    dialog,
    (node) => node.type === "button" && node.props.id === "kandev-kandy-pet-zone",
  );
  assert.ok(petZone, "dialog renders the pet zone");
  // The hold lifecycle: down starts (coarse only), up/cancel disambiguate.
  assert.equal(typeof petZone.props.onPointerDown, "function");
  assert.equal(typeof petZone.props.onPointerUp, "function");
  assert.equal(typeof petZone.props.onPointerCancel, "function");
  assert.equal(typeof petZone.props.onClick, "function");
  assert.equal(typeof petZone.props.onContextMenu, "function");
  // touch-action none: a mid-hold press must never turn into a scroll.
  assert.equal(petZone.props.style.touchAction, "none");
  assert.equal(petZone.props.style.userSelect, "none");

  // The stylesheet carries the hold keyframes and suppresses the tilt and
  // cancel animations (never the static signal) under reduced motion.
  const css = runtime.document.head.children[0].textContent;
  assert.match(css, /@keyframes kandev-kandy-holdtip\{0%\{opacity:0;transform:rotate\(0deg\)\}/);
  assert.match(css, /@keyframes kandev-kandy-holdcancel\{0%\{opacity:0\.95;transform:rotate\(var\(--kandy-holdrot,-52deg\)\)\}/);
  assert.match(css, /kandev-kandy-holdtip-static\{position:absolute;opacity:0\.95/);
  const reduced = css.slice(css.indexOf("(prefers-reduced-motion: reduce)"));
  assert.match(reduced, /\.kandev-kandy-holdtip,\.kandev-kandy-holdcancel/);
  assert.ok(!/holdtip-static/.test(reduced), "static bucket survives reduced motion");

  cleanups.forEach((cleanup) => cleanup && cleanup());
  runtime.plugin.destroy();
});

// ---------------------------------------------------------------------------
// v0.7.0 — seasons, speech bubbles, arrival greetings.
// ---------------------------------------------------------------------------

test("bites, crumbs and water follow the face through growth, flips, work and sleep", () => {
  const { plugin } = loadBundle();
  const r = plugin.__render;
  r.setJsx(jsx);
  const layer = (node, cls) => findNode(node, (n) => n.props.className === cls);
  for (const work of ["", "plans", "typing", "nap"]) {
    for (let archetype = 0; archetype < 10; archetype++) {
      for (const level of [2, 54, 100]) {
        const data = sampleKandy({ level, archetype });
        const card = (fx) => r.kandyCard(jsx, data, null, { work, onPet() {}, ...fx },
          work === "nap" ? 1 : 13, "winter", null, { x: 25, facing: -1 });
        const eating = card(work === "nap" ? { sleepyFx: 12 } : { fx: 12 });
        for (const name of ["kc-hold", "kc-cookie", "kc-bite", "kc-jaw", "kc-cheeks"]) {
          assert.ok(layer(eating, name), name);
        }
        assert.equal(layer(eating, "kc-wash"), null);
        const soaked = card({ bonkFx: 34 });
        for (const name of ["kc-wash", "kc-bead", "kc-runoff", "kc-flinch", "kandev-kandy-pour"]) {
          assert.ok(layer(soaked, name), name);
        }
        assert.equal(layer(soaked, "kc-cookie"), null);
        assert.equal(!!layer(soaked, "kc-puddle"), !work);
        for (const tree of [eating, soaked]) {
          assert.equal(!!layer(tree, "kw-table"), !!work && work !== "nap");
          assert.equal(!!layer(tree, "kw-bed"), work === "nap");
          assert.doesNotMatch(JSON.stringify(tree), /NaN|Infinity/);
        }
        const pour = layer(soaked, "kandev-kandy-pour").props.style;
        const top = parseFloat(pour.top);
        assert.ok(top >= 0 && top + parseFloat(pour.height) < 124);
        if (work !== "nap") {
          const crumbs = [];
          visit(eating, (node) => {
            if (node.props.className === "kandev-kandy-crumb") crumbs.push(node.props.style);
          });
          assert.equal(crumbs.length, 10);
          assert.equal(crumbs[0].animationDelay, "660ms");
          assert.equal(crumbs[5].animationDelay, "1360ms");
          const y = parseFloat(crumbs[0].top);
          assert.ok(y > top + parseFloat(pour.height) && y < 124);
        }
      }
    }
  }
});

test("replaying a bite restarts the cookie, while eggs and refusals keep the wrapped treat", () => {
  const r = loadBundle().plugin.__render;
  r.setJsx(jsx);
  const card = (level, fx) => r.kandyCard(jsx, sampleKandy({ level }), null, { onPet() {}, ...fx }, 13);
  for (const seq of [1, 2]) {
    assert.ok(findNode(card(54, { fx: seq }), (n) => n.props.key === "snack" + seq));
  }
  for (const tree of [card(1, { fx: 1 }), card(54, { distrustFx: 1 })]) {
    assert.ok(findNode(tree, (n) => n.props.key === "treat"));
    assert.equal(findNode(tree, (n) => n.props.className === "kc-cookie"), null);
  }
});
