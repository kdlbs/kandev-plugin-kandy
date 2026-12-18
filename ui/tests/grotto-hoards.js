"use strict";

const assert = require("node:assert/strict");
const test = require("node:test");
const { loadBundle, sampleKandy, jsx, visit } = require("./harness.js");

test("Token Grotto hoards escalate up a fixed, capped spectacle ladder", () => {
  const render = loadBundle().plugin.__render;
  assert.equal(typeof render.hoardTierFor, "function");
  assert.equal(typeof render.hoardStyleFor, "function");

  // The ladder is ordered and its final tier is a true ceiling: nothing past
  // it, so a trillion-token pile looks identical to a 4-billion-token one —
  // deliberately, since neither is reachable in practice (see server/level.go
  // bandMax for the same "design stops mattering past X" precedent).
  const tiers = render.hoardTiers;
  assert.ok(tiers.length >= 8);
  assert.equal(tiers[tiers.length - 1].max, Infinity);
  tiers.forEach((tier, i) => {
    if (i > 0) assert.ok(tier.max > tiers[i - 1].max, "each tier ladder step climbs");
  });

  assert.equal(render.hoardTierFor("100").tier.name, tiers[0].name);
  assert.equal(render.hoardTierFor("5000000000").index, tiers.length - 1);
  assert.equal(render.hoardTierFor("9007199254740993").index, tiers.length - 1, "absurd counts stay pinned to the ceiling tier, not crash or overflow");
  assert.equal(render.hoardTierFor(null).index, 0, "an unavailable count reads as the bottom tier, never fabricated size");

  // SPECTACLE is deterministic and depends only on the token count, not on
  // which model/agent it belongs to.
  assert.deepEqual(render.hoardTierFor("40000000"), render.hoardTierFor("40000000"));

  // IDENTITY: one style per lineage_seed, stable across calls, and there is
  // more than one so friends' grottos can actually look different.
  assert.ok(render.hoardStyles.length >= 4);
  assert.deepEqual(render.hoardStyleFor(12345), render.hoardStyleFor(12345));
  const seenStyles = new Set();
  for (let seed = 1; seed <= 200; seed++) seenStyles.add(render.hoardStyleFor(seed).id);
  assert.ok(seenStyles.size > 1, "distinct lineages land on more than one style");
});

test("Token Grotto pile size follows the square root of the chamber share", () => {
  const render = loadBundle().plugin.__render;
  const scale = render.tokenPileScale;

  // Piles inside one order of magnitude must stay visibly apart: the shipped
  // log-of-magnitude curve drew 51M and 12.4M as the same stack.
  assert.ok(scale("51000000", "51000000") - scale("12400000", "51000000") > 0.35);
  assert.ok(Math.abs(scale("12400000", "51000000") - (0.16 + 0.84 * Math.sqrt(12.4 / 51))) < 0.02);
  assert.ok(scale("1", "51000000") >= 0.16, "the smallest pile stays visible and selectable");
  assert.ok(scale("1", "51000000") <= 0.2, "and stays visibly smaller than its neighbours");
  assert.ok(scale("51000000", "51000000") <= 1);
});

test("Token Grotto hoard shape and material come from absolute tokens, proportion only sizes it", () => {
  const render = loadBundle().plugin.__render;
  const model = render.tokenGrottoModelFor(
    sampleKandy({
      lineage_seed: 777,
      token_grotto: {
        status: "ready",
        total_tokens: "250200",
        rooms: [
          {
            agent_type: "claude-acp",
            label: "Claude Code",
            tokens: "250200",
            // A small room where the "biggest" model is still absolutely
            // modest — proportion alone would draw it as the room's grandest
            // pile. It must NOT get a chest just for winning a small room:
            // 250K sits in the "coin mound" tier on the absolute ladder.
            models: [
              { name: "dominant-but-modest", tokens: "250000" },
              { name: "barely-anything", tokens: "200" },
            ],
          },
        ],
      },
    }),
  );
  const room = render.tokenGrottoRoom(jsx, "DialogTitle", model, "claude-acp", null, { current: null }, () => {}, () => {}, () => {}, { type: "kandy" }, "right", 777);
  const piles = [];
  visit(room, (node) => {
    if (node.props && node.props["data-grotto-model"]) piles.push(node);
  });
  assert.equal(piles.length, 2);
  const dominant = piles.find((p) => p.props["data-grotto-model"] === "dominant-but-modest");
  assert.equal(dominant.props["data-grotto-tier"], "coin mound");

  // Same absolute count, wildly different relative position (biggest model
  // in a whale room vs. a modest one): the tier name must match either way.
  const whaleRoomModel = render.tokenGrottoModelFor(
    sampleKandy({
      token_grotto: {
        status: "ready",
        total_tokens: "500000000",
        rooms: [
          {
            agent_type: "claude-acp",
            label: "Claude Code",
            tokens: "500000000",
            models: [
              { name: "same-as-above", tokens: "250000" },
              { name: "a-real-whale", tokens: "499750000" },
            ],
          },
        ],
      },
    }),
  );
  const whaleRoom = render.tokenGrottoRoom(jsx, "DialogTitle", whaleRoomModel, "claude-acp", null, { current: null }, () => {}, () => {}, () => {}, { type: "kandy" }, "right", 1);
  const whalePiles = [];
  visit(whaleRoom, (node) => {
    if (node.props && node.props["data-grotto-model"]) whalePiles.push(node);
  });
  const sameAsAbove = whalePiles.find((p) => p.props["data-grotto-model"] === "same-as-above");
  assert.equal(sameAsAbove.props["data-grotto-tier"], "coin mound", "250K reads the same tier whether it's the room's biggest or its smallest");
});

test("the same model name in two different rooms renders two independent piles, not one merged total", () => {
  const render = loadBundle().plugin.__render;
  // Pile keys are scoped by agentType joined with model.name on a NUL
  // separator (see MERGED_PILE_KEY's own sentinel style), so a model name
  // reused across rooms (a very ordinary thing — two agents both running a
  // model called e.g. "gpt-5") must never merge or collide.
  const model = render.tokenGrottoModelFor(
    sampleKandy({
      token_grotto: {
        status: "ready",
        total_tokens: "300",
        rooms: [
          { agent_type: "codex-acp", label: "Codex", tokens: "200", models: [{ name: "shared-model", tokens: "200" }] },
          { agent_type: "claude-acp", label: "Claude Code", tokens: "100", models: [{ name: "shared-model", tokens: "100" }] },
        ],
      },
    }),
  );
  const pilesIn = (agentType) => {
    const room = render.tokenGrottoRoom(jsx, "DialogTitle", model, agentType, null, { current: null }, () => {}, () => {}, () => {}, {
      type: "kandy",
    });
    const piles = [];
    visit(room, (node) => {
      if (node.props && node.props["data-grotto-model"]) piles.push(node);
    });
    return piles;
  };

  const codexPiles = pilesIn("codex-acp");
  const claudePiles = pilesIn("claude-acp");
  assert.equal(codexPiles.length, 1);
  assert.equal(claudePiles.length, 1);
  assert.equal(codexPiles[0].props.key, "codex-acp\u0000shared-model");
  assert.equal(claudePiles[0].props.key, "claude-acp\u0000shared-model");
  assert.match(codexPiles[0].props["aria-label"], /shared-model, 200 tokens in Codex chamber/);
  assert.match(claudePiles[0].props["aria-label"], /shared-model, 100 tokens in Claude Code chamber/);
});
