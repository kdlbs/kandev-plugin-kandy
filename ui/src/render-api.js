import {
  bonkContactFor, bonkOverlay, careHintText, distrustOverlay, holdTipOverlay, petOverlay,
  sleepyPetOverlay,
} from "./activities/care.js";
import { beddingFor, beddingNight } from "./activities/sleep.js";
import { dayPhaseFor, isAsleep, kandyStationaryFor, seasonForMonth, sleepScheduleFor } from "./behavior/clock.js";
import { SPEECH } from "./behavior/lines.js";
import {
  COG_STEP_PX, CRY_BOUT_MS, CRY_BUCKET_MS, MOTION_TICK_MS, WANDER_BUCKET_MS, WANDER_FRAME_MS,
  WANDER_MAX_PX, WANDER_MIN_DIST_PX, WANDER_SPEED_PX_S, cryGate, gaitFor, motionDecide, wanderGate,
  wanderLegFor, wanderLimitFor, wanderTargetFor, wanderXAt,
} from "./behavior/motion.js";
import {
  arrivalDue, bubbleCooldownReady, greetArcsOverlay, openGreetingAllowed, pickSpeech, readLastBubble,
  readLastSeen, speechBagExtras, speechBagLineAt, speechBagOrder, speechBubble, speechContextsFor,
  speechGate, speechPoolFor, speechSliceSeed, takeSpeechBagPos, writeLastBubble, writeLastSeen,
} from "./behavior/speech.js";
import { cryOverlay, eyeAnchorsFor } from "./behavior/tears.js";
import { kandyCard } from "./components/card.js";
import { photoBoothButton, tokenGrottoButton } from "./components/doorways.js";
import {
  bigCelebration, generationSummary, generationValue, kandyHelp, rememberedProgress, romanNumeral,
} from "./components/status.js";
import { kandyTopbarAction, kandyTopbarLabel } from "./components/topbar.js";
import { clampDialogZoom, dialogZoomFromDrag, persistDialogZoom, storedDialogZoom } from "./components/zoom.js";
import { gazeAmpFor } from "./creature/face.js";
import { growthForLevel } from "./creature/growth.js";
import { creatureParts, creatureSvg } from "./creature/render.js";
import { chamberBackdrop } from "./grotto/chamber.js";
import { grottoBackdrop, grottoOutsideFor } from "./grotto/entrance.js";
import { HOARD_STYLES, HOARD_TIERS, hoardStyleFor, hoardTierFor } from "./grotto/hoards.js";
import { HUB_DOOR_CAP, hubDoorFocusKey, hubDoorPlacement, tokenGrottoHub } from "./grotto/hub.js";
import {
  formatTokenCompact, formatTokenExact, tokenCountBigInt, tokenGrottoModelFor, tokenGrottoResolvedView,
  tokenPileScale,
} from "./grotto/model.js";
import { focusGrottoDoor, grottoRoomSide, grottoTransitClass } from "./grotto/navigation.js";
import {
  CHAMBER_PILE_SPOTS, tokenGrottoPileLabelTransform, tokenGrottoRoom, tokenGrottoVisiblePileName,
  tokenPilePlacement,
} from "./grotto/room.js";
import {
  copyPhotoBlob, copyPreparedPhoto, disposePreparedPhoto, photoCopyFailureStatus, preparePhotoCopy,
  renderPhotoPng,
} from "./photo/clipboard.js";
import { photoAncestorsFor, photoExportPlan, photoModelFor, photoPaletteFor } from "./photo/model.js";
import { photoBoothPanel } from "./photo/panel.js";
import { photoPortraitSvg } from "./photo/portrait.js";
import { ANCESTOR_SPOTS, ancestorFigures, sceneFor } from "./scenes/habitat.js";
import { setJsx } from "./scenes/jsx.js";
import { seasonOverlayFor, skyWashFor } from "./scenes/weather.js";
import { injectStyles } from "./styles/animations.js";

// Public rendering helpers for offline tools and previews.
export const renderApi = {
  injectStyles,
  gazeAmpFor,
  creatureSvg,
  creatureParts,
  sceneFor,
  ancestorFigures,
  ancestorSpots: ANCESTOR_SPOTS,
  generationSummary,
  generationValue,
  rememberedProgress,
  bigCelebration,
  romanNumeral,
  photoAncestorsFor,
  growthForLevel,
  kandyCard,
  kandyTopbarAction,
  kandyTopbarLabel,
  petOverlay,
  bonkOverlay,
  distrustOverlay,
  sleepyPetOverlay,
  holdTipOverlay,
  careHintText,
  kandyHelp,
  bonkContactFor,
  // Wander + cry (v0.8.0)
  wanderGate,
  cryGate,
  wanderLimitFor,
  wanderTargetFor,
  wanderLegFor,
  wanderXAt,
  gaitFor,
  motionDecide,
  eyeAnchorsFor,
  cryOverlay,
  motionTuning: {
    WANDER_MAX_PX: WANDER_MAX_PX,
    WANDER_MIN_DIST_PX: WANDER_MIN_DIST_PX,
    WANDER_SPEED_PX_S: WANDER_SPEED_PX_S,
    WANDER_BUCKET_MS: WANDER_BUCKET_MS,
    WANDER_FRAME_MS: WANDER_FRAME_MS,
    CRY_BUCKET_MS: CRY_BUCKET_MS,
    CRY_BOUT_MS: CRY_BOUT_MS,
    MOTION_TICK_MS: MOTION_TICK_MS,
    COG_STEP_PX: COG_STEP_PX,
  },
  dayPhaseFor,
  sleepScheduleFor,
  beddingNight,
  beddingFor,
  isAsleep,
  kandyStationaryFor,
  seasonForMonth,
  seasonOverlayFor,
  speechLines: SPEECH,
  speechGate,
  speechContextsFor,
  speechPoolFor,
  speechBagOrder,
  speechBagExtras,
  speechBagLineAt,
  speechSliceSeed,
  takeSpeechBagPos,
  pickSpeech,
  speechBubble,
  readLastBubble,
  writeLastBubble,
  bubbleCooldownReady,
  openGreetingAllowed,
  greetArcsOverlay,
  readLastSeen,
  writeLastSeen,
  arrivalDue,
  clampDialogZoom,
  dialogZoomFromDrag,
  storedDialogZoom,
  persistDialogZoom,
  photoModelFor,
  tokenGrottoModelFor,
  tokenCountBigInt,
  formatTokenExact,
  formatTokenCompact,
  tokenPileScale,
  tokenGrottoVisiblePileName,
  tokenGrottoPileLabelTransform,
  hoardTierFor,
  hoardStyleFor,
  hoardTiers: HOARD_TIERS,
  hoardStyles: HOARD_STYLES,
  tokenPilePlacement,
  chamberPileSpots: CHAMBER_PILE_SPOTS,
  hubDoorPlacement,
  hubDoorFocusKey,
  hubDoorCap: HUB_DOOR_CAP,
  tokenGrottoHub,
  tokenGrottoRoom,
  tokenGrottoResolvedView,
  grottoBackdrop,
  grottoOutsideFor,
  skyWashFor,
  chamberBackdrop,
  grottoTransitClass,
  grottoRoomSide,
  focusGrottoDoor,
  photoExportPlan,
  photoPaletteFor,
  photoPortraitSvg,
  photoBoothButton,
  tokenGrottoButton,
  photoBoothPanel,
  renderPhotoPng,
  copyPhotoBlob,
  preparePhotoCopy,
  copyPreparedPhoto,
  disposePreparedPhoto,
  photoCopyFailureStatus,
  setJsx,
};
