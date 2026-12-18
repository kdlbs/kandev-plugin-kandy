"use strict";

const assert = require("node:assert/strict");
const test = require("node:test");
const { loadBundle, sampleKandy, jsx, findNode } = require("./harness.js");

test("bedding follows the local sleep night across midnight and varies by lineage and habitat", () => {
  const r = loadBundle().plugin.__render;
  const night = r.beddingNight(new Date(2026, 11, 31, 23, 55));
  assert.equal(r.beddingNight(new Date(2027, 0, 1, 7)), night);
  assert.equal(r.beddingNight(new Date(2027, 0, 1, 22)), night + 1);
  const frames = new Set();
  for (let biome = 0; biome < 4; biome++) {
    const data = sampleKandy({ biome });
    const first = r.beddingFor(data, night);
    assert.deepEqual(r.beddingFor(data, night), first);
    assert.notEqual(first.quilt, r.beddingFor(data, night + 1).quilt);
    frames.add(first.wood);
    const variants = new Set();
    for (let i = 0; i < 90; i++) {
      const bed = r.beddingFor(data, night + i);
      assert.equal(bed.wood, first.wood);
      variants.add([bed.quilt, bed.weave].join("-"));
    }
    assert.equal(variants.size, 9);
    const patterns = new Set(Array.from({ length: 32 }, (_, i) =>
      r.beddingFor({ ...data, lineage_seed: i + 1 }, night).weave));
    assert.equal(patterns.size, 3);
  }
  assert.equal(frames.size, 4);
});

test("sleep uses the same bed on the card and photo, including nights without agent activity", () => {
  const r = loadBundle().plugin.__render;
  r.setJsx(jsx);
  const data = sampleKandy({ level: 54, archetype: 2, biome: 3 });
  const bed = (tree) => findNode(tree, (node) => node.props.className === "kw-bed");
  const card = (hour, care, shown = data) => r.kandyCard(jsx, shown, null, care, hour, "winter");
  const asleep = bed(card(1, null));
  assert.ok(asleep);
  for (const tree of [
    card(1, { sleepyFx: 123 }),
    card(1, { work: "nap" }),
    r.photoPortraitSvg(jsx, r.photoModelFor(data, 1), "light"),
  ]) {
    assert.equal(bed(tree).props["data-bedding"], asleep.props["data-bedding"]);
    assert.equal(findNode(tree, (node) => node.props.className === "kw-table"), null);
  }
  const chip = r.creatureSvg(jsx, { ...data, sleep_state: "asleep" }, 16, "", true);
  assert.ok(findNode(chip, (n) => n.props.key === "chip-quilt"));
  assert.equal(bed(card(1, { bonkFx: 123 })).props["data-bedding"], asleep.props["data-bedding"]);
  assert.equal(bed(card(1, null, sampleKandy({ level: 1 }))), null);
  assert.equal(bed(card(13, null)), null);
  assert.equal(bed(card(13, { work: "typing" })), null);
});
