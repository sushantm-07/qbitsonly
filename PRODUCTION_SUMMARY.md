# QbitsOnly release status

This file previously made unconditional “production-ready” claims and described routes that no longer existed. Release readiness is now tracked by evidence instead of a label.

## Implemented

- Four connected curriculum phases, including the full Phase 3 advanced track and capstone.
- Dependency-free interactive labs with bounded inputs and explicit educational-model labels.
- Responsive navigation, keyboard-visible focus, reduced-motion handling, semantic controls, and text alternatives.
- Dedicated myth-versus-reality and privacy pages.
- Consent-aware optional analytics and a click-to-load restricted Quirk embed.
- Valid sitemap, executable introductory notebook, pinned development tools, and local automated validation.
- Editorial rules for evidence strength, scientific claims, simulations, and classical baselines.

## Required for each public release

- `npm test` and `git diff --check` pass on the release commit.
- Manual rendering is checked on the supported desktop and mobile browsers.
- Keyboard navigation, zoom, reduced motion, and lab error states are exercised.
- The deployed HTTPS/custom-domain behavior, console, third-party embed, privacy choice, and sitemap are verified.
- Time-sensitive external documentation and scientific claims are reviewed.

See [FINAL_SUMMARY.md](FINAL_SUMMARY.md) for the current upgrade record and [LAUNCH_CHECKLIST.md](LAUNCH_CHECKLIST.md) for the release checklist. A static site reduces server-side risk, but it does not eliminate client-side, dependency, privacy, content, hosting, or configuration risk.
