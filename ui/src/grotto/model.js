// Everything here is presentation over aggregate agent-type/model totals. No
// raw event identity, conversation content, cost, or XP reaches this code.
// ===========================================================================

// --- Grotto data model -----------------------------------------------------

var TOKEN_GROTTO_STATUSES = { empty: true, ready: true, partial: true };

export function tokenGrottoDecimal(value) {
  var text = typeof value === "string" ? value.trim() : "";
  if (!/^\d+$/.test(text)) return null;
  return text.replace(/^0+(?=\d)/, "");
}

export function compareTokenGrottoDecimals(left, right) {
  left = tokenGrottoDecimal(left);
  right = tokenGrottoDecimal(right);
  if (left === null || right === null) {
    if (left === right) return 0;
    return left === null ? -1 : 1;
  }
  if (left.length !== right.length) return left.length > right.length ? 1 : -1;
  if (left === right) return 0;
  return left > right ? 1 : -1;
}

export function tokenCountBigInt(value) {
  var decimal = tokenGrottoDecimal(value);
  if (decimal === null) return null;
  try {
    return BigInt(decimal);
  } catch (_) {
    return null;
  }
}

export function formatTokenExact(value, locale) {
  var count = tokenCountBigInt(value);
  if (count === null) return "Unavailable";
  return new Intl.NumberFormat(locale).format(count);
}

export function formatTokenCompact(value, locale) {
  var count = tokenCountBigInt(value);
  if (count === null) return "Unavailable";
  return new Intl.NumberFormat(locale, { notation: "compact", maximumFractionDigits: 1 }).format(count);
}

function tokenGrottoText(value, fallback, limit) {
  var text = typeof value === "string" ? value.trim() : "";
  if (!text) return fallback;
  return text.slice(0, limit);
}

// Strict aggregate-only allowlist. Raw event identity and conversation data
// have no path from the webhook response into the grotto renderer.
export function tokenGrottoModelFor(data) {
  var source = data && data.token_grotto && typeof data.token_grotto === "object" ? data.token_grotto : {};
  var status = TOKEN_GROTTO_STATUSES[source.status] ? source.status : "empty";
  var rooms = Array.isArray(source.rooms)
    ? source.rooms.map(function (room) {
        room = room && typeof room === "object" ? room : {};
        var models = Array.isArray(room.models)
          ? room.models.map(function (model) {
              model = model && typeof model === "object" ? model : {};
              return {
                name: tokenGrottoText(model.name, "Mystery model", 128),
                tokens: tokenGrottoDecimal(model.tokens),
                recentRank: typeof model.recent_rank === "string" ? model.recent_rank : "",
              };
            })
          : [];
        models.sort(function (left, right) {
          var tokenOrder = compareTokenGrottoDecimals(right.tokens, left.tokens);
          return tokenOrder || left.name.localeCompare(right.name);
        });
        return {
          agentType: tokenGrottoText(room.agent_type, "mystery-agent", 64),
          label: tokenGrottoText(room.label, "Mystery agent", 80),
          tokens: tokenGrottoDecimal(room.tokens),
          models: models,
        };
      })
    : [];
  rooms.sort(function (left, right) {
    var tokenOrder = compareTokenGrottoDecimals(right.tokens, left.tokens);
    return tokenOrder || left.label.localeCompare(right.label);
  });
  return {
    status: status,
    observedSince: typeof source.observed_since === "string" ? source.observed_since : "",
    totalTokens: tokenGrottoDecimal(source.total_tokens),
    rooms: rooms,
  };
}

export function tokenPileScale(value, maximum) {
  var decimal = tokenGrottoDecimal(value);
  var maxDecimal = tokenGrottoDecimal(maximum);
  if (decimal === null || maxDecimal === null || decimal === "0" || maxDecimal === "0") return 0.16;
  function log10Decimal(text) {
    var head = Number(text.slice(0, 15));
    return text.length - 1 + Math.log10(head / Math.pow(10, Math.min(text.length, 15) - 1));
  }
  // Area, not height, tracks the share of the chamber's largest pile, so the
  // dominant model reads as dominant instead of collapsing into its neighbours.
  // The floor is deliberately low: a bare minimum keeps the smallest pile
  // clickable without dragging every pile toward the same silhouette.
  var ratio = Math.pow(10, Math.min(0, log10Decimal(decimal) - log10Decimal(maxDecimal)));
  return 0.16 + 0.84 * Math.sqrt(Math.max(0, Math.min(1, ratio)));
}

export function tokenGrottoHash(agentType, model) {
  var input = String(agentType || "") + "\u0000" + String(model || "");
  var hash = 2166136261;
  for (var i = 0; i < input.length; i++) {
    hash ^= input.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }
  return hash >>> 0;
}

export function tokenGrottoAction(h, label, onClick) {
  return h(
    "button",
    {
      type: "button",
      className: "kandev-kandy-grotto-action",
      "aria-label": label,
      onClick: onClick,
    },
    label,
  );
}

export function tokenGrottoResolvedView(model, view) {
  if (!view || view === "hub") return view;
  for (var i = 0; i < model.rooms.length; i++) {
    if (model.rooms[i].agentType === view) return view;
  }
  return "hub";
}
