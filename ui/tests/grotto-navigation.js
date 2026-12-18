"use strict";

const assert = require("node:assert/strict");
const test = require("node:test");
const { loadBundle, sampleKandy, jsx, visit, findNode, makeRerenderableWidget } = require("./harness.js");
const fs = require("node:fs");
const path = require("node:path");
const dialogSource = fs.readFileSync(path.join(__dirname, "../src/components/dialog.js"), "utf8");
const widgetSource = fs.readFileSync(path.join(__dirname, "../src/components/widget.js"), "utf8");
const navigationSource = fs.readFileSync(path.join(__dirname, "../src/grotto/useGrotto.js"), "utf8");
const grottoDir = path.join(__dirname, "../src/grotto");
const grottoSource = fs.readdirSync(grottoDir).map(file => fs.readFileSync(path.join(grottoDir, file), "utf8")).join("\n");
const cardSource = fs.readFileSync(path.join(__dirname, "../src/components/card.js"), "utf8");
const workSource = fs.readFileSync(path.join(__dirname, "../src/activities/useWork.js"), "utf8");
const doorsSource = fs.readFileSync(path.join(__dirname, "../src/components/doorways.js"), "utf8");

test("a passage hands its wall to the chamber, and Kandy stands on that side", () => {
  const render = loadBundle().plugin.__render;
  const model = render.tokenGrottoModelFor(
    sampleKandy({
      token_grotto: {
        status: "ready",
        total_tokens: "300",
        rooms: [
          { agent_type: "codex-acp", label: "Codex", tokens: "200", models: [{ name: "gpt-5.6", tokens: "200" }] },
          { agent_type: "claude-acp", label: "Claude Code", tokens: "100", models: [{ name: "opus", tokens: "100" }] },
        ],
      },
    }),
  );

  // The door reports the wall it hangs on when it is opened.
  const opened = [];
  const hub = render.tokenGrottoHub(jsx, "DialogTitle", model, { type: "kandy" }, { current: null }, (agentType, side) => {
    opened.push([agentType, side]);
  }, () => {}, () => {});
  const doors = [];
  visit(hub, (node) => {
    if (node.props && node.props["data-grotto-agent"]) doors.push(node);
  });
  doors[0].props.onClick();
  doors[1].props.onClick();
  assert.deepEqual(opened, [["codex-acp", "left"], ["claude-acp", "right"]]);

  const kandyIn = (side) => {
    const room = render.tokenGrottoRoom(
      jsx,
      "DialogTitle",
      model,
      "codex-acp",
      null,
      { current: null },
      () => {},
      () => {},
      () => {},
      { type: "kandy" },
      side,
    );
    return findNode(room, (node) => node.props && /kandev-kandy-grotto-kandy/.test(node.props.className || ""));
  };
  // The renderer is given the side Kandy walked in from, which is already the
  // mirror of the passage wall.
  assert.match(kandyIn("left").props.className, /is-left/);
  assert.match(kandyIn("right").props.className, /is-right/);
  // A right-hand passage puts it on the chamber's left, and the widget hands
  // that mirrored side straight to the renderer.
  assert.equal(render.grottoRoomSide("right"), "left");
  assert.match(dialogSource, /grottoCreature\("room"\),\n\s*grottoRoomSide\(grottoSide\),/);
  // An unknown side must still land somewhere definite rather than centred.
  assert.match(kandyIn(null).props.className, /is-right/);
});

test("token grotto restores focus to the selected chamber door", () => {
  const render = loadBundle().plugin.__render;
  let focused = null;
  const panel = {
    querySelectorAll() {
      return [
        { dataset: { grottoAgent: "claude-acp" }, focus() { focused = "claude-acp"; } },
        { dataset: { grottoAgent: "codex-acp" }, focus() { focused = "codex-acp"; } },
      ];
    },
  };

  assert.equal(render.focusGrottoDoor(panel, "codex-acp"), true);
  assert.equal(focused, "codex-acp");
  assert.equal(render.focusGrottoDoor(panel, "removed-acp"), false);
  assert.match(
    navigationSource,
    /function backFromTokenGrotto\(\)[\s\S]*?returnToGrottoDoorRef\.current = null;[\s\S]*?setGrottoView\(null\)/,
  );
  assert.match(navigationSource, /\[resolvedGrottoView\],/);
});

test("Back-focus follows the selected room's current hub placement", async () => {
  const host = makeRerenderableWidget();
  const rooms = [];
  for (let i = 0; i < 13; i++) {
    rooms.push({ agent_type: "agent-" + i, label: "Agent " + i, tokens: String(1000 - i), models: [] });
  }
  // level: 1 keeps Kandy deterministically stationary (an egg never walks),
  // so every grotto transition below completes synchronously — no fake
  // timers to run, and no dependence on the wall-clock sleep schedule.
  const kandyData = sampleKandy({ level: 1, token_grotto: { status: "ready", total_tokens: "10000", rooms } });

  const runtime = loadBundle();
  runtime.plugin.initialize(
    { registerComponent: host.registerComponent, registerWsHandler() {} },
    {
      React: host.React,
      api: {
        fetch() {
          return Promise.resolve({ json: () => Promise.resolve(kandyData) });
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

  host.render(); // mount: kicks off the fetch
  for (let i = 0; i < 10; i++) await Promise.resolve(); // let the fetch chain settle
  let tree = host.render(); // now reflects the fetched data

  const render = runtime.plugin.__render;
  const model = render.tokenGrottoModelFor(kandyData);
  const placements = render.hubDoorPlacement(model.rooms, render.hubDoorCap);
  const doorAgentTypes = placements.map((entry) => (entry.merged ? "\u0000hub-overflow" : entry.room.agentType));

  const dialog = findNode(tree, (n) => n.type === "DialogContent");
  const entryButton = findNode(
    dialog,
    (n) => n.type === "button" && n.props["aria-label"] === "Show me your Token Grotto",
  );
  assert.ok(entryButton, "the entry button is in the tree");
  entryButton.props.onClick();
  tree = host.render(); // hub view

  const panelSection = findNode(tree, (n) => n.props && n.props["aria-label"] === "Kandy Token Grotto");
  assert.ok(panelSection, "the hub panel renders");
  const focusedDoors = [];
  // Stands in for the real DOM: focusGrottoDoor queries the panel for every
  // rendered door and focuses the one whose data-grotto-agent matches.
  panelSection.props.ref.current = {
    querySelectorAll() {
      return doorAgentTypes.map((agentType) => ({
        dataset: { grottoAgent: agentType },
        focus() {
          focusedDoors.push(agentType);
        },
      }));
    },
  };

  // --- A normal door: opening a real chamber remembers that chamber's own door. ---
  const doors = [];
  visit(tree, (n) => {
    if (n.type === "button" && n.props["data-grotto-agent"]) doors.push(n);
  });
  const normalDoor = doors.find((d) => d.props["data-grotto-agent"] === "agent-0");
  assert.ok(normalDoor, "a real door renders for agent-0");
  normalDoor.props.onClick();
  tree = host.render(); // room view (agent-0)
  let backButton = findNode(tree, (n) => n.type === "button" && n.props["aria-label"] === "Back");
  assert.ok(backButton, "the room exposes a Back action");
  backButton.props.onClick();
  host.render(); // hub view again — the focus-restore effect runs here

  assert.deepEqual(focusedDoors, ["agent-0"], "Back from a normal chamber focuses that chamber's own door");

  // --- The overflow list: opening a merged chamber remembers the overflow
  // door instead, since that room has no door of its own in the hub grid. ---
  focusedDoors.length = 0;
  tree = host.render(); // fresh hub tree
  const overflowDoor = findNode(
    tree,
    (n) => n.type === "button" && n.props["data-grotto-agent"] === "\u0000hub-overflow",
  );
  assert.ok(overflowDoor, "the overflow door renders");
  overflowDoor.props.onClick();
  tree = host.render(); // hub view, manifest now open
  const manifest = findNode(tree, (n) => n.props && n.props.className === "kandev-kandy-grotto-manifest");
  assert.ok(manifest, "the overflow list opens");
  const row = findNode(
    manifest,
    (n) => n.type === "button" && n.props.className === "kandev-kandy-grotto-manifest-open",
  );
  assert.ok(row, "the manifest lists an openable chamber");
  row.props.onClick();
  tree = host.render(); // room view (a merged chamber, e.g. agent-11)
  backButton = findNode(tree, (n) => n.type === "button" && n.props["aria-label"] === "Back");
  assert.ok(backButton, "the merged chamber also exposes Back");
  backButton.props.onClick();
  host.render(); // hub view again

  assert.deepEqual(
    focusedDoors,
    ["\u0000hub-overflow"],
    "Back from an overflow chamber focuses the overflow door itself, not a door that doesn't exist for that room",
  );
});

test("exiting the grotto (not just going back to the hub) returns focus to the grotto entry button", () => {
  const host = makeRerenderableWidget();
  const runtime = loadBundle();
  runtime.plugin.initialize(
    { registerComponent: host.registerComponent, registerWsHandler() {} },
    {
      React: host.React,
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

  let tree = host.render(); // mount (data hasn't resolved: still the egg placeholder, stationary)
  const dialog = findNode(tree, (n) => n.type === "DialogContent");
  const entryButton = findNode(
    dialog,
    (n) => n.type === "button" && n.props["aria-label"] === "Show me your Token Grotto",
  );
  assert.ok(entryButton, "the entry button is in the tree");
  let focusCount = 0;
  entryButton.props.ref.current = {
    focus() {
      focusCount++;
    },
  };

  entryButton.props.onClick(); // openTokenGrotto: arms returnToGrottoEntryRef, walks to the hub
  tree = host.render(); // hub view
  assert.equal(focusCount, 0, "focus doesn't move yet — the visitor is still down in the grotto");

  const exitButton = findNode(tree, (n) => n.type === "button" && n.props["aria-label"] === "Exit Grotto");
  assert.ok(exitButton, "the hub exposes an Exit Grotto action");
  exitButton.props.onClick(); // backFromTokenGrotto: walks back out to the surface
  host.render(); // surface view again — the focus-restore effect runs here

  assert.equal(focusCount, 1, "exiting the grotto returns focus to the grotto entry button");
});

test("chambers stand in their own torch-lit room with an unmarked floor", () => {
  const render = loadBundle().plugin.__render;
  const chamber = render.chamberBackdrop(jsx);

  assert.equal(chamber.props.className, "kandev-kandy-grotto-backdrop");
  assert.equal(chamber.props.viewBox, "0 0 1200 700");
  assert.equal(chamber.props["aria-hidden"], "true");
  assert.equal(chamber.props.role, undefined);

  const ids = [];
  const refs = [];
  const uses = [];
  visit(chamber, (node) => {
    if (!node.props) return;
    if (node.props.id) ids.push(node.props.id);
    if (node.type === "use" && node.props.href) uses.push(node.props.href);
    ["fill", "filter", "stroke"].forEach((key) => {
      const value = node.props[key];
      if (typeof value === "string" && value.startsWith("url(#")) refs.push(value.slice(5, -1));
    });
  });
  // Its own id space: the chamber and the cave are both "rock" and "floor"
  // scenes, and one must not capture the other's defs.
  assert.ok(ids.every((id) => id.startsWith("kandev-kandy-chamber-")), ids.join(","));
  assert.ok(refs.every((ref) => ids.includes(ref)), refs.join(","));
  assert.ok(ids.every((id) => !id.startsWith("kandev-kandy-grotto-")));

  // Four wall torches, each an instance of the one defined torch.
  assert.equal(uses.length, 4);
  assert.ok(uses.every((href) => href === "#kandev-kandy-chamber-torch"));
  assert.ok(findNode(chamber, (node) => node.type === "feTurbulence"));

  // The floor stays bare: the model piles are the only thing standing on it,
  // so no marked spots compete with them or imply empty slots to fill.
  assert.ok(ids.every((id) => !/spot/i.test(id)), ids.join(","));
  assert.doesNotMatch(grottoSource, /coinSpot|spotGround|spotShadow/);
});

test("Kandy walks between the surface and the grotto instead of the panel sliding", () => {
  const { document, plugin } = loadBundle();
  const render = plugin.__render;

  // No trapdoor, and no panel slide either: the creature carries the change.
  assert.equal(render.tokenGrottoDescent, undefined);
  assert.equal(render.tokenGrottoInitialPhase, undefined);
  assert.doesNotMatch(grottoSource, /descending|grotto-slide/);

  // Walk classes by surface and leg of the trip.
  assert.equal(render.grottoTransitClass("depart-surface", "card"), "kandev-kandy-walkoff");
  assert.equal(render.grottoTransitClass("arrive-surface", "card"), "kandev-kandy-walkin-side");
  // No passage in play means the visitor is leaving the grotto: Kandy climbs
  // back out through the cave mouth rather than walking off sideways.
  assert.equal(render.grottoTransitClass("depart-hub", "hub"), "kandev-kandy-walkout-entrance");
  // Coming down from the surface there is no passage to match: Kandy fades up
  // at the cave mouth in the centre of the scene rather than walking in from a
  // corner.
  assert.equal(render.grottoTransitClass("arrive-hub", "hub", null), "kandev-kandy-walkin-entrance");
  // Screen direction: Kandy leaves the hub by the passage's own wall and walks
  // into the chamber from the opposite side, low along the floor.
  assert.equal(render.grottoRoomSide("left"), "right");
  assert.equal(render.grottoRoomSide("right"), "left");
  assert.equal(render.grottoTransitClass("depart-hub", "hub", "left"), "kandev-kandy-walkoff-left");
  assert.equal(render.grottoTransitClass("depart-hub", "hub", "right"), "kandev-kandy-walkoff");
  // The chamber arrival is the FLOOR walk, not the shore walk: down there Kandy
  // stands on the bottom edge of a clipped scene, so a climbing entrance would
  // spend its run underground and only surface at the very end.
  assert.equal(render.grottoTransitClass("arrive-room", "room", "right"), "kandev-kandy-walkin-floor");
  assert.equal(render.grottoTransitClass("arrive-room", "room", "left"), "kandev-kandy-walkin-floor-right");
  // It leaves a chamber the same way it came in, and re-enters the hub through
  // the passage's wall.
  assert.equal(render.grottoTransitClass("depart-room", "room", "right"), "kandev-kandy-walkoff-left");
  assert.equal(render.grottoTransitClass("depart-room", "room", "left"), "kandev-kandy-walkoff");
  assert.equal(render.grottoTransitClass("arrive-hub", "hub", "left"), "kandev-kandy-walkin-shore");
  assert.equal(render.grottoTransitClass("arrive-hub", "hub", "right"), "kandev-kandy-walkin-shore-right");
  // A leg only dresses the surface it belongs to, so the creature is never
  // drawn walking on two scenes at once.
  assert.equal(render.grottoTransitClass("depart-surface", "hub"), null);
  assert.equal(render.grottoTransitClass("arrive-hub", "card"), null);
  assert.equal(render.grottoTransitClass("arrive-room", "hub", "left"), null);
  assert.equal(render.grottoTransitClass("depart-hub", "room", "left"), null);
  assert.equal(render.grottoTransitClass(null, "card"), null);
  assert.equal(render.grottoTransitClass(null, "room", "left"), null);

  // The panel swap happens while Kandy is off frame, between the two legs.
  assert.match(
    navigationSource,
    /function walkBetweenScenes\(departPhase, arrivePhase, swap\) \{[\s\S]*?setGrottoTransit\(departPhase\);[\s\S]*?swap\(\);[\s\S]*?setGrottoTransit\(arrivePhase\);[\s\S]*?setGrottoTransit\(null\);/,
  );
  assert.match(navigationSource, /GROTTO_WALK_OUT_MS\);/);
  assert.match(navigationSource, /GROTTO_WALK_IN_MS\);/);
  assert.match(navigationSource, /var GROTTO_WALK_OUT_MS = 640;/);
  assert.match(navigationSource, /var GROTTO_WALK_IN_MS = 940;/);
  // Reduced motion, sleep, or the egg stage swaps the panel with no walk at all.
  assert.match(navigationSource, /if \(prefersReducedMotion\(\) \|\| kandyStationary\) \{\n\s*swap\(\);\n\s*return;/);
  assert.match(navigationSource, /walkBetweenScenes\("depart-surface", "arrive-hub"[\s\S]*?setGrottoView\("hub"\)/);
  // From the hub, Exit drops the remembered passage and climbs out through
  // the cave mouth (entrance) — not a side-walk.
  assert.match(
    navigationSource,
    /if \(resolvedGrottoView === "hub"\) \{\n\s*\/\/ Leaving from the hub[\s\S]*?setGrottoSide\(null\);\n\s*walkBetweenScenes\("depart-hub", "arrive-surface"/,
  );
  // From a chamber, Exit routes back through the hub's cave mouth rather
  // than side-walking straight to the surface: Kandy walks out the chamber
  // door, the hub flashes past with Kandy already climbing out the mouth it
  // came in by, then it surfaces. The three-step walk (depart-room → hub
  // flash with depart-hub → arrive-surface) replaces the old single
  // depart-room, "arrive-surface" leg that skipped the cave mouth.
  assert.match(
    navigationSource,
    /setGrottoTransit\("depart-room"\);[\s\S]*?setGrottoView\("hub"\);[\s\S]*?setGrottoTransit\("depart-hub"\);[\s\S]*?setGrottoTransit\("arrive-surface"\);/,
  );
  assert.doesNotMatch(
    navigationSource,
    /walkBetweenScenes\(resolvedGrottoView === "hub" \? "depart-hub" : "depart-room", "arrive-surface"/,
  );
  // Opening a chamber walks through the passage that was clicked; Back
  // retraces it.
  assert.match(
    navigationSource,
    /function openTokenRoom\(agentType, side\)[\s\S]*?setGrottoSide\(side \|\| "right"\);[\s\S]*?walkBetweenScenes\("depart-hub", "arrive-room"[\s\S]*?setGrottoView\(agentType\)/,
  );
  assert.match(
    navigationSource,
    /function backToTokenHub\(\)[\s\S]*?walkBetweenScenes\("depart-room", "arrive-hub"[\s\S]*?setGrottoView\("hub"\)/,
  );

  // The walk wrapper rides inside the gait wrapper on both scenes, so the
  // archetype keeps stepping while it travels.
  assert.match(cardSource, /motion\.transit \? h\("div", \{ className: motion\.transit \}, inner\) : inner/);
  assert.match(
    navigationSource,
    /function grottoCreature\(surface\)[\s\S]*?grottoTransitClass\(grottoTransit, surface, grottoSide\)[\s\S]*?gaitFor\(shown\.archetype \|\| 0\)\.cls/,
  );
  assert.match(dialogSource, /grottoCreature\("hub"\)/);
  assert.match(dialogSource, /grottoCreature\("room"\)/);
  assert.match(cardSource, /var walking = !!\(motion && \(motion\.walking \|\| motion\.transit\)\)/);

  plugin.initialize({ registerComponent() {}, registerWsHandler() {} }, { jsx, ui: {} });
  const css = document.getElementById("kandev-kandy-style").textContent;
  assert.doesNotMatch(css, /kandev-kandy-grotto-descend|kandev-kandy-grotto-trapdoor|grotto-slide/);
  assert.match(css, /@keyframes kandev-kandy-walkoff\{0%\{transform:translateX\(0\)[^}]*\}[^@]*100%\{transform:translateX\(190px\);opacity:0\}\}/);
  // Kandy arrives along the water's edge: from the side and low, never
  // dropping through the ceiling.
  assert.match(css, /@keyframes kandev-kandy-walkin-shore\{0%\{transform:translate\(-170px,120px\);opacity:0\}/);
  assert.doesNotMatch(css, /walkin-below/);
  assert.match(css, /@keyframes kandev-kandy-walkin-side\{0%\{transform:translateX\(-180px\);opacity:0\}/);
  assert.match(css, /\.kandev-kandy-walkoff\{animation:kandev-kandy-walkoff \.62s/);
  assert.match(css, /@keyframes kandev-kandy-walkoff-left\{0%\{transform:translateX\(0\)[^}]*\}[^@]*100%\{transform:translateX\(-190px\);opacity:0\}\}/);
  // Chamber arrivals come in low, along the floor, from either side.
  assert.match(css, /@keyframes kandev-kandy-walkin-shore-right\{0%\{transform:translate\(170px,120px\);opacity:0\}/);
  assert.doesNotMatch(css, /walkin-right/);
  assert.match(css, /\.kandev-kandy-walkoff-left\{animation:kandev-kandy-walkoff-left \.62s/);
  assert.match(css, /\.kandev-kandy-walkin-shore-right\{animation:kandev-kandy-walkin-shore-right \.76s/);
  // Centre of the scene, invisible at first, fading up as it walks down.
  assert.match(css, /@keyframes kandev-kandy-walkin-entrance\{0%\{transform:translateY\(-85px\);opacity:0\}70%\{opacity:\.9\}100%\{transform:translateY\(0\);opacity:1\}\}/);
  assert.match(css, /\.kandev-kandy-walkin-entrance\{animation:kandev-kandy-walkin-entrance \.9s ease-out both\}/);
  // The way out retraces the way in: same half-height offset, upward, fading.
  assert.match(css, /@keyframes kandev-kandy-walkout-entrance\{0%\{transform:translateY\(0\);opacity:1\}30%\{opacity:\.9\}100%\{transform:translateY\(-85px\);opacity:0\}\}/);
  assert.match(css, /\.kandev-kandy-walkout-entrance\{animation:kandev-kandy-walkout-entrance \.62s ease-in both\}/);
  // Kandy ends up standing on the side of the chamber it walked in from.
  // The pile stage is absolutely positioned, so nothing else grows in the
  // chamber column: without this the creature row rides at the top of the
  // scene instead of standing on the floor.
  assert.match(css, /\.kandev-kandy-grotto-room-scene \.kandev-kandy-grotto-kandy\{margin-top:auto\}/);
  assert.match(css, /\.kandev-kandy-grotto-kandy\.is-left\{justify-content:flex-start;padding-left:18px\}/);
  assert.match(css, /\.kandev-kandy-grotto-kandy\.is-right\{justify-content:flex-end;padding-right:18px\}/);
  // Above backdrop/stage after the walk class clears; not over pile hits.
  assert.match(css, /\.kandev-kandy-grotto-kandy\{position:relative;z-index:2;pointer-events:none;/);
  assert.match(css, /\.kandev-kandy-walkin-shore\{animation:kandev-kandy-walkin-shore \.76s/);
  assert.match(css, /\.kandev-kandy-walkin-side\{animation:kandev-kandy-walkin-side \.7s/);
  // Flat chamber walk-in: a vertical drop starts below the clipped floor.
  assert.match(css, /@keyframes kandev-kandy-walkin-floor\{0%\{transform:translateX\(-96px\);opacity:0\}/);
  assert.match(css, /@keyframes kandev-kandy-walkin-floor-right\{0%\{transform:translateX\(96px\);opacity:0\}/);
  assert.match(css, /@keyframes kandev-kandy-walkin-floor\{[^"]*100%\{transform:translateX\(0\);opacity:1\}/);
  assert.match(css, /@keyframes kandev-kandy-walkin-floor-right\{[^"]*100%\{transform:translateX\(0\);opacity:1\}/);
  assert.match(css, /@keyframes kandev-kandy-walkoff\{[^"]*100%\{transform:translateX\(190px\);opacity:0\}/);
  assert.match(css, /\.kandev-kandy-walkin-floor\{animation:kandev-kandy-walkin-floor \.9s linear both\}/);
  assert.match(css, /\.kandev-kandy-walkin-floor-right\{animation:kandev-kandy-walkin-floor-right \.9s linear both\}/);
  // Travel stays within the wall inset plus creature width, or the clipped
  // scene ends the trip off-screen.
  assert.ok(96 <= 18 + 64 + 24, "chamber walk-in travel stays inside the visible run");
  assert.doesNotMatch(css, /@keyframes kandev-kandy-walkin-floor(?:-right)?\{[^}]*translate\(/);
  assert.match(
    css,
    /@media \(prefers-reduced-motion: reduce\)\{\.kandev-kandy-walkoff,\.kandev-kandy-walkoff-left,\.kandev-kandy-walkin-shore,\.kandev-kandy-walkin-shore-right,\.kandev-kandy-walkin-floor,\.kandev-kandy-walkin-floor-right,\.kandev-kandy-walkin-entrance,\.kandev-kandy-walkout-entrance,\.kandev-kandy-walkin-side/,
  );
});

test("asleep or egg Kandy stays outside the grotto: no walk, no underground creature", () => {
  // The dialog's own kandyCard already sleeps Kandy correctly (its own
  // sleepState computation, tested elsewhere via kandyCard's timeOfDay arg).
  // What's new: the same schedule now also stops the surface-to-grotto walk
  // and hides stationary Kandy in the hub/room scenes, without blocking
  // entry — the grotto still opens and chambers still work.
  assert.match(
    widgetSource,
    /var kandyAsleep = shown\.level > 1 && isAsleep\(\(shown\.lineage_seed \|\| 1\) >>> 0, timeOfDay\);/,
  );
  // Eggs use the same stationary grotto behavior as sleeping Kandy, while
  // entry itself remains available to the visitor. The boolean itself is a
  // separately-tested pure function (see kandyStationaryFor below); this
  // just pins that the call site still feeds it the right variable names.
  assert.match(widgetSource, /var kandyStationary = kandyStationaryFor\(kandyAsleep, shown\.level\);/);
  // The chip's own sleep flag is the same computation, not a second source
  // of truth that could drift from the grotto's.
  assert.match(workSource, /var chipShown = shown;\n\s*var chipAsleep = kandyAsleep;/);
  // Asleep or egg, grottoCreature returns null before touching transit/gait at
  // all — no stationary creature appears on any underground scene.
  assert.match(
    navigationSource,
    /function grottoCreature\(surface\) \{\n\s*if \(kandyStationary\) return null;\n\s*var creature = creatureSvg\(h, shown, 64\);/,
  );
  // walkBetweenScenes (shared by every leg: surface<->hub<->hub<->room) swaps
  // the panel instantly when asleep, same as reduced motion — nothing walks
  // off a scene Kandy was never standing on.
  assert.match(navigationSource, /if \(prefersReducedMotion\(\) \|\| kandyStationary\) \{\n\s*swap\(\);\n\s*return;/);
  // Entry itself stays open: nothing in openTokenGrotto or tokenGrottoButton
  // checks kandyAsleep before allowing the dialog/hub to open.
  assert.doesNotMatch(navigationSource, /function openTokenGrotto\(\)[\s\S]{0,200}kandyAsleep/);
  assert.doesNotMatch(doorsSource, /function tokenGrottoButton[\s\S]{0,400}[Aa]sleep/);
});

test("kandyStationaryFor keeps Kandy still while asleep or still an egg, and only then", () => {
  const render = loadBundle().plugin.__render;
  // The egg case: wide awake (never asked to sleep) but level 1 — there is
  // no walk to do yet.
  assert.equal(render.kandyStationaryFor(false, 1), true, "an awake egg is still stationary");
  // Hatched and awake: free to walk the grotto.
  assert.equal(render.kandyStationaryFor(false, 2), false, "hatched and awake walks");
  // The pre-existing sleep case, past hatching: stationary again.
  assert.equal(render.kandyStationaryFor(true, 2), true, "asleep past hatching is stationary");
  // Asleep AND still an egg: still just stationary, no double-negative surprises.
  assert.equal(render.kandyStationaryFor(true, 1), true);
});

test("token grotto resolves removed chambers to hub and subscribes to live usage", () => {
  const runtime = loadBundle();
  const render = runtime.plugin.__render;
  assert.equal(typeof render.tokenGrottoResolvedView, "function");
  const model = render.tokenGrottoModelFor(
    sampleKandy({
      token_grotto: {
        status: "ready",
        total_tokens: "3",
        rooms: [{ agent_type: "codex-acp", label: "Codex", tokens: "3", models: [] }],
      },
    }),
  );
  assert.equal(render.tokenGrottoResolvedView(model, "codex-acp"), "codex-acp");
  assert.equal(render.tokenGrottoResolvedView(model, "removed-acp"), "hub");

  const actions = [];
  runtime.plugin.initialize(
    {
      registerComponent() {},
      registerWsHandler(action) {
        actions.push(action);
      },
    },
    { jsx, ui: {} },
  );
  assert.ok(actions.includes("session.prompt_usage"));
});
