import { stopPhotoControlEvent } from "../components/doorways.js";
import { photoPaletteFor } from "./model.js";
import { photoPortraitSvg } from "./portrait.js";

function copyIcon(h) {
  return h(
    "svg",
    { width: 16, height: 16, viewBox: "0 0 24 24", fill: "none", "aria-hidden": "true" },
    h("rect", {
      x: 8,
      y: 8,
      width: 11,
      height: 11,
      rx: 2.5,
      stroke: "currentColor",
      strokeWidth: 1.8,
    }),
    h("path", {
      d: "M16 8V6.5A2.5 2.5 0 0 0 13.5 4h-7A2.5 2.5 0 0 0 4 6.5v7A2.5 2.5 0 0 0 6.5 16H8",
      stroke: "currentColor",
      strokeWidth: 1.8,
      strokeLinecap: "round",
    }),
  );
}

function backIcon(h) {
  return h(
    "svg",
    { width: 16, height: 16, viewBox: "0 0 24 24", fill: "none", "aria-hidden": "true" },
    h("path", {
      d: "M15 5 8 12l7 7",
      stroke: "currentColor",
      strokeWidth: 1.9,
      strokeLinecap: "round",
      strokeLinejoin: "round",
    }),
  );
}

function photoDialogButton(h, label, icon, onPress, primary, disabled, accessibleLabel, busy) {
  return h(
    "button",
    {
      type: "button",
      "aria-label": accessibleLabel || label,
      "aria-busy": busy ? "true" : undefined,
      disabled: !!disabled,
      className: "kandev-kandy-control",
      onPointerDown: stopPhotoControlEvent,
      onContextMenu: stopPhotoControlEvent,
      onClick: function (event) {
        stopPhotoControlEvent(event);
        if (!disabled) onPress();
      },
      style: {
        minHeight: "40px",
        flex: primary ? "1 1 auto" : "0 0 auto",
        display: "inline-flex",
        alignItems: "center",
        justifyContent: "center",
        gap: "7px",
        padding: primary ? "0 14px 0 16px" : "0 12px 0 10px",
        border: "none",
        borderRadius: "10px",
        background: primary ? "var(--primary)" : "var(--muted)",
        color: primary ? "var(--primary-foreground)" : "inherit",
        boxShadow: primary
          ? "0 1px 2px rgba(0,0,0,0.12),0 0 0 1px color-mix(in oklch,var(--primary) 78%,black)"
          : "0 0 0 1px color-mix(in oklch,var(--foreground) 8%,transparent)",
        cursor: disabled || busy ? "wait" : "pointer",
        opacity: disabled ? 0.72 : 1,
        fontSize: "12px",
        fontWeight: 650,
      },
    },
    icon,
    label,
  );
}

export function photoBoothPanel(h, DialogTitle, model, theme, svgRef, panelRef, status, onBack, onCopy) {
  var palette = photoPaletteFor(theme);
  var statusText = "Copies a PNG to your clipboard. Nothing is uploaded.";
  if (status === "preparing") statusText = "Preparing a crisp image…";
  else if (status === "copying") statusText = "Copying image…";
  else if (status === "copied") statusText = "Copied to clipboard.";
  else if (status === "blocked")
    statusText = "Clipboard access was blocked. Allow it in site settings, then try again.";
  else if (status === "unsupported") statusText = "This browser cannot copy PNG images.";
  else if (status === "render-error")
    statusText = "Could not prepare the image. Reopen Photo Booth and try again.";
  else if (status === "error") statusText = "Could not copy the image. Try again.";
  var copyDisabled = status === "preparing" || status === "render-error";
  var copyBusy = status === "preparing" || status === "copying";
  var failed =
    status === "blocked" ||
    status === "unsupported" ||
    status === "render-error" ||
    status === "error";
  return h(
    "div",
    {
      ref: panelRef,
      tabIndex: -1,
      role: "region",
      "aria-label": "Kandy Photo Booth",
      className: "kandev-kandy-photo-panel",
      style: {
        width: "min(388px, calc(100vw - 32px))",
        padding: "16px",
        WebkitFontSmoothing: "antialiased",
      },
    },
    h(
      "div",
      { style: { padding: "2px 2px 12px" } },
      h(
        DialogTitle,
        { style: { fontSize: "16px", fontWeight: 700, lineHeight: 1.25, textWrap: "balance" } },
        "Kandy Photo Booth",
      ),
      h(
        "p",
        {
          style: {
            margin: "4px 0 0",
            fontSize: "11px",
            lineHeight: 1.45,
            opacity: 0.65,
            textWrap: "pretty",
          },
        },
        "A private snapshot of this Kandy — rendered here, never uploaded.",
      ),
    ),
    h(
      "div",
      {
        style: {
          borderRadius: "16px",
          overflow: "hidden",
          background: palette.background,
          boxShadow:
            "0 0 0 1px " + palette.outline + ",0 1px 2px -1px rgba(0,0,0,0.08),0 8px 24px rgba(0,0,0,0.08)",
        },
      },
      photoPortraitSvg(h, model, theme, svgRef),
    ),
    h(
      "div",
      { style: { display: "flex", alignItems: "center", gap: "8px", paddingTop: "14px" } },
      photoDialogButton(h, "Back to Kandy", backIcon(h), onBack, false, false),
      photoDialogButton(
        h,
        status === "preparing"
          ? "Preparing image"
          : status === "copying"
            ? "Copying image"
            : "Copy image",
        copyIcon(h),
        onCopy,
        true,
        copyDisabled,
        "Copy image to clipboard",
        copyBusy,
      ),
    ),
    h(
      "div",
      {
        role: "status",
        "aria-live": "polite",
        style: {
          minHeight: "17px",
          padding: "7px 2px 0",
          fontSize: "10px",
          lineHeight: 1.4,
          opacity: failed ? 0.9 : 0.55,
          color: failed ? "var(--destructive)" : "inherit",
          textWrap: "pretty",
        },
      },
      statusText,
    ),
  );
}
