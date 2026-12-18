import { BONK_HOLD_MS, HOLD_CANCEL_MS, HOLD_POUR_DEG, HOLD_TAP_MAX_MS } from "./care.js";
import { isAsleep } from "../behavior/clock.js";
import { EGG_PLACEHOLDER } from "../creature/egg.js";
import { prefersReducedMotion } from "../utils/media.js";

export function useCare(host, mountedRef, data, applyProgress, timeOfDay, freezeMotionForInteraction) {
  const { React } = host;
  // petFx: 0 while idle, else a nonce (re-set on every click) that keys
  // the floating-hearts overlay so repeat clicks replay the animation.
  const [petFx, setPetFx] = React.useState(0);
  // bonkFx / distrustFx: same nonce pattern for the cold-water soaking
  // and the refused-pet turn-away reactions.
  const [bonkFx, setBonkFx] = React.useState(0);
  const [distrustFx, setDistrustFx] = React.useState(0);
  // sleepyFx: nonce for the half-woken grumpy reaction to petting a
  // sleeping kandy.
  const [sleepyFx, setSleepyFx] = React.useState(0);
  // holdFx: null while idle, else {seq, mode: "tilt"|"static"|"cancel",
  // rot} — the hold-to-bonk progress bucket (see holdTipOverlay).
  const [holdFx, setHoldFx] = React.useState(null);
  var petTimerRef = React.useRef(null);
  var bonkTimerRef = React.useRef(null);
  var distrustTimerRef = React.useRef(null);
  var sleepyTimerRef = React.useRef(null);
  // lastPetPostRef/lastBonkPostRef rate-limit the POSTs to ~1 per 3s;
  // in-window clicks still get the local reaction.
  var lastPetPostRef = React.useRef(0);
  var lastBonkPostRef = React.useRef(0);
  // distrustUntilRef mirrors the server's 60s distrust window locally so
  // a post-bonk pet click gets the turn-away without even POSTing.
  var distrustUntilRef = React.useRef(0);
  // A legacy server only reports the first minute of refusal. Remember a
  // confirmed splash in this tab so the longer pause remains understandable.
  const waterUntil = React.useRef(0);
  // pointerTypeRef remembers the last pointer type: touch long-presses
  // fire contextmenu on some mobile browsers and must NOT bonk.
  var pointerTypeRef = React.useRef("mouse");
  // holdRef tracks the in-flight coarse-pointer hold (null when idle):
  // {pointerId, startedAt, commitTimer, staticTimer}. suppressClickRef
  // is a deadline: pointer-ups that must NOT pet (a completed hold-bonk,
  // a 250-700ms hesitation) set it so the synthetic click that follows
  // touchend is swallowed; the deadline (not a flag) means a click that
  // never arrives can't eat a later, legitimate tap.
  var holdRef = React.useRef(null);
  var suppressClickRef = React.useRef(0);
  var holdClearTimerRef = React.useRef(null);
  // showDistrust plays the turn-away/"..." reaction: no hearts, no pet
  // POST, and the card says "It doesn't trust you right now."
  function showDistrust() {
    freezeMotionForInteraction();
    setPetFx(0);
    setBonkFx(0);
    setSleepyFx(0);
    setDistrustFx(Date.now());
    if (distrustTimerRef.current) clearTimeout(distrustTimerRef.current);
    // 1900ms: the ignored treat finishes bouncing at ~1300ms and the
    // "..." fades out at ~1750ms.
    distrustTimerRef.current = setTimeout(function () {
      if (mountedRef.current) setDistrustFx(0);
    }, 1900);
  }

  // triggerPet (click/tap or Enter/Space on the pet button): local
  // reaction immediately, POST the pet stamp (which lifts the displayed
  // mood a tier, never XP) at most once per 3s. Extra clicks inside the
  // window replay the treat/munch locally without hitting the backend.
  // Inside the post-bonk distrust window the kandy refuses: turn-away
  // reaction, no POST, no effect.
  function triggerPet() {
    var nowMs = Date.now();
    if (nowMs < distrustUntilRef.current) {
      showDistrust();
      return;
    }
    // Walking yields to the treat: freeze the stroll where it stands so
    // the crumbs fall at the wandered position (see the semantics note
    // on freezeMotionForInteraction).
    freezeMotionForInteraction();
    setBonkFx(0);
    setDistrustFx(0);
    var shownNow = data || EGG_PLACEHOLDER;
    if (shownNow.level > 1 && isAsleep((shownNow.lineage_seed || 1) >>> 0, timeOfDay)) {
      // Asleep: the POST below is untouched (mechanics behave exactly as
      // awake) — only the reaction differs: a half-woken grumpy squint
      // and a sleepy nibble, then back to sleep.
      setPetFx(0);
      setSleepyFx(nowMs);
      if (sleepyTimerRef.current) clearTimeout(sleepyTimerRef.current);
      // Drift back to sleep as the lone heart fades.
      sleepyTimerRef.current = setTimeout(function () {
        if (mountedRef.current) setSleepyFx(0);
      }, 2600);
    } else {
      setSleepyFx(0);
      setPetFx(nowMs);
      if (petTimerRef.current) clearTimeout(petTimerRef.current);
      // Leave time for the second bite and trailing hearts.
      petTimerRef.current = setTimeout(function () {
        if (mountedRef.current) setPetFx(0);
      }, 3000);
    }
    if (nowMs - lastPetPostRef.current < 3000) return;
    lastPetPostRef.current = nowMs;
    host.api
      .fetch("webhooks/pet", { method: "POST" })
      .then(function (r) {
        return r.json();
      })
      .then(function (body) {
        if (mountedRef.current && body && typeof body.level === "number") {
          applyProgress(body);
          if (body.refusing_pets) {
            // Bonked from elsewhere (another tab/client): mirror the
            // refusal locally and switch the reaction to the turn-away.
            distrustUntilRef.current = Date.now() + 60000;
            showDistrust();
          }
        }
      })
      .catch(function () {
        /* the local purr already played */
      });
  }

  // triggerBonk (desktop right-click, or a completed coarse-pointer
  // hold): the bucket of cold water — local pour/splash/soak
  // immediately, POST the bonk at most once per 3s, and open the local
  // distrust window. contextmenu only bonks for a mouse: touch/pen
  // long-press contextmenu is ignored (those pointers bonk deliberately
  // via hold-to-tip, and an accidental long-press must not traumatize
  // mobile kandys). Bonking never drains XP: it darkens the persistent
  // temperament, which only conditions how the creature is drawn.
  function triggerBonk(fromHold) {
    if (!fromHold && pointerTypeRef.current !== "mouse") return;
    var nowMs = Date.now();
    // Same yield rule as the pet: the bucket pours where it stands.
    freezeMotionForInteraction();
    setPetFx(0);
    setDistrustFx(0);
    setSleepyFx(0);
    setBonkFx(nowMs);
    if (bonkTimerRef.current) clearTimeout(bonkTimerRef.current);
    // The final bead and waterline dry off at 2900ms.
    bonkTimerRef.current = setTimeout(function () {
      if (mountedRef.current) setBonkFx(0);
    }, 3000);
    distrustUntilRef.current = nowMs + 60000;
    if (nowMs - lastBonkPostRef.current < 3000) return;
    lastBonkPostRef.current = nowMs;
    host.api
      .fetch("webhooks/bonk", { method: "POST" })
      .then(function (r) {
        return r.json();
      })
      .then(function (body) {
        if (mountedRef.current && body && typeof body.level === "number") {
          if (!body.bond && body.refusing_pets) waterUntil.current = nowMs + 3 * 60 * 60 * 1000;
          applyProgress(body);
        }
      })
      .catch(function () {
        /* the local soaking already played */
      });
  }

  // --- Hold-to-bonk (v0.6.5, coarse pointers) -----------------------
  // Touch and pen bonk deliberately: press and HOLD the creature. The
  // release disambiguates by duration:
  //   < HOLD_TAP_MAX_MS (250ms)        -> plain tap: the click pets;
  //   250ms..BONK_HOLD_MS (hesitation) -> NOTHING (no pet, no bonk) —
  //                                       the bucket rights and fades;
  //   >= BONK_HOLD_MS (700ms)          -> commit: the exact bonk flow,
  //                                       and the touchend's synthetic
  //                                       click is suppressed.
  // Mouse pointers never enter this path (desktop is unchanged).

  function clearHoldTimers(hold) {
    if (!hold) return;
    if (hold.commitTimer) clearTimeout(hold.commitTimer);
    if (hold.staticTimer) clearTimeout(hold.staticTimer);
  }

  function startHold(e) {
    var hold = { pointerId: e && e.pointerId, startedAt: Date.now() };
    clearHoldTimers(holdRef.current);
    holdRef.current = hold;
    if (holdClearTimerRef.current) clearTimeout(holdClearTimerRef.current);
    // Capture the pointer so the up lands on the pet zone even if the
    // finger drifts off it mid-hold (touch-action:none already keeps
    // the browser from stealing the gesture for a scroll).
    if (e && e.currentTarget && e.currentTarget.setPointerCapture && e.pointerId !== undefined) {
      try {
        e.currentTarget.setPointerCapture(e.pointerId);
      } catch (err) {
        /* capture is an enhancement — the hold still works in place */
      }
    }
    if (prefersReducedMotion()) {
      // Reduced motion: no progressive tilt. A static tilted bucket
      // appears at half-hold as the "about to commit" signal.
      hold.staticTimer = setTimeout(function () {
        if (mountedRef.current && holdRef.current === hold) {
          setHoldFx({ seq: hold.startedAt, mode: "static" });
        }
      }, BONK_HOLD_MS / 2);
    } else {
      setHoldFx({ seq: hold.startedAt, mode: "tilt" });
    }
    hold.commitTimer = setTimeout(function () {
      if (holdRef.current !== hold) return;
      holdRef.current = null;
      // Swallow the synthetic click that follows touchend so a
      // completed hold-bonk can't ALSO pet.
      suppressClickRef.current = Date.now() + 800;
      if (mountedRef.current) {
        setHoldFx(null);
        triggerBonk(true);
      }
    }, BONK_HOLD_MS);
  }

  function endHold(e, canceled) {
    var hold = holdRef.current;
    if (!hold) return;
    if (e && e.pointerId !== undefined && hold.pointerId !== undefined && e.pointerId !== hold.pointerId) {
      return;
    }
    holdRef.current = null;
    clearHoldTimers(hold);
    var elapsed = Date.now() - hold.startedAt;
    if (!canceled && elapsed < HOLD_TAP_MAX_MS) {
      // Quick tap: drop the (barely started) bucket and let the click
      // that follows fire the pet.
      setHoldFx(null);
      return;
    }
    // Hesitation (or the browser canceled the pointer): neither pet nor
    // bonk. The bucket rights itself and fades from its current angle.
    suppressClickRef.current = Date.now() + 800;
    if (prefersReducedMotion()) {
      setHoldFx(null);
      return;
    }
    var rot = HOLD_POUR_DEG * Math.min(elapsed / BONK_HOLD_MS, 1);
    setHoldFx({ seq: Date.now(), mode: "cancel", rot: rot });
    if (holdClearTimerRef.current) clearTimeout(holdClearTimerRef.current);
    holdClearTimerRef.current = setTimeout(function () {
      if (mountedRef.current) setHoldFx(null);
    }, HOLD_CANCEL_MS + 80);
  }

  React.useEffect(() => {
    return () => {
      if (petTimerRef.current) clearTimeout(petTimerRef.current);
      if (bonkTimerRef.current) clearTimeout(bonkTimerRef.current);
      if (distrustTimerRef.current) clearTimeout(distrustTimerRef.current);
      if (sleepyTimerRef.current) clearTimeout(sleepyTimerRef.current);
      clearHoldTimers(holdRef.current);
      holdRef.current = null;
      if (holdClearTimerRef.current) clearTimeout(holdClearTimerRef.current);
    };
  }, []);

  return {
    fx: petFx,
    recoveringFromWater: !data?.bond && Date.now() < waterUntil.current,
    onPet: function () {
      // A completed hold-bonk (or a hesitation release) already claimed
      // this gesture — swallow the synthetic click so it can't pet.
      if (Date.now() < suppressClickRef.current) {
        suppressClickRef.current = 0;
        return;
      }
      triggerPet();
    },
    bonkFx: bonkFx,
    distrustFx: distrustFx,
    sleepyFx: sleepyFx,
    holdFx: holdFx,
    onBonk: triggerBonk,
    onPointerDown: function (e) {
      pointerTypeRef.current = (e && e.pointerType) || "mouse";
      // Coarse pointers start the hold-to-bonk; mouse never does.
      if (pointerTypeRef.current === "touch" || pointerTypeRef.current === "pen") {
        startHold(e);
      }
    },
    onPointerUp: function (e) {
      endHold(e, false);
    },
    onPointerCancel: function (e) {
      endHold(e, true);
    },
  };
}
