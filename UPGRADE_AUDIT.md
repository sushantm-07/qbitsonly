# QbitsOnly Interactive Learning Upgrade Audit

Audit date: 2026-12-28

## Existing learning journey

QbitsOnly already has a coherent static learning path:

1. Phase 0 resets classical intuitions through interference, superposition,
   measurement and the distinction between a qubit and a faster bit.
2. Phase 1 introduces the Bloch sphere, gates, phase, Bell states and a
   measurement-timing lab.
3. Phase 2 applies interference to Deutsch–Jozsa, Grover search and period
   finding.
4. Phase 3 compares ideal circuits with noisy devices, then introduces error
   correction, fault tolerance, hybrid algorithms, software engineering and a
   noise-aware capstone.

The homepage reaches every public page. The site currently contains 29 HTML
pages, 11 foundation learning experiences, 9 Phase 3 experiences and 19
first-party interactive labs.

## What is already working well

- The project is static HTML, CSS and browser-side JavaScript and deploys on
  GitHub Pages without a server.
- Foundation lessons consistently use a predict, experiment, explain and
  challenge loop, with a quiz and published sources.
- Phase 3 modules include interactive models, self-tests, references and manual
  completion tracking.
- Scientific claims already distinguish ideal models, finite sampling, noisy
  hardware, demonstrated results and practical advantage.
- The existing Bell, CHSH, Grover, noise, error-correction, VQE, QAOA, QML and
  capstone models have automated mathematical tests.
- Navigation, canonical metadata, internal links, fragments, accessible names,
  external-tab protections and sitemap coverage are validated automatically.
- The optional Quirk embed is isolated in a sandbox, has no URL until the
  learner opts in, sends no referrer and retains a direct new-tab fallback.
- Desktop and mobile navigation, keyboard controls, reduced-motion behavior and
  no-JavaScript fallbacks already provide a sound base for incremental work.

## Problems found

### Learning and practice gaps

- There is no simulator onboarding course. The Playground is a useful lab
  directory, but it assumes the learner already knows how to place gates,
  follow time order and read results.
- There is no central beginner-project page. The advanced capstone is strong,
  but learners cannot yet see a clear bridge from a lesson to four small,
  independent projects.
- Foundation lessons and simulator experiments have no completion indicators.
  Phase 3 progress is stored separately and cannot power a homepage summary.
- There is no resume-learning action, no site-wide progress reset and no visible
  explanation when browser storage is unavailable.
- Lesson-to-practice links point to a generic Playground rather than the most
  relevant guided simulator experiment.

### Homepage and navigation gaps

- The hero has a good beginner start but no distinct route for a learner who
  already knows the basics.
- The complete course map appears well below the hero, and there is no returning
  learner dashboard.
- The primary navigation exposes secondary editorial content but does not expose
  the requested Simulator and Projects routes.
- The first homepage explanation introduces amplitude notation before defining
  its symbols, which is slightly too abrupt for a complete beginner.

### Consistency and architecture gaps

- Phase 3 completion storage is defensive but private to its script. A new
  site-wide progress layer must validate stored identifiers and interoperate
  with that existing data without collecting personal information.
- Simulator activity inside the cross-origin Quirk frame cannot be inspected.
  Completion must therefore be learner-confirmed through first-party
  checklists, not inferred from the iframe.
- New public pages must be added to both sitemaps, the shared navigation
  generator and its validation contract.

## Incremental implementation decision

The upgrade will preserve the current lesson pages and interactive models. It
will add a simulator guide, a project hub and one reusable browser-progress
module; surface those routes in shared navigation; add a homepage resume card;
and connect each foundation lesson to relevant practice. No framework, backend,
database, account system or new runtime dependency is warranted.

## Baseline verification

Before implementation, the following all passed:

- `npm test`
- `npm run format:check`
- `npm audit --audit-level=low` (zero reported vulnerabilities)
- `git diff --check`
