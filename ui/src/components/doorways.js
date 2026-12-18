export function stopPhotoControlEvent(event) {
  if (event && event.stopPropagation) event.stopPropagation();
}

function cameraIcon(h) {
  return h(
    "svg",
    {
      width: 17,
      height: 17,
      viewBox: "0 0 24 24",
      fill: "none",
      "aria-hidden": "true",
      "data-icon": "camera",
    },
    h("path", {
      d: "M8.25 6.5 9.4 4.75h5.2l1.15 1.75H19A2.25 2.25 0 0 1 21.25 8.75v8A2.25 2.25 0 0 1 19 19H5a2.25 2.25 0 0 1-2.25-2.25v-8A2.25 2.25 0 0 1 5 6.5h3.25Z",
      stroke: "currentColor",
      strokeWidth: 1.6,
      strokeLinecap: "round",
      strokeLinejoin: "round",
    }),
    h("circle", {
      cx: 12,
      cy: 12.5,
      r: 3.35,
      stroke: "currentColor",
      strokeWidth: 1.6,
    }),
  );
}

export function photoBoothButton(h, onOpen, buttonRef) {
  return h(
    "button",
    {
      type: "button",
      ref: buttonRef,
      "aria-label": "Open Kandy Photo Booth",
      title: "Photo Booth",
      className: "kandev-kandy-control kandev-kandy-photo-entry",
      onPointerDown: stopPhotoControlEvent,
      onContextMenu: stopPhotoControlEvent,
      onClick: function (event) {
        stopPhotoControlEvent(event);
        onOpen();
      },
      style: {
        width: "40px",
        height: "40px",
        minHeight: "40px",
        minWidth: "40px",
        flexShrink: 0,
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        padding: 0,
        border: "none",
        borderRadius: "10px",
        background: "transparent",
        color: "inherit",
        boxShadow: "none",
        cursor: "pointer",
      },
    },
    h(
      "span",
      {
        className: "kandev-kandy-photo-entry-surface",
        style: {
          width: "32px",
          height: "32px",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          borderRadius: "8px",
          background: "color-mix(in oklch,var(--background) 86%,transparent)",
          boxShadow:
            "0 0 0 1px color-mix(in oklch,var(--foreground) 7%,transparent),0 1px 4px rgba(0,0,0,0.08)",
          backdropFilter: "blur(8px)",
          WebkitBackdropFilter: "blur(8px)",
        },
      },
      cameraIcon(h),
    ),
  );
}

// The Token Grotto entry point.
// It lives beside photoBoothButton because the two are the dialog's mutually
// exclusive doorways and share the entry-button markup and styling.
export function tokenGrottoButton(h, onOpen, buttonRef) {
  return h(
    "button",
    {
      type: "button",
      ref: buttonRef,
      "aria-label": "Show me your Token Grotto",
      title: "Show me your Token Grotto",
      className: "kandev-kandy-control kandev-kandy-grotto-entry",
      onClick: onOpen,
      style: {
        minWidth: "66px",
        height: "40px",
        minHeight: "40px",
        display: "inline-flex",
        alignItems: "center",
        justifyContent: "center",
        gap: "5px",
        padding: "0 9px",
        border: "none",
        borderRadius: "10px",
        background: "color-mix(in oklch,var(--background) 86%,transparent)",
        color: "inherit",
        boxShadow: "0 0 0 1px color-mix(in oklch,var(--foreground) 7%,transparent),0 1px 4px rgba(0,0,0,0.08)",
        backdropFilter: "blur(8px)",
        cursor: "pointer",
        fontSize: "10px",
        fontWeight: 700,
      },
    },
    h("span", { "aria-hidden": "true", style: { fontSize: "14px" } }, "▣"),
    "Grotto",
  );
}
