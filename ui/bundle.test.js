"use strict";

const assert = require("node:assert/strict");
const test = require("node:test");

test("the native entry registers Kandy with the host", () => {
  const registrations = [];
  globalThis.window = { registerKandevPlugin: (...args) => registrations.push(args) };
  try {
    require("./bundle.js");
    assert.deepEqual(registrations, [["kandev-plugin-kandy", require("./src/plugin.js").plugin]]);
  } finally {
    delete globalThis.window;
  }
});

require("./tests/grotto-model.js");
require("./tests/grotto-hoards.js");
require("./tests/grotto-navigation.js");
require("./tests/grotto-scenes.js");
require("./tests/topbar.js");
require("./tests/photo-booth.js");
require("./tests/photo-clipboard.js");
require("./tests/dialog.js");
require("./tests/care.js");
require("./tests/bond.js");
require("./tests/seasons.js");
require("./tests/speech.js");
require("./tests/motion.js");
require("./tests/appearance.js");
require("./tests/ancestors.js");
require("./tests/work.js");
require("./tests/sleep.js");
