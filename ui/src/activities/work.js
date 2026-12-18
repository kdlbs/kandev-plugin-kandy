// A work shift lives only in this browser. Track overlapping sessions by id,
// never retain notification bodies. A missing stop cannot leave a desk forever.
export const WORK_TIMEOUT = 15 * 60 * 1000;
export const workSessions = new Map();
export const workListeners = new Set();
export let workTimer = null;
export let workActivity = null;

// In priority order. Repeated entries give the most relevant action more
// weight. The last row is also the fallback on hosts with only turn events.
export const WORK_CUES = {
  input: ["Waiting for you", "ask"],
  review: ["Review in progress", "inspect", "inspect", "list"],
  todo: ["To-dos updated", "list", "list", "plans"],
  plan: ["Plan updated", "plans", "plans", "list"],
  files: ["Files changed", "inspect", "typing", "typing"],
  planning: ["Planning", "plans", "list"],
  team: ["Working together", "rush", "rush", "watch", "list"],
  background: ["Working in the background", "watch", "watch", "inspect"],
  active: ["Following agent activity", "typing", "typing", "typing", "plans", "list", "inspect"],
};
export const WORK_PRIORITY = Object.keys(WORK_CUES);

function workRoll(n) {
  return Math.floor(Math.random() * n);
}

// Keep the outgoing tray intact while it slides out. Store just the
// last tool and colour on each side so we never chain scene history.
export function workKit(mode, previous) {
  var variant = previous && previous.mode === mode ? previous.variant : workRoll(3);
  var paper = paperPose(mode);
  return {
    mode: mode, variant: variant,
    desk: previous && previous.mode !== "nap" ? previous.desk : workRoll(9),
    otherMode: previous && (paperPose(previous.mode) === paper ? previous.otherMode : previous.mode),
    otherVariant: previous && (paperPose(previous.mode) === paper ? previous.otherVariant : previous.variant),
  };
}

export function workScene(cue, now, previous) {
  var choices = WORK_CUES[cue].slice(1);
  // New evidence can reaffirm an action. Between signals, change
  // activities instead of picking the same one twice in a row.
  if (previous && previous.cue === cue && cue !== "input") {
    choices = choices.filter(function (name) { return name !== previous.mode; });
  }
  var mode = choices[workRoll(choices.length)];
  return Object.assign(workKit(mode, previous), {
    cue: cue, since: now,
    next: cue === "input" ? Infinity : now + (mode === "typing" ? 10000 : 6000) + workRoll(10001),
  });
}

export function updateWork(now) {
  if (workTimer !== null) clearTimeout(workTimer);
  workTimer = null;
  var next = Infinity;
  var cue = "active";
  function prefer(name) {
    if (WORK_PRIORITY.indexOf(name) < WORK_PRIORITY.indexOf(cue)) cue = name;
  }
  var running = 0;
  workSessions.forEach(function (shift, id) {
    if (shift.until <= now) {
      workSessions.delete(id);
      return;
    }
    next = Math.min(next, shift.until);
    if (shift.review) prefer("review");
    if (shift.pending) prefer("input");
    if (!shift.running) return;
    running++;
    if (shift.helpers) prefer("team");
    if (shift.background || shift.parked) prefer("background");
    if (shift.planning) prefer("planning");
    if (shift.hintUntil > now) {
      prefer(shift.hint);
      next = Math.min(next, shift.hintUntil);
    }
  });
  if (running > 1) prefer("team");
  var scene = workActivity;
  if (!workSessions.size) scene = null;
  else {
    // Don't juggle tools on every file in a burst. Requests for the user
    // and their resolution are immediate, even during the first animation.
    if (!scene || scene.next <= now || (scene.cue !== cue &&
        (cue === "input" || scene.cue === "input" || now >= scene.since + 3500))) {
      scene = workScene(cue, now, scene);
    }
    if (scene.cue !== cue) next = Math.min(next, scene.since + 3500);
    next = Math.min(next, scene.next);
    workTimer = setTimeout(function () { updateWork(Date.now()); }, next - now);
  }
  if (scene !== workActivity) {
    workActivity = scene;
    workListeners.forEach(function (notify) { notify(scene); });
  }
}

function workHint(shift, hint, now) {
  if (shift.hint !== hint || shift.hintUntil <= now) {
    shift.hint = hint;
    shift.hintUntil = now + 8000 + workRoll(8001);
  }
  shift.until = now + WORK_TIMEOUT;
}

export function workEvent(action, payload) {
  if (!payload) return;
  var now = Date.now();
  var task = payload.task_id;
  if (action === "task.plan.created" || action === "task.plan.updated") {
    if (!task) return;
    workSessions.forEach(function (shift) {
      if (shift.running && shift.task === task) workHint(shift, "plan", now);
    });
    updateWork(now);
    return;
  }
  if (action === "task.review.run_updated") {
    var run = payload.run;
    if (!run || !run.id) return;
    var key = "review:" + run.id;
    if (run.status === "running") workSessions.set(key, { review: true, until: now + WORK_TIMEOUT });
    else workSessions.delete(key);
    updateWork(now);
    return;
  }
  var id = payload.session_id;
  if (typeof id !== "string" || !id) return;
  var state = action === "session.state_changed" && payload.new_state;
  var current = workSessions.get(id);
  if (current && current.until <= now) {
    updateWork(now);
    current = null;
  }
  var pending = payload.pending_action === "permission" || payload.pending_action === "clarification";
  if (action === "session.turn.completed" || action === "session.failed" || action === "session.removed") {
    if (action === "session.turn.completed" && current && current.turn && payload.id && payload.id !== current.turn) return;
    workSessions.delete(id);
  } else if (state && state !== "RUNNING" && !(state === "WAITING_FOR_INPUT" &&
      (pending || (payload.pending_action === undefined && current && current.pending)))) {
    workSessions.delete(id);
  } else {
    var start = action === "session.turn.started" || state === "RUNNING";
    if (!current && !start && !pending) return;
    current = current || {};
    if (start) current.running = true;
    if (state === "WAITING_FOR_INPUT") current.running = false;
    if (action === "session.turn.started") current.turn = payload.id;
    if (task) current.task = task;
    if (payload.pending_action !== undefined || action === "session.turn.started") current.pending = pending;
    if (payload.active_subagent_count != null) current.helpers = payload.active_subagent_count > 0;
    if (payload.foreground_activity !== undefined) current.background = payload.foreground_activity === "background";
    if (payload.parked_on_background_work !== undefined) current.parked = payload.parked_on_background_work;
    if (action === "session.mode_changed") current.planning = payload.current_mode_id === "plan";
    if (action === "session.todos_updated") workHint(current, "todo", now);
    if (action === "session.workspace.file.changes" || action === "session.turn.changes.updated") {
      workHint(current, "files", now);
    }
    current.until = now + WORK_TIMEOUT;
    if (current.running || current.pending) workSessions.set(id, current);
    else workSessions.delete(id);
  }
  updateWork(now);
}

export function paperPose(mode) {
  return ["plans", "list", "inspect", "ask"].includes(mode);
}

export function resetWork() {
  workListeners.clear();
  workSessions.clear();
  updateWork(Date.now());
}
