# QbitsOnly release checklist

Do not pre-check an item because a previous release passed. Complete this list against the exact commit and deployed URL being released.

## Automated checks

- [ ] `npm ci` completes from the committed lockfile.
- [ ] `npm test` passes.
- [ ] `npm run format:check` passes, or intentional formatting exceptions are documented.
- [ ] `git diff --check` reports no whitespace errors.
- [ ] No secrets, private datasets, environment files, or unpublished research are present.

## Scientific and editorial review

- [ ] New claims follow `EDITORIAL_GUIDE.md` and cite authoritative sources.
- [ ] Established results, experiments, theory, limitations, and active research are distinguished.
- [ ] Complexity claims name the problem, model, oracle, and relevant assumptions.
- [ ] Browser output is labelled simulation, not hardware measurement.
- [ ] Noise and error-correction models state what they omit.
- [ ] QML and optimization content includes a meaningful classical baseline.
- [ ] Cryptography guidance points to current standards rather than a guessed hardware timeline.

## Interaction and accessibility

- [ ] Header and Phase 3 navigation work with keyboard, pointer, and touch.
- [ ] Escape closes open menus and focus remains visible.
- [ ] Skip links reach the main content.
- [ ] Every form control has an accessible name and useful error feedback.
- [ ] Canvas/SVG results have accessible names and a textual explanation.
- [ ] Labs work at their default, minimum, maximum, and invalid values.
- [ ] Motion is reduced when `prefers-reduced-motion` is enabled.
- [ ] Layout remains usable at 320 px width and 200% text zoom.
- [ ] Color and non-color cues communicate state.

## Browser and device smoke tests

- [ ] Current Chrome or Chromium desktop.
- [ ] Current Firefox desktop.
- [ ] Current Safari desktop.
- [ ] Mobile Safari on iOS.
- [ ] Chrome on Android.
- [ ] Console contains no uncaught errors or mixed-content warnings.

Record tested versions in the release notes. If a platform was not available, say so rather than marking it complete.

## Pages and integrations

- [ ] Homepage phase links and previous/next lesson routes work.
- [ ] Phase 3 progress and capstone checklist persist only the documented fixed identifiers.
- [ ] The Quirk iframe stays unloaded until requested, then loads with its fallback available.
- [ ] Optional analytics remains absent before consent and after a stored decline.
- [ ] Privacy choices and disclosures match current browser storage and third parties.
- [ ] `404.html`, `robots.txt`, and `sitemap.xml` behave as expected.
- [ ] All external links use HTTPS and protected new tabs.

## Deployed GitHub Pages checks

- [ ] The reviewed commit is the deployed commit.
- [ ] `qbitsonly.com` resolves to the intended Pages site.
- [ ] HTTP redirects to HTTPS and the certificate is valid.
- [ ] Root and nested assets load from the correct paths.
- [ ] A nonexistent route shows the custom 404 experience.
- [ ] Search tools can retrieve the canonical sitemap.
- [ ] Rollback owner and release commit are recorded.

See [DEPLOYMENT.md](DEPLOYMENT.md) for commands and official GitHub Pages references.
