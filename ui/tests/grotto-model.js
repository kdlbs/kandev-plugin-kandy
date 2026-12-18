"use strict";

const assert = require("node:assert/strict");
const test = require("node:test");
const { loadBundle, sampleKandy, jsx, visit, findNode, textContent } = require("./harness.js");
const fs = require("node:fs");
const path = require("node:path");
const grottoDir = path.join(__dirname, "../src/grotto");
const grottoSource = fs.readdirSync(grottoDir).map(file => fs.readFileSync(path.join(grottoDir, file), "utf8")).join("\n");

test("token grotto model allowlists and sorts aggregate usage only", () => {
  const render = loadBundle().plugin.__render;
  assert.equal(typeof render.tokenGrottoModelFor, "function");
  const model = render.tokenGrottoModelFor(
    sampleKandy({
      token_grotto: {
        status: "partial",
        observed_since: "2026-07-28T12:00:00Z",
        total_tokens: "162",
        task_id: "TASK-SECRET",
        prompt: "PROMPT-SECRET",
        rooms: [
          {
            agent_type: "codex-acp",
            label: "Codex",
            tokens: "42",
            session_id: "SESSION-SECRET",
            models: [
              { name: "small", tokens: "2", response: "RESPONSE-SECRET" },
              { name: "large", tokens: "40" },
            ],
          },
          {
            agent_type: "claude-acp",
            label: "Claude Code",
            tokens: "120",
            models: [{ name: "sonnet", tokens: "120", recent_rank: "3" }],
          },
        ],
      },
    }),
  );

  assert.deepEqual(JSON.parse(JSON.stringify(model)), {
    status: "partial",
    observedSince: "2026-07-28T12:00:00Z",
    totalTokens: "162",
    rooms: [
      {
        agentType: "claude-acp",
        label: "Claude Code",
        tokens: "120",
        models: [{ name: "sonnet", tokens: "120", recentRank: "3" }],
      },
      {
        agentType: "codex-acp",
        label: "Codex",
        tokens: "42",
        models: [
          { name: "large", tokens: "40", recentRank: "" },
          { name: "small", tokens: "2", recentRank: "" },
        ],
      },
    ],
  });
  assert.equal(JSON.stringify(model).includes("SECRET"), false);
});

test("token grotto model never fabricates zero for unavailable counts", () => {
  const render = loadBundle().plugin.__render;
  const missing = render.tokenGrottoModelFor(sampleKandy());
  const malformed = render.tokenGrottoModelFor(
    sampleKandy({
      token_grotto: {
        status: "partial",
        total_tokens: "not-a-number",
        rooms: [{ agent_type: "codex-acp", label: "Codex", models: [{ name: "gpt", tokens: -1 }] }],
      },
    }),
  );

  assert.equal(missing.totalTokens, null);
  assert.equal(malformed.totalTokens, null);
  assert.equal(malformed.rooms[0].tokens, null);
  assert.equal(malformed.rooms[0].models[0].tokens, null);
});

test("token grotto formats large decimal strings without precision loss", () => {
  const render = loadBundle().plugin.__render;
  assert.equal(typeof render.formatTokenExact, "function");
  assert.equal(render.formatTokenExact("9007199254740993", "en-US"), "9,007,199,254,740,993");
  assert.equal(render.formatTokenExact(null, "en-US"), "Unavailable");
  assert.match(render.formatTokenCompact("9007199254740993", "en-US"), /^[\d,.]+[A-Z]+$/);
});

test("token grotto hub and chamber render accessible doors and model piles", () => {
  const render = loadBundle().plugin.__render;
  assert.equal(typeof render.tokenGrottoHub, "function");
  assert.equal(typeof render.tokenGrottoRoom, "function");
  const model = render.tokenGrottoModelFor(
    sampleKandy({
      token_grotto: {
        status: "partial",
        observed_since: "2026-07-28T12:00:00Z",
        total_tokens: "9007199254741113",
        rooms: [
          {
            agent_type: "claude-acp",
            label: "Claude Code",
            tokens: "9007199254740993",
            models: [{ name: "claude-sonnet-4-5", tokens: "9007199254740993" }],
          },
          {
            agent_type: "codex-acp",
            label: "Codex",
            tokens: "120",
            models: [
              { name: "gpt-5.6-codex", tokens: "100" },
              { name: "gpt-5.6-mini-with-a-very-long-model-name", tokens: "20" },
            ],
          },
        ],
      },
    }),
  );
  let opened = null;
  const hub = render.tokenGrottoHub(jsx, "DialogTitle", model, { type: "kandy" }, { current: null }, (agentType) => {
    opened = agentType;
  }, () => {}, () => {});
  const doors = [];
  visit(hub, (node) => {
    if (node.type === "button" && node.props["data-grotto-agent"]) doors.push(node);
  });

  assert.equal(hub.props.role, "region");
  assert.equal(hub.props["aria-label"], "Kandy Token Grotto");
  assert.ok(findNode(hub, (node) => node.props && node.props["aria-label"] === "Agent chambers"));
  assert.equal(doors.length, 2);
  assert.equal(doors[0].props.key, "claude-acp");
  assert.match(doors[0].props["aria-label"], /Claude Code, 9,007,199,254,740,993 tokens, open chamber/);
  doors[1].props.onClick();
  assert.equal(opened, "codex-acp");
  assert.match(textContent(hub), /Some usage is estimated or incomplete/);
  assert.doesNotMatch(textContent(hub), /next page|page 1/i);

  let revealed = null;
  const room = render.tokenGrottoRoom(
    jsx,
    "DialogTitle",
    model,
    "codex-acp",
    "codex-acp\u0000gpt-5.6-codex",
    { current: null },
    () => {},
    () => {},
    (key) => {
      revealed = key;
    },
    { type: "kandy-in-room" },
  );
  const piles = [];
  visit(room, (node) => {
    if (node.props && node.props["data-grotto-model"]) piles.push(node);
  });

  assert.equal(piles.length, 2);
  assert.equal(piles[0].props.key, "codex-acp\u0000gpt-5.6-codex");
  // Piles are floor furniture now, not HTML buttons: they are SVG groups
  // standing on a spot, still operable by pointer and keyboard.
  assert.equal(piles[0].type, "g");
  assert.equal(piles[0].props.role, "button");
  assert.equal(piles[0].props.tabIndex, 0);
  assert.match(piles[0].props.transform, /^translate\(\d+ \d+\)$/);
  assert.equal(piles[0].props["aria-pressed"], true);
  assert.equal(piles[1].props["aria-pressed"], false);
  assert.ok(findNode(room, (node) => node.type === "svg" && node.props.className === "kandev-kandy-token-stage"));
  assert.ok(findNode(piles[0], (node) => node.props && node.props.className === "kandev-kandy-token-pile-hoard"));
  assert.equal(piles[0].props["data-grotto-tier"], "loose coins", "100 tokens sits in the lowest hoard tier");
  assert.match(piles[0].props["aria-label"], /gpt-5\.6-codex, 100 tokens in Codex chamber/);
  assert.match(textContent(room), /gpt-5\.6-mini-with-a-very-long-model-name/);
  const longName = findNode(piles[1], (node) => node.props && node.props.className === "kandev-kandy-token-pile-name");
  assert.ok(longName);
  assert.equal(textContent(longName).length, 18, "long floor labels are capped to a bounded visible name");
  assert.match(textContent(longName), /…$/);
  assert.match(longName.props.transform, /^scale\(/, "floor labels scale into their spot instead of overflowing neighbours");
  piles[1].props.onClick();
  assert.equal(revealed, "codex-acp\u0000gpt-5.6-mini-with-a-very-long-model-name");
  assert.ok(render.tokenPileScale("100", "100") > render.tokenPileScale("20", "100"));
  assert.equal(render.tokenGrottoVisiblePileName("short-model"), "short-model");
  assert.equal(render.tokenGrottoVisiblePileName("a-model-name-that-is-too-long").length, 18);
  assert.ok(findNode(room, (node) => node.props && /kandev-kandy-grotto-room-scene/.test(node.props.className || "")));
  assert.ok(findNode(room, (node) => node.type === "kandy-in-room"));
});

test("chambers hang off both cave walls as passages, biggest first", () => {
  const render = loadBundle().plugin.__render;
  const model = render.tokenGrottoModelFor(
    sampleKandy({
      token_grotto: {
        status: "ready",
        total_tokens: "660",
        rooms: [
          { agent_type: "codex-acp", label: "Codex", tokens: "300", models: [] },
          { agent_type: "claude-acp", label: "Claude Code", tokens: "200", models: [] },
          { agent_type: "gemini-acp", label: "Gemini", tokens: "100", models: [] },
          { agent_type: "opencode-acp", label: "OpenCode", tokens: "60", models: [] },
          { agent_type: "mystery-agent", label: "Mystery agent", tokens: "0", models: [] },
        ],
      },
    }),
  );
  const hub = render.tokenGrottoHub(jsx, "DialogTitle", model, { type: "kandy" }, { current: null }, () => {}, () => {}, () => {});
  const doors = [];
  visit(hub, (node) => {
    if (node.type === "button" && node.props["data-grotto-agent"]) doors.push(node);
  });

  assert.equal(doors.length, 5);
  // DOM order stays token order, so the keyboard still walks the chambers
  // biggest-first however they are placed on the walls.
  assert.deepEqual(
    doors.map((door) => door.props["data-grotto-agent"]),
    ["codex-acp", "claude-acp", "gemini-acp", "opencode-acp", "mystery-agent"],
  );
  // Sides alternate, and each pair sits one row further into the cave.
  assert.deepEqual(doors.map((door) => door.props["data-grotto-side"]), ["left", "right", "left", "right", "left"]);
  assert.deepEqual(doors.map((door) => door.props.style.gridColumn), [1, 3, 1, 3, 1]);
  assert.deepEqual(doors.map((door) => door.props.style.gridRow), [1, 1, 2, 2, 3]);
  assert.ok(doors.every((door) => /is-(left|right)/.test(door.props.className)));

  // Kandy stands on the cave floor: a full-width row below the last pair of
  // passages, bottom-aligned so it never floats mid-cave.
  const hubGrid = findNode(hub, (node) => node.props && /kandev-kandy-grotto-hub/.test(node.props.className || ""));
  assert.equal(hubGrid.props.style.gridTemplateRows, "repeat(3, auto) 1fr");
  const kandy = findNode(hub, (node) => node.props && node.props.className === "kandev-kandy-grotto-kandy");
  assert.equal(kandy.props.style.gridColumn, "1 / -1");
  assert.equal(kandy.props.style.gridRow, 4);
  assert.equal(kandy.props.style.alignSelf, "end");

  // The paths are the hub grid itself — no inner wrapper to break the shared
  // rows, and no centred door grid left behind.
  assert.doesNotMatch(grottoSource, /kandev-kandy-grotto-grid/);
});

test("the hub renders its empty state instead of a door grid when there are no chambers yet", () => {
  const render = loadBundle().plugin.__render;
  const model = render.tokenGrottoModelFor(sampleKandy());
  assert.equal(model.rooms.length, 0, "sampleKandy carries no token_grotto rooms");
  const hub = render.tokenGrottoHub(jsx, "DialogTitle", model, { type: "kandy" }, { current: null }, () => {}, () => {}, () => {});

  const empty = findNode(hub, (node) => node.props && node.props.className === "kandev-kandy-grotto-empty");
  assert.ok(empty, "renders the empty shore instead of a door grid");
  assert.equal(empty.props["aria-label"], "No chambers yet");
  assert.doesNotMatch(textContent(hub), /No chambers yet\./);
  assert.doesNotMatch(textContent(hub), /Kandy is listening\./);
  assert.equal(findNode(empty, (node) => node.props && /grotto-empty-(copy|door)/.test(node.props.className || "")), null);
  const emptyKandy = findNode(empty, (node) => node.props && node.props.className === "kandev-kandy-grotto-kandy");
  assert.ok(emptyKandy, "empty hub docks Kandy in the floor stacking row");
  assert.ok(findNode(emptyKandy, (node) => node.type === "kandy"), "the creature renders inside the floor row");
  assert.equal(findNode(hub, (node) => node.props && node.props["data-grotto-agent"]), null);
});

test("chamber floor spots rank by size and recency, and merge the overflow", () => {
  const render = loadBundle().plugin.__render;
  const spots = render.chamberPileSpots;

  assert.equal(spots.length, 10);
  // Spot order is prominence order: the front of the room is both nearer the
  // bottom of the art and drawn larger.
  assert.ok(spots[0].y > spots[spots.length - 1].y);
  assert.ok(spots[0].scale > spots[spots.length - 1].scale);
  assert.ok(spots.every((spot) => spot.y >= 460 && spot.y <= 700), "every spot stands on the drawn floor");
  // The front row no longer crowds the viewBox bottom: the lowest spot's own
  // labels (drawn +44 below it) and its ground-shadow hit area (drawn +52
  // below) must stay inside the 700-tall scene.
  assert.ok(spots[0].y <= 632, "front spot leaves room below for its labels and hit area (<=632 of 700)");
  // No depth row floats far from its neighbours — the previous bimodal
  // layout left an ~80px hole between the mid and front clusters.
  const ys = spots.map((s) => s.y);
  const gaps = ys.slice(0, -1).map((y, i) => ys[i] - ys[i + 1]);
  assert.ok(Math.max(...gaps) <= 48, "no gap between adjacent depth rows exceeds 48 viewBox units: " + gaps.join(","));

  const model = (name, tokens, recentRank) => ({ name, tokens, recentRank });
  // Fewer models than spots: everyone stands on their own, biggest first.
  const few = render.tokenPilePlacement([
    model("small", "5", "2"),
    model("big", "900", "1"),
  ]);
  assert.deepEqual(few.map((entry) => entry.model.name), ["big", "small"]);
  assert.ok(few.every((entry) => !entry.merged));

  // More models than spots: nine stand alone, the rest share the last spot.
  const many = [];
  for (let i = 0; i < 14; i++) {
    // Descending size, ascending recency: rank 0 is the biggest and the oldest,
    // rank 13 is the smallest and the newest.
    many.push(model("m" + i, String(1000 - i * 10), String(i + 1)));
  }
  const placed = render.tokenPilePlacement(many);
  assert.equal(placed.length, 10);
  assert.equal(placed.filter((entry) => entry.merged).length, 1);
  const merged = placed[placed.length - 1];
  assert.ok(merged.merged, "the overflow takes the last spot");

  const standing = placed.slice(0, 9).map((entry) => entry.model.name);
  // The biggest model is there even though it is the oldest...
  assert.ok(standing.includes("m0"));
  // ...and the newest model is there even though it is the smallest.
  assert.ok(standing.includes("m13"));
  assert.equal(new Set(standing).size, 9, "no model stands on two spots");

  // The merged pile carries the exact sum of what it hides, and its list.
  assert.equal(merged.models.length, 14 - 9);
  const hidden = merged.models.reduce((sum, entry) => sum + BigInt(entry.tokens), 0n);
  assert.equal(merged.model.tokens, hidden.toString());
  assert.match(merged.model.name, /^5 more models$/);
  assert.ok(merged.models.every((entry) => !standing.includes(entry.name)), "nothing is counted twice");

  // Recency ordinals are decimal strings, so ordering must not fall back to
  // JavaScript's lexicographic comparison once the ordinal reaches 10.
  const decimalRanks = render.tokenPilePlacement([
    model("old", "1", "9"),
    model("new", "1", "10"),
    model("hidden", "1", "1"),
    model("other", "1", "2"),
  ], 3);
  assert.equal(decimalRanks[1].model.name, "new");
});

test("the merged pile opens a list of the models it hides", () => {
  const render = loadBundle().plugin.__render;
  const rooms = [
    {
      agent_type: "codex-acp",
      label: "Codex",
      tokens: "1000",
      models: [],
    },
  ];
  for (let i = 0; i < 13; i++) {
    rooms[0].models.push({ name: "m" + i, tokens: String(500 - i * 10), recent_rank: String(i + 1) });
  }
  const model = render.tokenGrottoModelFor(sampleKandy({ token_grotto: { status: "ready", total_tokens: "1000", rooms } }));

  const closed = render.tokenGrottoRoom(jsx, "DialogTitle", model, "codex-acp", null, { current: null }, () => {}, () => {}, () => {}, {
    type: "kandy",
  });
  assert.equal(findNode(closed, (node) => node.props && node.props.className === "kandev-kandy-grotto-manifest"), null);

  const piles = [];
  visit(closed, (node) => {
    if (node.props && node.props["data-grotto-model"]) piles.push(node);
  });
  assert.equal(piles.length, 10);
  const mergedPile = piles[piles.length - 1];
  assert.equal(mergedPile.props["data-grotto-merged"], "true");
  assert.match(mergedPile.props["aria-label"], /4 more models, [\d,]+ tokens together, open the list/);

  // Clicking it asks for the merged key; keyboard does the same.
  let toggled = null;
  const clickable = render.tokenGrottoRoom(jsx, "DialogTitle", model, "codex-acp", null, { current: null }, () => {}, () => {}, (key) => {
    toggled = key;
  }, { type: "kandy" });
  const target = [];
  visit(clickable, (node) => {
    if (node.props && node.props["data-grotto-merged"]) target.push(node);
  });
  target[0].props.onClick();
  assert.equal(toggled, "\u0000merged");
  toggled = null;
  target[0].props.onKeyDown({ key: "Enter", preventDefault() {} });
  assert.equal(toggled, "\u0000merged");

  const opened = render.tokenGrottoRoom(jsx, "DialogTitle", model, "codex-acp", "\u0000merged", { current: null }, () => {}, () => {}, () => {}, {
    type: "kandy",
  });
  const manifest = findNode(opened, (node) => node.props && node.props.className === "kandev-kandy-grotto-manifest");
  assert.ok(manifest, "opening the merged pile lists what is in it");
  const text = textContent(manifest);
  assert.match(text, /4 models in this pile/);
  assert.match(text, /m5/);
  assert.match(text, /m8/);
  const modelRow = findNode(manifest, (node) => node.props && node.props.className === "kandev-kandy-grotto-manifest-row");
  assert.ok(modelRow, "model rows keep the name and exact count visually distinct");
  const separator = findNode(modelRow, (node) => node.props && node.props.className === "kandev-kandy-grotto-manifest-separator");
  assert.ok(separator);
  assert.equal(textContent(separator), "·");
  assert.ok(findNode(modelRow, (node) => node.props && node.props.className === "kandev-kandy-grotto-manifest-count"));
});

test("overflow placement never crashes on an unavailable count and never drops a prototype-named model", () => {
  const render = loadBundle().plugin.__render;

  // One model in the overflow set has an unavailable (non-decimal) token
  // count. Summing the merged pile's total must not throw BigInt(0) + null.
  const withUnavailable = [];
  for (let i = 0; i < 11; i++) {
    withUnavailable.push({ name: "m" + i, tokens: String(5000 - i), recentRank: String(i + 1) });
  }
  withUnavailable.push({ name: "broken", tokens: null, recentRank: "" });
  const placedUnavailable = render.tokenPilePlacement(withUnavailable);
  const mergedUnavailable = placedUnavailable[placedUnavailable.length - 1];
  assert.ok(mergedUnavailable.merged);
  assert.equal(mergedUnavailable.model.tokens, null, "an unavailable count in the overflow poisons the merged total rather than fabricating one");
  assert.equal(render.formatTokenExact(mergedUnavailable.model.tokens), "Unavailable");

  // A model literally named "constructor" must not be silently dropped by
  // an accidental prototype-chain lookup on a plain {} used as a set.
  const withProtoName = [];
  for (let i = 0; i < 11; i++) {
    withProtoName.push({ name: "n" + i, tokens: String(9000 - i * 10), recentRank: String(i + 1) });
  }
  withProtoName.push({ name: "constructor", tokens: "999999", recentRank: "99" });
  const placedProto = render.tokenPilePlacement(withProtoName);
  const allNames = placedProto.flatMap((entry) => entry.models.map((m) => m.name));
  assert.equal(new Set(allNames).size, withProtoName.length, "every model, including one named constructor, is placed exactly once");
  assert.ok(allNames.includes("constructor"));
});

// ---------------------------------------------------------------------------
// Hub doors (HUB_DOOR_CAP) — the hub-level sibling of CHAMBER_PILE_SPOTS'
// merge-the-rest pattern above: past 12 chambers, the last door becomes an
// overflow door instead of a spot on the wall.
// ---------------------------------------------------------------------------

test("hub doors show every chamber at or under the cap, and merge the rest past it", () => {
  const render = loadBundle().plugin.__render;
  assert.equal(render.hubDoorCap, 12);
  const room = (i, tokens) => ({ agentType: "agent-" + i, label: "Agent " + i, tokens: String(tokens), models: [] });

  // At the cap: every room gets a real door, nothing merges.
  const atCap = [];
  for (let i = 0; i < render.hubDoorCap; i++) atCap.push(room(i, 1000 - i));
  const placedAtCap = render.hubDoorPlacement(atCap, render.hubDoorCap);
  assert.equal(placedAtCap.length, render.hubDoorCap);
  assert.ok(placedAtCap.every((entry) => !entry.merged));
  assert.deepEqual(placedAtCap.map((entry) => entry.room.agentType), atCap.map((r) => r.agentType));

  // Past the cap: the first 11 keep real doors, the rest merge into one
  // overflow entry.
  const overCap = [];
  for (let i = 0; i < render.hubDoorCap + 3; i++) overCap.push(room(i, 1000 - i));
  const placedOverCap = render.hubDoorPlacement(overCap, render.hubDoorCap);
  assert.equal(placedOverCap.length, render.hubDoorCap);
  assert.equal(placedOverCap.filter((entry) => entry.merged).length, 1);
  assert.ok(placedOverCap.slice(0, render.hubDoorCap - 1).every((entry) => !entry.merged));
  const merged = placedOverCap[placedOverCap.length - 1];
  assert.ok(merged.merged, "the overflow takes the last door");
  assert.equal(merged.rooms.length, overCap.length - (render.hubDoorCap - 1));
  assert.match(merged.room.label, /^4 more chambers$/);

  // The merged door carries the exact BigInt sum of the chambers it hides,
  // and nothing is placed twice.
  const hidden = merged.rooms.reduce((sum, r) => sum + BigInt(r.tokens), 0n);
  assert.equal(merged.room.tokens, hidden.toString());
  const allAgentTypes = placedOverCap.flatMap((entry) => entry.rooms.map((r) => r.agentType));
  assert.equal(new Set(allAgentTypes).size, overCap.length, "every chamber is placed exactly once");
});

test("the hub overflow door's total is poisoned to null by any unavailable room in the merge, not fabricated", () => {
  const render = loadBundle().plugin.__render;
  const rooms = [];
  for (let i = 0; i < render.hubDoorCap + 2; i++) {
    rooms.push({ agentType: "agent-" + i, label: "Agent " + i, tokens: String(5000 - i), models: [] });
  }
  // The last room (inside the overflow set, past cap-1) has an unavailable
  // token count. Summing the merged door's total must not throw
  // BigInt(0) + null.
  rooms[rooms.length - 1] = Object.assign({}, rooms[rooms.length - 1], { tokens: null });
  const placed = render.hubDoorPlacement(rooms, render.hubDoorCap);
  const merged = placed[placed.length - 1];
  assert.ok(merged.merged);
  assert.equal(merged.room.tokens, null, "an unavailable count in the overflow poisons the merged total rather than fabricating one");
  assert.equal(render.formatTokenExact(merged.room.tokens), "Unavailable");
});

test("the hub overflow door opens a list of the chambers it hides, and each row opens straight into one", () => {
  const render = loadBundle().plugin.__render;
  const rooms = [];
  for (let i = 0; i < 15; i++) {
    rooms.push({ agent_type: "agent-" + i, label: "Agent " + i, tokens: String(1000 - i * 10), models: [] });
  }
  const model = render.tokenGrottoModelFor(sampleKandy({ token_grotto: { status: "ready", total_tokens: "10000", rooms } }));

  const closed = render.tokenGrottoHub(jsx, "DialogTitle", model, { type: "kandy" }, { current: null }, () => {}, () => {}, () => {});
  assert.equal(findNode(closed, (node) => node.props && node.props.className === "kandev-kandy-grotto-manifest"), null);
  const doors = [];
  visit(closed, (node) => {
    if (node.type === "button" && node.props["data-grotto-agent"]) doors.push(node);
  });
  assert.equal(doors.length, render.hubDoorCap);
  const overflowDoor = doors[doors.length - 1];
  assert.equal(overflowDoor.props["data-grotto-agent"], "\u0000hub-overflow");
  assert.equal(overflowDoor.props["aria-pressed"], false);
  assert.match(overflowDoor.props["aria-label"], /^4 more chambers, [\d,]+ tokens, open the list$/);

  // Clicking the overflow door asks the hub to toggle its own key, exactly
  // like a merged token pile does for its own list.
  let toggled = null;
  const clickable = render.tokenGrottoHub(jsx, "DialogTitle", model, { type: "kandy" }, { current: null }, () => {}, () => {}, () => {}, undefined, null, (key) => {
    toggled = key;
  });
  const clickableDoors = [];
  visit(clickable, (node) => {
    if (node.type === "button" && node.props["data-grotto-agent"]) clickableDoors.push(node);
  });
  clickableDoors[clickableDoors.length - 1].props.onClick();
  assert.equal(toggled, "\u0000hub-overflow");

  // Opened: the door reads pressed and its list appears with the hidden chambers.
  let openedRoom = null;
  let openedSide = null;
  const opened = render.tokenGrottoHub(
    jsx,
    "DialogTitle",
    model,
    { type: "kandy" },
    { current: null },
    (agentType, side) => {
      openedRoom = agentType;
      openedSide = side;
    },
    () => {},
    () => {},
    undefined,
    "\u0000hub-overflow",
    () => {},
  );
  const openDoors = [];
  visit(opened, (node) => {
    if (node.type === "button" && node.props["data-grotto-agent"]) openDoors.push(node);
  });
  assert.equal(openDoors[openDoors.length - 1].props["aria-pressed"], true);
  const manifest = findNode(opened, (node) => node.props && node.props.className === "kandev-kandy-grotto-manifest");
  assert.ok(manifest, "opening the overflow door lists the chambers it hides");
  const text = textContent(manifest);
  assert.match(text, /4 more chambers/);
  assert.match(text, /Agent 11/);
  assert.match(text, /Agent 14/);

  // Each row is real navigation, unlike the read-only tokenPileManifest: it
  // opens straight into that chamber. The room identity is retained and the
  // actual Back-focus door is resolved from the current hub placement later.
  const rows = [];
  visit(manifest, (node) => {
    if (node.type === "button" && node.props.className === "kandev-kandy-grotto-manifest-open") rows.push(node);
  });
  assert.equal(rows.length, 4);
  assert.ok(findNode(rows[0], (node) => node.props && node.props.className === "kandev-kandy-grotto-manifest-separator"));
  assert.ok(findNode(rows[0], (node) => node.props && node.props.className === "kandev-kandy-grotto-manifest-count"));
  rows[0].props.onClick();
  assert.equal(openedRoom, "agent-11");
  assert.equal(openedSide, "left");
});

test("hub Back-focus resolves a chamber against its latest visible or overflow placement", () => {
  const render = loadBundle().plugin.__render;
  const rooms = [];
  for (let i = 0; i < 15; i++) {
    rooms.push({ agentType: "agent-" + i, label: "Agent " + i, tokens: String(1000 - i), models: [] });
  }
  assert.equal(render.hubDoorFocusKey(rooms, "agent-14"), "\u0000hub-overflow", "initially hidden room focuses the overflow door");

  // A live refresh can promote the selected room above the cap.
  const promoted = rooms.map((room) => (room.agentType === "agent-14" ? Object.assign({}, room, { tokens: "9000" }) : room));
  promoted.sort((left, right) => Number(right.tokens) - Number(left.tokens));
  assert.equal(render.hubDoorFocusKey(promoted, "agent-14"), "agent-14", "promoted room focuses its real door");

  // If it disappears while the chamber is open, the caller can fall back to
  // the panel itself rather than focusing a stale or nonexistent door.
  assert.equal(render.hubDoorFocusKey(promoted.slice(1), "agent-14"), null);
});

test("the chamber view discloses partial/estimated status, not just the hub", () => {
  const render = loadBundle().plugin.__render;
  const rooms = [
    {
      agent_type: "codex-acp",
      label: "Codex",
      tokens: "120000",
      models: [{ name: "Mystery model", tokens: "120000", recent_rank: "1" }],
    },
  ];
  const partialModel = render.tokenGrottoModelFor(
    sampleKandy({ token_grotto: { status: "partial", observed_since: "2026-07-28T12:00:00Z", total_tokens: "120000", rooms } }),
  );
  const room = render.tokenGrottoRoom(jsx, "DialogTitle", partialModel, "codex-acp", null, { current: null }, () => {}, () => {}, () => {}, {
    type: "kandy",
  });
  assert.match(textContent(room), /estimated|incomplete/i);

  const readyModel = render.tokenGrottoModelFor(
    sampleKandy({ token_grotto: { status: "ready", observed_since: "2026-07-28T12:00:00Z", total_tokens: "120000", rooms } }),
  );
  const readyRoom = render.tokenGrottoRoom(jsx, "DialogTitle", readyModel, "codex-acp", null, { current: null }, () => {}, () => {}, () => {}, {
    type: "kandy",
  });
  assert.doesNotMatch(textContent(readyRoom), /estimated|incomplete/i);
});
