import { resetWork, workEvent } from "./activities/work.js";
import { KANDY_ACTION_TRANSLATIONS } from "./components/topbar.js";
import { makeKandyWidget } from "./components/widget.js";
import { renderApi } from "./render-api.js";
import { WS_ACTIONS, resetRefresh, scheduleRefresh } from "./runtime/refresh.js";
import { setJsx } from "./scenes/jsx.js";
import { injectStyles, removeStyles } from "./styles/animations.js";

export const PLUGIN_ID = "kandev-plugin-kandy";

export const plugin = {
  initialize: function (registry, host) {
    setJsx(host.jsx);
    injectStyles();
    if (typeof registry.registerTranslations === "function") {
      registry.registerTranslations(KANDY_ACTION_TRANSLATIONS);
    }
    registry.registerComponent("chat-top-bar", makeKandyWidget(host));
    // Live updates: refetch when work happens, instead of waiting for the
    // backstop poll (or a page reload).
    WS_ACTIONS.forEach(function (action) {
      registry.registerWsHandler(action, function (payload) {
        workEvent(action, payload);
        scheduleRefresh();
      });
    });
    // Animation-only signals should never trigger an XP refetch.
    [
      "session.turn.started", "session.failed", "session.removed",
      "session.activity_changed", "session.pending_action_changed", "session.mode_changed",
      "session.todos_updated", "session.workspace.file.changes", "session.turn.changes.updated",
      "task.plan.created", "task.plan.updated", "task.review.run_updated",
    ].forEach(function (action) {
      registry.registerWsHandler(action, function (payload) { workEvent(action, payload); });
    });
  },
  destroy: function () {
    resetWork();
    resetRefresh();
    removeStyles();
  },
  __render: renderApi,
};
