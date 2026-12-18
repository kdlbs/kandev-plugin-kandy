import { gaitFor } from "../behavior/motion.js";
import { creatureSvg } from "../creature/render.js";
import { hubDoorFocusKey } from "./hub.js";
import { tokenGrottoModelFor, tokenGrottoResolvedView } from "./model.js";
import { focusGrottoDoor, grottoTransitClass } from "./navigation.js";
import { prefersReducedMotion } from "../utils/media.js";

// The two halves of the grotto walk, each matching its CSS animation with a
// frame to spare: Kandy leaves frame, the panel swaps while it is off screen,
// then it walks back in on the other side.
var GROTTO_WALK_OUT_MS = 640;
var GROTTO_WALK_IN_MS = 940;

export function useGrotto(host, mountedRef, shown, kandyStationary, setDialogOpen, showKandyCard) {
  const { React, jsx: h } = host;
  const [grottoView, setGrottoView] = React.useState(null);
  const [grottoRevealKey, setGrottoRevealKey] = React.useState(null);
  // Which leg of the grotto walk is running: "depart-surface" and
  // "depart-grotto" walk Kandy out of frame, "arrive-grotto" and
  // "arrive-surface" walk it back in. null while it just stands there.
  const [grottoTransit, setGrottoTransit] = React.useState(null);
  // The wall the chosen passage sits on. Kandy leaves the hub that way and
  // walks into the chamber from the same side, then stands there.
  const [grottoSide, setGrottoSide] = React.useState(null);
  var grottoPanelRef = React.useRef(null);
  var grottoEntryRef = React.useRef(null);
  var returnToGrottoEntryRef = React.useRef(false);
  var returnToGrottoDoorRef = React.useRef(null);
  var grottoWalkTimerRef = React.useRef(null);
  var tokenGrottoModel = tokenGrottoModelFor(shown);
  var resolvedGrottoView = tokenGrottoResolvedView(tokenGrottoModel, grottoView);
  // The dialog card walks; the hover card never does.
  var cardWalk = grottoTransitClass(grottoTransit, "card");
  // The walk owns the dialog for about a second; anything that changes the
  // surface underneath cancels it so no stale walk class lands on the next
  // panel and no queued swap fires late.
  function clearGrottoWalk() {
    if (grottoWalkTimerRef.current) clearTimeout(grottoWalkTimerRef.current);
    grottoWalkTimerRef.current = null;
    setGrottoTransit(null);
  }

  // Walk Kandy off the current scene, swap the panel while it is gone, then
  // walk it back in on the other side. Asleep or still an egg, Kandy stays
  // stationary — the panel just swaps, same as reduced motion.
  function walkBetweenScenes(departPhase, arrivePhase, swap) {
    clearGrottoWalk();
    if (prefersReducedMotion() || kandyStationary) {
      swap();
      return;
    }
    setGrottoTransit(departPhase);
    grottoWalkTimerRef.current = setTimeout(function () {
      grottoWalkTimerRef.current = null;
      if (!mountedRef.current) return;
      swap();
      setGrottoTransit(arrivePhase);
      grottoWalkTimerRef.current = setTimeout(function () {
        grottoWalkTimerRef.current = null;
        if (mountedRef.current) setGrottoTransit(null);
      }, GROTTO_WALK_IN_MS);
    }, GROTTO_WALK_OUT_MS);
  }

  function openTokenGrotto() {
    showKandyCard();
    returnToGrottoEntryRef.current = true;
    setGrottoRevealKey(null);
    // The dialog opens first so Kandy has a surface to walk off of. There is
    // no passage involved on the way down, so no side is remembered.
    setDialogOpen(true);
    setGrottoSide(null);
    walkBetweenScenes("depart-surface", "arrive-hub", function () {
      setGrottoView("hub");
    });
  }

  function openTokenRoom(agentType, side) {
    setGrottoRevealKey(null);
    // The room may move between the visible and overflow placements while
    // it is open; keep its identity and resolve the actual focus target when
    // the hub is rendered again.
    returnToGrottoDoorRef.current = agentType;
    setGrottoSide(side || "right");
    walkBetweenScenes("depart-hub", "arrive-room", function () {
      setGrottoView(agentType);
    });
  }

  function backToTokenHub() {
    setGrottoRevealKey(null);
    walkBetweenScenes("depart-room", "arrive-hub", function () {
      setGrottoView("hub");
    });
  }

  function backFromTokenGrotto() {
    setGrottoRevealKey(null);
    returnToGrottoDoorRef.current = null;
    if (resolvedGrottoView === "hub") {
      // Leaving from the hub means leaving by the entrance, so drop the
      // remembered passage first and let Kandy climb out the way it came in.
      setGrottoSide(null);
      walkBetweenScenes("depart-hub", "arrive-surface", function () {
        setGrottoView(null);
        setGrottoSide(null);
      });
      return;
    }
    // Leaving from a chamber routes back through the hub's cave mouth
    // rather than side-walking straight to the surface: Kandy walks out
    // the chamber door, the hub flashes past with Kandy already climbing
    // out the mouth it came in by, and it surfaces beside the cave opening.
    // This is its own three-step walk (not walkBetweenScenes) because the
    // hub is only a transit scene here — Kandy walks straight out of it
    // without an arrive-hub settle that would leave it standing down on
    // the shore and force a teleport back up to the cave mouth to depart.
    clearGrottoWalk();
    if (prefersReducedMotion() || kandyStationary) {
      setGrottoView(null);
      setGrottoSide(null);
      return;
    }
    setGrottoTransit("depart-room");
    grottoWalkTimerRef.current = setTimeout(function () {
      if (!mountedRef.current) {
        grottoWalkTimerRef.current = null;
        return;
      }
      setGrottoView("hub");
      setGrottoSide(null);
      setGrottoTransit("depart-hub");
      grottoWalkTimerRef.current = setTimeout(function () {
        if (!mountedRef.current) {
          grottoWalkTimerRef.current = null;
          return;
        }
        setGrottoView(null);
        setGrottoSide(null);
        setGrottoTransit("arrive-surface");
        grottoWalkTimerRef.current = setTimeout(function () {
          grottoWalkTimerRef.current = null;
          if (mountedRef.current) setGrottoTransit(null);
        }, GROTTO_WALK_IN_MS);
      }, GROTTO_WALK_OUT_MS);
    }, GROTTO_WALK_OUT_MS);
  }

  function toggleGrottoCount(key) {
    setGrottoRevealKey(grottoRevealKey === key ? null : key);
  }

  // The underground Kandy travels wearing its own gait. Which scene it is
  // standing in decides which leg of the trip applies to it. Asleep or still
  // an egg, it stays outside — the grotto is still open to visit, just
  // without Kandy there to greet them.
  function grottoCreature(surface) {
    if (kandyStationary) return null;
    var creature = creatureSvg(h, shown, 64);
    var walk = grottoTransitClass(grottoTransit, surface, grottoSide);
    if (!walk) return creature;
    return h("div", { className: walk }, h("div", { className: gaitFor(shown.archetype || 0).cls }, creature));
  }

  React.useEffect(
    function () {
      if (resolvedGrottoView === "hub" && returnToGrottoDoorRef.current) {
        var focusKey = hubDoorFocusKey(tokenGrottoModel.rooms, returnToGrottoDoorRef.current);
        returnToGrottoDoorRef.current = null;
        var restoredDoor = focusKey ? focusGrottoDoor(grottoPanelRef.current, focusKey) : false;
        if (restoredDoor) {
          return;
        }
      }
      if (grottoView && grottoPanelRef.current && grottoPanelRef.current.focus) {
        grottoPanelRef.current.focus();
        return;
      }
      if (!grottoView && returnToGrottoEntryRef.current) {
        returnToGrottoEntryRef.current = false;
        if (grottoEntryRef.current && grottoEntryRef.current.focus) grottoEntryRef.current.focus();
      }
    },
    [resolvedGrottoView],
  );

  function resetGrotto() {
    clearGrottoWalk();
    returnToGrottoEntryRef.current = false;
    returnToGrottoDoorRef.current = null;
    setGrottoRevealKey(null);
    setGrottoView(null);
  }

  React.useEffect(() => {
    return () => {
      if (grottoWalkTimerRef.current) clearTimeout(grottoWalkTimerRef.current);
    };
  }, []);

  return {
    tokenGrottoModel, resolvedGrottoView, grottoCreature, grottoPanelRef, grottoEntryRef,
    openTokenRoom, backFromTokenGrotto, grottoRevealKey, toggleGrottoCount, backToTokenHub,
    grottoSide, openTokenGrotto, resetGrotto, cardWalk,
  };
}
