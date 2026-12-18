// ---------------------------------------------------------------------------
// Dialog resize (v0.6.2) — pure helpers. The dialog card is always the same
// 248px design; the grip only drags a continuous zoom factor. Radix centers
// DialogContent with translate(-50%,-50%), so growth stays centered on its
// own — the drag never has to reposition anything.
// ---------------------------------------------------------------------------

export const DIALOG_CARD_DESIGN_W = 248; // the card's fixed design width (kandyCard)
export const DIALOG_ZOOM_DEFAULT = 1.45;
var DIALOG_ZOOM_MIN = 1;
var DIALOG_ZOOM_MAX = 2.2;
var DIALOG_ZOOM_KEY = "kandev-kandy-dialog-zoom";
// Breathing room the zoomed card must keep per viewport axis (24px a side).
var DIALOG_ZOOM_VIEWPORT_PAD = 48;

// clampDialogZoom — the single clamp: [1.0, 2.2] AND viewport fit (the card
// must stay fully on screen with 48px spare per axis). designW/designH are
// the UNZOOMED card layout dims measured at drag start — the height is
// whatever the card currently lays out at (hint row, wrapped stage names),
// never hardcoded. A viewport too small even for zoom 1 still floors at 1.
export function clampDialogZoom(zoom, designW, designH, viewportW, viewportH) {
  var max = DIALOG_ZOOM_MAX;
  if (designW > 0 && isFinite(viewportW)) {
    max = Math.min(max, (viewportW - DIALOG_ZOOM_VIEWPORT_PAD) / designW);
  }
  if (designH > 0 && isFinite(viewportH)) {
    max = Math.min(max, (viewportH - DIALOG_ZOOM_VIEWPORT_PAD) / designH);
  }
  if (max < DIALOG_ZOOM_MIN) max = DIALOG_ZOOM_MIN;
  return Math.min(Math.max(zoom, DIALOG_ZOOM_MIN), max);
}

// dialogZoomFromDrag — maps a bottom-right-corner pointer delta onto zoom:
// +designW px of horizontal drag (or +designH vertical) is +1.0 zoom, and a
// diagonal drag averages both axes so the corner tracks the pointer at a
// natural 1:1-ish rate whichever way it moves.
export function dialogZoomFromDrag(startZoom, dx, dy, designW, designH) {
  if (!(designW > 0) || !(designH > 0)) return startZoom;
  return startZoom + (dx / designW + dy / designH) / 2;
}

// storedDialogZoom / persistDialogZoom — localStorage round-trip. Absent,
// unparsable, or out-of-range values fall back to the default; storage
// being unavailable (private mode, the node test harness) is fine too.
// `storage` is injectable for tests; production uses window.localStorage.
export function storedDialogZoom(storage) {
  try {
    var s = storage || window.localStorage;
    var z = parseFloat(s.getItem(DIALOG_ZOOM_KEY));
    if (!isFinite(z)) return DIALOG_ZOOM_DEFAULT;
    return Math.min(Math.max(z, DIALOG_ZOOM_MIN), DIALOG_ZOOM_MAX);
  } catch (err) {
    return DIALOG_ZOOM_DEFAULT;
  }
}

export function persistDialogZoom(zoom, storage) {
  try {
    var s = storage || window.localStorage;
    if (zoom === null) s.removeItem(DIALOG_ZOOM_KEY);
    else s.setItem(DIALOG_ZOOM_KEY, String(Math.round(zoom * 1000) / 1000));
  } catch (err) {
    /* storage unavailable — the session keeps its in-memory zoom */
  }
}
