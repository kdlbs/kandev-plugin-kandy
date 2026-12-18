"use strict";

const assert = require("node:assert/strict");
const test = require("node:test");
const work = require("../src/activities/work.js");
const { workDesk } = require("../src/activities/desk.js");
const { loadBundle, jsx, sampleKandy, findNode, makeRerenderableWidget, textContent } = require("./harness.js");

test("work choices and timing vary, with stable props and no repeats between signals", () => {
  loadBundle();
  test.mock.method(Math, "random", () => 0);
  const first = work.workScene("active", 100, null);
  assert.equal(first.mode, "typing");
  assert.equal(first.next, 10100);
  assert.equal(first.desk, 0);
  Math.random.mock.mockImplementation(() => 1 - Number.EPSILON);
  const next = work.workScene("active", first.next, first);
  assert.equal(next.mode, "inspect");
  assert.equal(next.desk, first.desk);
  assert.equal(next.variant, 2);
  assert.equal(next.next - next.since, 16000);
  assert.equal(work.workScene("active", 100, null).desk, 8);
  assert.equal(work.workScene("plan", 100, null).mode, "list");
  Math.random.mock.mockImplementation(() => 0);
  assert.equal(work.workScene("plan", 100, null).mode, "plans");
  for (const cue of work.WORK_PRIORITY) {
    const scene = work.workScene(cue, 100, null);
    if (cue !== "input") assert.notEqual(work.workScene(cue, scene.next, scene).mode, scene.mode);
  }
});

test("work scenes follow live turns, concurrent sessions and stale-stop recovery", () => {
  const { plugin } = loadBundle();
  const handlers = {};
  plugin.initialize({
    registerComponent() {},
    registerWsHandler(name, handler) { handlers[name] = handler; },
  }, { jsx, ui: {} });
  let now = 100000;
  test.mock.method(Date, "now", () => now);
  test.mock.method(Math, "random", () => 0);
  const phases = [];
  work.workListeners.add((scene) => phases.push(scene && scene.mode));
  const state = handlers["session.state_changed"];
  const start = handlers["session.turn.started"];
  const done = handlers["session.turn.completed"];
  start(null);
  state({ new_state: "RUNNING" });
  assert.equal(work.workSessions.size, 0);
  state({ session_id: "one", new_state: "RUNNING" });
  start({ session_id: "one", id: "a" });
  now = work.workActivity.next;
  work.updateWork(now);
  start({ session_id: "two", id: "b" });
  start({ session_id: "two", id: "b" });
  done({ session_id: "two", id: "old" });
  assert.equal(work.workSessions.size, 2);
  now += 3500;
  work.updateWork(now);
  now += 3500;
  state({ session_id: "two", new_state: "FAILED" });
  done({ session_id: "one", id: "a" });
  assert.deepEqual(phases, ["typing", "plans", "rush", "typing", null]);
  start({ session_id: "one", id: "c" });
  now += work.WORK_TIMEOUT - 1;
  handlers["session.message.added"]({ session_id: "one", text: "do not retain" });
  assert.doesNotMatch(JSON.stringify(work.workSessions.get("one")), /retain/);
  work.updateWork(now + 2);
  assert.ok(work.workActivity);
  work.updateWork(now + work.WORK_TIMEOUT);
  assert.equal(work.workActivity, null);
  start({ session_id: "two", id: "d" });
  plugin.destroy();
  assert.equal(work.workSessions.size, 0);
  assert.equal(work.workListeners.size, 0);
  assert.equal(work.workTimer, null);
  assert.equal(work.workActivity, null);
});

test("real signals steer the scene without reading work content or flickering during bursts", () => {
  const { plugin } = loadBundle();
  const handlers = {};
  plugin.initialize({
    registerComponent() {},
    registerWsHandler(name, handler) { handlers[name] = handler; },
  }, { jsx, ui: {} });
  let now = 100000;
  test.mock.method(Date, "now", () => now);
  test.mock.method(Math, "random", () => 0);
  function send(action, extra = {}) {
    handlers[action]({
      session_id: "s", task_id: "t", ...extra,
      get entries() { assert.fail(); }, get changes() { assert.fail(); },
      get content() { assert.fail(); }, get change_set() { assert.fail(); },
    });
  }
  send("session.workspace.file.changes");
  send("session.state_changed", { new_state: "WAITING_FOR_INPUT" });
  assert.equal(work.workActivity, null);
  send("session.turn.started");
  const initial = work.workActivity;
  now += 4000;
  send("task.plan.updated", { task_id: "other" });
  assert.equal(work.workActivity, initial);
  send("task.plan.updated");
  assert.equal(work.workActivity.mode, "plans");
  now += 4000;
  send("session.todos_updated");
  assert.equal(work.workActivity.mode, "list");
  send("session.workspace.file.changes");
  assert.equal(work.workActivity.mode, "list");
  now += 3500;
  work.updateWork(now);
  const inspection = work.workActivity;
  assert.equal(inspection.mode, "inspect");
  send("session.turn.changes.updated");
  assert.equal(work.workActivity, inspection);
  send("session.pending_action_changed", { pending_action: "permission" });
  assert.equal(work.workActivity.mode, "ask");
  send("session.pending_action_changed", { pending_action: null });
  assert.equal(work.workActivity.mode, "inspect");
  now += 10000;
  send("session.activity_changed", { foreground_activity: "background" });
  assert.equal(work.workActivity.mode, "watch");
  now += 4000;
  send("session.activity_changed", { active_subagent_count: 2 });
  assert.equal(work.workActivity.mode, "rush");
  now += 4000;
  send("session.mode_changed", { current_mode_id: "plan" });
  assert.equal(work.workActivity.mode, "plans");
  assert.equal(work.workActivity.desk, initial.desk);
  send("session.removed");
  assert.equal(work.workActivity, null);
  send("task.review.run_updated", { run: { id: "r", status: "running" } });
  assert.equal(work.workActivity.mode, "inspect");
  send("task.review.run_updated", { run: { id: "r", status: "completed" } });
  assert.equal(work.workActivity, null);
  send("session.pending_action_changed", { pending_action: "clarification" });
  send("session.state_changed", { new_state: "WAITING_FOR_INPUT" });
  assert.equal(work.workActivity.mode, "ask");
  send("session.pending_action_changed", { pending_action: null });
  assert.equal(work.workActivity, null);
  plugin.destroy();
});

test("desk poses fit every body, stay up through care and yield to milestones", () => {
  const { plugin } = loadBundle();
  const r = plugin.__render;
  r.setJsx(jsx);
  function card(level, archetype, work, care, celebration) {
    return r.kandyCard(jsx, sampleKandy({ level, archetype }),
      celebration, { work, ...care }, work === "nap" ? 1 : 13, "winter", null, { x: 24, facing: -1 });
  }
  const scene = (root) => findNode(root, (n) => /kandev-kandy-work /.test(n.props.className || ""));
  for (const work of ["plans", "list", "inspect", "ask", "typing", "rush", "watch", "nap"]) {
    for (let archetype = 0; archetype < 10; archetype++) {
      for (const level of [2, 32, 54, 100]) {
        const node = scene(card(level, archetype, work));
        assert.ok(node.props.className.includes("kw-" + work));
        assert.doesNotMatch(JSON.stringify(node), /NaN|Infinity/);
        assert.equal(!!findNode(node, (n) => n.props.key === "glasses" && n.props.transform !== "translate(0 0)"), work !== "nap");
      }
    }
  }
  assert.equal(scene(card(1, 0, "plans")), null);
  assert.match(scene(card(25, 2, "typing", { fx: 1 })).props.className, /kc-busy/);
  assert.equal(scene(card(25, 2, "typing", {}, { kind: "levelup" })), null);
  assert.ok(scene(card(25, 2, "typing", {}, { kind: "gain" })));
});

test("plans and typing share one desk and the same transition layers", () => {
  const r = loadBundle().plugin.__render;
  r.setJsx(jsx);
  for (const work of ["plans", "typing", "rush"]) {
    const card = r.kandyCard(jsx, sampleKandy(), null, { work }, 12);
    const table = findNode(card, (n) => n.props.className === "kw-table");
    for (const name of ["kw-grip", "kw-mug", "kw-computer", "kw-plans-kit", "kw-left", "kw-right"]) {
      assert.ok(findNode(table, (n) => n.props.className === name), name);
    }
    assert.equal(findNode(card, (n) => n.props.className === "kw-bed"), null);
  }
});

test("the outgoing tools keep their shape and colour until the crossfade finishes", () => {
  loadBundle();
  test.mock.method(Math, "random", () => 0);
  const inspect = work.workKit("inspect", null);
  Math.random.mock.mockImplementation(() => 1 - Number.EPSILON);
  const watch = work.workKit("watch", inspect);
  const typing = work.workKit("typing", watch);
  const list = work.workKit("list", typing);
  assert.equal(watch.desk, inspect.desk);
  assert.equal(list.desk, inspect.desk);
  assert.equal(watch.otherMode, "inspect");
  assert.equal(typing.otherMode, "inspect");
  assert.equal(typing.otherVariant, inspect.variant);
  assert.equal(list.otherMode, "typing");
  assert.equal(list.otherVariant, typing.variant);
  const desk = workDesk(jsx, {}, watch.mode, watch);
  for (const layer of ["kw-scan", "kw-radar"]) {
    assert.ok(findNode(desk, (node) => node.props.className === layer));
  }
});

test("the dialog follows agent activity without a manual scene selector", async () => {
  const { plugin } = loadBundle();
  const host = makeRerenderableWidget();
  const handlers = {};
  test.mock.method(Date.prototype, "getHours", () => 13);
  plugin.initialize({
    registerComponent: host.registerComponent,
    registerWsHandler(name, handler) { handlers[name] = handler; },
  }, {
    React: host.React, jsx, ui: {},
    api: { fetch: async () => ({ json: async () => sampleKandy() }) },
  });
  host.render();
  await new Promise(setImmediate);
  const dialog = () => findNode(host.render(), (node) => node.props.id === "kandev-kandy-dialog");
  const table = (tree) => findNode(tree, (node) => node.props.className === "kw-table");
  const idle = dialog();
  assert.equal(table(idle), null);
  handlers["session.turn.started"]({ session_id: "one", id: "turn" });
  const working = dialog();
  assert.ok(table(working));
  for (const tree of [idle, working]) {
    assert.equal(findNode(tree, (node) => node.props["aria-label"] === "Work scenes"), null);
    assert.equal(findNode(tree, (node) =>
      node.type === "button" && /^(Auto|Plans|Type|Nap)$/.test(textContent(node))), null);
  }
});
