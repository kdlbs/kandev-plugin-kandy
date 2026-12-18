import {
  auroraRibbons, bubbles, bushProp, butterfly, cactusPebble, coral, craggyPeaks, dawnPuddle,
  distantPeaks, dunes, earlyGround, emberSpark, fireflies, fishHop, flowerDots, grassBlades, hills,
  iceCrystal, lavaStrata, lilypad, mountains, pondReeds, richMesas, sandRipples, snowSparkles, snowTuft,
  softStone, sprout, stars, sunDisc, tinyShell, treeProps, treesRich, volcanoProps, waterGlints, waves,
} from "./landscape.js";

// ---------------------------------------------------------------------------
// Scenes — one biome per lineage, maturing with level:
// phase 0 barren (lv1-5), 1 sparse (6-17), 2 lively (18-34), 3 lush
// (35-55), 4 celestial (56-79), 5 transcendent (80+). Layout is stable
// within a phase; density grows with level; past Lv100 stars keep rising.
// ---------------------------------------------------------------------------

export function scenePhase(level) {
  if (level <= 5) return 0;
  if (level <= 17) return 1;
  if (level <= 34) return 2;
  if (level <= 55) return 3;
  if (level <= 79) return 4;
  return 5;
}

// Per-biome gradients, phase 0 (barren/dull) -> 5 (transcendent).
// Every daytime phase (0-3) is layered: a soft edge vignette, a sun glow,
// then the sky gradient — richness and saturation step UP at each phase
// boundary so leveling never makes the scene duller. Phases 4-5 are
// intentionally night-sky (celestial) and stay single-gradient.
export const BIOME_BGS = [
  [
    "radial-gradient(130% 100% at 50% 40%, rgba(0,0,0,0) 55%, rgba(122,92,60,0.18) 100%), radial-gradient(circle at 82% 17%, rgba(255,214,150,0.55) 0%, rgba(255,214,150,0) 40%), linear-gradient(to bottom, #fdeed8 0%, #f1ecc8 45%, #e2e5b4 100%)",
    "radial-gradient(130% 100% at 50% 40%, rgba(0,0,0,0) 58%, rgba(60,100,60,0.14) 100%), radial-gradient(circle at 85% 18%, rgba(255,230,150,0.5) 0%, rgba(255,230,150,0) 38%), linear-gradient(to bottom, #cdeaf6 0%, #def1c2 62%, #b7dc9a 100%)",
    "radial-gradient(130% 100% at 50% 40%, rgba(0,0,0,0) 58%, rgba(30,90,50,0.16) 100%), radial-gradient(circle at 84% 16%, rgba(255,240,165,0.5) 0%, rgba(255,240,165,0.16) 20%, rgba(255,240,165,0) 46%), linear-gradient(to bottom, #9edcf5 0%, #abdf8c 60%, #6db85c 100%)",
    "radial-gradient(130% 100% at 50% 40%, rgba(0,0,0,0) 58%, rgba(12,70,40,0.2) 100%), radial-gradient(circle at 82% 15%, rgba(255,235,160,0.55) 0%, rgba(255,235,160,0.18) 20%, rgba(255,235,160,0) 48%), linear-gradient(to bottom, #8fd9ae 0%, #37995f 60%, #1a6b3c 100%)",
    "linear-gradient(to bottom, #0e2b38 0%, #14532d 60%, #052e16 100%)",
    "linear-gradient(to bottom, #1a0f3d 0%, #0f4f3a 55%, #020d08 100%)",
  ],
  [
    "radial-gradient(130% 100% at 50% 40%, rgba(0,0,0,0) 55%, rgba(60,90,110,0.16) 100%), radial-gradient(circle at 82% 18%, rgba(255,238,190,0.5) 0%, rgba(255,238,190,0) 40%), linear-gradient(to bottom, #d9eef7 0%, #e9ecd8 48%, #ecd9ae 100%)",
    "radial-gradient(130% 100% at 50% 40%, rgba(0,0,0,0) 58%, rgba(25,80,110,0.14) 100%), radial-gradient(circle at 85% 18%, rgba(255,240,190,0.5) 0%, rgba(255,240,190,0) 38%), linear-gradient(to bottom, #d8edf4 0%, #b6dcec 55%, #8fc6da 100%)",
    "radial-gradient(130% 100% at 50% 40%, rgba(0,0,0,0) 58%, rgba(18,70,105,0.18) 100%), radial-gradient(circle at 84% 15%, rgba(255,240,185,0.5) 0%, rgba(255,240,185,0.16) 20%, rgba(255,240,185,0) 46%), linear-gradient(to bottom, #a6dcf2 0%, #58aadc 55%, #2b6fa3 100%)",
    "radial-gradient(130% 100% at 50% 40%, rgba(0,0,0,0) 58%, rgba(10,55,90,0.22) 100%), radial-gradient(circle at 82% 16%, rgba(255,235,175,0.5) 0%, rgba(255,235,175,0.16) 20%, rgba(255,235,175,0) 48%), linear-gradient(to bottom, #5cb2d6 0%, #2570a0 60%, #144265 100%)",
    "linear-gradient(to bottom, #0b2c4a 0%, #0e4a6e 60%, #04121f 100%)",
    "linear-gradient(to bottom, #150a3d 0%, #0e4a6e 55%, #02060f 100%)",
  ],
  [
    "radial-gradient(130% 100% at 50% 40%, rgba(0,0,0,0) 55%, rgba(60,70,100,0.17) 100%), radial-gradient(circle at 80% 16%, rgba(255,248,225,0.55) 0%, rgba(255,248,225,0) 40%), linear-gradient(to bottom, #ecebf7 0%, #e3e8f2 55%, #d9dfe8 100%)",
    "radial-gradient(130% 100% at 50% 40%, rgba(0,0,0,0) 58%, rgba(50,70,110,0.15) 100%), radial-gradient(circle at 83% 15%, rgba(255,248,224,0.5) 0%, rgba(255,248,224,0) 38%), linear-gradient(to bottom, #e1e9f6 0%, #c8d5e9 60%, #a9bcd7 100%)",
    "radial-gradient(130% 100% at 50% 40%, rgba(0,0,0,0) 58%, rgba(45,60,100,0.18) 100%), radial-gradient(circle at 82% 14%, rgba(255,248,220,0.55) 0%, rgba(255,248,220,0.18) 20%, rgba(255,248,220,0) 46%), linear-gradient(to bottom, #d3ddf0 0%, #94a9cc 60%, #5b7099 100%)",
    "radial-gradient(130% 100% at 50% 40%, rgba(0,0,0,0) 58%, rgba(35,50,95,0.2) 100%), radial-gradient(circle at 81% 14%, rgba(255,246,210,0.55) 0%, rgba(255,246,210,0.18) 20%, rgba(255,246,210,0) 48%), linear-gradient(to bottom, #bccbee 0%, #7288bd 60%, #3d5185 100%)",
    "linear-gradient(to bottom, #0a1a33 0%, #16305e 60%, #050d1f 100%)",
    "linear-gradient(to bottom, #1b0a3d 0%, #1c3a72 55%, #03040c 100%)",
  ],
  [
    "radial-gradient(130% 100% at 50% 40%, rgba(0,0,0,0) 55%, rgba(120,60,30,0.18) 100%), radial-gradient(circle at 82% 18%, rgba(255,180,110,0.55) 0%, rgba(255,180,110,0) 40%), linear-gradient(to bottom, #fce3c0 0%, #f8d5a5 55%, #efc691 100%)",
    "radial-gradient(130% 100% at 50% 40%, rgba(0,0,0,0) 58%, rgba(140,80,30,0.16) 100%), radial-gradient(circle at 82% 17%, rgba(255,200,120,0.55) 0%, rgba(255,200,120,0) 38%), linear-gradient(to bottom, #ffe7ba 0%, #f9cf8b 60%, #e9b269 100%)",
    "radial-gradient(130% 100% at 50% 40%, rgba(0,0,0,0) 58%, rgba(110,45,20,0.2) 100%), radial-gradient(circle at 83% 15%, rgba(255,205,130,0.55) 0%, rgba(255,205,130,0.18) 20%, rgba(255,205,130,0) 46%), linear-gradient(to bottom, #f4bc7c 0%, #cf7c4a 60%, #8f4c2c 100%)",
    "radial-gradient(130% 100% at 50% 40%, rgba(0,0,0,0) 55%, rgba(50,12,8,0.3) 100%), radial-gradient(circle at 80% 18%, rgba(255,170,90,0.6) 0%, rgba(255,160,85,0.2) 22%, rgba(255,150,80,0) 52%), linear-gradient(to bottom, #f09c52 0%, #b0492a 58%, #571c14 100%)",
    "linear-gradient(to bottom, #1c0f2e 0%, #4a1c3f 60%, #12060f 100%)",
    "linear-gradient(to bottom, #0f0a3d 0%, #571f4a 55%, #070310 100%)",
  ],
];

export function biomeProps(biome, phase, rand, level, dayPhase) {
  var density = Math.min(level, 40);
  switch (biome) {
    case 1: // aquatic: dawn shore -> pond -> lake -> coral -> bioluminescent
      if (phase === 0)
        return earlyGround(rand, "#e6d3a4", "#d9c28e", "#fdf3d8").concat(
          sunDisc(dayPhase, 196, 24, 8.5, "#fff1c4", "#ffe8ae"),
          sandRipples(rand, "#c4ad7c"),
          dawnPuddle("pud", 152, 110),
          tinyShell("shl", 52 + rand(-10, 10), 112),
        );
      if (phase === 1)
        return waves(rand, 2).concat(
          sunDisc(dayPhase, 205, 22, 11, "#fff1b8", "#ffe9c9"),
          pondReeds(rand, "reed", 26 + rand(0, 8)),
          lilypad("lp", 188 + rand(-8, 8), 108),
        );
      if (phase === 2)
        return sunDisc(dayPhase, 205, 22, 12, "#fff1b8", "#ffe9c9").concat(
          waves(rand, 4 + Math.floor(density / 10)),
          waterGlints(rand, 5 + Math.floor(density / 8)),
          pondReeds(rand, "reedA", 22 + rand(0, 8)),
          pondReeds(rand, "reedB", 216 + rand(-6, 4)),
          lilypad("lp0", 178 + rand(-8, 8), 108),
          lilypad("lp1", 62 + rand(-8, 8), 114),
          fishHop("fish0", 118 + rand(-18, 18), 90),
        );
      if (phase === 3)
        return sunDisc(dayPhase, 204, 21, 13, "#fff1b8", "#ffe9c9").concat(
          waves(rand, 4),
          waterGlints(rand, 8),
          coral(rand, 5 + Math.floor(density / 8)),
          bubbles(rand, 7),
          pondReeds(rand, "reedA", 20 + rand(0, 8)),
          lilypad("lp0", 190 + rand(-8, 8), 106),
          lilypad("lp1", 44 + rand(-8, 8), 112),
          fishHop("fish0", 100 + rand(-16, 16), 86),
          fishHop("fish1", 168 + rand(-12, 12), 96),
        );
      return bubbles(rand, 8 + Math.floor(density / 4)).concat(coral(rand, 5), stars(rand, Math.min(6 + Math.max(level - 40, 0), 40), "#9be7ff"));
    case 2: // alpine: dawn tundra -> foothills -> peaks -> crystal -> celestial
      if (phase === 0)
        return distantPeaks(rand, "#c3cddf", "#f2f6fc").concat(
          earlyGround(rand, "#d3dae5", "#c5cedb", "#f6f8fc"),
          sunDisc(dayPhase, 194, 22, 8, "#fff7e0", "#ffffff"),
          softStone("st0", 172 + rand(-8, 8), 110, 1.7, "#a9b4c6", "#d6dde9"),
          snowTuft("snw", 48 + rand(-10, 10), 112),
        );
      if (phase === 1)
        return distantPeaks(rand, "#b0bdd6", "#f2f6fc").concat(
          hills(rand, 3, "#93a8c9"),
          sunDisc(dayPhase, 200, 20, 9, "#fff4d6", "#fffdf4"),
          snowTuft("snw", 56 + rand(-12, 12), 112),
        );
      if (phase === 2)
        return distantPeaks(rand, "#9fafcf", "#eef3fc").concat(
          sunDisc(dayPhase, 200, 19, 10, "#fff4d6", "#fffdf4"),
          craggyPeaks(rand, 4, "#41527a", "#93a5cc"),
          snowSparkles(rand, 5 + Math.floor(density / 10)),
          snowTuft("snwA", 52 + rand(-12, 12), 113),
          snowTuft("snwB", 186 + rand(-10, 10), 115),
        );
      if (phase === 3)
        return distantPeaks(rand, "#93a5cc", "#eef3fc").concat(
          sunDisc(dayPhase, 199, 18, 11, "#fff4d6", "#fffdf4"),
          craggyPeaks(rand, 4, "#37497c", "#8fa3d1"),
          snowSparkles(rand, 9),
          flowerDots(rand, 6),
          iceCrystal("iceA", 54 + rand(-12, 12), 116, 3),
          iceCrystal("iceB", 190 + rand(-10, 10), 118, 2.4),
          snowTuft("snwA", 118 + rand(-14, 14), 114),
          softStone("st3", 158 + rand(-10, 10), 112, 1.6, "#8fa0ba", "#c6d2e6"),
        );
      return mountains(rand, 3, "#101d3d", true).concat(auroraRibbons(rand, 3), stars(rand, Math.min(14 + Math.max(level - 40, 0), 50)));
    case 3: // ember: warm dawn dunes -> dunes -> canyon -> volcano -> starfire
      if (phase === 0)
        return earlyGround(rand, "#e3bc83", "#d5aa6e", "#ffe9c2").concat(
          sunDisc(dayPhase, 196, 24, 10, "#ffcf8e", "#ffb96e"),
          softStone("st0", 66 + rand(-16, 8), 111, 1.5, "#c69a66", "#e8c795"),
          cactusPebble("cac", 176 + rand(-10, 10), 108),
          emberSpark("emb", 44 + rand(-10, 10), 102),
        );
      if (phase === 1)
        return dunes(rand).concat(
          sunDisc(dayPhase, 200, 22, 12, "#fff1b8", "#ffd98e"),
          cactusPebble("cac", 40 + rand(-10, 10), 106),
          emberSpark("emb", 188 + rand(-8, 8), 96),
        );
      if (phase === 2)
        return sunDisc(dayPhase, 205, 20, 12, "#ffddaa", "#ffcb84").concat(
          richMesas(rand, 4),
          dunes(rand),
          sandRipples(rand, "#b0793e"),
          cactusPebble("cacA", 40 + rand(-10, 10), 106),
          cactusPebble("cacB", 200 + rand(-10, 10), 110),
          emberSpark("embA", 148 + rand(-10, 10), 98),
          emberSpark("embB", 84 + rand(-8, 8), 92),
        );
      if (phase === 3)
        return sunDisc(dayPhase, 202, 24, 13, "#ffd98e", "#ff9a4d").concat(
          volcanoProps(rand, 5 + Math.floor(density / 10)),
          lavaStrata(rand),
          emberSpark("embA", 186 + rand(-10, 10), 92),
          emberSpark("embB", 30 + rand(-8, 8), 86),
          cactusPebble("cacA", 208 + rand(-8, 6), 112),
        );
      return volcanoProps(rand, 6).concat(stars(rand, Math.min(12 + Math.max(level - 40, 0), 50)));
    default: // 0 verdant: dawn field -> meadow -> woods -> lush -> enchanted
      if (phase === 0)
        return earlyGround(rand, "#d5d19c", "#c5c283", "#f7f2cd").concat(
          sunDisc(dayPhase, 196, 22, 9, "#ffe9b8", "#ffdf9e"),
          softStone("st0", 52 + rand(-10, 8), 109, 1.6, "#bfae82", "#e0d4aa"),
          sprout(rand, "sp0", 178 + rand(-8, 8), 112, "#7fae62", "#a9c98a", "#6f9e55"),
          sprout(rand, "sp1", 30 + rand(-6, 6), 116, "#8ab26b", "#b0cc90", "#6f9e55"),
        );
      if (phase === 1)
        return hills(rand, 2, "#a3cf88").concat(
          sunDisc(dayPhase, 205, 22, 12, "#ffdf6b", "#ffe9a3"),
          grassBlades(rand, 8 + Math.floor(density / 2), "#4c8a3f"),
          flowerDots(rand, 2),
          softStone("st0", 38 + rand(-8, 8), 112, 1.4, "#a8bd8a", "#ccdcb0"),
        );
      if (phase === 2)
        return hills(rand, 2, "#8fc477").concat(
          sunDisc(dayPhase, 204, 21, 12, "#ffdf6b", "#ffe9a3"),
          grassBlades(rand, 10 + Math.floor(density / 3), "#4c8a3f"),
          treesRich(rand, 3 + Math.floor(density / 8), "#2c6e46", "#5ea878"),
          bushProp("bshA", 176 + rand(-10, 10), 112, "#4f9457", "#7cb884"),
          flowerDots(rand, 5),
          butterfly("bfA", 62 + rand(-14, 14), 78 + rand(-8, 8), "#ffb3c6"),
        );
      if (phase === 3)
        return hills(rand, 2, "#6cae5c").concat(
          sunDisc(dayPhase, 203, 20, 13, "#ffdf6b", "#ffe9a3"),
          treesRich(rand, 6 + Math.floor(density / 6), "#1d4d31", "#4c8a5f"),
          grassBlades(rand, 10, "#2f6e3f"),
          bushProp("bshA", 34 + rand(-8, 8), 113, "#3f8449", "#6cab74"),
          bushProp("bshB", 196 + rand(-8, 8), 115, "#478c50", "#74b17c"),
          flowerDots(rand, 8),
          butterfly("bfA", 96 + rand(-16, 16), 72 + rand(-8, 8), "#ffd166"),
          butterfly("bfB", 152 + rand(-12, 12), 84 + rand(-6, 6), "#c792ea"),
        );
      return treeProps(rand, 6, "#0c3a24").concat(fireflies(rand, 8 + Math.floor(density / 5)), stars(rand, Math.min(8 + Math.max(level - 40, 0), 40)));
  }
}
