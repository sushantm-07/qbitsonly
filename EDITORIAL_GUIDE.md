# QbitsOnly Editorial and Simulation Standard

QbitsOnly teaches established quantum computing with intuition first and mathematics introduced in context. It does not publish proprietary research, invention proposals, or private experimental work.

## Evidence labels

Use a visible label whenever a claim could otherwise be misunderstood:

- **Established principle** — standard quantum mechanics or a proven algorithmic result.
- **Demonstrated experiment** — an experimental result, with the system and conditions stated.
- **Theoretical result** — a mathematical advantage under named assumptions, not a hardware benchmark.
- **Engineering limitation** — a current constraint such as noise, connectivity, or data loading.
- **Active research** — an open, disputed, or problem-dependent question.
- **Educational model** — a simplified simulator designed to expose one idea rather than model hardware faithfully.

## Lesson pattern

Use **Predict → Experiment → Explain → Challenge** when interaction improves understanding:

1. Ask the learner to commit to a prediction.
2. Provide one controllable experiment with clear units and ranges.
3. Explain the result intuitively, then connect it to the mathematics.
4. End with a small, answerable challenge and feedback.

Every lesson should identify the question, explain relevant classical and quantum models, address a misconception, state practical limitations, include a self-test, and list authoritative sources.

Every lesson or module must also show prerequisites, estimated time, one clear
objective, the observable learner outcome, a worked example or diagram, one
activity, and a final **Recap and connection** that states what was learned and
names the next idea. Define every symbol before using it; do not assume that a
beginner already knows ket notation, complex numbers, bit order, modular
arithmetic, expectation values, or supervised-learning vocabulary.

## Claims and numbers

- Never describe a query-complexity advantage as a measured wall-clock speedup.
- Distinguish logical qubits from physical qubits.
- State assumptions around noise, oracle cost, state preparation, data loading, and classical baselines.
- Give the date, system, and experimental conditions for hardware figures.
- Do not use a universal physical-to-logical qubit ratio.
- Present quantum biology and quantum machine learning claims according to the strength of current evidence.
- Do not use qubit count alone to rank hardware. Name fidelity, connectivity,
  speed, loss, control, readout, and workload assumptions when they matter.
- For a quantum-advantage claim, name the task, accuracy target, cost metric,
  hardware conditions, and strongest available classical baseline.
- Describe post-quantum cryptography as classical cryptographic migration, not
  as evidence that present quantum computers can break deployed RSA.

## Interactive simulations

- Label every simplified simulation as an educational model.
- Keep inputs within documented ranges and display assumptions near the controls.
- Do not imply that browser-generated probabilities are measurements from quantum hardware.
- Prefer safe DOM construction with `textContent`, `createElement`, SVG, or Canvas. Do not use dynamic code execution or HTML injection.
- Make controls keyboard accessible and provide text alternatives for visual output.

## Sources

Prefer recognized university materials, foundational papers, NIST publications, and current official platform documentation. Link directly to the supporting source and review time-sensitive material during each content release.

For a current-research record, publish all of the following together:

1. Publication or standards date and the date QbitsOnly checked the evidence.
2. The system, task, metric, and conditions actually demonstrated.
3. Why the result matters at that scale.
4. What the result does **not** prove about scalability, usefulness, advantage,
   or deployment.
5. A primary paper or official standard. Treat roadmaps as plans, preprints as
   unreviewed work, and corrections as part of the record.
