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

console.log(
  "Model tests passed: noise, QEC, fault tolerance, VQE, QAOA, QML, circuit simulation, and capstone.",
);
