import { chamberBackdrop } from "./chamber.js";
import { hoardArtFor, hoardStyleFor, hoardTierFor } from "./hoards.js";
import { tokenGrottoShell } from "./hub.js";
import {
  compareTokenGrottoDecimals, formatTokenCompact, formatTokenExact, tokenCountBigInt, tokenPileScale,
} from "./model.js";

// Ten floor spots ranked front-first: index 0 is the room's main stage and
// index 9 is the back of the room. Y climbs in an even perspective gradient
// from the front (y=628) up toward the floor line (y≈438) at the back, so no
// cluster crowds the bottom edge and no row floats far from its neighbours.
// The frontmost label (+44 below the spot) clears the viewBox bottom (700)
// with room for the pile's own ground shadow hit area (+52 below).
export const CHAMBER_PILE_SPOTS = [
  { x: 600, y: 628, scale: 1 },
  { x: 360, y: 612, scale: 0.94 },
  { x: 840, y: 612, scale: 0.94 },
  { x: 500, y: 566, scale: 0.8 },
  { x: 700, y: 566, scale: 0.8 },
  { x: 300, y: 530, scale: 0.72 },
  { x: 900, y: 530, scale: 0.72 },
  { x: 430, y: 496, scale: 0.62 },
  { x: 770, y: 496, scale: 0.62 },
  { x: 600, y: 472, scale: 0.56 },
];

var MERGED_PILE_KEY = "\u0000merged";

// Which models get a standing spot. Ranking alternates between the biggest and
// the most recently used, so an enormous old model and a small model used
// minutes ago both make the floor. Whatever is left over is merged into the
// last spot as a single pile the visitor can open for the full list.
export function tokenPilePlacement(models, spots) {
  var capacity = spots || CHAMBER_PILE_SPOTS.length;
  if (!models.length) return [];
  var bySize = models.slice().sort(function (left, right) {
    var order = compareTokenGrottoDecimals(right.tokens, left.tokens);
    return order || left.name.localeCompare(right.name);
  });
  var byRecency = models.slice().sort(function (left, right) {
    var recentOrder = compareTokenGrottoDecimals(right.recentRank, left.recentRank);
    if (recentOrder) return recentOrder;
    var order = compareTokenGrottoDecimals(right.tokens, left.tokens);
    return order || left.name.localeCompare(right.name);
  });
  if (models.length <= capacity) {
    return bySize.map(function (model) {
      return { model: model, models: [model], merged: false };
    });
  }
  var chosen = [];
  // Object.create(null): a model literally named "constructor" or
  // "toString" must not collide with a prototype method and read as
  // already-taken.
  var taken = Object.create(null);
  var sizeIndex = 0;
  var recencyIndex = 0;
  // One short of capacity: the final spot belongs to everything left over.
  while (chosen.length < capacity - 1) {
    var pick = null;
    if (chosen.length % 2 === 0) {
      while (sizeIndex < bySize.length && taken[bySize[sizeIndex].name]) sizeIndex++;
      pick = sizeIndex < bySize.length ? bySize[sizeIndex] : null;
    } else {
      while (recencyIndex < byRecency.length && taken[byRecency[recencyIndex].name]) recencyIndex++;
      pick = recencyIndex < byRecency.length ? byRecency[recencyIndex] : null;
    }
    if (!pick) break;
    taken[pick.name] = true;
    chosen.push(pick);
  }
  var rest = bySize.filter(function (model) {
    return !taken[model.name];
  });
  var placed = chosen.map(function (model) {
    return { model: model, models: [model], merged: false };
  });
  if (rest.length) {
    // tokenCountBigInt(model.tokens) is null for an unavailable count (the
    // webhook body is untrusted input); BigInt(0) + null throws, so an
    // unavailable count in the overflow set must not join the arithmetic.
    var total = rest.reduce(function (sum, model) {
      var count = tokenCountBigInt(model.tokens);
      return count === null ? sum : sum + count;
    }, BigInt(0));
    var anyUnavailable = rest.some(function (model) {
      return tokenCountBigInt(model.tokens) === null;
    });
    placed.push({
      model: {
        name: rest.length + " more models",
        tokens: anyUnavailable ? null : total.toString(),
        recentRank: "",
      },
      models: rest,
      merged: true,
    });
  }
  return placed;
}

export function tokenGrottoVisiblePileName(name) {
  var text = typeof name === "string" && name ? name : "Mystery model";
  return text.length > 18 ? text.slice(0, 17) + "…" : text;
}

export function tokenGrottoPileLabelTransform(name, spotScale) {
  var scale = typeof spotScale === "number" && isFinite(spotScale) ? Math.max(0.5, Math.min(1, spotScale)) : 1;
  var estimatedWidth = Math.max(1, name.length) * 12.5 + 14;
  var availableWidth = 180 * scale;
  var horizontalScale = Math.max(0.5, Math.min(scale, availableWidth / estimatedWidth));
  return "scale(" + horizontalScale.toFixed(3) + " 1)";
}

// One pile standing on one floor spot, drawn in the backdrop's coordinate
// space so it rests on the painted stone rather than floating in a CSS grid.
// scale (PROPORTION) is this model's share of the room's biggest pile; tier
// (SPECTACLE) is this model's own absolute token count against the fixed
// ladder; style (IDENTITY) is the lineage's own palette, shared by every
// pile in this grotto. See hoards.js.
function tokenModelPile(h, room, entry, spot, maximum, revealedKey, onToggle, lineageSeed) {
  var model = entry.model;
  var key = entry.merged ? MERGED_PILE_KEY : room.agentType + "\u0000" + model.name;
  var exact = formatTokenExact(model.tokens);
  var revealed = revealedKey === key;
  var scale = tokenPileScale(model.tokens, maximum);
  var tierInfo = hoardTierFor(model.tokens);
  var style = hoardStyleFor(lineageSeed);
  var art = hoardArtFor(h, room.agentType + "\u0000" + model.name, style, tierInfo, scale);
  var visibleName = tokenGrottoVisiblePileName(model.name);
  var labelTransform = tokenGrottoPileLabelTransform(visibleName, spot.scale);
  var label = entry.merged
    ? model.name + ", " + exact + " tokens together, open the list"
    : model.name + ", " + exact + " tokens in " + room.label + " chamber";
  var pileHeight = 126 * spot.scale;
  return h(
    "g",
    {
      key: key,
      className: "kandev-kandy-token-pile" + (revealed ? " is-revealed" : "") + (entry.merged ? " is-merged" : ""),
      transform: "translate(" + spot.x + " " + spot.y + ")",
      role: "button",
      tabIndex: 0,
      "data-grotto-model": model.name,
      "data-grotto-merged": entry.merged ? "true" : undefined,
      "data-grotto-tier": tierInfo.tier.name,
      "aria-label": label,
      "aria-pressed": revealed,
      onClick: function () {
        onToggle(key);
      },
      onKeyDown: function (event) {
        if (event.key !== "Enter" && event.key !== " ") return;
        if (event.preventDefault) event.preventDefault();
        onToggle(key);
      },
    },
    h("title", null, model.name + ", " + exact + " tokens"),
    // The hit area covers the mound and its labels, so tapping anywhere on the
    // pile works on a phone.
    h("rect", {
      className: "kandev-kandy-token-pile-hit",
      x: -66 * spot.scale,
      y: -pileHeight,
      width: 132 * spot.scale,
      height: pileHeight + 52,
      rx: 10,
    }),
    h(
      "g",
      { className: "kandev-kandy-token-pile-hoard", transform: "scale(" + spot.scale + ") translate(-63 -126)", "aria-hidden": "true" },
      art,
    ),
    h("text", { className: "kandev-kandy-token-pile-name", x: 0, y: 24, transform: labelTransform, "aria-hidden": "true" }, visibleName),
    h(
      "text",
      { className: "kandev-kandy-token-pile-compact", x: 0, y: 44, transform: labelTransform, "aria-hidden": "true" },
      formatTokenCompact(model.tokens) + " tokens",
    ),
    h(
      "text",
      { className: "kandev-kandy-grotto-exact", x: 0, y: -pileHeight - 10, "aria-hidden": "true" },
      entry.merged ? exact + " tokens · tap for the list" : exact + " tokens",
    ),
  );
}

// The chamber floor. Placements come back ranked, so spot order is prominence
// order: the front of the room first, the back of the room last.
function tokenPileStage(h, room, placements, revealedKey, onToggle, lineageSeed) {
  var maximum = null;
  placements.forEach(function (entry) {
    if (maximum === null || compareTokenGrottoDecimals(entry.model.tokens, maximum) > 0) maximum = entry.model.tokens;
  });
  return h(
    "svg",
    {
      className: "kandev-kandy-token-stage",
      viewBox: "0 0 1200 700",
      preserveAspectRatio: "xMidYMax slice",
      role: "group",
      "aria-label": room.label + " model piles",
    },
    placements.map(function (entry, index) {
      return tokenModelPile(h, room, entry, CHAMBER_PILE_SPOTS[index], maximum, revealedKey, onToggle, lineageSeed);
    }),
  );
}

// What the merged pile is hiding, listed in full when it is opened.
function tokenPileManifest(h, entry) {
  return h(
    "div",
    { className: "kandev-kandy-grotto-manifest", role: "group", "aria-label": "Models in the merged pile" },
    h("strong", null, entry.models.length + " models in this pile"),
    h(
      "ul",
      null,
      entry.models.map(function (model) {
        return h(
          "li",
          { key: model.name, className: "kandev-kandy-grotto-manifest-row" },
          h("span", { className: "kandev-kandy-grotto-manifest-name" }, model.name),
          h("span", { className: "kandev-kandy-grotto-manifest-separator", "aria-hidden": "true" }, "·"),
          h("span", { className: "kandev-kandy-grotto-manifest-count" }, formatTokenExact(model.tokens)),
        );
      }),
    ),
  );
}

export function tokenGrottoRoom(h, DialogTitle, grotto, agentType, revealedKey, panelRef, onBack, onExit, onToggle, creature, side, lineageSeed) {
  var room = null;
  for (var i = 0; i < grotto.rooms.length; i++) {
    if (grotto.rooms[i].agentType === agentType) {
      room = grotto.rooms[i];
      break;
    }
  }
  if (!room) {
    return tokenGrottoShell(h, DialogTitle, "Token Grotto", "That chamber is no longer available.", panelRef, onBack, onExit, null);
  }
  var placements = tokenPilePlacement(room.models);
  var merged = null;
  placements.forEach(function (entry) {
    if (entry.merged) merged = entry;
  });
  // The hub already discloses "some usage is estimated or incomplete" but a
  // visitor may open a chamber straight from a deep link or a restored
  // focus and never see that line — the disclosure has to travel with the
  // numbers, not just sit on the door.
  var roomSubtitle =
    formatTokenExact(room.tokens) +
    " observed tokens" +
    (grotto.status === "partial" ? " · some usage is estimated or incomplete" : "");
  return tokenGrottoShell(
    h,
    DialogTitle,
    room.label + " chamber",
    roomSubtitle,
    panelRef,
    onBack,
    onExit,
    h(
      "div",
      { className: "kandev-kandy-grotto-scene kandev-kandy-grotto-room-scene" },
      chamberBackdrop(h),
      placements.length
        ? tokenPileStage(h, room, placements, revealedKey, onToggle, (lineageSeed || 1) >>> 0)
        : h("div", { className: "kandev-kandy-grotto-room" }, h("div", { className: "kandev-kandy-grotto-empty-msg" }, "No model piles yet.")),
      merged && revealedKey === MERGED_PILE_KEY ? tokenPileManifest(h, merged) : null,
      h("div", { className: "kandev-kandy-grotto-kandy is-" + (side === "left" ? "left" : "right") }, creature),
    ),
  );
}
