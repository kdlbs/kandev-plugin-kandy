"use strict";

const assert = require("node:assert/strict");
const test = require("node:test");
const { bondPanel } = require("../src/components/bond.js");
const { jsx, findNode, textContent, loadBundle, sampleKandy } = require("./harness.js");

function tip(data, care) {
  const panel = bondPanel(jsx, data, care);
  const summary = findNode(panel, (node) => node.type === "summary");
  assert.equal(textContent(summary).trim(), "", "the collapsed meter shows only icons");
  return textContent(findNode(panel, (node) => node.props.className === "kb-rules")).replace(/\s+/g, " ");
}

test("only the hearts occupy the progress row, with the tip closed by default", () => {
  const render = loadBundle().plugin.__render;
  render.setJsx(jsx);
  for (const care of [null, { onPet() {} }]) {
    const data = sampleKandy({ mood: "elated", temperament_band: "neutral", scarred: false });
    const card = render.kandyCard(jsx, data, null, care, 13);
    const panel = findNode(card, (node) => node.props.className === "kandev-kandy-bond");
    assert.equal(panel.type, "details");
    assert.equal(panel.props.open, undefined);
    const summary = findNode(panel, (node) => node.type === "summary");
    assert.equal(summary.props["aria-label"], "Shared bond, neutral, 3 of 5 hearts");
    assert.equal(textContent(summary).trim(), "");
    const row = findNode(card, (node) => Array.isArray(node.props.children) && node.props.children.includes(panel));
    assert.match(textContent(row), /through level 12/);
  }
});

test("older servers show milestones without guessing personal progress", () => {
  const data = { temperament_band: "neutral" };
  const initial = tip(data);
  assert.match(initial, /10 treats/);
  assert.match(initial, /every 5 min/);
  assert.match(initial, /Water or 12h without treats/);
  assert.equal(tip(data, { fx: 100 }), initial);
  assert.match(tip(data, { recoveringFromWater: true }), /3h/);
  assert.match(tip({ ...data, refusing_pets: true }), /first minute/);
});

test("the tip reflects shared progress, cooldown, fading and recovery", () => {
  const label = (band, bond) => tip({ temperament_band: band, bond });
  const waiting = label("neutral", { state: "cooldown", treats_to_next: 9, wait_minutes: 5 });
  assert.match(waiting, /9 treats to reach 4 hearts/);
  assert.match(waiting, /Next treat in 5 min/);
  const fading = label("content", { state: "fading", treats_to_next: 1 });
  assert.match(fading, /1 treat to reach 5 hearts/);
  assert.match(fading, /Fading after 12h/);
  const soaked = label("neutral", { state: "soaked", wait_minutes: 179 });
  assert.match(soaked, /2h 59m/);
  assert.match(label("wary", { state: "recovering", treats_to_next: 2 }), /2 treats to reach 3 hearts/);
  assert.match(label("beloved", { state: "ready" }), /Full bond/);
});
