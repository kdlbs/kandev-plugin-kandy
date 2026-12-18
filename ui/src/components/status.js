export const HEART_PATH =
  "M5 8.8 C2.2 6.6 0.9 4.9 0.9 3.4 C0.9 2 2 1 3.3 1 C4 1 4.7 1.4 5 2 C5.3 1.4 6 1 6.7 1 C8 1 9.1 2 9.1 3.4 C9.1 4.9 7.8 6.6 5 8.8 Z";

// Bond meter — temperament as hearts (trust is what hearts are for): how
// the kandy has been TREATED, distinct from the mood badge (how fed it is).
export const BOND_HEARTS_BY_BAND = { beloved: 5, content: 4, neutral: 3, wary: 2, fearful: 1 };

// bondHearts renders the trust meter: filled hearts by temperament band; a
// scarred kandy shows its last heart with a permanent crack, forever.
export function bondHearts(h, band, scarred) {
  var filled = BOND_HEARTS_BY_BAND[band] || 3;
  var hearts = [];
  for (var i = 0; i < 5; i++) {
    var isCracked = scarred && i === 4;
    hearts.push(
      h(
        "svg",
        { key: "bond" + i, width: 10, height: 10, viewBox: "0 0 10 10", "aria-hidden": "true" },
        h("path", {
          d: HEART_PATH,
          fill: i < filled ? "#f43f5e" : "none",
          stroke: "#f43f5e",
          strokeWidth: 0.9,
          opacity: i < filled ? 1 : 0.4,
        }),
        isCracked
          ? h("path", {
              // jagged crack down the middle of the last heart
              d: "M5 1.6 L4.2 3.4 L5.4 5 L4.4 6.8 L5.2 8.4",
              fill: "none",
              stroke: "#7f1d1d",
              strokeWidth: 0.8,
              strokeLinecap: "round",
            })
          : null,
      ),
    );
  }
  return h(
    "span",
    {
      role: "img",
      "aria-label": filled + " of 5 hearts" + (scarred ? ", scarred" : ""),
      style: { display: "inline-flex", gap: "2px", alignItems: "center", flexShrink: 0 },
    },
    hearts,
  );
}

// Mood dot colors — warm when fed, cooling toward gray as it stagnates.
export const MOOD_COLORS = {
  elated: "#f59e0b",
  happy: "#22c55e",
  content: "#38bdf8",
  bored: "#eab308",
  sad: "#60a5fa",
  gloomy: "#94a3b8",
};

// generationValue reads a webhook body's (or a remembered snapshot's)
// lineage generation. Pre-0.13 servers omit the field entirely, and every
// kandy is at least the first of its line.
export function generationValue(body) {
  var n = Math.floor(Number(body && body.generation) || 0);
  return n > 0 ? n : 1;
}

// rememberedProgress is the slice of a webhook body the widget keeps between
// polls to decide what to celebrate.
export function rememberedProgress(body) {
  return {
    level: body.level,
    award_seq: body.award_seq,
    generation: generationValue(body),
  };
}

// bigCelebration — level-ups and rebirths get the full treatment (large
// sparkle burst, name highlight, the longer chip animation); a plain XP gain
// gets the small one.
export function bigCelebration(celebration) {
  return !!celebration && celebration.kind !== "gain";
}

// romanNumeral — generation numbering, mirroring the server's.
export function romanNumeral(n) {
  var values = [1000, 900, 500, 400, 100, 90, 50, 40, 10, 9, 5, 4, 1];
  var symbols = ["M", "CM", "D", "CD", "C", "XC", "L", "XL", "X", "IX", "V", "IV", "I"];
  n = Math.floor(n);
  if (!(n > 0)) return "I";
  var out = "";
  for (var i = 0; i < values.length; i++) {
    while (n >= values[i]) {
      out += symbols[i];
      n -= values[i];
    }
  }
  return out;
}

// generationSummary — the lineage marker, or null for a first-of-its-line
// kandy ("Gen I" on an instance that has never seen a rebirth is noise).
// It rides the progress line rather than the header: the 248px header row
// already carries a wrapping stage name, the level pill, the mood badge and
// the help dot, and a fifth chip pushes the whole row into overflow.
//
// roster names the elders standing in the scene, newest first, so the
// background figures can be identified without a second panel.
export function generationSummary(data) {
  var generation = Math.floor(Number(data && data.generation) || 1);
  if (generation <= 1) return null;
  var elders = (data && data.ancestors) || [];
  var lines = ["Generation " + romanNumeral(generation)];
  for (var i = elders.length - 1; i >= 0; i--) {
    var elder = elders[i] || {};
    lines.push(
      "· " +
        (elder.stage_name || "Kandy") +
        " (Gen " +
        romanNumeral(Math.floor(Number(elder.generation) || 1)) +
        ") retired at Lv " +
        Math.floor(Number(elder.level) || 100),
    );
  }
  return {
    generation: generation,
    label: "Gen " + romanNumeral(generation),
    roster: lines.join("\n"),
    elders: elders.length,
  };
}

// moodBadge — the mood indicator: a colored dot + the mood word (replaced
// the 5-hearts meter; the word says more than a heart count did).
export function moodBadge(h, mood) {
  return h(
    "span",
    {
      role: "img",
      "aria-label": "mood: " + mood,
      style: {
        display: "inline-flex",
        alignItems: "center",
        gap: "5px",
        fontSize: "10px",
        fontWeight: 600,
        padding: "1px 7px",
        borderRadius: "999px",
        background: "var(--muted)",
        textTransform: "capitalize",
        // flexShrink 0: sits in the header row next to a long stage name —
        // must never be squeezed into wrapping.
        flexShrink: 0,
        whiteSpace: "nowrap",
      },
    },
    h("span", {
      style: {
        width: "7px",
        height: "7px",
        borderRadius: "999px",
        background: MOOD_COLORS[mood] || MOOD_COLORS.content,
        display: "inline-block",
        flexShrink: 0,
      },
    }),
    mood,
  );
}

// kandyHelp — a deliberately small, local tooltip explaining the mechanics
// users can actually observe. Growth sources stay categorical: the server's
// XP weights remain secret, while the important care-vs-growth distinction is
// explicit so nobody tries to level Kandy by repeatedly clicking it.
export function kandyHelp(h) {
  return h(
    "div",
    { className: "kandev-kandy-help" },
    h(
      "button",
      {
        type: "button",
        className: "kandev-kandy-helpbutton",
        "aria-label": "How Kandy works",
        "aria-describedby": "kandev-kandy-help-text",
      },
      h(
        "svg",
        { width: 12, height: 12, viewBox: "0 0 16 16", "aria-hidden": "true" },
        h("circle", { cx: 8, cy: 8, r: 6.25, fill: "none", stroke: "currentColor", strokeWidth: 1.5 }),
        h("path", {
          d: "M8 7.1 V11 M8 4.75 V4.8",
          fill: "none",
          stroke: "currentColor",
          strokeWidth: 1.7,
          strokeLinecap: "round",
        }),
      ),
    ),
    h(
      "div",
      { id: "kandev-kandy-help-text", role: "tooltip", className: "kandev-kandy-helpcontent" },
      h("strong", null, "How Kandy works"),
      h(
        "ul",
        null,
        h("li", null, "Click or tap Kandy to give a treat and build trust."),
        h("li", null, "Right-click or press and hold to splash Kandy. Water lowers trust."),
        h("li", null, "Messages and completed agent turns and runs help it grow."),
        h("li", null, "Select the hearts for bond tips."),
        h("li", null, "Mood cools when work goes quiet. Time and season shape its habitat."),
        h("li", null, "One Kandy is shared across this Kandev instance."),
      ),
    ),
  );
}
