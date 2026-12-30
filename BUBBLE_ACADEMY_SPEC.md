# Bubble Academy — Design & Engineering Specification

> **Scope:** Complete beginner-to-pro interactive learning module (**Bubble Academy**) under the **Support** menu and featured on `/support/`, teaching every feature of **DDS Level: Angle & Tape** (`com.ddssolutions.ddslevel`) through real-world projects, high-detail directions, actual app screenshots with synced callout pins, and real-time **3D Blueprint Craftsman NPC Simulations** across all 10 use cases.
>
> **Cross-Repository Ground Truth:** Verified 1:1 against the Android Kotlin codebase (`C:\Users\Home Office_PC\AndroidStudioProjects\BubbleLevel`) and the marketing site's Anti-Drift Design System ([DESIGN_SYSTEM.md](DESIGN_SYSTEM.md), [assets/css/tokens.css](assets/css/tokens.css), [scripts/verify_site.py](scripts/verify_site.py)).

---

## 1. Android Codebase Ground-Truth Verification Matrix

Every measurement formula, threshold, badge string, preset length, and palette color in Bubble Academy and its 3D phone `<canvas>` HUD simulator is locked 1:1 to the Android source files below:

| Domain | Android Source File | Verified 1:1 Constants & UI Behavior |
| :--- | :--- | :--- |
| **Level Lock & Audio Proximity** | `logic/AngleCalculator.kt` | `LEVEL_THRESHOLD_DEGREES = 0.5f` (`±0.5°` turns axis Spring Green); `LEVEL_HYSTERESIS_EXIT_DEGREES = 0.65f`; `AUDIO_DISTANCE_THRESHOLD = 5.0f` (pulse interval `100 ms`..`400 ms`). 3D Rodrigues shortest-arc camera-bump compensation (`apply3DCalibration`). |
| **Trade Units & Formatting** | `logic/AngleFormatter.kt` | 4 trade units cycled via HUD Unit Pill: `°` (`0.0°`), `%` (`tan(θ) × 100`, overflow `>999%`), `:12` (`tan(θ) × 12`, overflow `>999:12`), `mm/m` (`tan(θ) × 1000`, overflow `>9999 mm/m`). Protractor wraps `[0.0°, 360.0°)`. |
| **Sensor Damping & Gimbal Stability** | `logic/SensorProcessor.kt` | 3 low-pass smoothing profiles (`REFERENCE_SAMPLE_PERIOD_SECONDS = 0.060`): `Responsive` (`α = 0.35`), `Balanced` (`α = 0.15`, default), `Construction` (`α = 0.05`, high damping). Singularity guard near vertical (`±90°`). |
| **Quick & 2-Step Reversal Calibration** | `logic/CalibrationManager.kt` | Quick calibration: `20 × 50 ms = 1.0 s` steady window; aborts if spherical haversine drift `> 0.5°` (`"Calibration aborted — device moved"`). 2-Step 180° Wizard: reconstructs unit gravity vectors `g(p,r) = (cos p sin r, -sin p, cos p cos r)` and sums `g1 + g2` to cancel table slope up to `45°`; badges `STEP 1/2` → `STEP 2/2` → `DONE`. |
| **AR Camera Inclinometer** | `ui/camera/CameraOverlayControls.kt`, `CameraGridOverlay.kt` | Top bar: Close (`×`) \| `SIGHT` ↔ yellow `FROZEN` pill + Grid Mode cycle (`Off`, `Theodolite Reticle Sight` with horizon & `±5°/±10°` pitch rungs, `Vertical Plumb Line` dual-layer laser, `Framing / Tile Grid` `60dp`) \| Flashlight torch. Bottom: `72dp` Orange shutter button + `52dp` Cyan-bordered shortcut to 2-Line Optical Protractor. |
| **2-Line Optical Protractor** | `logic/OpticalProtractorMath.kt` | Aspect-ratio-safe pixel-space angle math (`atan2(|cross|, dot)`). Handles: Orange Vertex (`V`), Cyan Ray (`A`), Yellow Ray (`B`). Zoom `1.0×`–`6.0×` + offset `2.5×` Magnifier Loupe. Modes: `Interior ≤180°` / `Reflex ≥180°` + `½ Miter` (`θ / 2`) & `Supp` (`180° − θ`). Standard angles (`30°, 45°, 60°, 90°, 120°, 135°, 150°, 180°` + reflex) turn Green within `±0.5°`. Oblique camera elevation (`18°..72°`) shows `"Hold lens parallel to surface for accurate angles"`. |
| **Reference-Scale Optical Tape** | `logic/OpticalTapeMath.kt` | 7 reference presets: `Credit Card (85.60 mm / 3 3/8")`, `US Dollar Bill (155.96 mm)`, `Light Switch Plate (114.30 mm / 4 1/2")`, `US Letter Width (215.90 mm)`, `A4 Sheet Width (210.00 mm)`, `US Quarter (24.26 mm)`, `Custom (1..100,000 mm, mixed fractions supported)`. Yellow dashed Ref bar (`Lock Ref` → `Ref Locked`) + Green solid measurement bar + Cyan unit pill (`in (1/16")` ↔ `Metric` auto-promoting `mm` / `cm` / `m` and `feet' inches"` at `≥ 12"`). |
| **5-State Auto-Hold Engine** | `logic/AutoHoldDetector.kt` | Phases: `IDLE` → `TRACKING` → `STABILIZING` (`HOLDING…` badge after `250 ms` lead-in, `≤ 0.35°` drift) → `HELD` (`AUTO-HOLD • TAP TO RELEASE` badge + double-pulse haptic) → `WAITING_FOR_MOTION` (`≥ 3.0°` movement required to re-arm). Dwell presets: `Fast (0.8s)`, `Balanced (1.2s)`, `Steady (1.8s)`. Auto-Release option: `2.5s` grace + `≥ 15.0°` tilt. |
| **10-Language Spoken Voice & Audio** | `logic/SpokenFeedbackScheduler.kt`, `res/values*/strings.xml` | 10 locales (`en`, `es`, `de`, `fr`, `pt`, `it`, `nl`, `pl`, `ja`, `ko`). Periodic change gate `≥ 0.5°` (`2s / 3s / 5s`), priority entry announcements (`"Level"`, `"Target reached"`, `"Locked"`), and **final-settle speech** after `900 ms` steady within `0.08°` whenever displayed `0.1°` changed. Instant trigger via numeric HUD tap, cyan `VOICE` badge, or hardware **Volume Up/Down short-press** (hold adjusts volume). 4 audio profiles: `Classic Sonar` (Free), `High Chirp`, `Subtle Pip`, `Melodic Chime` (Pro) + Dynamic Pitch. |
| **History, PDF Reports & Entitlements** | `ui/EntitlementCoordinator.kt`, `res/values/strings.xml` | Free tier: zero ads, core Spirit/Protractor/Units/Tare/Calibration, 2 themes (`Workshop Dark`, `Colorblind-Safe`), `Classic Sonar`, latest `10` history entries, `3` free stamped camera/optical photo saves. Pro (`pro_toolkit_unlock`, US$3.99 one-time): unlimited photo saves, `100`-entry history, multi-page A4 PDF & CSV exports, Auto-Hold, 10-language Voice, `Direct Sunlight (Light)` & `High-Contrast Outdoor` themes, 4 sonar profiles. Local-only storage (`allowBackup="false"`). |
| **4 Canonical Display Palettes** | `ui/theme/BubbleLevelColors.kt`, `Color.kt` | **Workshop Dark:** `#141414→#0D0D0D`, Roll `#FF5722`, Pitch `#FFD600`, Safe `#00E676`, Target `#00E5FF`. **Colorblind-Safe (Okabe-Ito):** `#11161D`, Roll `#E69F00`, Pitch `#F0E442`, Safe `#56B4E9` (Sky Blue), Target `#CC79A7`. **Direct Sunlight (Light):** `#F4F6F9→#E4E9F0`, Roll `#BF360C`, Pitch `#7D4800`, Safe `#00793B`, Target `#006B8F` (camera HUD stays dark). **High-Contrast Outdoor:** `#000000`, Roll `#FFD600`, **Pitch `#00F0FF` (Cyan)**, Safe `#00FF7F`. |

---

## 2. Information Architecture, Route & Navigation Spec

1. **Canonical Route:** `support/academy/index.html` → `/support/academy/` (localized into `/{lang}/support/academy/` across all 10 languages in `_site/`, bumping total pre-rendered HTML pages from `40` to `50` and `sitemap.xml` URLs from `40` to `50`).
2. **Global Header "Under Support Menu" (Modern Web Guidance `navbar` + `viewport-aware-dropdowns`):**
   - Replace the plain `Support` `<li>` in `index.html`, `guide/index.html`, `privacy/index.html`, `support/index.html`, and `support/academy/index.html` with a semantic nested navigation item `<li class="nav-dropdown">`:
     - Trigger `<button class="dropdown-trigger" type="button" aria-expanded="false" aria-controls="support-submenu" popovertarget="support-submenu">` (with `aria-current="true"` when on `/support/` or `/support/academy/`, plus decorative chevron SVG).
     - Submenu `<ul id="support-submenu" class="dropdown-list">` containing:
       1. **Support & Early Access** (`/support/`)
       2. **Bubble Academy** (`/support/academy/`) with a compact badge (`Beginner Guide`).
   - **Layout Sync in `assets/js/site.js` (`initResponsiveNav`):**
     - Wide inline header (`.site-header.is-wide`): sets `submenu.setAttribute("popover", "auto")` (never `.popover` IDL property, preserving `@oddbird/popover-polyfill` compatibility), `submenu.hidden = false`, hover preview on `(hover: hover)` non-touch pointers, `focusout` dismissal when tabbing out of `.nav-dropdown`, CSS Anchor Positioning (`@supports (position-area: block-end)`) with `getBoundingClientRect()` fixed-position fallback for non-anchor browsers.
     - Narrow collapsed drawer (`.site-header:not(.is-wide)`): removes `popover` attribute and uses clean inline disclosure (`hidden` + `aria-expanded` toggle).
3. **Featured Spotlight Card on `/support/` (`support/index.html`):**
   - Full-width `bento-span-12` spotlight card placed above the four `bento-span-6` support cards (keeping the 2×2 symmetry intact), highlighting the 4 skill tracks, interactive 3D NPC simulations, real measurement decoders, and primary CTA **Launch Bubble Academy →** (`./academy/`).
4. **Cross-Site & In-App Deep-Linking:**
   - Deterministic anchors `#module-0` and `#module-1`..`#module-10` (plus `?sim=uc-1`..`uc-10` URL query auto-activation).
   - Add secondary cross-links from [guide/index.html](guide/index.html) hero and Home `#use-cases` header so beginners discover the guided 3D course effortlessly.

---

## 3. Page Structure & Beginner Learning UX (`support/academy/index.html`)

1. **Academy Hero & Privacy-First Local Progress Bar:**
   - Eyebrow: `Bubble Academy · Interactive 3D Beginner Course`
   - Title, beginner-friendly lead copy, and a `localStorage`-backed (`dds-academy-progress-v1`, zero cookies/network) **Course Progress Bar** (`0 of 10 modules completed` + `Reset Progress` button + `Print Workshop Cheat-Sheet` button).
2. **"What Are You Building Today?" Beginner Project Router:**
   - 7 quick-intent buttons (*Wobbly Appliance / Table*, *Hanging Shelf or TV*, *Roof, Stairs or Drain Slope*, *Phone Camera Bump Tilts Flat Surfaces*, *Crown Molding / Trim Corners*, *Measuring Gaps Without a Tape*, *Overhead Ladder / RV / Client PDF*) that jump directly to the matching module and load its 3D NPC simulation.
3. **Module 0 — Interactive App Anatomy & Tap vs. Long-Press Map:**
   - Side-by-side real portrait screen ([01-spirit-level-2d.webp](assets/img/screens/01-spirit-level-2d.webp)) with **13 clickable numbered pins** decoding every single on-screen control individually: (1) Hamburger Drawer, (2) Level ↔ Protractor Mode Switcher, (3) Tare / Relative Zero Crosshair, (4) Sub-Mode / Target Shortcut, (5) Camera & Optical Launcher, (6) Audio & Spoken Voice Speaker, (7) Unit Pill & Spoken Readout Trigger, (8) 1.0s Quick Calibrate, (9) Measurement History & A4 PDF/CSV, (10) Save Measurement, (11) 1-Tap Rotate Display (Portrait ↔ Landscape Lock), (12) Lock Measurement / Long-Press Auto-Hold, and (13) Reset Calibration with 1-Tap Undo + Damping presets (`Responsive`, `Balanced`, `Construction`).
4. **Docked Interactive 3D NPC Simulation Theater + 10 Hands-On Modules (`#module-1`..`#module-10`):**
   - Sticky `.doc-layout` TOC sidebar on desktop (with completed-lesson checkmarks & track badges).
   - **Shared Interactive 3D NPC Workbench Stage** (single WebGL context that smoothly docks into the active module card—or stays pinned at top on mobile/desktop when triggered via **"Simulate in 3D"** on any module—preventing mobile WebGL context limits while giving every single module its own full interactive 3D NPC scene!).
   - **Inside Every Module (`1` through `10`):**
     1. **Track & Tier Pills** (`Regular · Free`, `Free · 3 Saves`, or `Pro · US$3.99`) + relatable real-world scenario header.
     2. **Dual Visual Stage:**
        - **3D NPC Simulation Trigger / Docked 3D Viewport** (360° drag-to-orbit, labeled `<input type="range">` interactive physics slider, Guided 3-Step Auto-Play, and *Proper Technique vs. Common Mistake* toggle where applicable).
        - **Actual App Screenshot in Hardware Bezel** with **numbered clickable Callout Pins (`1`–`4`)** synced bidirectionally with the step-by-step directions.
     3. **"How to Read These Exact Numbers" Telemetry Decoder:** Monospace breakdown translating the actual numbers shown in the screenshot (e.g., `P 1.5° | R 2.6°`, `315.0° / TILT -45.0°`, `90.0° / Miter: 45.0°`, `5 3/16" / Ref: 3 3/8"`) into physical hand adjustments.
     4. **High-Detail Beginner Directions** (4–5 numbered steps clicking into screenshot pins) + **Trade / Tool Translation Note** (e.g., physical `0°`-center miter saw setting `90° − θ/2`, `2.0%` drain fall = `1.15°`, `1:12` ADA ramp = `4.76°`).
     5. **Do vs. Avoid Beginner Pitfalls** + **1-Question Quick Check** + **Mark Lesson Complete** toggle.
5. **1-Page Printable Garage-Wall Cheat Sheet (`@media print`):**
   - Clean print rules hiding interactive chrome/WebGL canvas and formatting the Golden Accuracy Rules, Trade-Slope Conversion Table, and Tap/Long-Press Shortcuts onto crisp print pages.

---

## 4. 3D Blueprint Craftsman NPC Simulator Architecture (`assets/js/academy-sim3d.js`)

- **Engine:** Self-hosted `assets/js/vendor/three.module.min.js` + `assets/js/vendor/three.LICENSE` (MIT), loaded lazily via dynamic `import()` when `/support/academy/` initializes.
- **Strict CSP & DOM Compliance:**
  - Zero CDN URLs, zero `eval`, zero `data:`/`blob:` image URLs, zero `setAttribute("style", ...)`.
  - Uses `renderer.setSize(w, h, false)` so `<canvas>` layout is controlled purely by CSS classes in `styles.css`.
  - Live 3D phone prop features a metallic mid-frame, glossy front bezel, punch-hole selfie camera, tactile Volume/Power side rockers, USB-C port, and machined triple-lens rear camera island; its screen uses a `512×1024` anisotropic `THREE.CanvasTexture` rendering authentic 1:1 Android UI screens for every scene (2D Bull's-Eye, Dual Tubular Vials, 360° Protractor & Target/Tare, 2-Step Calibration Wizard modal, AR Camera Inclinometer with live Reticle/Plumb/Grid, 2-Line Optical Protractor with 2.5× Loupe, Reference-Scale Optical Tape, Auto-Hold + Voice progress ring, Measurement History sheet + A4 PDF preview, and all 4 `BubbleLevelColors.kt` themes)!
- **Procedural Articulated Human Craftsperson Rig (`createCraftsmanNPC()`):**
  - Lifelike human proportions built from organic Three.js primitives (`CapsuleGeometry`, `SphereGeometry`, `CylinderGeometry`, `BoxGeometry`) with warm natural skin tone, sculpted jaw/chin/nose/ears, sclera + hazel-brown iris/pupil eyes, eyebrows, hair under a tradesman baseball cap, clear workshop safety glasses, rolled-sleeve chambray work shirt, canvas carpenter apron & leather tool belt with brass buckle and carpenter pencil, articulated hands (palm, opposable thumb, 4 fingers), and leather work boots.
  - Driven by target-aware `faceNpcToward`, `aimNpcHeadAt` neck/gaze tracking, analytical 2-bone human arm IK (`reachNpcArmTo`), and orthonormal `makeBasis` tangent phone-edge placement (`placePhoneOnSlopedEdge`) ensuring zero mesh clipping across all inclination angles.
- **10 Parametric 3D Scenes (`UC-1`..`UC-10`):**
  1. `uc-1` (**2D Bull's-Eye Island**): Kneeling NPC adjusting front-right leveling foot on a butcher-block island; slider tilts island `[-3.5°, +3.5°]` until 3D phone screen locks Spring Green `P 0.0° | R 0.0°`.
  2. `uc-2` (**Dual Vials Floating Shelf**): Standing NPC holding walnut shelf on stud wall + phone on top edge; slider levels `R 2.6° → 0.0°`; Lock toggle freezes vials while right arm reaches for 3D drill.
  3. `uc-3` (**360° Protractor Rafter & Tare**): NPC resting phone edge on roof rafter; slider adjusts pitch `0°..60°` (`12:12 = 45.0°` cyan target snap) + cycles `° / % / :12 / mm/m` + toggles `REL` Tare baseline.
  4. `uc-4` (**2-Step 180° Camera-Bump Calibration**): Macro workbench view of phone with visible rear camera bump on an inclined board; slider/stepper plays Step 1 (`g1` 3D arrow), spins phone `180°` in place, records Step 2 (`g2` 3D arrow), and displays resultant `g1 + g2` true-zero vector.
  5. `uc-5` (**AR Camera Inclinometer**): Standing NPC aiming phone at eye level toward distant gable roof & fence post; projects translucent cyan 3D camera sight frustum + cycles `Reticle / Plumb / Grid` & `SIGHT → FROZEN`.
  6. `uc-6` (**2-Line Optical Protractor Crown Corner**): NPC aiming phone upward-parallel at a `91.4°` ceiling molding corner; slider/toggle switches **Proper Square Aim (`0°` skew → `91.4° / Miter 45.7°`)** vs. **Oblique Parallax Mistake (`32°` skew → distorted angle + `"Hold lens parallel"` HUD warning)**.
  7. `uc-7` (**Optical Tape Cabinet & Credit Card**): NPC holding `85.6 mm` card beside cabinet opening; toggle compares **Coplanar (`0 cm` offset → `5 3/16" / 13.2 cm` exact)** vs. **Mistake: Card Held Closer to Lens (`+8 cm` forward → foreshortened error)** + `1/16"` ↔ `Metric` toggle.
  8. `uc-8` (**Hands-Free Ladder Auto-Hold & Voice**): NPC on stepladder pressing phone blindly under overhead joist; `1.2s` dwell fills `HOLDING…` ring, pulses 3D cyan/green acoustic & haptic torus waves (`"Level. Locked at 0.0°"`), then NPC lowers locked phone to eye level.
  9. `uc-9` (**ADA Ramp 3-Point Inspection & PDF**): NPC steps across Bottom (`4.1° / 7.2%`), Mid (`4.6° / 8.0%`), and Top (`4.2° / 7.3%`) of an entry ramp (`≤ 4.76° / 1:12` ADA compliant), logging 3 green checkpins into the A4 PDF report card.
  10. `uc-10` (**Outdoor Sun Glare & 4 Display Themes**): NPC on timber deck with sweeping 3D directional sun (`Shade → Midday Glare`) + live 4-theme switcher (`Workshop Dark`, `Direct Sunlight Light`, `High-Contrast Outdoor`, `Colorblind-Safe` using exact `BubbleLevelColors.kt` hexes).

---

## 5. Verification & Quality Gates

Before completion, all automated and visual checks must pass with **0 errors**:
1. `node --check` across all JS modules (`boot.js`, `i18n.js`, `site.js`, `carousel.js`, `gallery.js`, `academy.js`, `academy-sim3d.js`, `redirect-privacy.js`, `sw.js`).
2. Token parity between [assets/css/tokens.css](assets/css/tokens.css) and [design-tokens.json](design-tokens.json); zero raw hexes, raw `rgba()`, or unguarded `color-mix()` in [assets/css/styles.css](assets/css/styles.css); WCAG 2.2 AA text (`>= 4.5:1`) and control border (`>= 3.0:1`) assertions.
3. 100% key parity across all 9 locale files (`assets/i18n/*.json`), valid HTML tag allowlist (`<strong>`, `<code>`, `<em>`, `<a>`), and localized `BreadcrumbList` + `Course`/`LearningResource` JSON-LD across all `50` built pages in `_site/`.
4. Live browser verification of Support Popover menu, `/support/` spotlight card, `/support/academy/` 3D NPC canvas rendering, interactive sliders, callout pins, reduced-motion safety, and runtime language switching.
