import { useCare } from "../activities/useCare.js";
import { useWork } from "../activities/useWork.js";
import { currentSeason, isAsleep, kandyStationaryFor } from "../behavior/clock.js";
import { useMotion } from "../behavior/useMotion.js";
import { useSpeech } from "../behavior/useSpeech.js";
import { kandyCard } from "./card.js";
import { EGG_PLACEHOLDER } from "../creature/egg.js";
import { kandyTopbarAction } from "./topbar.js";
import { useZoom } from "./useZoom.js";
import { useGrotto } from "../grotto/useGrotto.js";
import { usePhotoBooth } from "../photo/usePhotoBooth.js";
import { useProgress } from "../runtime/useProgress.js";
import { kandyDialog } from "./dialog.js";

export function makeKandyWidget(host) {
  const { React, jsx: h, ui } = host;
  const { Tooltip, TooltipTrigger, TooltipContent } = ui;

  return function KandyWidget() {
    var translation =
      host.i18n && typeof host.i18n.useTranslation === "function" ? host.i18n.useTranslation() : null;
    var translate = translation && translation.t;
    const [data, setData] = React.useState(null);
    const [dialogOpen, setDialogOpen] = React.useState(false);
    const mountedRef = React.useRef(true);
    const liveRef = React.useRef({});

    const { motionState, wanderRefCb, freezeMotionForInteraction } = useMotion(React, mountedRef, liveRef);
    const { load, celebration, applyProgress } = useProgress(host, mountedRef, setData, freezeMotionForInteraction);
    const { timeOfDay, speech, greetFx, greetOnOpen } = useSpeech(React, mountedRef, liveRef, data, freezeMotionForInteraction);
    const care = useCare(host, mountedRef, data, applyProgress, timeOfDay, freezeMotionForInteraction);

    var shown = data || EGG_PLACEHOLDER;
    // While celebrating, the FACE is joyful regardless of prior mood — it
    // just got fed. face_mood only: the mood badge keeps showing the
    // server's truth, so the badge text never blinks Elated→Happy on every
    // award (which read as flip-flopping when a bonk mood-dent was active).
    if (celebration) shown = Object.assign({}, shown, { face_mood: "elated" });
    // The chip portrait sleeps too: closed eyes on the static icon while
    // the seeded schedule says it's bedtime (celebrations still play their
    // chip hop over it — no special-casing). The same schedule gates the
    // grotto: Kandy doesn't wake up to walk a visitor down there.
    var kandyAsleep = shown.level > 1 && isAsleep((shown.lineage_seed || 1) >>> 0, timeOfDay);
    var kandyStationary = kandyStationaryFor(kandyAsleep, shown.level);
    const busy = !!(care.fx || care.sleepyFx || care.bonkFx || care.holdFx);
    const activity = useWork(React, shown, kandyAsleep, busy);
    const { chipShown, chipAsleep } = activity;
    const careProps = { ...activity.props, ...care, greetFx };

    // The animation and dialogue clocks read the latest render between ticks.
    liveRef.current = {
      data, celebration, greetFx, working: !!activity.activeWork,
      petFx: care.fx, bonkFx: care.bonkFx, distrustFx: care.distrustFx,
      sleepyFx: care.sleepyFx, holdFx: care.holdFx,
    };

    const zoom = useZoom(React);
    const photo = usePhotoBooth(React, mountedRef, data, timeOfDay);
    const grotto = useGrotto(host, mountedRef, shown, kandyStationary, setDialogOpen, photo.showKandyCard);
    const { cardWalk, resetGrotto } = grotto;

    function openPhotoBooth() {
      resetGrotto();
      photo.openPhotoBooth();
      setDialogOpen(true);
    }

    function changeDialogOpen(nextOpen) {
      if (!nextOpen) {
        photo.resetPhoto();
        resetGrotto();
      }
      setDialogOpen(nextOpen);
    }

    // Both cards carry the stable wander ref so the leg timer can move them
    // imperatively; the dialog card additionally faces right and wears its
    // grotto transit gait while walking between scenes.
    var chipMotion = Object.assign({}, motionState, { wanderRef: wanderRefCb });
    var dialogMotion = cardWalk
      ? Object.assign({}, motionState, { facing: 1, transit: cardWalk, wanderRef: wanderRefCb })
      : Object.assign({}, motionState, { wanderRef: wanderRefCb });

    function renderCard(motion) {
      return kandyCard(h, shown, celebration, careProps, timeOfDay, currentSeason(), speech, motion);
    }

    // Hover/focus keeps the desktop quick peek warm; clicking, tapping, or
    // using the keyboard opens the same card as a dialog on every surface.
    var trigger = kandyTopbarAction(h, ui, {
      shown: shown,
      chipShown: chipShown,
      chipAsleep: chipAsleep,
      translate: translate,
      celebration: celebration,
      greetFx: greetFx,
      onLoad: load,
      onOpen: function () {
        load();
        photo.resetPhoto();
        setDialogOpen(true);
        // The dialog always greets on open (arrival gets the hop too).
        greetOnOpen();
      },
    });

    return h(
      React.Fragment,
      null,
      h(
        Tooltip,
        // The app's TooltipProvider disables hoverable content globally
        // (tooltips are one-liners there). Our preview is a real card —
        // override per-root so moving the pointer from the chip INTO the
        // card keeps it open, and re-enable pointer events on the content
        // (the shared TooltipContent sets pointer-events-none).
        { disableHoverableContent: false },
        h(TooltipTrigger, { asChild: true }, trigger),
        h(
          TooltipContent,
          {
            side: "bottom",
            align: "end",
            // The shared TooltipContent defaults sideOffset to 0 and lets its
            // arrow visually bridge trigger and content; we hide the arrow
            // (stray square on a full-bleed card), so provide the breathing
            // room explicitly. Radix's safe polygon covers the gap, so
            // hovering from chip into card still works.
            sideOffset: 8,
            className: "p-0 overflow-hidden pointer-events-auto kandev-kandy-tooltip",
          },
          // Same care wiring as the dialog: the hover card is a first-class
          // surface — treat and bucket work here too. (Both cards are never
          // mounted at once: the dialog's overlay blocks chip hover.)
          renderCard(chipMotion),
        ),
      ),
      kandyDialog(host, {
        dialogOpen, changeDialogOpen, shown, timeOfDay, zoom, photo, grotto, openPhotoBooth,
        renderCard: () => renderCard(dialogMotion),
      }),
    );
  };
}
