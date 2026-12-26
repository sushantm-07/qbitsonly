# Optional analytics

QbitsOnly supports opt-in Google Analytics through the shared `js/main.js` file. The analytics library is not requested until a visitor explicitly selects **Allow analytics**.

## Current design

- A page opts into the consent control with a validated `data-analytics-id` value on `<body>`.
- `main.js` accepts only a GA4-style identifier matching `G-[A-Z0-9]+`.
- The visitor’s choice is stored locally as `accepted` or `declined` under `qbitsonly-analytics-choice`.
- The Google script is created only after consent or on a later visit with an accepted choice.
- Dynamic elements are built with DOM APIs; no inline analytics script is copied across pages.
- The footer links to `privacy.html`, where a visitor can review and change the choice.

The GA measurement identifier is a public routing identifier, not an authentication secret. Never place API credentials, service-account JSON, private keys, or administrative tokens in this repository.

## Configure or change the measurement ID

1. Create or select a GA4 web data stream in Google Analytics.
2. Copy its measurement ID, such as `G-ABC1234567`.
3. Set it only on pages where analytics is desired:

```html
<body data-analytics-id="G-ABC1234567"></body>
```

4. Ensure the page loads the shared script:

```html
<script src="js/main.js"></script>
```

Use the correct relative path from nested pages. Do not add a separate `gtag` block.

To disable analytics on a page, remove `data-analytics-id`. To disable it site-wide, remove the attribute from every page; the rest of `main.js` will continue to work.

## Verification

Use a private browser profile or clear site storage before each consent test:

1. Load a configured page and confirm no request to `googletagmanager.com` occurs before a choice.
2. Choose **Keep analytics off** and reload; confirm the request remains absent.
3. Clear site storage, choose **Allow analytics**, and confirm one analytics script loads.
4. Open **Privacy choices**, decline, reload, and confirm the script no longer loads.
5. Check Google Analytics Realtime only after the network behavior is correct.

Also review the deployed [privacy notice](privacy.html). Analytics configuration, data retention, regional consent requirements, and deletion obligations remain the site owner’s responsibility; this client-side prompt is not a substitute for legal review.

## Privacy-preserving alternative

If analytics is not necessary, omit it. GitHub’s repository traffic covers visits to the repository itself, not the learning website. A future analytics provider should still remain optional, documented, and inactive until the applicable consent choice is satisfied.
