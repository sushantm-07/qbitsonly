import assert from "node:assert/strict";

await import("../js/lesson-labs.js");

const models = globalThis.QbitsOnlyLessonModels;
assert.ok(models, "Lesson model API should be available");

const closeTo = (actual, expected, tolerance = 1e-12) => {
  assert.ok(
    Math.abs(actual - expected) <= tolerance,
    `Expected ${actual} to be within ${tolerance} of ${expected}`,
  );
};

// |Phi+> correlations for axes in the X-Z plane.
closeTo(models.bellCorrelation(0, 0), 1);
closeTo(models.bellCorrelation(0, 90), 0);
closeTo(models.bellCorrelation(0, 180), -1);
closeTo(models.bellCorrelation(-45, 315), 1);

// The default CHSH settings attain the ideal quantum maximum for this sign convention.
const idealChsh = models.chshValue(0, 90, 45, -45);
closeTo(idealChsh, 2 * Math.SQRT2);
closeTo(models.chshValue(0, 0, 0, 0), 2);

assert.throws(() => models.bellCorrelation(Number.NaN, 0), /finite numbers/i);
assert.throws(
  () => models.chshValue(0, 90, Number.POSITIVE_INFINITY, -45),
  /finite numbers/i,
);

assert.ok(Object.isFrozen(models), "Lesson model API should be immutable");

console.log("Lesson model tests passed: Bell correlation and CHSH value.");
