import { BONK_SCENE, bonkContactFor } from "../activities/care.js";
import { SEASONS, TIME_OF_DAY_DEFAULT } from "./clock.js";
import { SPEECH } from "./lines.js";
import { mulberry32 } from "../utils/random.js";

// Bubble lifetime: fade in, hold ~6.5s, fade out (the CSS keyframes put
// the visible window between 6% and 90% of this duration). The widget
// clears the state just after the animation lands on opacity 0.
export const BUBBLE_TOTAL_MS = 7200;

// Bubble cadence: the opportunity is evaluated once per clock tick
// (TIME_TICK_MS = 1min). Awake, the seeded gate passes ~25% of ticks — a
// bubble roughly every 4 eligible minutes; asleep, sleep-talk murmurs on
// ~10%. Since v0.7.1 the gate only gets a vote once the shared 30-minute
// bubble cooldown has elapsed, so the effective cadence is one bubble
// every ~30-34 minutes of card-open time (the gate just jitters WHICH
// minute after the half hour speaks).
var SPEECH_GATE_P = 0.25;
var SPEECH_SLEEP_GATE_P = 0.1;

// speechHash01 — one deterministic uniform draw from (lineage, tick, salt).
// The same mulberry32 core as every other seeded pick; salt separates the
// gate draw from the line draw.
export function speechHash01(seed, n, salt) {
  var mixed = ((seed >>> 0) ^ Math.imul((n | 0) + 1, 0x9e3779b9) ^ Math.imul(salt | 0, 0x85ebca6b)) >>> 0;
  return mulberry32(mixed)();
}

export function speechGate(seed, tick, asleep) {
  return speechHash01(seed, tick, 1) < (asleep ? SPEECH_SLEEP_GATE_P : SPEECH_GATE_P);
}

// speechContextsFor — the context tags that apply right now. Time bands are
// deliberately looser than dayPhaseFor (2am deploys run 22:00-06:00); mood,
// refusal, and season each contribute their own pools. The scar is NOT a
// tag anymore: scarred lines mix into every awake bag as ~15% spice
// instead of monopolizing the pool (see speechBagExtras).
export function speechContextsFor(data, ctx) {
  var tags = [];
  if (ctx && ctx.trigger === "greeting") tags.push("greeting");
  var t = typeof (ctx && ctx.timeOfDay) === "number" && isFinite(ctx.timeOfDay)
    ? ((ctx.timeOfDay % 24) + 24) % 24
    : TIME_OF_DAY_DEFAULT;
  if (t >= 22 || t < 6) tags.push("latenight");
  else if (t < 11) tags.push("morning");
  else if (t >= 18 && t < 20.5) tags.push("dusk");
  var mood = data && data.mood;
  if (mood === "bored") tags.push("bored");
  if (mood === "sad" || mood === "gloomy") tags.push("gloomy");
  if (data && data.refusing_pets) tags.push("refusing");
  if (ctx && SEASONS[ctx.season]) tags.push(ctx.season);
  return tags;
}

// speechPoolFor — resolve the pool AND its slice name. The slice is the
// bag identity ("generic:fearful", "latenight:wary", "sleep", …): every
// distinct pool gets its own shuffle bag and its own persistent counter.
export function speechPoolFor(data, ctx) {
  var band = (data && data.temperament_band) || "neutral";
  if (ctx.asleep) {
    return {
      pool: SPEECH.filter(function (l) {
        return l.ctx === "sleep";
      }),
      slice: "sleep",
      band: band,
    };
  }
  var tags = speechContextsFor(data || {}, ctx);
  var pool = SPEECH.filter(function (l) {
    return tags.indexOf(l.ctx) >= 0 && (l.band === "any" || l.band === band);
  });
  if (pool.length) return { pool: pool, slice: tags.join("+") + ":" + band, band: band };
  pool = SPEECH.filter(function (l) {
    return l.ctx === "generic" && l.band === band;
  });
  if (pool.length) return { pool: pool, slice: "generic:" + band, band: band };
  return {
    pool: SPEECH.filter(function (l) {
      return l.ctx === "generic" && l.band === "neutral";
    }),
    slice: "generic:neutral",
    band: "neutral",
  };
}

// ---------------------------------------------------------------------------
// Shuffle bags (v0.7.1) — guaranteed variety. Each (lineage, slice) gets a
// deterministic permutation walked by a persistent localStorage counter
// ("kandev-kandy-speech-bag:<slice>"): every line in the bag plays before
// any repeats, and exhaustion reshuffles with a counter-derived seed (the
// pass index). Generic slices are AUGMENTED before shuffling: ~25%
// adjacent-band borrowing (the band ladder beloved-content-neutral-wary-
// fearful; middle bands borrow from both sides) and, for scarred kandys,
// ~15% scarred spice — structural extras, so the mix and every pick stay
// deterministic from the counter alone. Tests inject explicit bag
// positions (ctx.bagPos) or a storage shim; without either, a broken
// localStorage degrades to the old per-tick hash pick.
// ---------------------------------------------------------------------------

var SPEECH_BAG_PREFIX = "kandev-kandy-speech-bag:";
var SPEECH_NEIGHBORS = {
  beloved: ["content"],
  content: ["beloved", "neutral"],
  neutral: ["content", "wary"],
  wary: ["neutral", "fearful"],
  fearful: ["wary"],
};

// takeSpeechBagPos — read-and-advance the slice's persistent counter.
// Returns -1 when storage is unavailable (the caller falls back to the
// legacy hash pick so the kandy never goes mute).
export function takeSpeechBagPos(slice, storage) {
  try {
    var s = storage || window.localStorage;
    var key = SPEECH_BAG_PREFIX + slice;
    var v = parseInt(s.getItem(key), 10);
    var pos = isFinite(v) && v >= 0 ? v : 0;
    s.setItem(key, String(pos + 1));
    return pos;
  } catch (err) {
    return -1;
  }
}

// speechSliceSeed — fold the slice name into the lineage seed (FNV-style)
// so every slice walks its own permutation of its own pool.
export function speechSliceSeed(seed, slice) {
  var h = seed >>> 0;
  for (var i = 0; i < slice.length; i++) {
    h = Math.imul(h ^ slice.charCodeAt(i), 0x01000193) >>> 0;
  }
  return h >>> 0;
}

// speechBagOrder — the pass's Fisher-Yates permutation of [0..n).
export function speechBagOrder(sliceSeed, pass, n) {
  var rnd = mulberry32((sliceSeed ^ Math.imul((pass | 0) + 1, 0x85ebca6b)) >>> 0);
  var order = [];
  for (var i = 0; i < n; i++) order.push(i);
  for (var j = n - 1; j > 0; j--) {
    var k = Math.floor(rnd() * (j + 1));
    var t = order[j];
    order[j] = order[k];
    order[k] = t;
  }
  return order;
}

// speechPickN — deterministically draw n distinct lines from a pool
// (pass-seeded shuffle, take the head). Used for the per-pass extras.
function speechPickN(pool, n, sliceSeed, pass, salt) {
  if (n <= 0 || !pool.length) return [];
  var order = speechBagOrder((sliceSeed ^ Math.imul(salt | 0, 0x9e3779b9)) >>> 0, pass, pool.length);
  var out = [];
  for (var i = 0; i < Math.min(n, pool.length); i++) out.push(pool[order[i]]);
  return out;
}

// speechBagExtras — the pass's structural spice for a slice: neighbor-band
// generics on generic slices (count = len/3, ≈25% of the augmented bag),
// scarred lines for scarred kandys, and counterfeit lines for counterfeit
// kandys (each ≈15% of the final bag). WHICH extra lines join rotates per
// pass; HOW MANY is constant, so the bag size — and therefore the pass
// boundary — never moves.
export function speechBagExtras(data, resolved, sliceSeed, pass) {
  var extras = [];
  var borrowPool = [];
  if (resolved.slice.indexOf("generic:") === 0) {
    var neighbors = SPEECH_NEIGHBORS[resolved.band] || [];
    for (var i = 0; i < neighbors.length; i++) {
      borrowPool = borrowPool.concat(
        SPEECH.filter(function (l) {
          return l.ctx === "generic" && l.band === neighbors[i];
        }),
      );
    }
  }
  var nBorrow = borrowPool.length ? Math.round(resolved.pool.length / 3) : 0;
  extras = extras.concat(speechPickN(borrowPool, nBorrow, sliceSeed, pass, 11));
  if (data && data.scarred && resolved.slice !== "sleep") {
    var scarPool = SPEECH.filter(function (l) {
      return l.ctx === "scarred";
    });
    // S/(L+B+S) ≈ 0.15 → S = 3(L+B)/17.
    var nScar = Math.max(1, Math.round(((resolved.pool.length + nBorrow) * 3) / 17));
    extras = extras.concat(speechPickN(scarPool, nScar, sliceSeed, pass, 12));
  }
  if (data && data.counterfeit && resolved.slice !== "sleep") {
    var cftPool = SPEECH.filter(function (l) {
      return l.ctx === "counterfeit";
    });
    var nCft = Math.max(1, Math.round(((resolved.pool.length + nBorrow) * 3) / 17));
    extras = extras.concat(speechPickN(cftPool, nCft, sliceSeed, pass, 13));
  }
  return extras;
}

// speechBagLineAt — the line at an absolute bag position. pass = pos/size;
// crossing a pass boundary reshuffles, and if the reshuffle would open on
// the previous pass's closing line, positions 0 and 1 swap so the walk
// never says the same thing twice in a row.
export function speechBagLineAt(data, resolved, seed, pos) {
  var sliceSeed = speechSliceSeed(seed, resolved.slice);
  var poolFor = function (p) {
    return resolved.pool.concat(speechBagExtras(data, resolved, sliceSeed, p));
  };
  var size = poolFor(0).length;
  var pass = Math.floor(pos / size);
  var pool = poolFor(pass);
  var order = speechBagOrder(sliceSeed, pass, size);
  if (pass > 0 && size > 1) {
    var prevPool = poolFor(pass - 1);
    var prevOrder = speechBagOrder(sliceSeed, pass - 1, size);
    if (pool[order[0]].id === prevPool[prevOrder[size - 1]].id) {
      var t = order[0];
      order[0] = order[1];
      order[1] = t;
    }
  }
  return pool[order[pos % size]];
}

// pickSpeech(data, ctx) — the deterministic line pick. ctx: { timeOfDay,
// season, tick, trigger: "tick"|"greeting", asleep, bagPos, storage,
// recentIds }. Band + context resolve the pool (band generics as the
// fallback), then the slice's shuffle bag picks the line: ctx.bagPos wins
// (pure/test path), otherwise the persistent counter advances. Without
// working storage the old seeded hash pick (with the last-3 recentIds
// guard) is the degraded path. Asleep, only sleep-talk is eligible.
export function pickSpeech(data, ctx) {
  ctx = ctx || {};
  var resolved = speechPoolFor(data, ctx);
  if (!resolved.pool.length) return null;
  var seed = ((data && data.lineage_seed) || 1) >>> 0;
  var pos = typeof ctx.bagPos === "number" ? ctx.bagPos : takeSpeechBagPos(resolved.slice, ctx.storage);
  if (pos >= 0) return speechBagLineAt(data, resolved, seed, pos);
  var pool = resolved.pool;
  var recent = ctx.recentIds || [];
  var fresh = pool.filter(function (l) {
    return recent.indexOf(l.id) < 0;
  });
  if (fresh.length) pool = fresh;
  var idx = Math.floor(speechHash01(seed, ctx.tick || 0, 2) * pool.length);
  if (idx >= pool.length) idx = pool.length - 1;
  return pool[idx];
}

// speechBubble — a comic bubble near the creature's head. Always WHITE
// with dark text regardless of app theme: it lives inside the illustrated
// scene (like the sun and the creature), not in the UI chrome — a dark
// theme-colored bubble over a sunny scene read as a glitch. Anchored off
// bonkContactFor: heads left of center grow the bubble rightward, heads
// right of center grow it leftward, and BOTH axes are clamped so the
// bubble never pokes past the card edges (tall creatures pushed it over
// the top; long lines pushed it past the side). The fade in/hold/out
// lives on the kandev-kandy-bubble class; under reduced motion it simply
// appears and disappears — bubbles are content.
export function speechBubble(h, speech, data, wanderX, mirrored) {
  var c = bonkContactFor(data, wanderX, mirrored);
  var growLeft = c.x > BONK_SCENE.w / 2;
  // Keep the whole bubble inside the scene: cap bottom so even a
  // two-line bubble (~40px tall) stays below the top edge, and cap the
  // width to whatever room the anchored side actually has.
  var bottom = Math.min(BONK_SCENE.h - c.y + 13, BONK_SCENE.h - 46);
  var style = {
    bottom: bottom + "px",
    animationDuration: BUBBLE_TOTAL_MS + "ms",
  };
  var tailStyle = {};
  if (growLeft) {
    var right = Math.max(BONK_SCENE.w - c.x - 26, 6);
    style.right = right + "px";
    style.maxWidth = Math.min(158, BONK_SCENE.w - right - 8) + "px";
    tailStyle.right = "13px";
  } else {
    var left = Math.max(c.x - 26, 6);
    style.left = left + "px";
    style.maxWidth = Math.min(158, BONK_SCENE.w - left - 8) + "px";
    tailStyle.left = "13px";
  }
  return h(
    "div",
    { key: "speech" + (speech.seq || speech.id), className: "kandev-kandy-bubble", style: style, "aria-hidden": "true" },
    speech.text,
    h("span", { key: "tail", className: "kandev-kandy-bubbletail", style: tailStyle }),
  );
}

// ---------------------------------------------------------------------------
// Arrival greeting (v0.7.0) — "it notices you". A ~1min last-seen stamp in
// localStorage while the widget is mounted; a gap of 6h+ means the next
// dialog open earns a wave-ish hop, a couple of motion arcs, and a
// greeting line. Storage is injectable for tests; a fresh install (no
// stamp) doesn't greet — the dialog-open bubble already covers hello.
// ---------------------------------------------------------------------------

var LAST_SEEN_KEY = "kandev-kandy-last-seen";
var ARRIVAL_GAP_MS = 6 * 60 * 60 * 1000;

export function readLastSeen(storage) {
  try {
    var s = storage || window.localStorage;
    var v = parseInt(s.getItem(LAST_SEEN_KEY), 10);
    return isFinite(v) && v > 0 ? v : 0;
  } catch (err) {
    return 0;
  }
}

export function writeLastSeen(now, storage) {
  try {
    var s = storage || window.localStorage;
    s.setItem(LAST_SEEN_KEY, String(now));
  } catch (err) {
    /* storage unavailable — arrival greetings just never trigger */
  }
}

export function arrivalDue(lastSeen, now) {
  return lastSeen > 0 && now - lastSeen >= ARRIVAL_GAP_MS;
}

// ---------------------------------------------------------------------------
// Bubble cooldown (v0.7.1) — one bubble per ~30 minutes TOTAL, shared by
// ambient ticks, sleep-talk, and dialog-open greetings: a localStorage
// stamp ("kandev-kandy-last-bubble") written whenever ANY bubble shows.
// The single exception is the >= 6h arrival greeting — it always speaks
// (and re-stamps). No stamp (fresh install) or broken storage = ready, so
// the kandy is never accidentally muted forever.
// ---------------------------------------------------------------------------

var LAST_BUBBLE_KEY = "kandev-kandy-last-bubble";
var BUBBLE_COOLDOWN_MS = 30 * 60 * 1000;

export function readLastBubble(storage) {
  try {
    var s = storage || window.localStorage;
    var v = parseInt(s.getItem(LAST_BUBBLE_KEY), 10);
    return isFinite(v) && v > 0 ? v : 0;
  } catch (err) {
    return 0;
  }
}

export function writeLastBubble(now, storage) {
  try {
    var s = storage || window.localStorage;
    s.setItem(LAST_BUBBLE_KEY, String(now));
  } catch (err) {
    /* storage unavailable — the cooldown just never blocks */
  }
}

export function bubbleCooldownReady(lastBubble, now) {
  return !(lastBubble > 0) || now - lastBubble >= BUBBLE_COOLDOWN_MS;
}

// openGreetingAllowed — the dialog-open decision in one pure spot: an
// arrival greeting always speaks; a plain open respects the cooldown.
export function openGreetingAllowed(arriving, lastBubble, now) {
  return !!arriving || bubbleCooldownReady(lastBubble, now);
}

// greetArcsOverlay — two small motion arcs beside the creature's head
// while the arrival hop plays: quick fade in, fade out. Positioned from
// bonkContactFor; base opacity 0, so reduced motion (animation:none)
// simply never shows the frill.
export function greetArcsOverlay(h, seq, data, wanderX, mirrored) {
  var c = bonkContactFor(data, wanderX, mirrored);
  return h(
    "svg",
    {
      key: "greetfx" + seq,
      width: 30,
      height: 34,
      viewBox: "0 0 30 34",
      "aria-hidden": "true",
      style: {
        position: "absolute",
        left: c.x - 40 + "px",
        top: c.y - 20 + "px",
        overflow: "visible",
        pointerEvents: "none",
      },
    },
    h("path", {
      key: "arc1",
      className: "kandev-kandy-greetarc",
      d: "M20 6 Q9 10 8 22",
      stroke: "#ffd166",
      strokeWidth: 2.2,
      strokeLinecap: "round",
      fill: "none",
    }),
    h("path", {
      key: "arc2",
      className: "kandev-kandy-greetarc",
      d: "M24 12 Q16 15 15 24",
      stroke: "#ffd166",
      strokeWidth: 1.7,
      strokeLinecap: "round",
      fill: "none",
      style: { animationDelay: "140ms" },
    }),
  );
}
