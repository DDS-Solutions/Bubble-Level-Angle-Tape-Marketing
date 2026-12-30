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
| `/support/` | Support, featured **Bubble Academy** spotlight card, Pro purchase restoration, device compatibility, and Accuracy & Intended Use Notice |
| `/support/academy/` | **Bubble Academy** beginner-to-pro interactive learning module with 10 real-time 3D Blueprint Craftsman NPC simulations, annotated live-measurement Android screenshots, measurement decoders, Quick Checks, and 1-page printable Workshop Cheat Sheet |

> **Android App Integration Tip:** Update `privacy_policy_url` in `app/src/main/res/values/strings.xml` and your Google Play Console listing to:
> `https://dds-solutions.github.io/Bubble-Level-Angle-Tape-Marketing/privacy/`

---

## Architecture

- **Static HTML5 + Modern CSS3 + Vanilla ES Modules** — Editable directly with zero npm bundler required; `.github/workflows/pages.yml` runs SHA-pinned verify & deploy jobs via `scripts/site_config.py`, `scripts/build_site.py`, and `scripts/verify_site.py` (shared locale/route/invariant constants live in `scripts/site_config.py`).
- **Self-Hosted Zero-CDN Runtime & Strict CSP** — Variable WOFF2 web fonts (`assets/fonts/` via `assets/css/fonts.css`), synchronous pre-paint loader (`assets/js/boot.js`), Three.js (`assets/js/vendor/three.module.min.js`, v0.188.0), and the conditional Popover fallback (`assets/js/vendor/popover-polyfill.min.js`, v0.7.3) are all self-hosted with strict `<meta>` CSP (`default-src 'self'`).
- **Offline Field Manual Support** — `sw.js` caches core routes and shell assets (network-first for navigations, JS, CSS, and JSON; stale-while-revalidate for immutable media/fonts) alongside a maskable 512×512 icon in `manifest.webmanifest`.
- **10-Language Internationalization (i18n)** — Mirrors the Android app's 10 voice languages (`en`, `es`, `de`, `fr`, `pt`, `it`, `nl`, `pl`, `ja`, `ko`) with sanitized runtime switching (`assets/js/i18n.js`) plus pre-rendered crawlable localized routes (`/{lang}/`, `/{lang}/guide/`, `/{lang}/privacy/`, `/{lang}/support/`, `/{lang}/support/academy/`) and `hreflang` sitemap output built into `_site/`.
- **Canonical Anti-Drift Design System** — Single source of truth in [assets/css/tokens.css](assets/css/tokens.css), mirrored in [design-tokens.json](design-tokens.json) and documented in [DESIGN_SYSTEM.md](DESIGN_SYSTEM.md), synchronized 1:1 with Android `BubbleLevelColors.kt` & `Color.kt`.
- **SEO & Structured Data** — JSON-LD `SoftwareApplication`, `FAQPage`, `HowTo`, and `BreadcrumbList` schemas, multilingual `_site/sitemap.xml`, `robots.txt`, and Open Graph/Twitter metadata.

> **Pre-Launch Placeholders to Replace Before Google Play Release:** Search for `support@dds-solutions.example` (direct email placeholder) and `dialog.playPending` / `com.ddssolutions.ddslevel` across HTML and `assets/i18n/*.json` once the live Google Play Store URL and monitored support mailbox are active. If migrating to a custom root domain, update the `/Bubble-Level-Angle-Tape-Marketing/` prefix in `404.html` and `SITE_ORIGIN` in `scripts/site_config.py`.

---

## Build, Verify & Local Preview

```bash
python scripts/build_site.py
python scripts/verify_site.py --check-built _site
python -m http.server 8080 --directory _site
```

Then open `http://localhost:8080` in your browser (or omit `--directory _site` to preview raw English root files with `?lang=` client switching).

---

*Copyright © 2026 DDS Solutions. All rights reserved.*
