import { tokenGrottoDecimal, tokenGrottoHash } from "./model.js";

// --- Grotto hoards: what a model's tokens are made of -----------------------
//
// Three independent axes, the same way a creature already varies along more
// than one dimension (level vs. lineage_seed vs. biome):
//   PROPORTION — tokenPileScale, relative to the biggest model in THIS room.
//     Sizes a pile among its neighbours. Unchanged, still self-normalizing.
//   SPECTACLE — the model's own absolute token count against a fixed ladder
//     (hoardTierFor). Decides what the pile is MADE OF, so a friend with 10x
//     more tokens is visibly richer, not just a taller version of the same
//     pile. The ladder is capped the same way levels are (bandMax in
//     server/level.go): steps get tight and simply stop past a few billion
//     tokens, because nobody realistically reaches a trillion — the top tier
//     repeats forever, exactly like the post-bandMax prestige ladder does.
//   IDENTITY — lineage_seed picks a palette+motif family (hoardStyleFor), so
//     two grottos at the identical tier still read as different creatures'
//     hoards, not a shared asset recolored.
export const HOARD_TIERS = [
  { max: 30e3, kind: "scatter", name: "loose coins", gems: 0, glow: 0, relics: 0 },
  { max: 100e3, kind: "scatter", name: "handful", gems: 0, glow: 0, relics: 0 },
  { max: 320e3, kind: "mound", name: "coin mound", gems: 0, glow: 0.08, relics: 0 },
  { max: 1e6, kind: "mound", name: "coin hoard", gems: 0, glow: 0.15, relics: 0 },
  { max: 3.2e6, kind: "chest", name: "small chest", gems: 0, glow: 0.22, relics: 0 },
  { max: 10e6, kind: "chest", name: "banded chest", gems: 1, glow: 0.32, relics: 0 },
  { max: 32e6, kind: "chest", name: "gem chest", gems: 3, glow: 0.42, relics: 0 },
  { max: 100e6, kind: "chest", name: "royal chest", gems: 5, glow: 0.52, relics: 0 },
  { max: 320e6, kind: "vault", name: "ornate vault", gems: 7, glow: 0.62, relics: 1 },
  { max: 1e9, kind: "vault", name: "twin hoard", gems: 9, glow: 0.74, relics: 2 },
  { max: 3.2e9, kind: "dragon", name: "dragon hoard", gems: 12, glow: 0.88, relics: 3 },
  { max: Infinity, kind: "dragon", name: "mythic hoard", gems: 15, glow: 1, relics: 4 },
];

export function hoardTierFor(tokens) {
  var decimal = tokenGrottoDecimal(tokens);
  var n = decimal === null ? 0 : Number(decimal);
  for (var i = 0; i < HOARD_TIERS.length; i++) {
    if (n < HOARD_TIERS[i].max) return { tier: HOARD_TIERS[i], index: i };
  }
  return { tier: HOARD_TIERS[HOARD_TIERS.length - 1], index: HOARD_TIERS.length - 1 };
}

// One palette+motif family per lineage. Coin/gem colors and material lean
// (gold, silver, gemstone, verdant, void, ember) come along together so a
// grotto reads as one hoard, not mismatched parts.
export const HOARD_STYLES = [
  { id: "goldsmith", coin: "#f6c944", coinDark: "#8a5a1c", shine: "#fff6cf", wood: "#6b4326", lid: "#7a4e2c", band: "#3a3a3f", trim: "#e0aa3f", glow: "#ffdb7a", gems: ["#7fd8e0", "#c9a6f0", "#f28ba0"] },
  { id: "silverwright", coin: "#dfe7ef", coinDark: "#79879a", shine: "#ffffff", wood: "#3f4a63", lid: "#4c5878", band: "#232833", trim: "#b9c6d6", glow: "#cfe2ff", gems: ["#8fd0ff", "#b9a6f0", "#7fe0c0"] },
  { id: "gemcutter", coin: "#efd9a0", coinDark: "#8b7440", shine: "#fff8e6", wood: "#4b3560", lid: "#5b4174", band: "#2a1e38", trim: "#d9b8ff", glow: "#e6c6ff", gems: ["#ff8fb0", "#8fe0ff", "#c08fff", "#8fffb8", "#ffd98f"] },
  { id: "relicarium", coin: "#c08a3e", coinDark: "#6b4a1e", shine: "#ecd0a0", wood: "#3f4a33", lid: "#4d5a3d", band: "#2b3325", trim: "#7fbfa0", glow: "#9fd8b0", gems: ["#7fbfa0", "#c9b07f", "#a0c0d0"] },
  { id: "voidcache", coin: "#a98fe0", coinDark: "#4b3a75", shine: "#e6dcff", wood: "#241f33", lid: "#2f2842", band: "#15121f", trim: "#6fe0d0", glow: "#a98fff", gems: ["#6fe0d0", "#ff8fd0", "#8f9fff"] },
  { id: "emberforge", coin: "#f09040", coinDark: "#8a3a10", shine: "#ffd8a0", wood: "#3a2420", lid: "#4a2e26", band: "#1e1512", trim: "#ff7040", glow: "#ff9050", gems: ["#ffb060", "#ff6040", "#ffd070"] },
];

export function hoardStyleFor(lineageSeed) {
  return HOARD_STYLES[tokenGrottoHash("hoardstyle", String(lineageSeed >>> 0)) % HOARD_STYLES.length];
}

function hoardCoin(h, key, x, y, r, style) {
  return h(
    "g",
    { key: key },
    h("ellipse", { cx: x, cy: y + r * 0.16, rx: r, ry: r * 0.42, fill: style.coinDark }),
    h("ellipse", { cx: x, cy: y, rx: r, ry: r * 0.42, fill: style.coin, stroke: style.coinDark, strokeWidth: 0.6 }),
    h("ellipse", { cx: x, cy: y - r * 0.08, rx: r * 0.42, ry: r * 0.17, fill: style.shine, opacity: 0.7 }),
  );
}

function hoardScatter(h, seed, style, size) {
  var count = 2 + Math.round(size * 5);
  var coins = [];
  for (var i = 0; i < count; i++) {
    var hv = tokenGrottoHash(seed, "s" + i);
    coins.push(hoardCoin(h, "s" + i, 63 + ((hv % 1000) / 1000 - 0.5) * 62, 116 + ((hv >>> 9) % 8), 9 - (hv % 3), style));
  }
  return h("g", null, h("ellipse", { cx: 63, cy: 121, rx: 36, ry: 7, fill: "rgba(0,0,0,.22)" }), coins);
}

function hoardMound(h, seed, style, size, spreadMul) {
  var stacks = 3 + Math.round(size * 6);
  var spread = (28 + size * 44) * (spreadMul || 1);
  var coins = [];
  for (var s = 0; s < stacks; s++) {
    var hb = tokenGrottoHash(seed, "k" + s);
    var x = 63 + ((hb % 1000) / 1000 - 0.5) * spread * 2;
    var tall = Math.max(1, Math.round((2 + size * 9) * (0.5 + ((hb >>> 8) % 100) / 200) * (1 - Math.abs(x - 63) / (spread * 2 + 40))));
    for (var c = 0; c < tall; c++) {
      var hv = tokenGrottoHash(seed, "k" + s + "c" + c);
      coins.push({ x: x + ((hv >>> 4) % 5) - 2, y: 122 - c * 3.5, r: 12 - (hv % 3), key: s + "_" + c });
    }
  }
  coins.sort(function (a, b) {
    return a.y - b.y;
  });
  return h(
    "g",
    null,
    h("ellipse", { cx: 63, cy: 121, rx: 24 + spread, ry: 10, fill: "rgba(0,0,0,.26)" }),
    coins.map(function (c) {
      return hoardCoin(h, c.key, c.x, c.y, c.r, style);
    }),
  );
}

function hoardGems(h, seed, style, count, w, bodyH) {
  var gems = [];
  for (var i = 0; i < count; i++) {
    var hv = tokenGrottoHash(seed, "g" + i);
    var gx = 63 + ((hv % 1000) / 1000 - 0.5) * w * 0.86;
    var gy = 126 - bodyH * (0.25 + ((hv >>> 8) % 100) / 100 * 0.55);
    var r = 2.6 + (hv % 4);
    var col = style.gems[(hv >>> 3) % style.gems.length];
    gems.push(
      h(
        "g",
        { key: "g" + i },
        h("path", {
          fill: col,
          stroke: "#fff",
          strokeWidth: 0.5,
          opacity: 0.95,
          d: "M" + gx + " " + (gy - r) + " L" + (gx + r) + " " + gy + " L" + gx + " " + (gy + r) + " L" + (gx - r) + " " + gy + " Z",
        }),
        h("path", { fill: "#fff", opacity: 0.55, d: "M" + gx + " " + (gy - r) + " L" + (gx + r * 0.4) + " " + (gy - r * 0.1) + " L" + gx + " " + gy + " Z" }),
      ),
    );
  }
  return h("g", null, gems);
}

// Crown / goblet / amulet — a small deterministic pick per relic slot, only
// reached at vault tier and up.
function hoardRelic(h, seed, style, index, x, y) {
  var kind = tokenGrottoHash(seed, "r" + index) % 3;
  if (kind === 0) {
    return h(
      "g",
      { key: "r" + index },
      h("path", {
        fill: style.trim,
        stroke: style.coinDark,
        strokeWidth: 0.7,
        d: "M" + (x - 11) + " " + y + " L" + (x - 11) + " " + (y - 7) + " L" + (x - 5.5) + " " + (y - 2) + " L" + x + " " + (y - 10) + " L" + (x + 5.5) + " " + (y - 2) + " L" + (x + 11) + " " + (y - 7) + " L" + (x + 11) + " " + y + " Z",
      }),
      h("circle", { cx: x, cy: y - 11, r: 2, fill: style.gems[0] }),
    );
  }
  if (kind === 1) {
    return h(
      "g",
      { key: "r" + index },
      h("path", {
        fill: style.trim,
        stroke: style.coinDark,
        strokeWidth: 0.7,
        d: "M" + (x - 6) + " " + (y - 14) + " L" + (x + 6) + " " + (y - 14) + " L" + (x + 3) + " " + (y - 5) + " L" + (x - 3) + " " + (y - 5) + " Z",
      }),
      h("rect", { x: x - 1.4, y: y - 6, width: 2.8, height: 5, fill: style.trim }),
      h("ellipse", { cx: x, cy: y, rx: 6, ry: 2.2, fill: style.trim }),
    );
  }
  return h(
    "g",
    { key: "r" + index },
    h("circle", { cx: x, cy: y - 8, r: 5.5, fill: "none", stroke: style.trim, strokeWidth: 2 }),
    h("circle", { cx: x, cy: y - 8, r: 2.2, fill: style.gems[1 % style.gems.length] }),
  );
}

function hoardChest(h, seed, style, tier, size, ornate, wMul) {
  var w = (62 + size * 58) * (wMul || 1);
  var bodyH = 28 + size * 28;
  var x0 = 63 - w / 2;
  var dome = bodyH * 0.34;
  var band = ornate ? style.trim : style.band;
  return h(
    "g",
    null,
    tier.glow > 0.3 ? h("ellipse", { cx: 63, cy: 126 - bodyH * 0.55, rx: w * 0.78, ry: bodyH * 1.05, fill: style.glow, opacity: tier.glow * 0.22 }) : null,
    h("ellipse", { cx: 63, cy: 121, rx: w * 0.62, ry: 9, fill: "rgba(0,0,0,.3)" }),
    hoardCoin(h, "spL", 63 - w * 0.46, 120, 8, style),
    hoardCoin(h, "spR", 63 + w * 0.46, 120, 8, style),
    h("rect", { x: x0, y: 126 - bodyH, width: w, height: bodyH, rx: 4, fill: style.wood, stroke: "rgba(0,0,0,.4)", strokeWidth: 2 }),
    h("path", { fill: style.lid, stroke: "rgba(0,0,0,.4)", strokeWidth: 2, d: "M" + x0 + " " + (126 - bodyH) + " Q63 " + (126 - bodyH - dome * 2) + " " + (x0 + w) + " " + (126 - bodyH) + " Z" }),
    h("rect", { x: x0 + 2, y: 126 - bodyH - 1.6, width: w - 4, height: 3.2, fill: style.glow, opacity: 0.45 + tier.glow * 0.55 }),
    h("rect", { x: 63 - w * 0.055, y: 126 - bodyH, width: w * 0.11, height: bodyH, fill: band }),
    h("rect", { x: x0, y: 126 - bodyH * 0.54, width: w, height: bodyH * 0.1, fill: band }),
    ornate ? h("rect", { x: x0, y: 126 - bodyH * 0.9, width: w, height: bodyH * 0.06, fill: style.trim, opacity: 0.8 }) : null,
    h("rect", { x: 63 - w * 0.065, y: 126 - bodyH * 0.6, width: w * 0.13, height: bodyH * 0.2, rx: 2, fill: style.trim }),
    tier.gems > 0 ? hoardGems(h, seed, style, Math.min(tier.gems, 6), w * 0.9, bodyH) : null,
  );
}

// The hero chest sits centered and forward; flanking chests (dragon tier)
// tuck in behind at a smaller scale. Their offsets are DERIVED from that
// scale, not eyeballed: at scale s a chest's own baseline (y=126) lands at
// 126*s, so translateY = desiredFloorY - 126*s, and its centre (x=63) lands
// at 63*s, so translateX = desiredCenterX - 63*s. Guessing these left them
// floating off the floor during prototyping.
function hoardFlank(h, node, desiredX, desiredY, scale) {
  var tx = desiredX - 63 * scale;
  var ty = desiredY - 126 * scale;
  return h("g", { transform: "translate(" + tx + " " + ty + ") scale(" + scale + ")" }, node);
}

export function hoardArtFor(h, seed, style, tierInfo, size) {
  var tier = tierInfo.tier;
  if (tier.kind === "scatter") return hoardScatter(h, seed, style, size);
  if (tier.kind === "mound") return hoardMound(h, seed, style, size);
  if (tier.kind === "chest") return hoardChest(h, seed, style, tier, size, tierInfo.index >= 7, 1);
  var heroH = 28 + size * 28;
  if (tier.kind === "vault") {
    return h(
      "g",
      null,
      hoardMound(h, seed + " bed", style, Math.min(1, size + 0.25), 1.25),
      hoardChest(h, seed, style, tier, size, true, 0.92),
      hoardGems(h, seed + " loose", style, Math.max(0, tier.gems - 6), 118, 34),
      tier.relics >= 1 ? hoardRelic(h, seed, style, 0, 63, 126 - heroH - 14) : null,
      tier.relics >= 2 ? hoardRelic(h, seed, style, 1, 26, 120) : null,
    );
  }
  // dragon: one glow, a deep coin bed, a hero chest with two smaller chests
  // flanking it further back, and a relic row on top. The flanking chests
  // draw with glow disabled — three stacked glow ellipses read as grey mud
  // rather than three points of light.
  var flankTier = Object.assign({}, tier, { glow: 0 });
  var relics = [];
  for (var i = 0; i < tier.relics; i++) {
    relics.push(hoardRelic(h, seed, style, i, 63 + (i - (tier.relics - 1) / 2) * 26, 126 - heroH - 22));
  }
  return h(
    "g",
    null,
    h("ellipse", { cx: 63, cy: 104, rx: 82, ry: 30, fill: style.glow, opacity: tier.glow * 0.16 }),
    hoardFlank(h, hoardChest(h, seed + " L", style, flankTier, size, true, 1), 11, 54, 0.46),
    hoardFlank(h, hoardChest(h, seed + " R", style, flankTier, size, true, 1), 101, 54, 0.46),
    hoardMound(h, seed + " bed", style, 1, 1.55),
    hoardChest(h, seed, style, flankTier, size, true, 0.84),
    hoardGems(h, seed + " loose", style, Math.max(0, tier.gems - 8), 132, 40),
    relics,
  );
}
