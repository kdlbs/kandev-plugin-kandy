"use strict";

const assert = require("node:assert/strict");
const test = require("node:test");
const { plugin } = require("../src/plugin.js");

function makeDocument() {
  const elements = new Map();
  const head = {
    children: [],
    appendChild(element) {
      element.parentNode = head;
      head.children.push(element);
      if (element.id) elements.set(element.id, element);
    },
    removeChild(element) {
      const index = head.children.indexOf(element);
      if (index >= 0) head.children.splice(index, 1);
      if (element.id) elements.delete(element.id);
      element.parentNode = null;
    },
  };
  return {
    head,
    documentElement: { classList: { contains: () => false } },
    createElement(tagName) {
      return { tagName, id: "", textContent: "", parentNode: null };
    },
    getElementById(id) {
      return elements.get(id) || null;
    },
  };
}

// The real modules share one browser environment, including the WS listeners.
// Isolate the DOM and clocks between tests and exercise the real teardown.
function loadBundle(options = {}) {
  const document = options.document || makeDocument();
  globalThis.document = document;
  globalThis.window = {};
  test.mock.method(globalThis, "setInterval", () => 1);
  test.mock.method(globalThis, "setTimeout", () => 1);
  return { document, plugin };
}

test.afterEach(() => {
  if (globalThis.document) plugin.destroy();
  delete globalThis.window;
  delete globalThis.document;
  test.mock.restoreAll();
});

function jsx(type, props, ...children) {
  return {
    type,
    props: Object.assign({}, props || {}, {
      children: children.length <= 1 ? children[0] : children,
    }),
  };
}

function visit(node, callback) {
  if (node === null || node === undefined || typeof node === "boolean") return;
  if (Array.isArray(node)) {
    node.forEach((child) => visit(child, callback));
    return;
  }
  if (typeof node !== "object") return;
  callback(node);
  if (node.props) visit(node.props.children, callback);
}

function textContent(node) {
  if (node === null || node === undefined || typeof node === "boolean") return "";
  if (Array.isArray(node)) return node.map(textContent).join(" ");
  if (typeof node === "string" || typeof node === "number") return String(node);
  if (typeof node === "object" && node.props) return textContent(node.props.children);
  return "";
}

function findNode(root, predicate) {
  let found = null;
  visit(root, (node) => {
    if (!found && predicate(node)) found = node;
  });
  return found;
}

function makeHookHarness() {
  let index = 0;
  const slots = [];
  const stateUpdates = [];
  const React = {
    Fragment: "react.fragment",
    useState(initialValue) {
      const slot = index++;
      if (!slots[slot]) {
        slots[slot] = {
          kind: "state",
          value: typeof initialValue === "function" ? initialValue() : initialValue,
        };
      }
      return [
        slots[slot].value,
        (value) => {
          const nextValue = typeof value === "function" ? value(slots[slot].value) : value;
          slots[slot].value = nextValue;
          stateUpdates.push([slot, nextValue]);
        },
      ];
    },
    useRef(initialValue) {
      const slot = index++;
      if (!slots[slot]) slots[slot] = { kind: "ref", value: { current: initialValue } };
      return slots[slot].value;
    },
    useEffect() {},
    useLayoutEffect() {},
  };
  return {
    React,
    stateUpdates,
    render(component) {
      index = 0;
      return component();
    },
  };
}

function renderTopbarWidget(options = {}) {
  const { document, plugin } = loadBundle();
  const harness = makeHookHarness();
  const ui = {
    Tooltip: "host.Tooltip",
    TooltipTrigger: "host.TooltipTrigger",
    TooltipContent: "host.TooltipContent",
    Dialog: "host.Dialog",
    DialogContent: "host.DialogContent",
    DialogTitle: "host.DialogTitle",
  };
  if (options.withAction) ui.Action = function HostAction() {};
  const fetchCalls = [];
  const registrations = [];
  const host = {
    React: harness.React,
    jsx,
    ui,
    api: {
      fetch(path) {
        fetchCalls.push(path);
        return Promise.resolve({ json: () => Promise.resolve(sampleKandy()) });
      },
    },
  };
  if (options.translation) {
    host.i18n = {
      useTranslation() {
        return { t: options.translation };
      },
    };
  }
  const registry = {
    registerComponent(slot, component) {
      registrations.push({ slot, component });
    },
    registerWsHandler() {},
  };
  let translations = null;
  if (options.withTranslations) {
    registry.registerTranslations = (catalogs) => {
      translations = catalogs;
    };
  }
  plugin.initialize(registry, host);
  const tree = harness.render(registrations[0].component);
  return { document, fetchCalls, harness, plugin, registrations, translations, tree, ui };
}

function sampleKandy(overrides = {}) {
  return Object.assign(
    {
      level: 12,
      stage: 2,
      archetype: 3,
      family: 4,
      biome: 2,
      lineage_seed: 99,
      appearance_seed: 1234,
      stage_name: "Drowsy Sporeling",
      progress_pct: 64.5,
      mood: "gloomy",
      temperament_band: "wary",
      scarred: true,
      flavor: "Visible in the ordinary card only.",
      award_seq: 8,
    },
    overrides,
  );
}

// makeRerenderableWidget — a small, self-contained React double that (unlike
// every other host mock in this file) actually persists useState/useRef
// across repeated calls to the returned KandyWidget function: useRef cells
// and useState cells are memoized by call order (exactly like real hook
// identity across renders) and setState really mutates its cell. This is
// the only way to drive openTokenGrotto/openTokenRoom/backToTokenHub/
// backFromTokenGrotto (plain closures, not exported pure functions) through
// a real multi-step visit and observe their effect on the focus-restore
// refs, instead of only pinning the source text with a regex.
function makeRerenderableWidget() {
  const refCells = [];
  const stateCells = [];
  let refCursor = 0;
  let stateCursor = 0;
  let Widget = null;
  const React = {
    Fragment: "Fragment",
    useEffect(effect) {
      effect();
    },
    useRef(initial) {
      const i = refCursor++;
      if (refCells.length <= i) refCells.push({ current: initial });
      return refCells[i];
    },
    useState(initial) {
      const i = stateCursor++;
      if (stateCells.length <= i) stateCells.push(typeof initial === "function" ? initial() : initial);
      return [
        stateCells[i],
        (next) => {
          stateCells[i] = typeof next === "function" ? next(stateCells[i]) : next;
        },
      ];
    },
  };
  return {
    React,
    registerComponent(slot, component) {
      Widget = component;
    },
    render() {
      refCursor = 0;
      stateCursor = 0;
      return Widget();
    },
  };
}

module.exports = { loadBundle, jsx, visit, textContent, findNode, renderTopbarWidget, sampleKandy, makeRerenderableWidget, makeDocument, makeHookHarness };
