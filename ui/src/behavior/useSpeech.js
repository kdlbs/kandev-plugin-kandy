import { TIME_TICK_MS, currentSeason, isAsleep, localHour } from "./clock.js";
import {
  BUBBLE_TOTAL_MS, arrivalDue, bubbleCooldownReady, openGreetingAllowed, pickSpeech, readLastBubble,
  readLastSeen, speechGate, writeLastBubble, writeLastSeen,
} from "./speech.js";
import { EGG_PLACEHOLDER } from "../creature/egg.js";

export function useSpeech(React, mountedRef, liveRef, data, freezeMotionForInteraction) {
  // timeOfDay: local-clock hour float driving the day/night scene and
  // the seeded sleep schedule; re-read every TIME_TICK_MS.
  const [timeOfDay, setTimeOfDay] = React.useState(localHour());
  // speech: null | {id, text, seq} — the current bubble (dialog-open
  // greeting, arrival greeting, or a gated tick line).
  const [speech, setSpeech] = React.useState(null);
  // greetFx: 0 while idle, else a nonce keying the arrival hop + arcs.
  const [greetFx, setGreetFx] = React.useState(0);
  // Speech bookkeeping: the bubble-clear timer, the last-3 line ids
  // (no-immediate-repeat guard), the pending arrival greeting, and the
  // arrival hop timer.
  var speechTimerRef = React.useRef(null);
  var recentSpeechRef = React.useRef([]);
  var arrivalPendingRef = React.useRef(false);
  var greetTimerRef = React.useRef(null);
  // showSpeech — put a line on screen for BUBBLE_TOTAL_MS, stamp the
  // shared 30-minute cooldown (EVERY shown bubble stamps it, arrival
  // greetings included), and remember the line in the last-3 window
  // (only the degraded no-storage pick path still reads it).
  function showSpeech(line) {
    if (!line) return;
    writeLastBubble(Date.now());
    var rec = recentSpeechRef.current;
    rec.push(line.id);
    if (rec.length > 3) rec.shift();
    setSpeech({ id: line.id, text: line.text, seq: Date.now() });
    if (speechTimerRef.current) clearTimeout(speechTimerRef.current);
    speechTimerRef.current = setTimeout(function () {
      if (mountedRef.current) setSpeech(null);
    }, BUBBLE_TOTAL_MS + 100);
  }

  // maybeTickSpeech — the per-minute bubble opportunity: skipped while a
  // celebration or any care reaction is mid-play (they'd collide
  // visually), blocked until the shared 30-minute cooldown has elapsed
  // (sleep-talk included), gated by the seeded hash, then a shuffle-bag
  // pick.
  function maybeTickSpeech() {
    var live = liveRef.current;
    if (
      live.working ||
      live.celebration ||
      live.petFx ||
      live.bonkFx ||
      live.distrustFx ||
      live.sleepyFx ||
      live.holdFx
    ) {
      return;
    }
    if (!bubbleCooldownReady(readLastBubble(), Date.now())) return;
    var d = live.data || EGG_PLACEHOLDER;
    var seed = (d.lineage_seed || 1) >>> 0;
    var t = localHour();
    var asleep = d.level > 1 && isAsleep(seed, t);
    var tick = Math.floor(Date.now() / TIME_TICK_MS);
    if (!speechGate(seed, tick, asleep)) return;
    showSpeech(
      pickSpeech(d, {
        timeOfDay: t,
        season: currentSeason(),
        tick: tick,
        trigger: "tick",
        asleep: asleep,
        recentIds: recentSpeechRef.current,
      }),
    );
  }

  // greetOnOpen — a greeting bubble on dialog open (unless it's asleep —
  // no waking it just to say hi). A pending arrival (6h+ away) plays the
  // wave-ish hop + arcs and ALWAYS speaks; a plain open only speaks once
  // the shared 30-minute cooldown has elapsed — the kandy notices you,
  // it just doesn't repeat itself every time the card opens.
  function greetOnOpen() {
    if (liveRef.current.working) return;
    var d = data || EGG_PLACEHOLDER;
    var seed = (d.lineage_seed || 1) >>> 0;
    var now = Date.now();
    var t = localHour();
    if (d.level > 1 && isAsleep(seed, t)) return;
    var arriving = arrivalPendingRef.current;
    if (arriving) {
      arrivalPendingRef.current = false;
      // The arrival hop is an fx like any other: walking/crying yield.
      freezeMotionForInteraction();
      setGreetFx(now);
      if (greetTimerRef.current) clearTimeout(greetTimerRef.current);
      greetTimerRef.current = setTimeout(function () {
        if (mountedRef.current) setGreetFx(0);
      }, 1400);
    }
    if (!openGreetingAllowed(arriving, readLastBubble(), now)) return;
    showSpeech(
      pickSpeech(d, {
        timeOfDay: t,
        season: currentSeason(),
        tick: Math.floor(now / TIME_TICK_MS),
        trigger: "greeting",
        asleep: false,
        recentIds: recentSpeechRef.current,
      }),
    );
  }

  React.useEffect(() => {
    // Arrival greeting: check the presence gap BEFORE stamping, then
    // keep the last-seen stamp fresh (~1min) while mounted.
    arrivalPendingRef.current = arrivalDue(readLastSeen(), Date.now());
    writeLastSeen(Date.now());
    // Clock tick: dusk (and bedtime) arrive without a refetch; the same
    // tick stamps presence and evaluates the speech-bubble opportunity.
    var timeTick = setInterval(function () {
      setTimeOfDay(localHour());
      writeLastSeen(Date.now());
      maybeTickSpeech();
    }, TIME_TICK_MS);
    return () => {
      clearInterval(timeTick);
      if (speechTimerRef.current) clearTimeout(speechTimerRef.current);
      if (greetTimerRef.current) clearTimeout(greetTimerRef.current);
    };
  }, []);

  return { timeOfDay, speech, greetFx, greetOnOpen };
}
