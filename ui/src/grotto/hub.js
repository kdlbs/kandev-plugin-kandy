import { grottoBackdrop } from "./entrance.js";
import { formatTokenCompact, formatTokenExact, tokenCountBigInt, tokenGrottoAction } from "./model.js";

// --- Grotto scenes ---------------------------------------------------------
//
// One panel with a sticky bar; the scene below it swaps between the hub (rows
// of chamber doors down the cave walls) and one chamber (model piles on the
// floor). Both scenes draw a backdrop from their scenery modules, then lay the
// interactive content over it.

export function tokenGrottoShell(h, DialogTitle, title, subtitle, panelRef, onBack, onExit, children) {
  return h(
    "section",
    {
      ref: panelRef,
      tabIndex: -1,
      role: "region",
      "aria-label": "Kandy Token Grotto",
      className: "kandev-kandy-grotto-panel",
    },
    h(
      "header",
      { className: "kandev-kandy-grotto-bar" },
      tokenGrottoAction(h, "Back", onBack),
      h(
        "div",
        { className: "kandev-kandy-grotto-heading" },
        h(DialogTitle, { className: "kandev-kandy-grotto-title" }, title),
        subtitle ? h("div", { className: "kandev-kandy-grotto-subtitle" }, subtitle) : null,
      ),
      tokenGrottoAction(h, "Exit Grotto", onExit),
    ),
    h("div", { className: "kandev-kandy-grotto-scroll" }, children),
  );
}

// The hub's cave-mouth backdrop is one SVG stretched to the scene's full
// height; past roughly a screen's worth of door rows the "slice" scaling
// zooms in far enough that the painted mountains/moon/water fall outside the
// visible crop and the scene reads as a flat, featureless gradient. Capping
// door count keeps the scene short enough to stay recognizable — measured
// against the real 680px dialog width, 11 real doors (scene ~630px tall,
// backdrop scale ~0.9) stayed fully intact in a browser screenshot, while 30+
// visibly lost the moon/water/grass. The last slot becomes an overflow door
// once the cap is exceeded, mirroring CHAMBER_PILE_SPOTS' merge-the-rest
// pattern below.
export const HUB_DOOR_CAP = 12;
var HUB_OVERFLOW_KEY = "\u0000hub-overflow";

// Rooms arrive pre-sorted tokens-desc/label-asc (tokenGrottoModelFor), so the
// first cap-1 are simply the biggest chambers; everything past that merges
// into one overflow door.
export function hubDoorPlacement(rooms, cap) {
  if (rooms.length <= cap) {
    return rooms.map(function (room) {
      return { room: room, rooms: [room], merged: false };
    });
  }
  var shown = rooms.slice(0, cap - 1);
  var rest = rooms.slice(cap - 1);
  var placed = shown.map(function (room) {
    return { room: room, rooms: [room], merged: false };
  });
  // tokenCountBigInt(room.tokens) is null for an unavailable count (the
  // webhook body is untrusted input); BigInt(0) + null throws, so an
  // unavailable count in the overflow set must not join the arithmetic.
  var total = rest.reduce(function (sum, room) {
    var count = tokenCountBigInt(room.tokens);
    return count === null ? sum : sum + count;
  }, BigInt(0));
  var anyUnavailable = rest.some(function (room) {
    return tokenCountBigInt(room.tokens) === null;
  });
  placed.push({
    room: {
      agentType: HUB_OVERFLOW_KEY,
      label: rest.length + " more chambers",
      tokens: anyUnavailable ? null : total.toString(),
      models: [],
    },
    rooms: rest,
    merged: true,
  });
  return placed;
}

// A live usage refresh can change the ranking while a visitor is inside a
// chamber. Resolve the selected room against the hub's current placement so
// Back focuses its real door when visible, or the overflow door when the room
// has moved behind the cap.
export function hubDoorFocusKey(rooms, agentType) {
  var placements = hubDoorPlacement(rooms, HUB_DOOR_CAP);
  for (var i = 0; i < placements.length; i++) {
    var entry = placements[i];
    if (entry.merged) {
      for (var j = 0; j < entry.rooms.length; j++) {
        if (entry.rooms[j].agentType === agentType) return HUB_OVERFLOW_KEY;
      }
    } else if (entry.room.agentType === agentType) {
      return agentType;
    }
  }
  return null;
}

// Chambers hang off the cave walls: even ranks on the left rock face, odd on
// the right, each one row further back. DOM order stays token order, so the
// keyboard walks the chambers biggest-first however they are placed.
function tokenGrottoDoor(h, room, onOpen, index) {
  var exact = formatTokenExact(room.tokens);
  var side = index % 2 === 0 ? "left" : "right";
  return h(
    "button",
    {
      key: room.agentType,
      type: "button",
      className: "kandev-kandy-grotto-door is-" + side,
      style: { gridColumn: side === "left" ? 1 : 3, gridRow: Math.floor(index / 2) + 1 },
      "data-grotto-agent": room.agentType,
      "data-grotto-side": side,
      "aria-label": room.label + ", " + exact + " tokens, open chamber",
      onClick: function () {
        onOpen(room.agentType, side);
      },
    },
    h(
      "svg",
      { viewBox: "0 0 88 88", "aria-hidden": "true", className: "kandev-kandy-grotto-door-art" },
      h("path", {
        d: "M15 78V42C15 21 28 10 44 10s29 11 29 32v36Z",
        fill: "color-mix(in oklch,var(--muted) 82%,#65472f)",
        stroke: "color-mix(in oklch,var(--foreground) 25%,transparent)",
        strokeWidth: 3,
      }),
      h("path", {
        d: "M25 78V43c0-14 8-23 19-23s19 9 19 23v35Z",
        fill: "color-mix(in oklch,var(--background) 65%,#2f241d)",
      }),
      h("circle", { cx: 56, cy: 50, r: 2.5, fill: "#f6c85f" }),
    ),
    h(
      "span",
      { className: "kandev-kandy-grotto-door-body" },
      h("span", { className: "kandev-kandy-grotto-door-label" }, room.label),
      h("span", { className: "kandev-kandy-grotto-door-count" }, formatTokenCompact(room.tokens) + " tokens"),
    ),
  );
}

// The cap's last door: it doesn't lead anywhere itself — it toggles a list of
// every remaining chamber (kandev-kandy-grotto-manifest, the same popover the
// chamber scene already uses for its own "N more models" overflow pile), so
// visiting one of those chambers is still a single tap/click/Enter away.
function tokenGrottoOverflowDoor(h, entry, index, revealed, onToggle) {
  var room = entry.room;
  var exact = formatTokenExact(room.tokens);
  var side = index % 2 === 0 ? "left" : "right";
  var label = room.label + (room.tokens === null ? "" : ", " + exact + " tokens") + ", open the list";
  return h(
    "button",
    {
      key: HUB_OVERFLOW_KEY,
      type: "button",
      className: "kandev-kandy-grotto-door kandev-kandy-grotto-door-overflow is-" + side + (revealed ? " is-revealed" : ""),
      style: { gridColumn: side === "left" ? 1 : 3, gridRow: Math.floor(index / 2) + 1 },
      "data-grotto-overflow": "true",
      // Shares the door lookup focusGrottoDoor already does by agentType; the
      // return focus is resolved against the current hub placement on Back.
      "data-grotto-agent": HUB_OVERFLOW_KEY,
      "aria-label": label,
      "aria-pressed": revealed,
      onClick: function () {
        onToggle(HUB_OVERFLOW_KEY);
      },
    },
    h(
      "svg",
      { viewBox: "0 0 88 88", "aria-hidden": "true", className: "kandev-kandy-grotto-door-art" },
      h("circle", { cx: 44, cy: 44, r: 34, fill: "color-mix(in oklch,var(--muted) 82%,#65472f)" }),
      h("circle", { cx: 30, cy: 44, r: 4.5, fill: "#f6c85f" }),
      h("circle", { cx: 44, cy: 44, r: 4.5, fill: "#f6c85f" }),
      h("circle", { cx: 58, cy: 44, r: 4.5, fill: "#f6c85f" }),
    ),
    h(
      "span",
      { className: "kandev-kandy-grotto-door-body" },
      h("span", { className: "kandev-kandy-grotto-door-label" }, room.label),
      room.tokens !== null
        ? h("span", { className: "kandev-kandy-grotto-door-count" }, formatTokenCompact(room.tokens) + " tokens")
        : null,
    ),
  );
}

// The overflow door's own list: real navigation, not a read-only tally, so
// unlike tokenPileManifest each row is a button that opens straight into that
// chamber.
function hubOverflowManifest(h, entry, onOpen) {
  return h(
    "div",
    { className: "kandev-kandy-grotto-manifest", role: "group", "aria-label": "Remaining chambers" },
    h("strong", null, entry.rooms.length + " more chambers"),
    h(
      "ul",
      null,
      entry.rooms.map(function (room, index) {
        var exact = formatTokenExact(room.tokens);
        return h(
          "li",
          { key: room.agentType },
          h(
            "button",
            {
              type: "button",
              className: "kandev-kandy-grotto-manifest-open",
              "aria-label": room.label + ", " + exact + " tokens, open chamber",
              onClick: function () {
                onOpen(room.agentType, index % 2 === 0 ? "left" : "right");
              },
            },
            h("span", { className: "kandev-kandy-grotto-manifest-name" }, room.label),
            h("span", { className: "kandev-kandy-grotto-manifest-separator", "aria-hidden": "true" }, "·"),
            h("span", { className: "kandev-kandy-grotto-manifest-count" }, exact),
          ),
        );
      }),
    ),
  );
}

export function tokenGrottoHub(h, DialogTitle, model, creature, panelRef, onOpenRoom, onBack, onExit, outside, revealedKey, onToggle) {
  var statusLine = model.status === "partial" ? "Some usage is estimated or incomplete." : "Tokens Kandy caught while listening.";
  var body;
  if (!model.rooms.length) {
    body = h(
      "div",
      { className: "kandev-kandy-grotto-empty", "aria-label": "No chambers yet" },
      h("div", { className: "kandev-kandy-grotto-kandy" }, creature),
    );
  } else {
    var placements = hubDoorPlacement(model.rooms, HUB_DOOR_CAP);
    var overflowEntry = null;
    placements.forEach(function (entry) {
      if (entry.merged) overflowEntry = entry;
    });
    var pathRows = Math.ceil(placements.length / 2);
    // One grid, no inner wrapper: the passages share their rows with the cave
    // floor below them, so Kandy always ends up standing on the ground.
    body = h(
      "div",
      {
        className: "kandev-kandy-grotto-hub",
        "aria-label": "Agent chambers",
        // Passage rows first, then one growing row for the cave floor, so
        // Kandy stands on the ground however many chambers there are.
        style: { gridTemplateRows: "repeat(" + pathRows + ", auto) 1fr" },
      },
      placements.map(function (entry, index) {
        return entry.merged
          ? tokenGrottoOverflowDoor(h, entry, index, revealedKey === HUB_OVERFLOW_KEY, onToggle)
          : tokenGrottoDoor(h, entry.room, onOpenRoom, index);
      }),
      h(
        "div",
        {
          className: "kandev-kandy-grotto-kandy",
          style: { gridColumn: "1 / -1", gridRow: pathRows + 1, alignSelf: "end" },
        },
        creature,
      ),
      overflowEntry && revealedKey === HUB_OVERFLOW_KEY ? hubOverflowManifest(h, overflowEntry, onOpenRoom) : null,
    );
  }
  return tokenGrottoShell(
    h,
    DialogTitle,
    "Token Grotto",
    (model.totalTokens === null ? "Unavailable" : formatTokenExact(model.totalTokens) + " observed tokens") + " · " + statusLine,
    panelRef,
    onBack,
    onExit,
    h(
      "div",
      { className: "kandev-kandy-grotto-scene" },
      grottoBackdrop(h, outside),
      body,
      model.observedSince
        ? h("p", { className: "kandev-kandy-grotto-boundary" }, "Observed since " + model.observedSince.slice(0, 10) + ". No backfill.")
        : null,
      // Whether a chamber's total folds in cache tokens depends on which
      // agent reported it — Kandy has no adapter-agnostic way to normalize
      // that, so chambers are not directly comparable across agents.
      model.rooms.length > 1
        ? h(
            "p",
            { className: "kandev-kandy-grotto-boundary" },
            "Counting may differ by agent — some chambers include cache tokens, some don't.",
          )
        : null,
    ),
  );
}
