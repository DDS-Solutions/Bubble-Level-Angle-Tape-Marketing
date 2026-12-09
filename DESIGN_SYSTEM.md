# DDS Level: Angle & Tape — Design System & Theme Specification

> **Anti-Drift Contract:** [assets/css/tokens.css](assets/css/tokens.css) is the live CSS source of truth, mirrored in [design-tokens.json](design-tokens.json). Every HTML page loads `tokens.css` directly before `styles.css`. Never hardcode theme hex values in component rules when a semantic CSS custom property exists.

---

## 1. Brand & Android Palette Synchronization

All colors are synchronized 1:1 with the Android app's `Color.kt` and `BubbleLevelColors.kt` (`com.ddssolutions.ddslevel`).

### Core Instrument Primitives (`Color.kt`)
| Role | Token | Hex | Instrument Meaning |
| :--- | :--- | :--- | :--- |
| Safety Orange | `--brand-safety-orange` | `#FF5722` | Roll axis, primary CTA, Pro tier emphasis |
| Vivid Yellow | `--brand-vivid-yellow` | `#FFD600` | Pitch axis, hold/freeze state, caution |
| Spring Green | `--brand-spring-green` | `#00E676` | Level locked (`±0.5°`), Regular/Free tier indicator |
| Target Cyan | `--brand-target-cyan` | `#00E5FF` | Target angle snap, optical scale reference bar |

### Active Web Themes (Automatic via `light-dark()` + Footer 3-State Switcher)

| Semantic Token | Workshop Dark (`dark`) | Direct Sunlight Light (`light`) | Purpose |
| :--- | :--- | :--- | :--- |
| `--bg` | `#0E1014` | `#F4F6F9` | Page canvas + 36px precision blueprint grid |
| `--bg-alt` | `#14171D` | `#E8EDF3` | Alternating section band |
| `--surface` | `#171B22` | `#FFFFFF` | Primary card & panel surface |
| `--surface-elevated` | `#1D222B` | `#FAFBFD` | Modals, dropdown pickers, popover menus |
| `--surface-subtle` | `rgba(255,255,255,0.05)` | `rgba(15,23,42,0.045)` | Hover fills, code chips, recessed areas |
| `--border` | `rgba(255,255,255,0.11)` | `rgba(15,23,42,0.13)` | Hairline card & table dividers |
| `--border-strong` | `rgba(255,255,255,0.24)` | `rgba(15,23,42,0.28)` | Interactive controls, inputs, bezels |
| `--text` | `#F4F7FB` | `#0F172A` | Primary headings & body copy |
| `--text-secondary` | `#CBD5E1` | `#334155` | Supporting copy, table values, captions |
| `--text-muted` | `#94A3B8` | `#475569` | Eyebrows, metadata, secondary icons |
| `--accent` | `#FF6B3D` | `#BF360C` | Primary CTA, active tab, Pro badges (WCAG AA/AAA) |
| `--accent-hover` | `#FF8259` | `#9A2A08` | Primary CTA hover |
| `--safe` | `#00E676` | `#00793B` | Level-locked status, Regular/Free badges |
| `--warning` | `#FFD600` | `#7D4800` | Hold/freeze badges, calibration callouts |
| `--target` | `#00E5FF` | `#006B8F` | Target snap, optical reference highlights |
| `--on-accent` | `#0D0F12` | `#FFFFFF` | Text on solid `--accent` buttons |

### Additional Android Reference Palettes (Used in Theme Showcase)
- **High-Contrast Outdoor:** BG `#000000`, Accent `#FFD600`, Safe `#00FF7F`, Target `#00F0FF`
- **Colorblind-Safe (Okabe-Ito):** BG `#11161D`, Accent `#E69F00`, Safe `#56B4E9`, Warning `#F0E442`, Target `#CC79A7`

---

## 2. Typography

| Role | Token | Font Stack | Notes |
| :--- | :--- | :--- | :--- |
| Display / Headings | `--font-display` | `"Space Grotesk", system-ui, ...` | Line height `1.15`, tracking `-0.025em`, `text-wrap: balance` |
| Body / UI | `--font-sans` | `"Inter", system-ui, ...` | Base `1rem`, line height `1.65`, `text-wrap: pretty` |
| Telemetry / Code | `--font-mono` | `"JetBrains Mono", ui-monospace, ...` | `font-variant-numeric: tabular-nums` for zero-jitter readouts |

---

## 3. Shape, Layout & Motion Tokens

- **Radii:** `--radius-sm: 8px` (buttons, inputs, chips), `--radius-md: 14px` (panels, popovers, helpers), `--radius-lg: 20px` (feature & use-case cards), `--radius-xl: 28px` (device bezels, hero shells), `--radius-pill: 999px` (filter pills & badges).
- **Container & Rhythm:** `--container-max: 76rem`, `--gutter: clamp(1rem, 3.2vw, 2rem)`, `--section-space: clamp(3.5rem, 7vw, 6.25rem)`.
- **Motion:** `--duration-fast: 150ms`, `--duration-base: 240ms`, `--duration-slow: 360ms`, `--ease-standard: cubic-bezier(0.2, 0, 0, 1)`. All animations must guard under `@media (prefers-reduced-motion: no-preference)` or disable under `reduce`.

---

## 4. Component & Visual Conventions

1. **Tier Differentiation (`Regular (Free)` vs. `Pro ($3.99)`):**
   - **Regular (Free)** badges always use `--safe-soft` background + `--safe` text/border.
   - **Pro ($3.99 One-Time)** badges always use `--accent-soft` background + `--accent` text/border.
   - Every Use Case card and modal clearly compares what is included in **Regular (Free)** vs. what **Pro** adds for that workflow.
2. **Authentic App UI Integrity:**
   - Never fabricate or AI-render Android UI text inside photographs.
   - Real-world photorealistic scene photos live in `assets/img/use-cases/*.webp` (`16:10` widescreen).
   - Actual 1:1 Android app captures live in `assets/img/screens/01..10.webp` and are docked in a crisp phone bezel overlay/side-by-side layout.
3. **Header Structure & Responsive Nav:**
   - Brand logo on left → inline `<nav>` on wide screens → `.header-actions` on right (`#lang-select` paired directly beside `.header-cta-desktop`, collapsing cleanly to `[Logo] [🌐 XX ▾] [Menu]` on mobile with `0px` horizontal overflow down to `360px`).
4. **Internationalization (i18n):**
   - Supported locales (synced with Android app TTS): `en`, `es`, `de`, `fr`, `pt`, `it`, `nl`, `pl`, `ja`, `ko`.
   - Resolution order: `?lang=` → `localStorage("dds-lang")` → `navigator.languages` → `"en"`.
   - Every new `data-i18n*` key in HTML must be added to all 9 JSON files in `assets/i18n/` before committing.

---

## 5. Change Checklist (Preventing Drift)

Before shipping any visual update:
1. Edit tokens in `assets/css/tokens.css` first; mirror changes in `design-tokens.json` and this file.
2. Verify both **Workshop Dark** and **Direct Sunlight Light** contrast ratios (WCAG AA `>= 4.5:1` for body text, `>= 3:1` for large text/controls).
3. Test `1440×900` desktop and `390×844` mobile in English and a wide-label locale (e.g., German `de`) for zero horizontal overflow (`scrollWidth <= innerWidth`).
