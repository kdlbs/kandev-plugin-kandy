import {
  DIALOG_ZOOM_DEFAULT, clampDialogZoom, dialogZoomFromDrag, persistDialogZoom, storedDialogZoom,
} from "./zoom.js";

export function useZoom(React) {
  // dialogZoom: the continuous card zoom the corner grip drags. Seeded
  // from localStorage (so it applies on every dialog open, across
  // reloads) and re-persisted when a drag ends.
  const [dialogZoom, setDialogZoom] = React.useState(function () {
    return storedDialogZoom();
  });
  // dialogFrameRef measures the dialog card frame; zoomDragRef holds the
  // in-flight grip drag (null when idle).
  var dialogFrameRef = React.useRef(null);
  var zoomDragRef = React.useRef(null);
  // --- Dialog resize grip (v0.6.2) ---------------------------------
  // Pointer-capture drag: pointerdown on the grip captures the pointer,
  // so moves and the final release land on the grip even when the cursor
  // leaves the dialog (or the window) — releasing outside still ends
  // cleanly. Text selection is suppressed for the drag's duration only.

  function endZoomDragCleanup() {
    zoomDragRef.current = null;
    if (document.body) document.body.style.userSelect = "";
  }

  function startZoomDrag(e) {
    if (!dialogFrameRef.current || typeof e.clientX !== "number") return;
    if (e.preventDefault) e.preventDefault();
    var rect = dialogFrameRef.current.getBoundingClientRect();
    // CSS zoom scales layout, so the measured frame box is design-size x
    // zoom; dividing by the current zoom recovers the UNZOOMED design
    // dims — including the card's real current height, never hardcoded.
    zoomDragRef.current = {
      pointerId: e.pointerId,
      startX: e.clientX,
      startY: e.clientY,
      startZoom: dialogZoom,
      designW: rect.width / dialogZoom,
      designH: rect.height / dialogZoom,
      zoom: dialogZoom,
    };
    if (e.target && e.target.setPointerCapture && e.pointerId !== undefined) {
      try {
        e.target.setPointerCapture(e.pointerId);
      } catch (err) {
        /* capture is an enhancement — the drag still works over the grip */
      }
    }
    if (document.body) document.body.style.userSelect = "none";
  }

  function moveZoomDrag(e) {
    var drag = zoomDragRef.current;
    if (!drag || e.pointerId !== drag.pointerId) return;
    var next = dialogZoomFromDrag(
      drag.startZoom,
      e.clientX - drag.startX,
      e.clientY - drag.startY,
      drag.designW,
      drag.designH,
    );
    next = clampDialogZoom(next, drag.designW, drag.designH, window.innerWidth, window.innerHeight);
    drag.zoom = next;
    setDialogZoom(next);
  }

  function endZoomDrag(e) {
    var drag = zoomDragRef.current;
    if (!drag || e.pointerId !== drag.pointerId) return;
    endZoomDragCleanup();
    persistDialogZoom(drag.zoom);
  }

  // Double-click the grip: snap back to the default zoom and forget the
  // stored value (a fresh install and a reset install behave the same).
  function resetDialogZoom() {
    endZoomDragCleanup();
    setDialogZoom(DIALOG_ZOOM_DEFAULT);
    persistDialogZoom(null);
  }

  React.useEffect(() => endZoomDragCleanup, []);

  return { dialogFrameRef, dialogZoom, startZoomDrag, moveZoomDrag, endZoomDrag, resetDialogZoom };
}
