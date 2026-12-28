# QbitsOnly

QbitsOnly is a free, open-source learning site for quantum computing. It moves from quantum foundations to gates and algorithms, then beyond ideal circuits into noise, error correction, hybrid algorithms, and quantum software engineering.

The site is intentionally a lightweight static project: semantic HTML, CSS, and dependency-free browser JavaScript. No build step, account, or backend is required.

## What learners can do

- Follow Phases 0–3 in order, with clear prerequisites and outcomes.
- Use the **Predict → Experiment → Explain → Challenge** pattern throughout the lessons.
- Run local educational simulations for interference, phase, gates, Bell correlations, Grover amplification, noise channels, error correction, VQE, QAOA, quantum kernels, and circuit testing.
- Learn a visual circuit simulator through six guided experiments, then complete one of four small projects.
- Save completion and resume locally without creating an account; progress stores no personal information.
- Compare quantum models with appropriate classical baselines.
- Read evidence labels that distinguish established results, engineering limits, and active research.
- Read dated research records that separate what an experiment demonstrated from what it does not prove.
- Review common misconceptions on the dedicated myth-versus-reality page.

Browser simulations are labelled educational models. They do not claim to execute on quantum hardware or demonstrate practical quantum advantage.

## Learning path

- **Phase 0 — Foundations:** scientific models, probability, interference, measurement, and quantum phenomena in nature.
- **Phase 1 — Qubits and circuits:** statevectors, phase, single-qubit gates, entanglement, and a guided circuit lab.
- **Phase 2 — Algorithms:** Deutsch–Jozsa, Grover search, and Shor period finding, including honest complexity assumptions.
- **Phase 3 — Beyond the ideal circuit:** hardware constraints, noise, error correction, fault tolerance, VQE, QAOA, QML, software engineering, and a capstone.
- **Research today:** current hardware, error-correction, advantage, simulation, sensing, networking, and post-quantum evidence with explicit limitations.

Start at [qbitsonly.com](https://qbitsonly.com) or open `index.html` from a local server.

## Local development

Requirements:

- Python 3 for the simplest local server.
- Node.js 18 or newer only for repository validation and formatting.

```bash
git clone https://github.com/sushantm-07/qbitsonly.git
cd qbitsonly
npm ci
npm start
```

Open `http://localhost:8000`.

Run the repository checks before submitting a change:

```bash
npm test
npm run test:browser
npm run check:external-links
```

`npm test` checks local links and fragments, page metadata, duplicate IDs, form
labels, iframe restrictions, unsafe browser sinks, JavaScript syntax, notebook
JSON, accidental credentials, learning-content contracts, progress-state
filtering, numerical models, and CSS rules. The optional browser journey needs
Chrome or Chromium and exercises all pages at mobile, tablet, and desktop
widths. The external-link check performs a network request and reports
publisher bot restrictions separately from genuinely broken links.

## Project structure

```text
qbitsonly/
├── index.html                 # Home and complete learning path
├── simulator-guide.html       # Six guided circuit experiments
├── projects.html              # Four beginner-to-intermediate projects
├── research.html              # Dated research evidence and maturity guide
├── myths.html                 # Myth-versus-reality reference
├── quantum-nature.html        # Evidence-aware quantum nature lesson
├── phase3-coming-soon.html    # Phase 3 overview (legacy URL retained)
├── phase3/                    # Eight Phase 3 modules and capstone
├── lessons/                   # Phases 0–2 lessons
├── css/                       # Shared and lab-specific styles
├── js/                        # Shared behavior and simulation engines
├── notebooks/                 # Executable dependency-free introduction
├── scripts/                   # Repository validation
├── privacy.html               # Analytics and local-storage disclosure
├── UPGRADE_AUDIT.md           # Pre-implementation learning-platform audit
├── BACKEND_READINESS.md       # Conditions that would justify a future API
└── EDITORIAL_GUIDE.md         # Scientific and simulation standards
```

## Content and code standards

- Use established public science and cite authoritative sources.
- Separate query complexity from wall-clock performance.
- State assumptions about noise, oracles, state preparation, data loading, and classical comparison.
- Never imply a browser sample came from physical hardware.
- Use semantic controls, keyboard-visible focus, reduced-motion support, and text alternatives.
- Construct dynamic output with safe DOM APIs such as `textContent` and `createElement`; do not evaluate learner input.

See [EDITORIAL_GUIDE.md](EDITORIAL_GUIDE.md), [CONTRIBUTING.md](CONTRIBUTING.md), and [BACKEND_READINESS.md](BACKEND_READINESS.md) before adding a lesson, simulation, or server-side feature.

## Deployment

The production domain is configured by `CNAME` for GitHub Pages. See [DEPLOYMENT.md](DEPLOYMENT.md) for the deployment checklist, HTTPS guidance, custom-domain notes, and post-deploy tests.

Analytics is optional and consent-aware. See [ANALYTICS_SETUP.md](ANALYTICS_SETUP.md) and [privacy.html](privacy.html).

## License and acknowledgements

QbitsOnly is released under the [MIT License](LICENSE). The optional circuit playground embeds [Quirk](https://algassert.com/quirk) by Craig Gidney in a restricted iframe. External source links remain the property of their respective authors and publishers.

Contributions and corrections are welcome through [GitHub issues and pull requests](https://github.com/sushantm-07/qbitsonly).
