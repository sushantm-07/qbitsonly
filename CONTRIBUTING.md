# Contributing to QbitsOnly

Corrections, accessible interactions, clearer explanations, and careful technical reviews are welcome.

## Set up

```bash
git clone https://github.com/sushantm-07/qbitsonly.git
cd qbitsonly
npm ci
npm test
python3 -m http.server 8000
```

Create a focused branch, make the smallest coherent change, and open a pull request. Do not commit generated dependency directories, credentials, private data, or unpublished research.

## Lesson contributions

Read [EDITORIAL_GUIDE.md](EDITORIAL_GUIDE.md) first. A lesson should:

- identify one clear question and state its prerequisites;
- distinguish classical and quantum models;
- use **Predict → Experiment → Explain → Challenge** when interaction adds value;
- connect intuition to the minimum useful mathematics;
- correct at least one likely misconception;
- state simulation, hardware, and scaling limitations;
- include a short self-test and authoritative sources;
- distinguish established principles, demonstrated results, theoretical results, engineering limitations, and active research.

Do not present a query-complexity result as measured speed, assume free oracle or data-loading cost, claim that a toy simulation is hardware evidence, or promise practical advantage without an appropriate classical baseline.

## Front-end contributions

- Preserve the static HTML/CSS/JavaScript architecture unless a larger change is discussed first.
- Use semantic landmarks, one descriptive H1, explicit form labels, keyboard-operable controls, visible focus, and reduced-motion support.
- Make canvas/SVG output understandable through accessible names and nearby text.
- Keep layouts useful at narrow mobile widths and at large text zoom.
- Prefer `textContent`, `createElement`, fixed attributes, and bounded numeric controls.
- Do not use `innerHTML`, `document.write`, `eval`, `Function`, inline event handlers, or string-built selectors from untrusted input.
- Bound simulation size, instruction count, shots, and free-form text to avoid freezing a learner’s browser.
- Keep third-party iframes click-to-load, titled, lazy, no-referrer, and sandboxed with the least capability required.
- Add no runtime dependency without a documented reason and supply-chain review.

## Pull-request checks

```bash
npm test
npm run format:check
git diff --check
```

Manually check:

- desktop and mobile navigation;
- keyboard-only interaction and Escape behavior;
- reduced motion and high zoom;
- lab defaults, bounds, invalid values, and repeatability;
- internal and external links;
- the browser console for errors;
- scientific claims and source links.

Describe what was tested and what was not. Screenshots are helpful for visual changes, but they do not replace keyboard and behavior testing.

## Reporting issues

Search existing [GitHub issues](https://github.com/sushantm-07/qbitsonly/issues) before opening a new one. Include the route, browser, operating system, expected behavior, observed behavior, and reproducible steps. Do not post credentials or sensitive personal information in a public issue.

By contributing, you agree that your contribution is licensed under the repository’s MIT License.
