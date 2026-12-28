import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";

const simulator = await readFile(
  new URL("../simulator-guide.html", import.meta.url),
  "utf8",
);
const projects = await readFile(
  new URL("../projects.html", import.meta.url),
  "utf8",
);
const phaseZeroDoubleSlit = await readFile(
  new URL("../lessons/phase0-0.html", import.meta.url),
  "utf8",
);
const phaseOneBloch = await readFile(
  new URL("../lessons/phase1-1.html", import.meta.url),
  "utf8",
);
const lessonLabs = await readFile(
  new URL("../js/lesson-labs.js", import.meta.url),
  "utf8",
);
const homepage = await readFile(
  new URL("../index.html", import.meta.url),
  "utf8",
);
const glossary = await readFile(
  new URL("../glossary.html", import.meta.url),
  "utf8",
);
const myths = await readFile(new URL("../myths.html", import.meta.url), "utf8");
const measurementLab = await readFile(
  new URL("../lessons/phase1-lab.html", import.meta.url),
  "utf8",
);
const phaseZeroAmplitude = await readFile(
  new URL("../lessons/phase0-1.html", import.meta.url),
  "utf8",
);
const phaseOneEntanglement = await readFile(
  new URL("../lessons/phase1-3.html", import.meta.url),
  "utf8",
);
const phaseThreeFaultTolerance = await readFile(
  new URL("../phase3/module-3-3.html", import.meta.url),
  "utf8",
);
const research = await readFile(
  new URL("../research.html", import.meta.url),
  "utf8",
);

const lessonContractRoutes = [
  "lessons/phase0-0.html",
  "lessons/phase0-1.html",
  "lessons/phase0-2.html",
  "lessons/phase0-3.html",
  "lessons/phase1-1.html",
  "lessons/phase1-2.html",
  "lessons/phase1-3.html",
  "lessons/phase1-lab.html",
  "lessons/phase2-1.html",
  "lessons/phase2-2.html",
  "lessons/phase2-3.html",
  "phase3/module-3-0.html",
  "phase3/module-3-1.html",
  "phase3/module-3-2.html",
  "phase3/module-3-3.html",
  "phase3/module-3-4.html",
  "phase3/module-3-5.html",
  "phase3/module-3-6.html",
  "phase3/module-3-7.html",
  "phase3/capstone.html",
];
const lessonContracts = await Promise.all(
  lessonContractRoutes.map(async (route) => [
    route,
    await readFile(new URL(`../${route}`, import.meta.url), "utf8"),
  ]),
);

function normalizedText(source) {
  return source
    .replace(/<[^>]*>/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

const phaseZeroText = normalizedText(phaseZeroDoubleSlit);
const phaseOneText = normalizedText(phaseOneBloch);
const homepageText = normalizedText(homepage);
const mythsText = normalizedText(myths);
const measurementLabText = normalizedText(measurementLab);
const phaseZeroAmplitudeText = normalizedText(phaseZeroAmplitude);
const phaseOneEntanglementText = normalizedText(phaseOneEntanglement);
const phaseThreeFaultToleranceText = normalizedText(phaseThreeFaultTolerance);
const researchText = normalizedText(research);

function escapeRegExp(value) {
  return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

function learningItem(source, id) {
  const article = source.match(
    new RegExp(
      `<article\\b[^>]*data-learning-item=["']${escapeRegExp(
        id,
      )}["'][^>]*>[\\s\\S]*?<\\/article>`,
      "i",
    ),
  )?.[0];
  assert.ok(article, `${id} should have one learning-item article`);
  return article;
}

function assertHeadings(article, id, headings) {
  headings.forEach((heading) => {
    assert.match(
      article,
      new RegExp(
        `<h[2-4][^>]*>\\s*${escapeRegExp(heading)}\\s*<\\/h[2-4]>`,
        "i",
      ),
      `${id} should include the “${heading}” section`,
    );
  });
}

const experimentIds = [
  "experiment:first-qubit",
  "experiment:interference",
  "experiment:entanglement",
  "experiment:basis",
  "experiment:grover",
  "experiment:noise",
];
const experimentHeadings = [
  "Objective",
  "Initial circuit",
  "Prediction question",
  "Step-by-step simulator instructions",
  "Expected output",
  "Physics explanation",
  "Modification exercise",
  "Challenge question",
  "Common mistakes",
  "Record your progress",
];

experimentIds.forEach((id) => {
  const article = learningItem(simulator, id);
  assertHeadings(article, id, experimentHeadings);
  assert.match(article, /\bdata-quiz\b/i, `${id} should include a quiz`);
  assert.match(
    article,
    new RegExp(`data-progress-toggle=["']${escapeRegExp(id)}["']`, "i"),
    `${id} should include its completion control`,
  );
  assert.equal(
    [...article.matchAll(/\bdata-progress-step=/gi)].length,
    3,
    `${id} should include three experiment checklist steps`,
  );
});

assert.match(
  simulator,
  /add a qubit[\s\S]{0,180}unused lower row/i,
  "simulator onboarding should explain how to add a qubit wire",
);
assert.match(
  simulator,
  /remove every gate[\s\S]{0,140}empty row is inactive/i,
  "simulator onboarding should explain how to remove a qubit wire",
);
assert.match(
  simulator,
  /CX\|00⟩ = \|00⟩[\s\S]{0,220}CNOT alone\s+does not always entangle/i,
  "entanglement guidance should show why CNOT is conditional",
);
assert.match(
  simulator,
  /local result stays 50\/50[\s\S]{0,320}classical\s+communication/i,
  "entanglement guidance should explain the no-signalling mechanism",
);
assert.match(
  simulator,
  /Z leaves \|0⟩ exactly unchanged/i,
  "phase-noise guidance should describe Z|0⟩ precisely",
);
assert.match(
  simulator,
  /top-to-bottom wire order, \|q0 q1⟩/i,
  "Grover guidance should declare its bit-order convention",
);

const projectIds = [
  "project:interference",
  "project:bell",
  "project:grover",
  "project:noise",
];
const projectHeadings = [
  "Prerequisites",
  "Objective",
  "Circuit diagram",
  "Steps",
  "Expected result",
  "Explanation",
  "Common mistakes",
  "Independent challenge",
  "Project progress",
];

projectIds.forEach((id) => {
  const article = learningItem(projects, id);
  assertHeadings(article, id, projectHeadings);
  assert.match(
    article,
    new RegExp(`data-progress-toggle=["']${escapeRegExp(id)}["']`, "i"),
    `${id} should include its completion control`,
  );
  assert.equal(
    [...article.matchAll(/\bdata-progress-step=/gi)].length,
    3,
    `${id} should include three project checklist steps`,
  );
});

assert.match(
  projects,
  /learning exercise[\s\S]{0,220}quantum[- ]advantage/i,
  "projects should distinguish learning exercises from practical advantage",
);
assert.match(
  projects,
  /symmetric readout-bit flip model/i,
  "the noise project should name one specific error model",
);
assert.match(
  projects,
  /not a physical X channel/i,
  "the noise project should distinguish readout errors from physical X noise",
);
assert.doesNotMatch(
  projects,
  /bit\/readout/i,
  "the noise project should not conflate physical and readout errors",
);

assert.match(
  phaseZeroText,
  /screen is a detector in both versions[\s\S]{0,260}one localized detection/i,
  "Phase 0.0 should distinguish one localized event from the many-run distribution",
);
assert.match(
  phaseZeroText,
  /Both slits open, no reliable path record[\s\S]{0,500}Both slits open, left\/right path recorded/i,
  "Phase 0.0 should explain both double-slit arrangements",
);
assert.match(
  phaseZeroText,
  /A\. No which-path detector[\s\S]{0,7000}B\. Left\/right path recorded[\s\S]{0,7000}C\. Compare the final distributions/i,
  "Phase 0.0 should include the responsive three-panel comparison",
);
assert.match(
  phaseZeroText,
  /water ripples overlap[\s\S]{0,300}not literally a water wave/i,
  "the ripple analogy should be followed immediately by its limitation",
);
assert.match(
  phaseZeroText,
  /physical[\s\S]{0,40}left[\s\S]{0,40}right[\s\S]{0,40}record/i,
  "Phase 0.0 should describe a physical left or right detector record",
);
assert.match(
  phaseZeroText,
  /operational update[\s\S]{0,160}called collapse[\s\S]{0,220}Interpretations/i,
  "Phase 0.0 should distinguish the collapse rule from interpretation",
);
assert.match(
  phaseZeroText,
  /does not generate particle-by-particle dots[\s\S]{0,100}track trajectories/i,
  "the double-slit lab should disclose the probability-curve model boundary",
);
assert.doesNotMatch(
  phaseZeroText,
  /measurement changes reality|forces (?:the particle|nature) to choose|goes through both slits simultaneously/i,
  "Phase 0.0 should not restore removed metaphysical or trajectory claims",
);
assert.match(
  lessonLabs,
  /leftPathProbability \+ rightPathProbability/,
  "the recorded-path model should add distinguishable-path probabilities",
);
assert.doesNotMatch(
  lessonLabs,
  /particle-like distribution/i,
  "the lab readout should not use an inaccurate wave-versus-particle binary",
);

["|0⟩", "|1⟩", "|+⟩", "|−⟩", "|+i⟩", "|−i⟩"].forEach((label) => {
  assert.ok(
    phaseOneBloch.includes(label),
    `the Bloch lesson should label ${label}`,
  );
});
assert.match(
  phaseOneText,
  /P\(0\) = cos²\(θ\/2\)[\s\S]{0,100}P\(1\) = sin²\(θ\/2\)/i,
  "the Bloch lesson should explain Z-basis probabilities from the polar angle",
);
assert.match(
  phaseOneText,
  /surface represents a pure state up to global[\s\S]{0,120}Mixed single-qubit states sit inside/i,
  "the Bloch lesson should scope surface and interior states",
);
assert.match(
  phaseOneText,
  /Example: X is a half-turn about x[\s\S]{0,1300}Before[\s\S]{0,600}Apply X[\s\S]{0,600}After/i,
  "the Bloch lesson should show an explicit gate before/after rotation",
);
assert.match(
  phaseOneText,
  /Prepare → transform and interfere → measure[\s\S]{0,2500}One run returns one classical outcome/i,
  "the Bloch lesson should include the three-stage algorithm diagram",
);
assert.match(
  phaseOneText,
  /does not print[\s\S]{0,100}every amplitude[\s\S]{0,100}every possible answer/i,
  "the algorithm explanation should state what measurement cannot reveal",
);
assert.doesNotMatch(
  phaseOneText,
  /measurement destroys (?:the )?state|every gate is literally a physical spinning sphere/i,
  "the Bloch lesson should avoid removed measurement and literal-rotation claims",
);

assert.match(
  homepageText,
  /Superposition or Mixture\?[\s\S]{0,160}Coherence versus ordinary uncertainty/i,
  "the homepage should use the current Phase 0.1 title and summary",
);
assert.match(
  homepageText,
  /A Qubit Is Not a Faster Bit[\s\S]{0,160}state-space size alone is not a speedup/i,
  "the homepage should summarize Phase 0.2 accurately",
);
assert.match(
  glossary,
  /Classical mixture[\s\S]{0,700}phase0-1\.html/i,
  "the classical-mixture glossary entry should link to Phase 0.1",
);
assert.match(
  glossary,
  /Interference[\s\S]{0,700}phase0-0\.html/i,
  "the interference glossary entry should link to Phase 0.0",
);
assert.match(
  mythsText,
  /designed physical[\s\S]{0,180}Uncontrolled environmental[\s\S]{0,100}decoherence/i,
  "the myths page should distinguish measurement from environmental decoherence",
);
assert.doesNotMatch(
  measurementLabText,
  /helps or destroys\s+interference/i,
  "the mid-circuit lesson outcome should not say measurement simply destroys interference",
);

for (const [route, source] of lessonContracts) {
  const text = normalizedText(source);
  for (const field of ["Time", "Prerequisites", "Objective", "Outcome"]) {
    assert.match(
      text,
      new RegExp(`\\b${field}\\b`, "i"),
      `${route} should declare ${field.toLowerCase()}`,
    );
  }
  assert.match(
    source,
    /data-lab=|data-quiz|class=["'][^"']*(?:lab-panel|p3-lab|exercise-box|p3-self-test)/i,
    `${route} should include a guided activity or self-test`,
  );
  assert.match(
    text,
    /Sources and further learning|Sources and further study|Authoritative sources/i,
    `${route} should include authoritative sources`,
  );
  assert.match(
    text,
    /Recap and connection/i,
    `${route} should end with an explicit recap and connection`,
  );
  assert.match(
    source,
    /aria-label=["']Lesson navigation["']/i,
    `${route} should include lesson navigation`,
  );
}

assert.match(
  homepageText,
  /Experiments[\s\S]{0,120}Amplitudes &amp; probability[\s\S]{0,160}Qubits &amp; measurement[\s\S]{0,160}Phase &amp; interference[\s\S]{0,160}Gates &amp; circuits[\s\S]{0,160}Entanglement[\s\S]{0,160}Algorithms[\s\S]{0,160}Noisy devices[\s\S]{0,160}Error correction[\s\S]{0,160}Research &amp; applications/i,
  "the homepage should expose the complete connected learning chain",
);
assert.match(
  phaseZeroAmplitudeText,
  /Probability comes after amplitude[\s\S]{0,900}squared magnitude/i,
  "Phase 0.1 should distinguish amplitudes from outcome probabilities",
);
assert.match(
  phaseZeroAmplitudeText,
  /ket psi[\s\S]{0,700}relative phase angle/i,
  "Phase 0.1 should define its beginner notation before relying on it",
);
assert.match(
  phaseOneEntanglementText,
  /0 → \+1 and 1 → −1[\s\S]{0,500}P\(same[\s\S]{0,120}P\(different/i,
  "Phase 1.3 should define CHSH outcome encoding and the correlator",
);
assert.match(
  phaseOneEntanglement,
  /class=["'][^"']*circuit-diagram/i,
  "Phase 1.3 should include an accessible two-wire Bell circuit",
);
assert.match(
  phaseThreeFaultToleranceText,
  /From physical faults to protected logical information[\s\S]{0,500}Physical layer[\s\S]{0,500}Syndrome extraction[\s\S]{0,500}Classical decoding[\s\S]{0,500}Logical layer/i,
  "fault tolerance should show the physical-to-logical protection flow",
);
assert.match(
  phaseThreeFaultToleranceText,
  /no universal physical-to-logical qubit ratio/i,
  "fault tolerance should reject a universal physical-to-logical ratio",
);

assert.match(
  researchText,
  /Checked 28 December 2026/i,
  "research evidence should display its review date",
);
assert.equal(
  [...research.matchAll(/<article\b[^>]*\bresearch-record\b/gi)].length,
  7,
  "research page should include seven dated evidence records",
);
for (const record of research.matchAll(
  /<article\b[^>]*\bresearch-record\b[^>]*>([\s\S]*?)<\/article>/gi,
)) {
  const recordText = normalizedText(record[1]);
  assert.match(
    recordText,
    /What was (?:done|established)/i,
    "each research record should say what was demonstrated or established",
  );
  assert.match(
    recordText,
    /Why it matters/i,
    "each research record should explain significance",
  );
  assert.match(
    recordText,
    /What it does not prove/i,
    "each research record should state its limitation",
  );
  assert.match(
    record[1],
    /<time\b[^>]*datetime=/i,
    "each research record should include a machine-readable date",
  );
  assert.match(
    record[1],
    /https:\/\//i,
    "each research record should link to an authoritative source",
  );
}

console.log(
  "Learning content tests passed: experiments, projects, all 20 lessons/modules, beginner bridges, research evidence and site-wide wording satisfy their instructional contracts.",
);
