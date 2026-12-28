# DDS Level: Angle & Tape — Design System & Theme Specification

> **Anti-Drift Contract:** [assets/css/tokens.css](assets/css/tokens.css) is the live CSS source of truth, mirrored in [design-tokens.json](design-tokens.json). Every HTML page loads `fonts.css`, `tokens.css`, and `styles.css` in order. Never hardcode palette hexes, raw `rgba()` colors, or unguarded transitions in component rules — reference semantic tokens from `tokens.css`.

---

## 1. Brand & Android Palette Synchronization

All colors are synchronized 1:1 with the Android app's `Color.kt` and `BubbleLevelColors.kt` (`com.ddssolutions.ddslevel`).

### Core Instrument Primitives (`Color.kt`)
| Role | Token | Hex | Instrument Meaning |
| :--- | :--- | :--- | :--- |
| Safety Orange | `--brand-safety-orange` | `#FF5722` | Roll axis, primary CTA, Pro tier emphasis |
| Vivid Yellow | `--brand-vivid-yellow` | `#FFD600` | Pitch axis, hold/freeze state, caution, **optical dashed reference scale bar** |
| Spring Green | `--brand-spring-green` | `#00E676` | Level locked (`±0.5°`), optical span bar, Regular/Free tier indicator |
| Target Cyan | `--brand-target-cyan` | `#00E5FF` | Target angle snap, optical protractor ray & unit indicator pill |

### Active Web Themes (`data-color-scheme` + `prefers-color-scheme` + `light-dark()`)

Note: CSS Color 5 `light-dark()` accepts `<color>` values only (never multi-layer `<box-shadow>` lists). Shadow alphas live in `--shadow-color-lg` and `--shadow-color-sm` and are composed into `--shadow`.

| Semantic Token | Workshop Dark (`dark`) | Direct Sunlight Light (`light`) | Purpose |
| :--- | :--- | :--- | :--- |
| `--bg` | `#0E1014` | `#F4F6F9` | Page canvas + 36px precision blueprint grid |
| `--bg-alt` | `#14171D` | `#E8EDF3` | Alternating section band |
| `--surface` | `#171B22` | `#FFFFFF` | Primary card & panel surface |
| `--surface-elevated` | `#1D222B` | `#FAFBFD` | Modals, dropdown pickers, popover menus |
| `--surface-subtle` | `rgba(255,255,255,0.05)` | `rgba(15,23,42,0.045)` | Hover fills, code chips, recessed areas |
| `--border` | `rgba(255,255,255,0.11)` | `rgba(15,23,42,0.13)` | Decorative hairline card & table dividers |
| `--border-strong` | `rgba(255,255,255,0.24)` | `rgba(15,23,42,0.28)` | Emphasized card hover & non-control frames |
| `--control-border` | `rgba(255,255,255,0.39)` | `rgba(15,23,42,0.50)` | Interactive inputs, buttons, chips, markers (WCAG 1.4.11 `>= 3.0:1`) |
| `--text` | `#F4F7FB` | `#0F172A` | Primary headings & body copy |
| `--text-secondary` | `#CBD5E1` | `#334155` | Supporting copy, table values, captions |
| `--text-muted` | `#94A3B8` | `#475569` | Eyebrows, metadata, placeholders, secondary icons |
| `--accent` | `#FF6B3D` | `#BF360C` | Primary CTA, active tab, Pro badges (WCAG AA/AAA) |
| `--accent-hover` | `#FF8259` | `#9A2A08` | Primary CTA hover |
| `--pill-accent-bg` | `#332525` | `#F9EDE9` | Precomputed opaque Pro pill & carousel counter surface (`>= 4.89:1`) |
| `--safe` | `#00E676` | `#00793B` | Level-locked status, Regular/Free badges |
| `--pill-safe-bg` | `#14312B` | `#E8F3ED` | Precomputed opaque Free/Safe pill surface (`>= 4.86:1`) |
| `--warning` | `#FFD600` | `#7D4800` | Hold/freeze badges, calibration callouts |
| `--pill-warning-bg` | `#31301E` | `#F2EDE6` | Precomputed opaque Warning pill surface (`>= 6.44:1`) |
| `--target` | `#00E5FF` | `#006B8F` | Target snap, freemium optical pill highlights |
| `--pill-target-bg` | `#14313A` | `#E8F2F5` | Precomputed opaque Target pill surface (`>= 5.27:1`) |
| `--on-accent` | `#0D0F12` | `#FFFFFF` | Text on solid `--accent` buttons |

### Canonical Android Theme Names (Used Across All Pages & 9 Locales)
1. **Workshop Dark** (Free): `#0E1014`, `#FF5722`, `#FFD600`, `#00E676`, `#00E5FF`
2. **Colorblind-Safe** (Free, universal Okabe-Ito): `#11161D`, Sky Blue `#56B4E9`, Amber-Orange `#E69F00`, Yellow `#F0E442`, Magenta-Rose `#CC79A7`
3. **Direct Sunlight Light** (Pro): `#F4F6F9`, `#BF360C`, `#7D4800`, `#00793B`, `#006B8F`
4. **High-Contrast Outdoor** (Pro): `#000000`, `#FFFFFF`, `#FFD600`, `#00F0FF`, `#00FF7F`

---

## 2. Typography & Self-Hosted Fonts

All Latin and Latin-Extended variable WOFF2 files are self-hosted in `assets/fonts/` (loaded via `assets/css/fonts.css` with zero external font CDN calls), followed by native CJK fallbacks. Korean copy sets `word-break: keep-all; overflow-wrap: break-word;`; Japanese and Korean reset uppercase tracking to `letter-spacing: normal`.

| Role | Token | Font Stack | Notes |
| :--- | :--- | :--- | :--- |
| Display / Headings | `--font-display` | `"Space Grotesk", system-ui, ...` | Weights `600–700`, line height `1.15`, tracking `-0.025em`, `text-wrap: balance` |
| Body / UI | `--font-sans` | `"Inter", system-ui, ...` | Weights `400–700`, base `1rem`, line height `1.65`, `text-wrap: pretty` |
| Telemetry / Code | `--font-mono` | `"JetBrains Mono", ui-monospace, ...` | Weights `500–700`, `font-variant-numeric: tabular-nums` |

---

## 3. Shape, Layout, Elevation & Motion Tokens

- **Radii:** `--radius-xs: 6px`, `--radius-sm: 8px`, `--radius-md: 14px`, `--radius-lg: 20px`, `--radius-xl: 28px`, `--radius-pill: 999px`.
- **Container & Rhythm:** `--container-max: 76rem`, `--gutter: clamp(1rem, 3.2vw, 2rem)`, `--section-space: clamp(3.5rem, 7vw, 6.25rem)`.
- **Elevation & Stacking:** `--z-header: 100`, `--z-skip-link: 9999`, `--shadow-light` / `--shadow-dark` / `--shadow`.
- **Motion:** `--duration-micro: 120ms`, `--duration-fast: 150ms`, `--duration-med: 180ms`, `--duration-base: 240ms`, `--duration-slow: 360ms`, `--duration-photo: 450ms`, `--ease-standard: cubic-bezier(0.2, 0, 0, 1)`. All transitions and keyframe animations are wrapped under `@media (prefers-reduced-motion: no-preference)` or cleared under `reduce`.

---

## 4. Component & Visual Conventions

1. **Tier Badge Conventions:**
   - **On UI surfaces (pills/modals):** Precomputed opaque fills `--pill-safe-bg` + `--safe` (`Regular · Free`), `--pill-target-bg` + `--target` (`Free · 3 Saves` for live/photo optical tools with 3 free saves), and `--pill-accent-bg` + `--accent` (`Pro · US$3.99`).
   - **On photographs (`tierOverlay*` over `.usecase-media`):** Solid high-contrast dark fills (`--overlay-free-bg`, `--overlay-freemium-bg`, `--overlay-pro-bg`) with crisp `#FFFFFF` (`--on-accent-light`) text (`> 6:1` over any backdrop).
2. **Authentic App UI Integrity:**
   - Never fabricate Android UI text inside photographs.
   - Scene photos live in `assets/img/use-cases/*.webp` (`960×600` + `640w`/`480w` responsive `srcset` variants).
   - App captures live in `assets/img/screens/01..10.webp` (`540×1200`) inside `.usecase-device-stage` bezels.
3. **Header Structure, Sticky Polish & Responsive Nav:**
   - Header link order mirrors home DOM order: `Features → Optical Lab → Use Cases → Pricing → User Guide → Privacy → Support`.
   - `assets/js/boot.js` pre-applies theme, language, and desktop initial `html.boot-wide` hint synchronously before paint, which `assets/js/site.js` replaces with measured `.site-header.is-wide` via `ResizeObserver`; scrolling toggles `.site-header.is-stuck`, and interactive theme changes briefly toggle `html.is-theme-switching` across two frames to prevent off-screen `content-visibility` transition lag.
   - Documentation sidebars (`.doc-toc ol`) use native CSS `scroll-target-group: auto` + `:is(:target-current, .target-current)` with `IntersectionObserver` fallback and `aria-current="location"` sync, plus a localized empty-state & clear action on `/guide/` live search.
4. **Internationalization (i18n):**
   - Supported locales: `en`, `es`, `de`, `fr`, `pt`, `it`, `nl`, `pl`, `ja`, `ko`.
   - Resolution order: `?lang=` → `localStorage("dds-lang")` → `navigator.languages` → `"en"`.
   - `scripts/build_site.py` also generates pre-rendered localized routes (`/{lang}/`, `/{lang}/guide/`, `/{lang}/privacy/`, `/{lang}/support/`) with `hreflang` alternates into `_site/` for search engines.

---

## 5. Verification Checklist

Run `python scripts/verify_site.py` before pushing (also enforced by CI on every push and PR):
1. All tokens mirrored between `assets/css/tokens.css` and `design-tokens.json`; no `light-dark()` containing shadows or raw hex leaks in `styles.css`.
2. Zero missing/unused i18n keys across all 9 locales, strict HTML allowlist (`<a>`, `<code>`, `<em>`, `<strong>`), and no unescaped bare `&` inside `data-i18n-html`.
3. Valid relative links, `#anchor` targets, asset existence, WCAG AA text (`>= 4.5:1`) and non-text control border (`>= 3.0:1`) assertions.
4. JS syntax verification (`node --check assets/js/*.js`).
