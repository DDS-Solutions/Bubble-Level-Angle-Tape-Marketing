# DDS Level: Angle & Tape — Official Marketing & Support Website

Official GitHub Pages marketing, documentation, privacy policy, and support website for **DDS Level: Angle & Tape** (`com.ddssolutions.ddslevel`) by **DDS Solutions**.

**Live Site:** https://dds-solutions.github.io/Bubble-Level-Angle-Tape-Marketing/

---

## Live Routes (Ready for Google Play Console & In-App Links)

| Route | Purpose |
| :--- | :--- |
| `/` | Flagship marketing landing page with a 10-screen 1:1 Android app screenshot carousel, filterable 10-scenario Real-World Use Case Gallery (with docked actual app UI, step-by-step helpers & Regular vs. Pro comparisons), optical workflow lab, 4 built-in themes, Free vs. Pro matrix, and FAQ |
| `/guide/` | Complete searchable end-user Field Manual & shortcuts reference synced with the Android app |
| `/privacy/` | Official Privacy Policy & Data Safety transparency page (`/privacy-policy.html` redirects cleanly to `/privacy/`) |
| `/support/` | Support, Pro purchase restoration, device compatibility, and Accuracy & Intended Use Notice |

> **Android App Integration Tip:** Update `privacy_policy_url` in `app/src/main/res/values/strings.xml` and your Google Play Console listing to:
> `https://dds-solutions.github.io/Bubble-Level-Angle-Tape-Marketing/privacy/`

---

## Architecture

- **Zero build-step static HTML5 + Modern CSS3 + Vanilla ES Modules** — deploys instantaneously on GitHub Pages via `.github/workflows/pages.yml` (`actions/deploy-pages@v4`).
- **10-Language Internationalization (i18n)** — Mirrors the Android app's 10 voice languages (`en`, `es`, `de`, `fr`, `pt`, `it`, `nl`, `pl`, `ja`, `ko`) with automatic `navigator.languages` detection on first visit, `?lang=` URL overrides, `localStorage` persistence across pages/tabs, and a header language picker (`assets/js/i18n.js` + `assets/i18n/*.json`).
- **Canonical Anti-Drift Design System** — Single source of truth in [assets/css/tokens.css](assets/css/tokens.css), mirrored in [design-tokens.json](design-tokens.json) and documented in [DESIGN_SYSTEM.md](DESIGN_SYSTEM.md), synchronized 1:1 with Android `BubbleLevelColors.kt` & `Color.kt` (Workshop Dark, Direct Sunlight Light, High-Contrast Outdoor, and Okabe-Ito Colorblind-Safe).
- **SEO & Social Ready** — JSON-LD `SoftwareApplication` metadata, `sitemap.xml`, `robots.txt`, `manifest.webmanifest`, and custom 1200×630 Open Graph preview card (`assets/img/og-banner.png`).

---

## Local Preview

```bash
python -m http.server 8080
```

Then open `http://localhost:8080` in your browser.

---

*Copyright © 2026 DDS Solutions. All rights reserved.*
