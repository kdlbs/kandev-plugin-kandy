// Backstop poll. The live path is the WS bridge in plugin.js — these actions mirror
// the bus events the backend awards XP for, so the creature updates as work
// happens instead of on the next poll (or a page reload).
export const REFRESH_MS = 60000;
export const WS_ACTIONS = [
  "session.turn.completed",
  "session.message.added",
  "session.state_changed",
  "session.prompt_usage",
];
// The plugin backend awards XP when its own event delivery lands, which races
// the WS notification to the browser. Debounce so a burst of events costs one
// refetch, and so the refetch happens after the award has settled.
var WS_DEBOUNCE_MS = 1500;

// Mounted widgets subscribe here; the WS handlers ping them.
export const refreshListeners = [];
var refreshTimer = null;

export function scheduleRefresh() {
  if (refreshTimer !== null) return;
  refreshTimer = setTimeout(function () {
    refreshTimer = null;
    refreshListeners.slice().forEach(function (fn) {
      fn();
    });
  }, WS_DEBOUNCE_MS);
}

export function resetRefresh() {
  if (refreshTimer !== null) clearTimeout(refreshTimer);
  refreshTimer = null;
  refreshListeners.length = 0;
}
