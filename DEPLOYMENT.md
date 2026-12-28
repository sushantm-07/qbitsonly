# Deploying QbitsOnly

QbitsOnly is a static site with no build step. The repository is configured for `qbitsonly.com` through `CNAME` and is intended to publish from the root of the `main` branch on GitHub Pages.

Deployment is an external change. Review the diff and run the checks below before pushing; this guide does not assume that every local change is ready for public release.

## Pre-deploy checks

```bash
npm ci
npm test
npm run test:browser
npm run check:external-links
git diff --check
python3 -m http.server 8000
```

The optional browser journey requires Chrome or Chromium (set
`QBITSONLY_CHROME_PATH` when it is not in a standard location). The external
link check distinguishes a hard 404/410 from publishers that deliberately
block automated clients; review any restricted or inconclusive result before a
release.

Then inspect `http://localhost:8000` at desktop and mobile widths. At minimum, verify:

- the mobile menu, skip links, visible focus, and keyboard-only navigation;
- every lab’s default state, minimum and maximum controls, error feedback, and reset/repeat behavior;
- the Quirk embed and its fallback link;
- Phase 3 progress and capstone checklists without entering sensitive information;
- homepage resume, experiment/project checklists and confirmed progress reset;
- `404.html`, `privacy.html`, `sitemap.xml`, and `robots.txt`;
- reduced motion with the operating-system preference enabled.

## GitHub Pages

1. Commit the reviewed files to a feature branch and open a pull request.
2. After review, merge or push to `main`.
3. In repository **Settings → Pages**, use **Deploy from a branch**, select `main`, and select `/(root)`.
4. Set the custom domain to `qbitsonly.com` and keep the root `CNAME` file.
5. Configure DNS using the current values in GitHub’s official custom-domain guide rather than copying stale addresses from this repository.
6. After certificate provisioning, enable **Enforce HTTPS**.

Official references:

- [Configure a Pages publishing source](https://docs.github.com/en/pages/getting-started-with-github-pages/configuring-a-publishing-source-for-your-github-pages-site)
- [Manage a custom domain](https://docs.github.com/en/pages/configuring-a-custom-domain-for-your-github-pages-site/managing-a-custom-domain-for-your-github-pages-site)
- [Secure a Pages site with HTTPS](https://docs.github.com/en/pages/getting-started-with-github-pages/securing-your-github-pages-site-with-https)

## Post-deploy verification

Run these checks against both the custom domain and the GitHub Pages origin if it remains exposed:

```bash
curl -I https://qbitsonly.com/
curl -I https://qbitsonly.com/phase3/module-3-0.html
curl -I https://qbitsonly.com/does-not-exist
```

Confirm:

- HTTP redirects to HTTPS and the certificate covers the intended hostname;
- CSS and JavaScript load without mixed content or console errors;
- canonical navigation does not escape to an incorrect path;
- the current sitemap is accepted by search tools;
- analytics is absent before consent and loads only after an explicit opt-in;
- no source maps, environment files, editor files, secrets, or private datasets were published.

GitHub Pages controls the hosting response headers. If the project later requires a strict response-header Content Security Policy, HSTS tuning, or other custom security headers, use a hosting layer that supports those headers and test the policy in report-only mode before enforcement.

## Rollback

Use a normal Git revert of the release commit and push the reviewed revert. Do not force-push the shared branch. Confirm the Pages deployment workflow completes, then repeat the post-deploy checks.

## Other static hosts

Netlify, Cloudflare Pages, Vercel, object storage plus a CDN, and conventional static hosting can all serve this directory. Preserve the `404.html` behavior, HTTPS redirects, cache HTML conservatively, fingerprint or revalidate CSS/JS changes, and configure security headers at the host. Remove or ignore `CNAME` if the chosen platform does not use it.
