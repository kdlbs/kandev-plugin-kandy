"use strict";

const assert = require("node:assert/strict");
const test = require("node:test");
const { loadBundle, sampleKandy, jsx, textContent, findNode } = require("./harness.js");

test("speech pool is ~250 disciplined lines across bands and contexts", () => {
  const render = loadBundle().plugin.__render;
  const lines = render.speechLines;
  assert.ok(lines.length >= 240 && lines.length <= 320, `pool size ${lines.length}`);

  const bands = ["beloved", "content", "neutral", "wary", "fearful", "any"];
  const ctxs = [
    "generic", "greeting", "morning", "latenight", "dusk", "bored", "gloomy",
    "refusing", "winter", "spring", "summer", "autumn", "scarred", "counterfeit", "sleep",
  ];
  const ids = new Set();
  for (const line of lines) {
    assert.ok(!ids.has(line.id), `duplicate id ${line.id}`);
    ids.add(line.id);
    assert.ok(bands.includes(line.band), `${line.id}: band ${line.band}`);
    assert.ok(ctxs.includes(line.ctx), `${line.id}: ctx ${line.ctx}`);
    assert.ok(line.text.length > 0 && line.text.length <= 48, `${line.id}: ${line.text.length} chars`);
    assert.doesNotMatch(line.text, /[\u{1F000}-\u{1FAFF}\u{2600}-\u{27BF}]/u, `${line.id}: no emoji`);
  }
  // Every band has a DEEP generic voice (the old 6-per-band pools made a
  // fearful kandy cycle the same four sentences) and its own greetings.
  for (const band of ["beloved", "content", "neutral", "wary", "fearful"]) {
    const generics = lines.filter((l) => l.band === band && l.ctx === "generic").length;
    assert.ok(generics >= 18 && generics <= 24, `${band} generics: ${generics}`);
    assert.ok(lines.filter((l) => l.band === band && l.ctx === "greeting").length >= 3, `${band} greeting`);
  }
  // Context sub-pools are deep enough that the 30min cadence never loops
  // visibly: seasons 8+, time-of-day 10+/6+, moods 8+, refusal 8+,
  // scarred 12+, sleep-talk 8+.
  for (const ctx of ["winter", "spring", "summer", "autumn"]) {
    assert.ok(lines.filter((l) => l.ctx === ctx).length >= 8, `${ctx} pool`);
  }
  assert.ok(lines.filter((l) => l.ctx === "morning").length >= 10);
  assert.ok(lines.filter((l) => l.ctx === "latenight").length >= 10);
  assert.ok(lines.filter((l) => l.ctx === "dusk").length >= 6);
  assert.ok(lines.filter((l) => l.ctx === "bored").length >= 8);
  assert.ok(lines.filter((l) => l.ctx === "gloomy").length >= 8);
  assert.ok(lines.filter((l) => l.ctx === "refusing").length >= 8);
  assert.ok(lines.filter((l) => l.ctx === "scarred").length >= 12);
  assert.ok(lines.filter((l) => l.ctx === "counterfeit").length >= 8);
  const sleep = lines.filter((l) => l.ctx === "sleep");
  assert.ok(sleep.length >= 8);
  sleep.forEach((l) => assert.match(l.text, /zzz/));
});

test("speech gate is deterministic and fires at the designed cadence", () => {
  const render = loadBundle().plugin.__render;
  let awake = 0;
  let asleep = 0;
  for (let tick = 0; tick < 3000; tick++) {
    if (render.speechGate(5150, tick, false)) awake++;
    if (render.speechGate(5150, tick, true)) asleep++;
    assert.equal(render.speechGate(5150, tick, false), render.speechGate(5150, tick, false));
  }
  // Awake ~25% of minute ticks (a bubble every ~4 min); sleep-talk ~10%.
  assert.ok(awake / 3000 > 0.2 && awake / 3000 < 0.3, `awake rate ${awake / 3000}`);
  assert.ok(asleep / 3000 > 0.06 && asleep / 3000 < 0.15, `sleep rate ${asleep / 3000}`);
});

test("speech picker is deterministic and filters band + context first", () => {
  const render = loadBundle().plugin.__render;
  const at = (data, ctx) => render.pickSpeech(data, ctx);

  // Deterministic: identical inputs, identical line.
  const d1 = { temperament_band: "neutral", mood: "content", lineage_seed: 42, level: 12 };
  const ctx1 = { timeOfDay: 2, tick: 5, trigger: "tick", recentIds: [] };
  assert.deepEqual(at(d1, ctx1), at(d1, ctx1));

  // 2am: the late-night pool wins.
  assert.equal(at(d1, ctx1).ctx, "latenight");

  // Refusal midday: the distrust lines speak.
  const refusing = { temperament_band: "wary", mood: "content", refusing_pets: true, lineage_seed: 7 };
  for (let t = 0; t < 30; t++) {
    assert.equal(at(refusing, { timeOfDay: 13, tick: t }).ctx, "refusing");
  }

  // Nothing contextual midday: the band's generic pool is the fallback.
  const fearful = { temperament_band: "fearful", mood: "content", lineage_seed: 9 };
  for (let t = 0; t < 30; t++) {
    const line = at(fearful, { timeOfDay: 13, tick: t });
    assert.equal(line.ctx, "generic");
    assert.equal(line.band, "fearful");
  }

  // On the degraded (no-storage) path a beloved kandy never borrows
  // another band's voice — borrowing is a bag feature.
  const beloved = { temperament_band: "beloved", mood: "content", lineage_seed: 5150 };
  for (let t = 0; t < 200; t++) {
    const line = at(beloved, { timeOfDay: 2, tick: t });
    assert.ok(line.band === "beloved" || line.band === "any", `${line.id} at tick ${t}`);
  }

  // The scar no longer monopolizes the pool: a scarred kandy speaks its
  // band's lines with scarred dark humor mixed in as ~15% bag spice.
  const scarred = { temperament_band: "content", mood: "content", scarred: true, lineage_seed: 3 };
  {
    const resolved = render.speechPoolFor(scarred, { timeOfDay: 13 });
    const size = resolved.pool.length + render.speechBagExtras(scarred, resolved, render.speechSliceSeed(3, resolved.slice), 0).length;
    let scarCount = 0;
    for (let p = 0; p < size; p++) {
      if (at(scarred, { timeOfDay: 13, bagPos: p }).ctx === "scarred") scarCount++;
    }
    const frac = scarCount / size;
    assert.ok(frac > 0.1 && frac < 0.2, `scarred spice ${frac}`);
  }

  // Seasons contribute a pool when passed explicitly.
  const seasonal = at(d1, { timeOfDay: 13, tick: 2, season: "winter" });
  assert.equal(seasonal.ctx, "winter");

  // Greetings are time-appropriate ("morning!" family in the morning).
  for (let t = 0; t < 40; t++) {
    const hello = at(d1, { timeOfDay: 9, tick: t, trigger: "greeting" });
    assert.ok(hello.ctx === "greeting" || hello.ctx === "morning", `${hello.id}`);
  }

  // Asleep: sleep-talk only.
  const murmur = at(d1, { timeOfDay: 23.9, tick: 3, asleep: true });
  assert.equal(murmur.ctx, "sleep");
  assert.match(murmur.text, /zzz/);

  // The no-immediate-repeat guard skips just-said lines.
  const first = at(d1, { timeOfDay: 2, tick: 8 });
  const second = at(d1, { timeOfDay: 2, tick: 8, recentIds: [first.id] });
  assert.notEqual(second.id, first.id);
});

test("speech shuffle bag covers every line before any repeat, then reshuffles", () => {
  const render = loadBundle().plugin.__render;
  const fearful = { temperament_band: "fearful", mood: "content", scarred: true, lineage_seed: 5150 };
  const ctx = (p) => ({ timeOfDay: 13, bagPos: p });
  const resolved = render.speechPoolFor(fearful, { timeOfDay: 13 });
  assert.equal(resolved.slice, "generic:fearful");
  const size =
    resolved.pool.length +
    render.speechBagExtras(fearful, resolved, render.speechSliceSeed(5150, resolved.slice), 0).length;
  // One full pass: every position yields a distinct line, and every base
  // generic plays before anything repeats.
  const firstPass = [];
  for (let p = 0; p < size; p++) firstPass.push(render.pickSpeech(fearful, ctx(p)));
  assert.equal(new Set(firstPass.map((l) => l.id)).size, size);
  for (const l of resolved.pool) assert.ok(firstPass.some((x) => x.id === l.id), `${l.id} missed`);
  // Deterministic: the same positions replay the same walk.
  for (let p = 0; p < size; p++) assert.equal(render.pickSpeech(fearful, ctx(p)).id, firstPass[p].id);
  // Reshuffle on exhaustion: pass 2 is a full distinct pass in a new
  // order and never opens on pass 1's closing line.
  const secondPass = [];
  for (let p = size; p < 2 * size; p++) secondPass.push(render.pickSpeech(fearful, ctx(p)));
  assert.equal(new Set(secondPass.map((l) => l.id)).size, size);
  assert.notEqual(secondPass[0].id, firstPass[size - 1].id);
  assert.notDeepEqual(secondPass.map((l) => l.id), firstPass.map((l) => l.id));
  for (const l of resolved.pool) assert.ok(secondPass.some((x) => x.id === l.id), `${l.id} missed in pass 2`);
});

test("generic bags borrow ~25% from adjacent bands, deterministically", () => {
  const render = loadBundle().plugin.__render;
  const fearful = { temperament_band: "fearful", mood: "content", lineage_seed: 777 };
  const resolved = render.speechPoolFor(fearful, { timeOfDay: 13 });
  const size =
    resolved.pool.length +
    render.speechBagExtras(fearful, resolved, render.speechSliceSeed(777, resolved.slice), 0).length;
  const walk = [];
  for (let p = 0; p < size; p++) walk.push(render.pickSpeech(fearful, { timeOfDay: 13, bagPos: p }));
  const frac = walk.filter((l) => l.band === "wary").length / size;
  assert.ok(frac > 0.18 && frac < 0.3, `borrow fraction ${frac}`);
  // Only the ladder-adjacent band is borrowed from, never a farther one.
  for (const l of walk) assert.ok(["fearful", "wary"].includes(l.band), l.id);
  // Deterministic from the counter: same positions, same lines.
  for (let p = 0; p < size; p++) {
    assert.equal(render.pickSpeech(fearful, { timeOfDay: 13, bagPos: p }).id, walk[p].id);
  }
  // A middle band borrows from both sides — and only from its sides.
  const neutral = { temperament_band: "neutral", mood: "content", lineage_seed: 42 };
  const nRes = render.speechPoolFor(neutral, { timeOfDay: 13 });
  const nSize =
    nRes.pool.length +
    render.speechBagExtras(neutral, nRes, render.speechSliceSeed(42, nRes.slice), 0).length;
  const nBands = new Set();
  for (let p = 0; p < nSize; p++) {
    const line = render.pickSpeech(neutral, { timeOfDay: 13, bagPos: p });
    assert.ok(["neutral", "content", "wary"].includes(line.band), line.id);
    nBands.add(line.band);
  }
  assert.ok(nBands.has("content") && nBands.has("wary"), "both neighbors show up");
});

test("speech bag walks a persistent per-slice localStorage counter", () => {
  const render = loadBundle().plugin.__render;
  const store = new Map();
  const storage = {
    getItem: (k) => (store.has(k) ? store.get(k) : null),
    setItem: (k, v) => store.set(k, v),
  };
  const fearful = { temperament_band: "fearful", mood: "content", scarred: true, lineage_seed: 5150 };
  const seen = [];
  for (let i = 0; i < 12; i++) seen.push(render.pickSpeech(fearful, { timeOfDay: 13, storage }));
  assert.equal(store.get("kandev-kandy-speech-bag:generic:fearful"), "12");
  assert.equal(new Set(seen.map((l) => l.id)).size, 12, "no repeats inside the first pass");
  // The storage walk IS the explicit-position walk.
  for (let i = 0; i < 12; i++) {
    assert.equal(seen[i].id, render.pickSpeech(fearful, { timeOfDay: 13, bagPos: i }).id);
  }
  // Sleep-talk has its own slice and counter.
  const murmur = render.pickSpeech(fearful, { asleep: true, storage });
  assert.match(murmur.text, /zzz/);
  assert.equal(store.get("kandev-kandy-speech-bag:sleep"), "1");
  // Broken storage degrades to the deterministic hash pick, not a crash.
  const broken = {
    getItem() {
      throw new Error("nope");
    },
    setItem() {
      throw new Error("nope");
    },
  };
  const a = render.pickSpeech(fearful, { timeOfDay: 13, tick: 9, storage: broken });
  assert.deepEqual(a, render.pickSpeech(fearful, { timeOfDay: 13, tick: 9, storage: broken }));
});

test("bubbles obey a shared 30min cooldown; arrival greetings bypass it", () => {
  const render = loadBundle().plugin.__render;
  const MIN = 60 * 1000;
  const now = 1_700_000_000_000;
  // Fresh install (no stamp): ready. Within 30min: blocked. At 30min: ready.
  assert.equal(render.bubbleCooldownReady(0, now), true);
  assert.equal(render.bubbleCooldownReady(now - 29 * MIN, now), false);
  assert.equal(render.bubbleCooldownReady(now - 30 * MIN, now), true);
  // Dialog open: a plain open respects the cooldown; an arrival always
  // speaks (it just re-stamps via showSpeech like every other bubble).
  assert.equal(render.openGreetingAllowed(false, now - 5 * MIN, now), false);
  assert.equal(render.openGreetingAllowed(false, now - 31 * MIN, now), true);
  assert.equal(render.openGreetingAllowed(true, now - 5 * MIN, now), true);
  // The stamp round-trips through storage and moves on every write.
  const store = new Map();
  const storage = {
    getItem: (k) => (store.has(k) ? store.get(k) : null),
    setItem: (k, v) => store.set(k, v),
  };
  assert.equal(render.readLastBubble(storage), 0);
  render.writeLastBubble(now, storage);
  assert.equal(store.get("kandev-kandy-last-bubble"), String(now));
  assert.equal(render.readLastBubble(storage), now);
  render.writeLastBubble(now + MIN, storage);
  assert.equal(render.readLastBubble(storage), now + MIN);
  assert.equal(render.bubbleCooldownReady(render.readLastBubble(storage), now + 10 * MIN), false);
  assert.equal(render.bubbleCooldownReady(render.readLastBubble(storage), now + 32 * MIN), true);
  // Broken storage: the cooldown never blocks and never crashes.
  assert.equal(
    render.readLastBubble({
      getItem() {
        throw new Error("nope");
      },
    }),
    0,
  );
  render.writeLastBubble(now, {
    setItem() {
      throw new Error("nope");
    },
  });
});

test("arrival gap logic and last-seen storage round-trip", () => {
  const render = loadBundle().plugin.__render;
  const H = 60 * 60 * 1000;
  const now = 1_700_000_000_000;
  // A fresh install (no stamp) never greets; 6h is the threshold.
  assert.equal(render.arrivalDue(0, now), false);
  assert.equal(render.arrivalDue(now - 6 * H + 1, now), false);
  assert.equal(render.arrivalDue(now - 6 * H, now), true);
  assert.equal(render.arrivalDue(now - 48 * H, now), true);

  const store = new Map();
  const storage = {
    getItem: (key) => (store.has(key) ? store.get(key) : null),
    setItem: (key, value) => store.set(key, value),
  };
  assert.equal(render.readLastSeen(storage), 0);
  storage.setItem("kandev-kandy-last-seen", "garbage");
  assert.equal(render.readLastSeen(storage), 0);
  render.writeLastSeen(now, storage);
  assert.equal(store.get("kandev-kandy-last-seen"), String(now));
  assert.equal(render.readLastSeen(storage), now);
  // Broken storage degrades to "never greet", not a crash.
  assert.equal(render.readLastSeen({ getItem() { throw new Error("nope"); } }), 0);
  render.writeLastSeen(now, { setItem() { throw new Error("nope"); } });
});

test("speech bubble is an app-styled comic bubble anchored to the head", () => {
  const render = loadBundle().plugin.__render;
  const blob = sampleKandy({ archetype: 0, mood: "content", scarred: false });
  const serpent = sampleKandy({ archetype: 3, mood: "content", scarred: false });
  const line = { id: "neu-g5", text: "don't mind me. I'm ambience.", seq: 4 };

  const bubble = render.speechBubble(jsx, line, blob);
  assert.equal(bubble.props.className, "kandev-kandy-bubble");
  assert.equal(bubble.props["aria-hidden"], "true");
  assert.match(textContent(bubble), /ambience/);
  assert.equal(bubble.props.style.animationDuration, "7200ms");
  const tail = findNode(bubble, (n) => n.props && n.props.className === "kandev-kandy-bubbletail");
  assert.ok(tail, "bubble has a tail toward the creature");

  // A centered blob grows the bubble rightward; a serpent's raised head
  // (right of center) grows it leftward so the text stays on the card.
  assert.ok(bubble.props.style.left, "blob bubble anchors from the left");
  const serpentBubble = render.speechBubble(jsx, line, serpent);
  assert.ok(serpentBubble.props.style.right, "serpent bubble anchors from the right");
  assert.equal(serpentBubble.props.style.left, undefined);

  // Two-axis clamping (scene is 248x124): the bottom offset caps at
  // h-46 so even a two-line bubble stays inside the top edge on tall
  // creatures, and each side's maxWidth caps to the room it has left.
  for (const data of [blob, serpent, sampleKandy({ archetype: 3, level: 60, mood: "content" })]) {
    const b = render.speechBubble(jsx, line, data);
    assert.ok(parseFloat(b.props.style.bottom) <= 124 - 46, `bottom ${b.props.style.bottom}`);
    const width = parseFloat(b.props.style.maxWidth);
    assert.ok(width <= 158, `maxWidth ${b.props.style.maxWidth}`);
    const inset = parseFloat(b.props.style.right || b.props.style.left);
    assert.ok(inset + width <= 248 - 8, `bubble fits: inset ${inset} + width ${width}`);
  }
});

test("kandyCard renders the bubble as content but never over reactions", () => {
  const render = loadBundle().plugin.__render;
  render.setJsx(jsx);
  const data = sampleKandy({ mood: "content", scarred: false });
  const line = { id: "neu-g1", text: "so we just level forever? cool. cool cool.", seq: 1 };
  const hasBubble = (card) =>
    !!findNode(card, (n) => n.props && n.props.className === "kandev-kandy-bubble");

  assert.equal(hasBubble(render.kandyCard(jsx, data, null, null, 13, undefined, line)), true);
  assert.equal(hasBubble(render.kandyCard(jsx, data, null, null, 13)), false);
  // Celebrations and care reactions own the pixels while they play.
  assert.equal(hasBubble(render.kandyCard(jsx, data, { kind: "gain" }, null, 13, undefined, line)), false);
  assert.equal(
    hasBubble(render.kandyCard(jsx, data, null, { onPet() {}, fx: 1 }, 13, undefined, line)),
    false,
  );
  assert.equal(
    hasBubble(render.kandyCard(jsx, data, null, { onPet() {}, bonkFx: 1 }, 13, undefined, line)),
    false,
  );
  // Sleep-talk murmurs still render while asleep (selection guards the
  // pool; 23.8 is past every seeded bedtime).
  assert.equal(
    hasBubble(render.kandyCard(jsx, data, null, null, 23.8, undefined, { id: "slp-a1", text: "…zzz… merge conflict…", seq: 2 })),
    true,
  );
});

test("legacy kandyCard and creature calls stay byte-identical without new params", () => {
  const render = loadBundle().plugin.__render;
  render.setJsx(jsx);
  for (const data of [
    sampleKandy(),
    sampleKandy({ level: 1, archetype: 0, stage_name: "Egg" }),
    sampleKandy({ level: 60, archetype: 8, biome: 1, mood: "elated", temperament_band: "beloved" }),
  ]) {
    assert.equal(
      JSON.stringify(render.kandyCard(jsx, data, null, null, 13)),
      JSON.stringify(render.kandyCard(jsx, data, null, null, 13, undefined, null)),
    );
    assert.equal(
      JSON.stringify(render.kandyCard(jsx, data, null, { onPet() {}, fx: 1, hint: true }, 13)),
      JSON.stringify(render.kandyCard(jsx, data, null, { onPet() {}, fx: 1, hint: true }, 13, undefined, null)),
    );
  }
});

test("arrival greeting hops on the safe wrapper with motion arcs beside it", () => {
  const render = loadBundle().plugin.__render;
  render.setJsx(jsx);
  const data = sampleKandy({ mood: "content", scarred: false });

  const card = render.kandyCard(jsx, data, null, { onPet() {}, greetFx: 7 }, 13);
  const zone = findNode(card, (n) => n.type === "button" && n.props.id === "kandev-kandy-pet-zone");
  assert.match(zone.props.className, /kandev-kandy-cardhop/);
  assert.match(zone.props.className, /kandev-kandy-wiggle/);
  const arcs = findNode(card, (n) => n.props && n.props.className === "kandev-kandy-greetarc");
  assert.ok(arcs, "motion arcs render beside the creature");

  // Never while asleep: no hop, no arcs (23.8 is past every bedtime).
  const asleepCard = render.kandyCard(jsx, data, null, { onPet() {}, greetFx: 7 }, 23.8);
  const asleepZone = findNode(
    asleepCard,
    (n) => n.type === "button" && n.props.id === "kandev-kandy-pet-zone",
  );
  assert.doesNotMatch(asleepZone.props.className || "", /cardhop/);
  assert.equal(
    findNode(asleepCard, (n) => n.props && n.props.className === "kandev-kandy-greetarc"),
    null,
  );

  // greetArcsOverlay itself hugs the contact point.
  const overlay = render.greetArcsOverlay(jsx, 7, data);
  const c = render.bonkContactFor(data);
  assert.equal(overlay.props.style.left, c.x - 40 + "px");
});

test("v0.7.0 visuals respect reduced motion (bubble stays, frills freeze)", () => {
  const runtime = loadBundle();
  runtime.plugin.initialize(
    { registerComponent() {}, registerWsHandler() {} },
    { React: {}, jsx, ui: {} },
  );
  const css = runtime.document.head.children[0].textContent;
  // Season particles drift via transform-only loops; the bubble's life is
  // opacity with base 1 (content shows statically when animations are off).
  assert.match(css, /@keyframes kandev-kandy-snowdrift/);
  assert.match(css, /@keyframes kandev-kandy-bubblelife/);
  // The bubble is always white with dark text — it lives inside the
  // illustrated scene, not the theme-colored UI chrome.
  assert.match(css, /kandev-kandy-bubble\{position:absolute[^}]*background:#ffffff[^}]*color:#414b5c[^}]*font-style:italic/);
  assert.match(css, /kandev-kandy-bubbletail\{[^}]*background:#ffffff[^}]*transform:rotate\(45deg\)/);
  const reduced = css.slice(css.indexOf("(prefers-reduced-motion: reduce)"));
  for (const cls of ["snow", "petal", "leaf", "firefly", "bubble", "greetarc"]) {
    assert.ok(reduced.includes(`.kandev-kandy-${cls}`), `${cls} silenced under reduced motion`);
  }
  runtime.plugin.destroy();
});
