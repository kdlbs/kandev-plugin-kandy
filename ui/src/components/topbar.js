import { bigCelebration } from "./status.js";
import { creatureSvg } from "../creature/render.js";

// ---------------------------------------------------------------------------
// Hover card + top-bar widget.
// ---------------------------------------------------------------------------

export const KANDY_ACTION_TRANSLATIONS = {
  en: {
    topbarActionAwake: "Kandy: level {{level}} {{stageName}}, {{mood}}",
    topbarActionAsleep: "Kandy: level {{level}} {{stageName}}, {{mood}}, sleeping",
  },
};

export function kandyTopbarLabel(translate, shown, asleep) {
  var level = shown.level;
  var stageName = shown.stage_name;
  var mood = shown.mood || "content";
  var fallback = "Kandy: level " + level + " " + stageName + ", " + mood + (asleep ? ", sleeping" : "");
  if (typeof translate !== "function") return fallback;

  var key = asleep ? "topbarActionAsleep" : "topbarActionAwake";
  var label = translate(key, {
    defaultValue: fallback,
    values: { level: level, stageName: stageName, mood: mood },
  });
  return typeof label === "string" && label && label !== key ? label : fallback;
}

export function kandyTopbarAction(h, ui, options) {
  var Action = ui && ui.Action;
  var chipClass = "";
  if (options.celebration) {
    chipClass = bigCelebration(options.celebration) ? "kandev-kandy-levelup" : "kandev-kandy-celebrate";
  } else if (options.greetFx) {
    chipClass = "kandev-kandy-celebrate";
  }

  var icon = h(
    "span",
    {
      className: "kandev-kandy-widget-art" + (chipClass ? " " + chipClass : ""),
      "aria-hidden": "true",
    },
    creatureSvg(h, options.chipShown, Action ? 16 : 22, Action ? "size-4" : "", true),
  );
  var label = kandyTopbarLabel(options.translate, options.shown, options.chipAsleep);

  if (Action) {
    return h(Action, {
      id: "kandev-kandy-widget",
      label: label,
      icon: icon,
      // The Kandy card is the rich preview. Do not add a second, short host
      // tooltip around the same trigger.
      tooltip: "",
      onMouseEnter: options.onLoad,
      onFocus: options.onLoad,
      onClick: options.onOpen,
    });
  }

  return h(
    "button",
    {
      id: "kandev-kandy-widget",
      type: "button",
      className:
        "kandev-kandy-widget-legacy relative h-7 w-7 flex items-center justify-center cursor-pointer rounded-md border border-border/60 bg-muted/30 hover:bg-muted/60",
      "aria-label": label,
      onMouseEnter: options.onLoad,
      onFocus: options.onLoad,
      onClick: options.onOpen,
    },
    icon,
  );
}
