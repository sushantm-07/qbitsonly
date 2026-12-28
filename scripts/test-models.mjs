import assert from "node:assert/strict";

await import("../js/phase3-labs.js");

const models = globalThis.QbitsOnlyPhase3;
assert.ok(models, "Phase 3 model API should be available");

const closeTo = (actual, expected, tolerance = 1e-10) => {
  assert.ok(
    Math.abs(actual - expected) <= tolerance,
    `Expected ${actual} to be within ${tolerance} of ${expected}`,
  );
};

const sumsToOne = (probabilities) => {
  probabilities.forEach((probability) => {
    assert.ok(probability >= -1e-12, "Probabilities must not be negative");
    assert.ok(probability <= 1 + 1e-12, "Probabilities must not exceed one");
  });
  closeTo(
    probabilities.reduce((total, probability) => total + probability, 0),
    1,
    1e-9,
  );
};

// Noise-channel reference cases.
let noise = models.noiseExperimentProbabilities("zero", "z", 0, 0, 0, 0, 0);
assert.deepEqual(noise.ideal, [1, 0]);
assert.deepEqual(noise.noisy, [1, 0]);
noise = models.noiseExperimentProbabilities("zero", "z", 0.5, 0, 0, 0, 0);
closeTo(noise.noisy[0], 0.5);
closeTo(noise.noisy[1], 0.5);
noise = models.noiseExperimentProbabilities("plus", "x", 0, 0.5, 0, 0, 0);
closeTo(noise.noisy[0], 0.5);
closeTo(noise.noisy[1], 0.5);

// A single bit flip is located and corrected for both logical codewords.
for (const logicalBit of [0, 1]) {
  for (const errorIndex of [-1, 0, 1, 2]) {
    const decoded = models.repetitionDecode(logicalBit, errorIndex);
    assert.equal(decoded.decoded, logicalBit);
    assert.equal(decoded.identified, errorIndex);
    assert.deepEqual(decoded.corrected, [logicalBit, logicalBit, logicalBit]);
  }
}

// The fault-tolerance explorer uses a documented toy 2d^2 - 1 patch count.
const faultEstimate = models.faultToleranceEstimate(
  3,
  1,
  100,
  0.001,
  0.01,
  0.1,
);
assert.equal(faultEstimate.patchData, 9);
assert.equal(faultEstimate.patchChecks, 8);
assert.equal(faultEstimate.layoutQubits, 17);
assert.equal(faultEstimate.belowAssumption, true);
assert.ok(faultEstimate.anyFailure > 0 && faultEstimate.anyFailure < 1);
const tinyFaultEstimate = models.faultToleranceEstimate(
  31,
  1,
  1,
  1e-9,
  0.01,
  1e-6,
);
assert.ok(
  tinyFaultEstimate.anyFailure > 0,
  "A representable tiny failure probability must not round down to zero",
);
closeTo(
  tinyFaultEstimate.anyFailure,
  tinyFaultEstimate.logicalPerCycle,
  tinyFaultEstimate.logicalPerCycle * 1e-9,
);
const justBelowThreshold = models.faultToleranceEstimate(
  3,
  1,
  1,
  0.009999,
  0.01,
  0.1,
);
assert.equal(justBelowThreshold.belowAssumption, true);
assert.throws(
  () => models.faultToleranceEstimate(3, 1, 100, 0.01, 0.01, 0.1),
  /not applicable at or above/i,
);
assert.throws(
  () => models.faultToleranceEstimate(3, 1, 100, 0.011, 0.01, 0.1),
  /not applicable at or above/i,
);

// H = -Z - 0.5X has ground energy -sqrt(1.25) at atan2(0.5, 1).
closeTo(models.vqeEnergy(Math.atan2(0.5, 1)), -Math.sqrt(1.25));
closeTo(models.vqeEnergy(0), -1);

// QAOA statevectors stay normalized; with gamma = 0 the distribution is uniform.
for (const [gamma, beta] of [
  [0, 0],
  [0, 0.73],
  [0.41, 0.29],
  [Math.PI, Math.PI / 4],
]) {
  const distribution = models.qaoaDistribution(gamma, beta);
  assert.equal(distribution.length, 16);
  sumsToOne(distribution);
  if (gamma === 0) {
    distribution.forEach((probability) => closeTo(probability, 1 / 16));
  }
}

const edges = [
  [0, 1],
  [1, 2],
  [2, 3],
  [3, 0],
  [0, 2],
];
assert.equal(
  Math.max(
    ...Array.from({ length: 16 }, (_, index) => models.cutValue(index, edges)),
  ),
  4,
);
const qaoaFixture = models.qaoaDistribution(0.7, 0.4);
closeTo(models.qaoaExpectedCut(qaoaFixture), 3.105934838005365);
closeTo(qaoaFixture[5], 0.1724997902871282);
closeTo(qaoaFixture[10], 0.1724997902871282);

// Feature states are normalized and the fidelity kernel is symmetric with K(x,x)=1.
const featureA = models.featureState(-0.4, 0.7);
const featureB = models.featureState(0.2, -0.6);
const featureNorm = featureA.real.reduce(
  (total, real, index) => total + real * real + featureA.imaginary[index] ** 2,
  0,
);
closeTo(featureNorm, 1);
closeTo(models.stateKernel(featureA, featureA), 1);
closeTo(
  models.stateKernel(featureA, featureB),
  models.stateKernel(featureB, featureA),
);
assert.equal(models.qmlPredict(0.45, 0.35, -1).label, 1);
assert.equal(models.qmlPredict(-0.45, -0.35, -1).label, 0);
closeTo(models.leaveOneOutAccuracy(models.qmlPredict), 1);
closeTo(models.leaveOneOutAccuracy(models.classicalPredict), 1);

// The safe mini-language prepares a Bell state and rejects non-allowlisted text.
const parsed = models.parseCircuit("H 0\nCX 0 1\nM ALL", 2);
assert.equal(parsed.measured, true);
const bell = models.simulateCircuit(parsed.operations, 2);
bell.probabilities.forEach((probability, index) => {
  closeTo(probability, index === 0 || index === 3 ? 0.5 : 0);
});
sumsToOne(bell.probabilities);
assert.throws(
  () => models.parseCircuit("H 0\nconsole.log('unsafe')", 2),
  /use only/i,
);
assert.throws(() => models.parseCircuit("CX 0 0", 2), /distinct qubits/i);

// Both capstone channels remain normalized and reproduce their ideal zero-noise case.
for (const circuit of ["x", "bell"]) {
  const ideal = models.capstoneDistribution(circuit, 0);
  const noisy = models.capstoneDistribution(circuit, 0.17);
  assert.deepEqual(ideal.noisy, ideal.ideal);
  sumsToOne(noisy.noisy);
}
const invertedX = models.mitigateCapstone(
  "x",
  ["0", "1"],
  new Map([
    ["0", 180],
    ["1", 820],
  ]),
  1000,
  0.1,
);
closeTo(invertedX.probabilities[0], 0.1);
closeTo(invertedX.probabilities[1], 0.9);
assert.equal(invertedX.retained, 1000);
const postselectedBell = models.mitigateCapstone(
  "bell",
  ["00", "01", "10", "11"],
  new Map([
    ["00", 425],
    ["01", 75],
    ["10", 75],
    ["11", 425],
  ]),
  1000,
  0.1,
);
assert.deepEqual(postselectedBell.probabilities, [0.5, 0, 0, 0.5]);
assert.equal(postselectedBell.retained, 850);
assert.throws(
  () => models.mitigateCapstone("unsupported", [], new Map(), 1, 0),
  /supported capstone circuit/i,
);

// The capstone report is deterministic, filters checklist IDs and keeps authored
// text inert if the downloaded Markdown is later rendered with HTML enabled.
const capstoneReportStudy = {
  circuit: "bell",
  errorRate: 0.1,
  shots: 1000,
  seed: 2039,
  labels: ["00", "01", "10", "11"],
  ideal: [0.5, 0, 0, 0.5],
  rawCounts: [425, 75, 75, 425],
  rawProbabilities: [0.425, 0.075, 0.075, 0.425],
  mitigatedProbabilities: [0.5, 0, 0, 0.5],
  rawTvd: 0.15,
  mitigatedTvd: 0,
  retained: 850,
};
const capstoneReport = models.buildCapstoneReport(
  capstoneReportStudy,
  ["step-1", "step-7", "step-99"],
  "This omits <script>alert('unsafe')</script> correlated noise.",
);
assert.match(capstoneReport, /Educational browser simulation/);
assert.match(capstoneReport, /Sampling seed: 2039/);
assert.match(capstoneReport, /Raw TVD from ideal: 0\.150/);
assert.match(capstoneReport, /850 \/ 1000/);
assert.match(capstoneReport, /Self-assessment \(2 of 7 complete\)/);
assert.doesNotMatch(capstoneReport, /<script>/);
assert.match(capstoneReport, /&lt;script&gt;/);
assert.throws(
  () =>
    models.buildCapstoneReport(
      { ...capstoneReportStudy, rawCounts: [425, 75, 75, 424] },
      [],
      "",
    ),
  /shot total/i,
);

console.log(
  "Model tests passed: noise, QEC, fault tolerance, VQE, QAOA, QML, circuit simulation, capstone, and report generation.",
);
