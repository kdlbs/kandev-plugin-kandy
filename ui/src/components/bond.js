import { BOND_HEARTS_BY_BAND, bondHearts } from "./status.js";

// Older servers report only the tier. Show the milestone, never a guessed count.
const milestones = {
  fearful: "Treats and time rebuild trust",
  wary: "Treats and time rebuild trust",
  neutral: "3 → 4 hearts · 10 treats",
  content: "4 → 5 hearts · 20 treats",
  beloved: "Full bond",
};

function duration(minutes) {
  const hours = Math.floor(minutes / 60);
  if (!hours) return minutes + " min";
  return hours + "h" + (minutes % 60 ? " " + (minutes % 60) + "m" : "");
}

function guidance(data, care, band) {
  const { state, wait_minutes: wait, treats_to_next: left } = data.bond || {};
  if (state === "soaked" || data.refusing_pets || care?.bonkFx || care?.distrustFx || care?.recoveringFromWater) {
    return {
      icon: "water",
      goal: state === "soaked" && wait > 0 ? "Treats count in " + duration(wait) : "Water pauses trust for 3h",
      hint: data.refusing_pets || care?.distrustFx ? "No treats for the first minute" : "Another splash restarts the wait",
    };
  }
  const next = BOND_HEARTS_BY_BAND[band] + 1;
  const goal = left > 0 && next <= 5
    ? left + (left === 1 ? " treat" : " treats") + " to reach " + next + " hearts"
    : milestones[band];
  if (state === "cooldown" && wait > 0) return { icon: "clock", goal, hint: "Next treat in " + duration(wait) };
  if (state === "fading") return { icon: "down", goal, hint: "Fading after 12h without treats" };
  return { goal, hint: "One treat counts every 5 min" };
}

const icons = {
  water: "M8 1.5C6 5 3 7 3 10a5 5 0 0 0 10 0c0-3-3-5-5-8.5ZM6 10a2 2 0 0 0 2 2",
  clock: "M14.5 8a6.5 6.5 0 1 1-13 0 6.5 6.5 0 1 1 13 0M8 4v4l3 2",
  down: "M8 2v12m-5-5 5 5 5-5",
};

export function bondPanel(h, data, care) {
  const band = Object.hasOwn(milestones, data.temperament_band) ? data.temperament_band : "neutral";
  const { icon, goal, hint } = guidance(data, care, band);
  const count = BOND_HEARTS_BY_BAND[band];
  return h(
    "details",
    {
      className: "kandev-kandy-bond",
      onPointerEnter(e) { if (e.pointerType === "mouse") e.currentTarget.open = true; },
      onPointerLeave(e) { if (e.pointerType === "mouse") e.currentTarget.open = false; },
      onBlur(e) { e.currentTarget.open = false; },
      onKeyDown(e) {
        if (e.key === "Escape" && e.currentTarget.open) {
          e.stopPropagation();
          e.currentTarget.open = false;
        }
      },
    },
    h(
      "summary",
      { "aria-label": "Shared bond, " + band + ", " + count + " of 5 hearts" + (data.scarred ? ", scarred" : "") },
      icon ? h("svg", { width: 11, height: 11, viewBox: "0 0 16 16", "aria-hidden": "true", className: "kb-" + icon },
        h("path", { d: icons[icon], fill: "none", stroke: "currentColor", strokeWidth: 1.6, strokeLinecap: "round", strokeLinejoin: "round" }),
      ) : null,
      bondHearts(h, band, !!data.scarred),
    ),
    h("div", { className: "kb-rules" },
      h("strong", null, "Shared bond · ", band),
      h("span", null, goal),
      h("span", null, hint),
      !icon ? h("span", null, "Water or 12h without treats lowers trust") : null,
      data.scarred ? h("span", null, "Cracked hearts can still fill") : null,
    ),
  );
}
