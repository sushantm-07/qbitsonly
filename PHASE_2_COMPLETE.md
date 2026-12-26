# Phase 2 curriculum status

Phase 2 contains three complete algorithm lessons. “Complete” means the intended introductory curriculum and browser interactions are present; it does not mean the learner has demonstrated mastery or that every research topic is covered.

## 2.1 Deutsch–Jozsa

- Teaches promise problems, oracle models, phase kickback, and interference.
- States the one-query ideal oracle result separately from circuit cost and practical usefulness.
- Uses a small experiment to compare constant and balanced functions.

## 2.2 Grover search

- Teaches marking, diffusion, amplitude amplification, and the effect of too many iterations.
- Gives the ideal query scaling of order `sqrt(N)` under an oracle model.
- Explains that state preparation, oracle construction, error correction, and strong classical alternatives affect end-to-end performance.
- Does not claim that VQE, QAOA, or Shor’s algorithm are applications of Grover search.

## 2.3 Shor period finding

- Separates the classical number-theory reduction from quantum order finding.
- Explains the role of modular arithmetic, the inverse quantum Fourier transform, continued fractions, and repeated trials.
- Describes the threat to RSA and elliptic-curve cryptography conditionally: a sufficiently large fault-tolerant quantum computer would run the relevant algorithms, but present browser demonstrations are not cryptanalytic capabilities.
- Directs security decisions toward current standards bodies instead of making hardware timeline predictions.

## Readiness for Phase 3

Before continuing, a learner should be able to:

- distinguish amplitudes from probabilities and classical mixtures;
- predict H, X, Z, CX, and measurement behavior in small circuits;
- explain Bell correlations without faster-than-light signalling;
- identify the oracle and baseline behind an algorithmic claim;
- explain why a mathematical advantage may not survive compilation, noise, data movement, and hardware overhead.

The [Phase 3 overview](phase3-coming-soon.html) is now available. It adds real-hardware constraints, noise, restricted error-correcting codes, fault-tolerance assumptions, VQE, QAOA, QML, software testing, and a simulator-friendly capstone.
