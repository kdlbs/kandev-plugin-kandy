import { photoBoothButton, tokenGrottoButton } from "./doorways.js";
import { DIALOG_CARD_DESIGN_W } from "./zoom.js";
import { grottoOutsideFor } from "../grotto/entrance.js";
import { tokenGrottoHub } from "../grotto/hub.js";
import { grottoRoomSide } from "../grotto/navigation.js";
import { tokenGrottoRoom } from "../grotto/room.js";
import { photoBoothPanel } from "../photo/panel.js";
import { currentSeason } from "../behavior/clock.js";

export function kandyDialog(host, {
  dialogOpen, changeDialogOpen, shown, timeOfDay, zoom, photo, grotto, openPhotoBooth, renderCard,
}) {
  const { React, jsx: h, ui } = host;
  const { Dialog, DialogContent, DialogTitle } = ui;
  const { dialogFrameRef, dialogZoom, startZoomDrag, moveZoomDrag, endZoomDrag, resetDialogZoom } = zoom;
  const { photoOpen, photoTheme, photoModel, photoStatus, photoSvgRef, photoPanelRef,
    photoEntryRef, showKandyCard, copyPhoto } = photo;
  const {
    tokenGrottoModel, resolvedGrottoView, grottoCreature, grottoPanelRef, grottoEntryRef,
    openTokenRoom, backFromTokenGrotto, grottoRevealKey, toggleGrottoCount, backToTokenHub,
    grottoSide, openTokenGrotto,
  } = grotto;

  return h(
    Dialog,
    { open: dialogOpen, onOpenChange: changeDialogOpen },
    h(
      DialogContent,
      {
        id: "kandev-kandy-dialog",
        // sm:max-w-none matters: the host DialogContent base carries
        // sm:max-w-lg (512px), and a bare max-w-none only replaces the
        // unprefixed tier — without it the card visually clips past
        // zoom ~2.06 and the corner grip lands on the overlay
        // (dismissing the dialog on the next drag).
        className: "w-auto max-w-none sm:max-w-none p-0 gap-0 overflow-hidden rounded-2xl",
        style: photoOpen ? { maxWidth: "420px" } : resolvedGrottoView ? { width: "min(680px, calc(100vw - 32px))" } : undefined,
        showCloseButton: false,
      },
      photoOpen
        ? photoBoothPanel(
            h,
            DialogTitle,
            photoModel,
            photoTheme,
            photoSvgRef,
            photoPanelRef,
            photoStatus,
            showKandyCard,
            copyPhoto,
          )
        : resolvedGrottoView
          ? resolvedGrottoView === "hub"
            ? tokenGrottoHub(
                h,
                DialogTitle,
                tokenGrottoModel,
                grottoCreature("hub"),
                grottoPanelRef,
                openTokenRoom,
                backFromTokenGrotto,
                backFromTokenGrotto,
                grottoOutsideFor(
                  shown.biome || 0,
                  shown.level,
                  (shown.lineage_seed || 1) >>> 0,
                  timeOfDay,
                  currentSeason(),
                ),
                grottoRevealKey,
                toggleGrottoCount,
              )
            : tokenGrottoRoom(
                h,
                DialogTitle,
                tokenGrottoModel,
                resolvedGrottoView,
                grottoRevealKey,
                grottoPanelRef,
                backToTokenHub,
                backFromTokenGrotto,
                toggleGrottoCount,
                grottoCreature("room"),
                grottoRoomSide(grottoSide),
                (shown.lineage_seed || 1) >>> 0,
              )
          : h(
            React.Fragment,
            null,
            h(DialogTitle, { className: "sr-only" }, "Kandy"),
            h(
              "div",
              {
                className: "kandev-kandy-dialogframe",
                ref: dialogFrameRef,
                // Frame width tracks the zoomed design width so the
                // w-auto DialogContent hugs the card at any zoom (the
                // ≤480px media query overrides both with !important).
                style: { width: DIALOG_CARD_DESIGN_W * dialogZoom + "px" },
              },
              h(
                "div",
                { className: "kandev-kandy-dialogzoom", style: { zoom: dialogZoom } },
                renderCard(),
              ),
              h(
                "div",
                {
                  style: {
                    position: "absolute",
                    top: "8px",
                    right: "8px",
                    zIndex: 3,
                  },
                },
                photoBoothButton(h, openPhotoBooth, photoEntryRef),
              ),
              h(
                "div",
                {
                  style: {
                    position: "absolute",
                    top: "8px",
                    left: "8px",
                    zIndex: 3,
                  },
                },
                tokenGrottoButton(h, openTokenGrotto, grottoEntryRef),
              ),
              // The resize grip lives OUTSIDE the zoomed wrapper (its
              // 16px hit area never scales) but inside the relative
              // frame, pinned to the dialog's bottom-right corner.
              h(
                "button",
                {
                  id: "kandev-kandy-resize-grip",
                  type: "button",
                  "aria-label": "Resize",
                  className: "kandev-kandy-resizegrip",
                  onPointerDown: startZoomDrag,
                  onPointerMove: moveZoomDrag,
                  onPointerUp: endZoomDrag,
                  onPointerCancel: endZoomDrag,
                  onDoubleClick: resetDialogZoom,
                },
                h(
                  "svg",
                  { width: 10, height: 10, viewBox: "0 0 10 10", "aria-hidden": "true" },
                  h("path", {
                    d: "M9 3 L3 9 M9 6.5 L6.5 9",
                    stroke: "currentColor",
                    strokeWidth: 1.3,
                    strokeLinecap: "round",
                    fill: "none",
                  }),
                ),
              ),
            ),
          ),
    ),
  );
}
