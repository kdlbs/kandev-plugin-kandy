"use strict";

const assert = require("node:assert/strict");
const test = require("node:test");
const { loadBundle, jsx } = require("./harness.js");

test("season mapping covers all twelve months (northern-hemisphere)", () => {
  const render = loadBundle().plugin.__render;
  const expected = [
    "winter", "winter", "spring", "spring", "spring", "summer",
    "summer", "summer", "autumn", "autumn", "autumn", "winter",
  ];
  for (let m = 0; m < 12; m++) {
    assert.equal(render.seasonForMonth(m), expected[m], `month ${m}`);
  }
  // Out-of-range months wrap instead of crashing.
  assert.equal(render.seasonForMonth(-1), "winter");
  assert.equal(render.seasonForMonth(12), "winter");
});

test("the day/night overlay is pinned at every hour x maturity, dim tiers included", () => {
  const render = loadBundle().plugin.__render;
  render.setJsx(jsx);
  // The celestial (phase 4-5) dawn/dusk tiers are their own hand-authored
  // alphas, not a scaling of the lit ones — a refactor that derives them
  // arithmetically drifts here and nowhere else, since every other test that
  // reaches a dim phase does so at midday, where there is no overlay at all.
  // The overlay is prepended, so it is everything up to the first top-level
  // comma — tracked by depth since each gradient carries commas of its own.
  const bgAt = (level, hour) => {
    const bg = render.sceneFor(0, level, 5150, hour).bg;
    let depth = 0;
    for (let i = 0; i < bg.length; i++) {
      if (bg[i] === "(") depth++;
      else if (bg[i] === ")") depth--;
      else if (bg[i] === "," && depth === 0) return bg.slice(0, i);
    }
    return bg;
  };
  assert.equal(
    bgAt(60, 7),
    "linear-gradient(to bottom, rgba(255,196,110,0.08) 0%, rgba(255,172,118,0.03) 55%, rgba(255,152,92,0.05) 100%)",
  );
  assert.equal(
    bgAt(60, 19),
    "linear-gradient(to bottom, rgba(255,122,70,0.08) 0%, rgba(226,92,150,0.05) 55%, rgba(122,62,142,0.05) 100%)",
  );
  assert.equal(bgAt(60, 1), "linear-gradient(to bottom, rgba(10,16,50,0.22) 0%, rgba(6,10,34,0.2) 100%)");
  // The lit tiers, for contrast: same hours, a pre-celestial maturity.
  assert.equal(
    bgAt(24, 7),
    "linear-gradient(to bottom, rgba(255,196,110,0.3) 0%, rgba(255,172,118,0.1) 55%, rgba(255,152,92,0.16) 100%)",
  );
  assert.equal(
    bgAt(24, 19),
    "linear-gradient(to bottom, rgba(255,122,70,0.3) 0%, rgba(226,92,150,0.2) 55%, rgba(122,62,142,0.18) 100%)",
  );
  assert.equal(
    bgAt(24, 1),
    "linear-gradient(to bottom, rgba(11,16,52,0.62) 0%, rgba(9,13,44,0.5) 55%, rgba(4,8,28,0.6) 100%)",
  );
  // Midday prepends nothing at either tier: the bg is the biome's own, whose
  // first gradient is never the overlay's `linear-gradient(to bottom, rgba(`.
  assert.equal(render.sceneFor(0, 24, 5150, 13).bg, render.sceneFor(0, 24, 5150).bg);
  assert.equal(render.sceneFor(0, 60, 5150, 13).bg, render.sceneFor(0, 60, 5150).bg);

  // The wash the grotto shares tracks the same two tiers.
  assert.equal(render.skyWashFor("night", 2).opacity, 0.3);
  assert.equal(render.skyWashFor("night", 4).opacity, 0.1);
  assert.equal(render.skyWashFor("night", 2).fill, "#0b1238");
  assert.equal(render.skyWashFor("day", 2), null);
});

test("sceneFor without a season stays byte-identical; seasons compose on top", () => {
  const render = loadBundle().plugin.__render;
  render.setJsx(jsx);
  const plain = render.sceneFor(0, 24, 5150, 13);
  // Unset, undefined, and unknown season names all render the old scene.
  assert.equal(JSON.stringify(render.sceneFor(0, 24, 5150, 13, undefined)), JSON.stringify(plain));
  assert.equal(JSON.stringify(render.sceneFor(0, 24, 5150, 13, "monsoon")), JSON.stringify(plain));
  // Deterministic: the same seasonal call twice is identical.
  assert.equal(
    JSON.stringify(render.sceneFor(0, 24, 5150, 13, "winter")),
    JSON.stringify(render.sceneFor(0, 24, 5150, 13, "winter")),
  );

  // Winter: cool tint prepended + 12 drifting snowflakes + 3 ground drifts.
  const winter = render.sceneFor(0, 24, 5150, 13, "winter");
  assert.ok(winter.bg.startsWith("linear-gradient"), "season tint leads the background");
  assert.notEqual(winter.bg, plain.bg);
  assert.ok(winter.bg.endsWith(plain.bg), "the base scene background is preserved under the tint");
  const snow = winter.props.filter((n) => n && n.props && n.props.className === "kandev-kandy-snow");
  assert.equal(snow.length, 12);
  assert.equal(winter.props.length, plain.props.length + 15);
  snow.forEach((n) => {
    assert.match(n.props.style.animationDuration, /s$/);
    assert.equal(n.props.fill, "#ffffff");
  });

  // Spring petals and autumn leaves drift on their own classes.
  const spring = render.sceneFor(0, 24, 5150, 13, "spring");
  assert.equal(
    spring.props.filter((n) => n && n.props && n.props.className === "kandev-kandy-petal").length,
    9,
  );
  const autumn = render.sceneFor(0, 24, 5150, 13, "autumn");
  assert.equal(
    autumn.props.filter((n) => n && n.props && n.props.className === "kandev-kandy-leaf").length,
    9,
  );

  // Summer: tint only by day; fireflies appear at night.
  const summerDay = render.sceneFor(0, 24, 5150, 13, "summer");
  assert.equal(summerDay.props.length, plain.props.length);
  assert.notEqual(summerDay.bg, plain.bg);
  const summerNight = render.sceneFor(0, 24, 5150, 23, "summer");
  assert.equal(
    summerNight.props.filter((n) => n && n.props && n.props.className === "kandev-kandy-firefly").length,
    6,
  );

  // Celestial phases (4-5): space has no weather — the subtlest tint, no
  // particles at all.
  const celestialPlain = render.sceneFor(0, 60, 5150, 13);
  const celestialWinter = render.sceneFor(0, 60, 5150, 13, "winter");
  assert.equal(celestialWinter.props.length, celestialPlain.props.length);
  assert.notEqual(celestialWinter.bg, celestialPlain.bg);
  // Every celestial tint is its own hand-authored pair, like the day/night dim
  // tier — pinned per season, since `includes("0.05")` alone would keep passing
  // if three of the four drifted.
  const celestialTint = (season) => {
    const bg = render.sceneFor(0, 60, 5150, 13, season).bg;
    let depth = 0;
    for (let i = 0; i < bg.length; i++) {
      if (bg[i] === "(") depth++;
      else if (bg[i] === ")") depth--;
      else if (bg[i] === "," && depth === 0) return bg.slice(0, i);
    }
    return bg;
  };
  assert.equal(
    celestialTint("winter"),
    "linear-gradient(to bottom, rgba(172,206,236,0.05) 0%, rgba(172,206,236,0.03) 100%)",
  );
  assert.equal(
    celestialTint("spring"),
    "linear-gradient(to bottom, rgba(192,236,192,0.04) 0%, rgba(255,214,230,0.03) 100%)",
  );
  assert.equal(
    celestialTint("summer"),
    "linear-gradient(to bottom, rgba(255,214,120,0.04) 0%, rgba(255,214,120,0.02) 100%)",
  );
  assert.equal(
    celestialTint("autumn"),
    "linear-gradient(to bottom, rgba(235,162,82,0.04) 0%, rgba(235,162,82,0.03) 100%)",
  );
});
