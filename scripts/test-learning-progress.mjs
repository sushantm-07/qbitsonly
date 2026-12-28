import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import vm from "node:vm";

const source = await readFile(
  new URL("../js/learning-progress.js", import.meta.url),
  "utf8",
);
const context = vm.createContext({ console });
vm.runInContext(source, context);

const model = context.QbitsOnlyProgressModel;
assert.ok(model, "progress model should be exported for verification");
assert.equal(model.itemIds.length, 30);
assert.equal(model.checklistIds.length, 30);

const sanitized = model.sanitizeState({
  completed: ["lesson:phase0-0", "__proto__", "project:bell"],
  checklist: ["project:bell:build", "constructor", "unknown:step"],
  lastItem: "javascript:alert(1)",
  unexpected: "discard me",
});
assert.deepEqual(Array.from(sanitized.completed), [
  "lesson:phase0-0",
  "project:bell",
]);
assert.deepEqual(Array.from(sanitized.checklist), ["project:bell:build"]);
assert.equal(sanitized.lastItem, "");
assert.equal(Object.hasOwn(sanitized, "unexpected"), false);

const malformed = model.parseState("{not-json");
assert.deepEqual(Array.from(malformed.completed), []);
assert.deepEqual(Array.from(malformed.checklist), []);

const legacy = model.sanitizeLegacyPhase3(["3.0", "capstone", "constructor"]);
assert.deepEqual(Array.from(legacy), ["3.0", "capstone"]);

const summary = model.summaryFor(
  { completed: ["lesson:phase0-0", "experiment:first-qubit"] },
  ["3.0", "3.1", "invalid"],
);
assert.deepEqual(
  { completed: summary.completed, total: summary.total },
  { completed: 4, total: 30 },
);

console.log(
  "Learning progress tests passed: schema filtering, URL allowlisting, legacy import, and totals.",
);
