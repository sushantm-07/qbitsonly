# QbitsOnly interactive learning upgrade

Updated 26 December 2026.

## Outcome

QbitsOnly retains its static GitHub Pages architecture and existing visual identity while becoming a connected four-phase learning platform. The curriculum now uses a consistent **Predict → Experiment → Explain → Challenge** pattern, labels evidence and simplifications, and compares quantum ideas with honest classical baselines.

## Major changes

- Reworked the homepage around learner outcomes, prerequisites, phase status, and a complete route through Phase 3.
- Corrected and rebuilt Phases 0–2 with interactive labs for interference, coherent phase, measurement, single-qubit gates, Bell correlations, and algorithmic amplitude behavior.
- Replaced the Phase 3 placeholder at its existing URL with a hub, eight modules, nine interactive models, and a capstone.
- Added a dedicated myth-versus-reality page and corrected overstated claims about measurement, “parallel answers,” entanglement, quantum biology, QML, cryptography, and generalized speed.
- Added responsive navigation, skip links, visible focus, reduced motion, accessible labels, text alternatives, and clearer mobile layouts.
- Added a click-to-load sandboxed Quirk embed, a privacy notice, and consent-aware optional analytics.
- Repaired local routes, glossary links, 404 paths, sitemap data, and the introductory notebook.
- Added repository validation, pinned development tooling, editorial standards, and evidence-based deployment guidance.

## Phase 3 modules

1. From Simulator to Real Hardware
2. Noise and Decoherence
3. Quantum Error Correction
4. Fault-Tolerant Quantum Computing
5. Variational Quantum Eigensolver
6. Quantum Approximate Optimization Algorithm
7. Quantum Machine Learning
8. Quantum Software Engineering
9. Noise-Aware Circuit Study capstone

The labs cover ideal/noisy Bell outcomes, Pauli-channel diagnostics, three-qubit repetition decoding, assumption-driven fault-tolerance estimates, a one-qubit VQE Hamiltonian, exact four-qubit QAOA with brute-force comparison, a small quantum-kernel classifier with a centroid baseline, a validated circuit mini-language, and capstone mitigation/postselection.

## Verification model

`npm test` performs static site, JavaScript, notebook, secret-pattern, and CSS checks. Manual rendered-browser verification remains a separate release requirement; see [LAUNCH_CHECKLIST.md](LAUNCH_CHECKLIST.md) and [DEPLOYMENT.md](DEPLOYMENT.md).

No lesson claims that a browser lab is quantum hardware or that these toy examples demonstrate practical quantum advantage. Live hardware remains an optional extension because it requires provider access, current calibration context, and external service terms.
