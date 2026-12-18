"use strict";

const assert = require("node:assert/strict");
const test = require("node:test");
const { findNode, loadBundle, sampleKandy, jsx, visit } = require("./harness.js");

// ---------------------------------------------------------------------------
// Counterfeit mark (v0.9.0) — the permanent stitched patch and speech spice
// a tamper-detected rebirth carries forever.
// ---------------------------------------------------------------------------

const findPatch = (root) => findNode(root, (n) => n.props && n.props.key === "cftpatch");

test("counterfeit kandys wear the stitched patch at every level, portrait included", () => {
  const render = loadBundle().plugin.__render;
  const marked = sampleKandy({ counterfeit: true, scarred: false });

  // Grown body: patch in the ordinary card render AND the chip portrait.
  const grown = render.creatureParts(jsx, marked);
  const patch = findPatch(grown);
  assert.ok(patch, "patch renders on the body");
  assert.ok(findPatch(render.creatureParts(jsx, marked, true)), "patch in the chip portrait");

  // The patch is fabric with cross-stitches, distinct from the scar line.
  const fabric = findNode(patch, (n) => n.type === "rect" && n.props.key === "cftfabric");
  assert.ok(fabric, "off-color fabric square");
  assert.ok(fabric.props.strokeDasharray, "sewn-on dashed border");
  let stitches = 0;
  visit(patch, (n) => {
    if (n.type === "line") stitches++;
  });
  assert.equal(stitches, 8, "four cross-stitch x marks");

  // The counterfeit EGG is patched too — a rebirth is visibly marked from
  // day one, in card and portrait mode.
  const egg = sampleKandy({ level: 1, counterfeit: true, scarred: false });
  assert.ok(findPatch(render.creatureParts(jsx, egg)), "patched egg");
  assert.ok(findPatch(render.creatureParts(jsx, egg, true)), "patched egg portrait");

  // An honest kandy (and an honest egg) never shows one.
  assert.equal(findPatch(render.creatureParts(jsx, sampleKandy({ counterfeit: false }))), null);
  assert.equal(
    findPatch(render.creatureParts(jsx, sampleKandy({ level: 1, counterfeit: false }))),
    null,
  );
});

test("counterfeit patch placement is deterministic from the lineage seed", () => {
  const render = loadBundle().plugin.__render;
  const marked = sampleKandy({ counterfeit: true, scarred: false });
  const a = findPatch(render.creatureParts(jsx, marked));
  const b = findPatch(render.creatureParts(jsx, marked));
  assert.equal(JSON.stringify(a), JSON.stringify(b), "same lineage, same patch");
  const other = findPatch(
    render.creatureParts(jsx, sampleKandy({ counterfeit: true, scarred: false, lineage_seed: 5150 })),
  );
  assert.notEqual(a.props.transform, other.props.transform, "different lineage, different placement");
  // Patch and scar coexist without sharing geometry (different rand salt).
  const both = render.creatureParts(jsx, sampleKandy({ counterfeit: true, scarred: true }));
  assert.ok(findPatch(both));
  assert.ok(findNode(both, (n) => n.props && n.props.key === "scar"), "scar still renders");
});

test("photo booth model and portrait carry the counterfeit mark", () => {
  const render = loadBundle().plugin.__render;
  render.setJsx(jsx);
  const model = render.photoModelFor(sampleKandy({ counterfeit: true, scarred: false }), 13);
  assert.equal(model.counterfeit, true);
  const portrait = render.photoPortraitSvg(jsx, model, "light", { current: null });
  assert.ok(findPatch(portrait), "patch appears in the shareable portrait");
  const honest = render.photoModelFor(sampleKandy({ counterfeit: false }), 13);
  assert.equal(honest.counterfeit, false);
  assert.equal(findPatch(render.photoPortraitSvg(jsx, honest, "light", { current: null })), null);
});

test("counterfeit speech spice mixes in at ~15%, deterministically", () => {
  const render = loadBundle().plugin.__render;
  const at = (data, ctx) => render.pickSpeech(data, ctx);
  const marked = { temperament_band: "content", mood: "content", counterfeit: true, lineage_seed: 3 };

  const resolved = render.speechPoolFor(marked, { timeOfDay: 13 });
  const size =
    resolved.pool.length +
    render.speechBagExtras(marked, resolved, render.speechSliceSeed(3, resolved.slice), 0).length;
  let cftCount = 0;
  for (let p = 0; p < size; p++) {
    const line = at(marked, { timeOfDay: 13, bagPos: p });
    assert.deepEqual(line, at(marked, { timeOfDay: 13, bagPos: p }), "picks are deterministic");
    if (line.ctx === "counterfeit") cftCount++;
  }
  const frac = cftCount / size;
  assert.ok(frac > 0.1 && frac < 0.2, `counterfeit spice ${frac}`);

  // A counterfeit that is ALSO scarred speaks both dark pools.
  const both = { temperament_band: "wary", mood: "content", scarred: true, counterfeit: true, lineage_seed: 7 };
  const resolvedBoth = render.speechPoolFor(both, { timeOfDay: 13 });
  const sizeBoth =
    resolvedBoth.pool.length +
    render.speechBagExtras(both, resolvedBoth, render.speechSliceSeed(7, resolvedBoth.slice), 0).length;
  const ctxsSeen = new Set();
  for (let p = 0; p < sizeBoth; p++) ctxsSeen.add(at(both, { timeOfDay: 13, bagPos: p }).ctx);
  assert.ok(ctxsSeen.has("counterfeit"), "counterfeit lines present");
  assert.ok(ctxsSeen.has("scarred"), "scarred lines still present");

  // An honest kandy never draws a counterfeit line, storage or not.
  const honest = { temperament_band: "content", mood: "content", lineage_seed: 3 };
  for (let p = 0; p < 80; p++) {
    assert.notEqual(at(honest, { timeOfDay: 13, bagPos: p }).ctx, "counterfeit");
  }
  // Asleep, the marked kandy only sleep-talks — the mark stays quiet.
  const murmur = at(marked, { timeOfDay: 23.9, tick: 3, asleep: true });
  assert.equal(murmur.ctx, "sleep");
});

test("gaze: pupils track the pointer, scaled by how much it trusts you", () => {
  const render = loadBundle().plugin.__render;
  render.setJsx(jsx);
  // Amplitude is trust-shaped: a fearful kandy follows your hand hardest,
  // a beloved one only glances — the flavor text finally made literal.
  const amp = render.gazeAmpFor;
  assert.ok(amp("fearful") > amp("wary"), "fearful tracks harder than wary");
  assert.ok(amp("wary") > amp("neutral"), "wary tracks harder than neutral");
  assert.ok(amp("neutral") > amp("content"), "neutral tracks harder than content");
  assert.ok(amp("content") > amp("beloved"), "beloved only glances");
  assert.equal(amp("nonsense"), amp("neutral"), "unknown bands fall back to neutral");
  assert.ok(amp("fearful") <= 1 && amp("beloved") > 0, "amplitudes stay within (0,1]");

  // Every pupil opts into tracking and declares its own travel radius, so
  // each archetype and eye size — including a gazer's 3-5 eyes — moves in
  // proportion.
  const collectPupils = (card) => {
    const found = [];
    visit(card, (node) => {
      const cls = node.props && node.props.className;
      if (typeof cls === "string" && cls.indexOf("kandev-kandy-pupil") >= 0) found.push(node);
    });
    return found;
  };
  const gazer = render.kandyCard(jsx, sampleKandy({ archetype: 8, level: 40 }), null, null, 13);
  const pupils = collectPupils(gazer);
  assert.ok(pupils.length >= 2, `pupils render (${pupils.length})`);
  for (const p of pupils) {
    const gr = p.props.style && p.props.style["--kandy-gr"];
    assert.match(String(gr), /^[\d.]+px$/, "pupil declares its own travel radius");
  }

  // Closed eyes cannot follow anything: an asleep card renders no pupils.
  const asleep = render.kandyCard(jsx, sampleKandy({ archetype: 8, level: 40 }), null, null, 23.9);
  assert.equal(collectPupils(asleep).length, 0, "asleep: nothing to track with");
});
