# QbitsOnly Beginner-First and Research Upgrade Audit

Audit and implementation date: 2026-12-28

## Repository and deployment state inspected

- The production site is a static GitHub Pages project: semantic HTML, shared
  CSS, and dependency-free browser JavaScript. No framework or backend is
  required for this upgrade.
- The public deployment and the `main` branch matched before implementation.
- Earlier commits contained a genuine Phase 3 placeholder. The current
  `phase3-coming-soon.html` is a complete overview whose legacy URL is retained
  intentionally; it should not be replaced by the old placeholder.
- Baseline checks passed before editing: `npm test`, `npm run format:check`, and
  `git diff --check`.
- Existing lesson simulations, progress storage, privacy controls, navigation,
  responsive behavior, and evidence-aware explanations were sound foundations
  to preserve.

## Learning path found

The curriculum already moved through four useful stages:

1. Phase 0: double-slit evidence, amplitudes, mixtures, qubits, and measurement.
2. Phase 1: Bloch-sphere intuition, phase, gates, entanglement, and a
   measurement-timing lab.
3. Phase 2: Deutsch–Jozsa, Grover, and Shor with problem-specific complexity
   assumptions.
4. Phase 3: real-device constraints, noise, error correction, fault tolerance,
   hybrid methods, software engineering, and a capstone.

The important ideas were present, but the chain between them was implicit. The
homepage now makes the dependency path explicit:

> experiments → amplitudes and probability → qubits and measurement → phase and
> interference → gates and circuits → entanglement → algorithms → noisy devices
> → error correction → research and applications

## Priority gaps identified before implementation

### Beginner explanation gaps

- Phase 0.1 used ket notation, complex phase, and amplitudes before defining all
  symbols or contrasting amplitude with ordinary probability.
- Phase 0.2 could read like the next mathematical dependency even though it is
  better used as a short claim-checking interlude.
- Phase 1.3 introduced two-qubit bitstrings, tensor products, control/target
  order, and CHSH notation too quickly and used a one-line circuit shorthand.
- Modular arithmetic and supervised-learning vocabulary needed short primers at
  their point of use.
- Lessons had strong activities and sources but lacked a consistently named
  recap that connected each page to the next concept.

### Scientific and editorial gaps

- “Wave–particle duality” and “real applications” headings could imply sharper
  binaries or greater maturity than the underlying evidence supports.
- A few statements needed tighter scope: projective measurement, Bell tests,
  ignored mid-circuit records, circuit width before hardware mapping, and CHSH
  outcome encoding.
- Physical and logical qubits were explained in prose but lacked the requested
  visual flow and universal-ratio warning.
- The glossary lacked the Born rule, measurement basis, physical/logical qubits,
  fault tolerance, Hamiltonians, quantum sensing, and quantum networking.

### Current research gap

- The site had careful generic status cards but no dated “Quantum Research
  Today” destination.
- Recent hardware, error-correction, benchmark, simulation, sensing, networking,
  and post-quantum results needed a consistent structure: what was done, why it
  matters, what it does not prove, publication date, evidence-check date, and a
  primary or official source.

### Validation and security gaps

- Content tests sampled a few pages rather than enforcing the lesson contract
  across every lesson and module.
- The browser journey hard-coded the old page count.
- The repository’s external-link checker could follow a repository-supplied URL
  toward a private or loopback destination. Although this is a local developer
  tool rather than a public server, untrusted contributions made it a low-risk
  blind-SSRF surface.

## Implementation decisions

- Preserve the existing architecture, simulations, progress model, privacy
  behavior, and legacy Phase 3 URL.
- Add `research.html` as a dated evidence guide based on primary papers and
  official standards checked on 28 December 2026.
- Repair the smallest prerequisite bridges in the existing lessons rather than
  introducing a parallel curriculum.
- Add explicit recap-and-connection blocks to every Phase 0–3 lesson/module.
- Add responsive, text-equivalent diagrams for the two-wire Bell circuit and
  physical-qubit → syndrome/decode → logical-qubit flow.
- Expand shared navigation, sitemaps, glossary, editorial policy, and automated
  content contracts to include the new research route.
- Keep all browser interactions first-party and static. No account, email
  capture, database, or new runtime dependency is justified.

## Research source policy used

- Prefer peer-reviewed primary papers and official NIST/NQCC/IBM documentation.
- Record both result dates and the page’s evidence-check date.
- Do not rank hardware by qubit count alone.
- Distinguish physical from logical qubits and a benchmark from useful
  end-to-end advantage.
- Treat roadmaps as plans, preprints as unreviewed, and author corrections as
  part of the evidence record.

## Deliberate boundaries

- QbitsOnly does not predict a date for a useful fault-tolerant computer.
- It does not claim current broad practical advantage in chemistry,
  optimization, or machine learning.
- It does not publish a universal physical-to-logical qubit ratio.
- Browser models remain educational simulations, never hardware evidence.
- Research pages require periodic editorial review because current status,
  software interfaces, standards, and classical baselines can change.
