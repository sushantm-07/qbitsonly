# QbitsOnly quick start

## View the site locally

```bash
cd qbitsonly
python3 -m http.server 8000
```

Open `http://localhost:8000`. A local server is preferred to `file://` because it matches normal URL and module behavior.

## Install the repository checks

```bash
npm ci
npm test
```

Node dependencies are development-only. The deployed site uses no npm runtime package or framework.

## Useful routes

- `/` — home and learning path
- `/getting-started.html` — tools and first circuit
- `/lessons/phase0-0.html` — first interactive foundation lesson
- `/phase3-coming-soon.html` — full Phase 3 overview; the old URL is retained for existing links
- `/phase3/module-3-0.html` — first advanced module
- `/phase3/capstone.html` — simulator-friendly final project
- `/myths.html` — quantum myth-versus-reality reference
- `/quirk.html` — optional third-party circuit playground
- `/privacy.html` — analytics, hosting, embed, and browser-storage disclosure

## Before publishing

Run `npm test`, inspect the diff, and complete the manual browser checks in [DEPLOYMENT.md](DEPLOYMENT.md). Do not describe a release as production-ready until the deployed build has been tested on the target browsers, screen sizes, keyboard navigation, and HTTPS configuration.

Scientific or lesson changes should also follow [EDITORIAL_GUIDE.md](EDITORIAL_GUIDE.md). New simulations must label their assumptions and use safe DOM construction rather than evaluating or injecting learner input.
