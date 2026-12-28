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

console.log(
  "Learning content tests passed: 6 experiments and 4 projects satisfy their instructional contracts.",
);
