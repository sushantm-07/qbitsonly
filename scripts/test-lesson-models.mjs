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

// A reliable path record adds the two distinguishable single-path
// probabilities. The resulting smooth envelope is independent of separation
// in this symmetric educational model, while the coherent fringe curve is not.
const recordedAtFour = models.doubleSlitIntensity(0.2, 4, true);
const recordedAtEight = models.doubleSlitIntensity(0.2, 8, true);
closeTo(recordedAtFour, Math.exp(-2.2 * 0.2 * 0.2));
closeTo(recordedAtFour, recordedAtEight);
assert.notEqual(
  models.doubleSlitIntensity(0.2, 4, false),
  models.doubleSlitIntensity(0.2, 8, false),
  "coherent paths should retain slit-separation-dependent fringes",
);
assert.throws(
  () => models.doubleSlitIntensity(Number.NaN, 4, false),
  /finite numbers/i,
);

const axisStates = [
  { amplitudes: [1, 0, 0, 0], expected: [0, 0, 1] },
  { amplitudes: [0, 0, 1, 0], expected: [0, 0, -1] },
  {
    amplitudes: [Math.SQRT1_2, 0, Math.SQRT1_2, 0],
    expected: [1, 0, 0],
  },
  {
    amplitudes: [Math.SQRT1_2, 0, -Math.SQRT1_2, 0],
    expected: [-1, 0, 0],
  },
  {
    amplitudes: [Math.SQRT1_2, 0, 0, Math.SQRT1_2],
    expected: [0, 1, 0],
  },
  {
    amplitudes: [Math.SQRT1_2, 0, 0, -Math.SQRT1_2],
    expected: [0, -1, 0],
  },
];

axisStates.forEach(({ amplitudes, expected }) => {
  const point = models.blochCoordinatesFromAmplitudes(...amplitudes);
  closeTo(point.x, expected[0]);
  closeTo(point.y, expected[1]);
  closeTo(point.z, expected[2]);
  closeTo(point.x * point.x + point.y * point.y + point.z * point.z, 1, 1e-9);
});
assert.throws(
  () => models.blochCoordinatesFromAmplitudes(1, 0, 1, 0),
  /normalized state/i,
);

assert.ok(Object.isFrozen(models), "Lesson model API should be immutable");

console.log(
  "Lesson model tests passed: double-slit distributions, Bloch coordinates, Bell correlation and CHSH value.",
);
