/**
 * DDS Level: Angle & Tape — Interactive Hardware Instrument Simulator
 * Mirrors real math & design tokens from AngleFormatter.kt, OpticalProtractorMath.kt,
 * and BubbleLevelColors.kt.
 */

const UNITS = [
  { id: "deg", label: "Degrees (°)", short: "°" },
  { id: "pct", label: "Slope / Grade (%)", short: "%" },
  { id: "pitch", label: "Roof Pitch (Rise:12)", short: "Rise:12" },
  { id: "mmm", label: "Metric Gradient (mm/m)", short: "mm/m" }
];

function formatAngle(degrees, unitId) {
  const clamped = Math.max(-89.9, Math.min(89.9, degrees));
  const abs = Math.abs(clamped);
  const sign = clamped < -0.04 ? "−" : "";

  if (unitId === "deg") {
    return `${sign}${abs.toFixed(1)}°`;
  }

  const rad = (Math.min(abs, 85) * Math.PI) / 180;
  const tan = Math.tan(rad);

  if (unitId === "pct") {
    return `${sign}${(tan * 100).toFixed(1)}%`;
  }
  if (unitId === "pitch") {
    return `${sign}${(tan * 12).toFixed(1)}:12`;
  }
  return `${sign}${(tan * 1000).toFixed(0)} mm/m`;
}

function formatFractionalInches(mm) {
  const totalInches = mm / 25.4;
  const sixteenths = Math.round(totalInches * 16);
  const whole = Math.floor(sixteenths / 16);
  let rem = sixteenths % 16;
  if (rem === 0) return `${whole}"`;

  let denom = 16;
  while (rem % 2 === 0 && denom > 1) {
    rem /= 2;
    denom /= 2;
  }
  return whole > 0 ? `${whole} ${rem}/${denom}"` : `${rem}/${denom}"`;
}

function initSimulator() {
  const shell = document.getElementById("instrument-sim");
  if (!shell) return;

  const state = {
    mode: "level", // level | protractor | optical | tape
    vialStyle: "bullseye", // bullseye | tubes
    unitIndex: 0,
    theme: "workshop-dark",
    roll: 0.0,
    pitch: 0.0,
    tareRoll: 0.0,
    tarePitch: 0.0,
    tareActive: false,
    protractorAngle: 45.0,
    protractorTilt: 0.4,
    protractorLocked: false,
    opticalAngle: 91.4,
    tapeMm: 214.0,
    tapeImperial: true
  };

  const stage = shell.querySelector("#sim-stage");
  const modeButtons = Array.from(shell.querySelectorAll("[data-sim-mode]"));
  const themeButtons = Array.from(shell.querySelectorAll("[data-sim-theme-btn]"));
  const unitBtn = shell.querySelector("#sim-unit-btn");

  const readout1 = shell.querySelector("#sim-readout-1");
  const readout1Label = shell.querySelector("#sim-readout-1-label");
  const readout1Val = shell.querySelector("#sim-readout-1-val");
  const readout2 = shell.querySelector("#sim-readout-2");
  const readout2Label = shell.querySelector("#sim-readout-2-label");
  const readout2Val = shell.querySelector("#sim-readout-2-val");

  const badgeLeft = shell.querySelector("#sim-badge-left");
  const badgeRight = shell.querySelector("#sim-badge-right");

  const slider1Row = shell.querySelector("#sim-slider-1-row");
  const slider1Label = shell.querySelector("#sim-slider-1-label");
  const slider1 = shell.querySelector("#sim-slider-1");
  const slider1Readout = shell.querySelector("#sim-slider-1-readout");

  const slider2Row = shell.querySelector("#sim-slider-2-row");
  const slider2Label = shell.querySelector("#sim-slider-2-label");
  const slider2 = shell.querySelector("#sim-slider-2");
  const slider2Readout = shell.querySelector("#sim-slider-2-readout");

  const actionA = shell.querySelector("#sim-action-a");
  const actionB = shell.querySelector("#sim-action-b");

  const renderSvg = () => {
    const unit = UNITS[state.unitIndex];

    if (state.mode === "level") {
      const effRoll = state.roll - (state.tareActive ? state.tareRoll : 0);
      const effPitch = state.pitch - (state.tareActive ? state.tarePitch : 0);
      const rollLevel = Math.abs(effRoll) <= 0.5;
      const pitchLevel = Math.abs(effPitch) <= 0.5;
      const bothLevel = rollLevel && pitchLevel;

      readout1.dataset.axis = "roll";
      readout1.dataset.state = rollLevel ? "level" : "active";
      readout1Label.textContent = "ROLL";
      readout1Val.textContent = formatAngle(effRoll, unit.id);

      readout2.dataset.axis = "pitch";
      readout2.dataset.state = pitchLevel ? "level" : "active";
      readout2Label.textContent = "PITCH";
      readout2Val.textContent = formatAngle(effPitch, unit.id);

      badgeLeft.textContent = state.tareActive ? "REL · TARE ACTIVE" : state.vialStyle === "bullseye" ? "2D BULL'S-EYE" : "DUAL TUBES";
      badgeLeft.dataset.tone = state.tareActive ? "target" : "";
      badgeRight.textContent = bothLevel ? "LEVEL · 0.0°" : "LIVE SENSOR";
      badgeRight.dataset.tone = bothLevel ? "safe" : "";

      if (state.vialStyle === "bullseye") {
        const bx = 200 + Math.max(-78, Math.min(78, effRoll * 4.2));
        const by = 150 + Math.max(-78, Math.min(78, effPitch * 4.2));
        const rollColor = rollLevel ? "var(--sim-safe)" : "var(--sim-accent)";
        const pitchColor = pitchLevel ? "var(--sim-safe)" : "var(--sim-warning)";
        const bubbleColor = bothLevel ? "var(--sim-safe)" : "var(--sim-accent)";

        stage.innerHTML = `
          <svg viewBox="0 0 400 300" role="img" aria-label="2D Bull's-Eye spirit level showing roll ${effRoll.toFixed(1)} degrees and pitch ${effPitch.toFixed(1)} degrees">
            <defs>
              <radialGradient id="bubbleGrad" cx="35%" cy="30%" r="70%">
                <stop offset="0%" stop-color="#ffffff" stop-opacity="0.85"/>
                <stop offset="32%" stop-color="${bubbleColor}" stop-opacity="0.95"/>
                <stop offset="100%" stop-color="${bubbleColor}" stop-opacity="0.35"/>
              </radialGradient>
            </defs>
            <circle cx="200" cy="150" r="112" fill="none" stroke="var(--sim-border)" stroke-width="2"/>
            <circle cx="200" cy="150" r="76" fill="none" stroke="var(--sim-tick-minor)" stroke-width="1" stroke-dasharray="4 4"/>
            <circle cx="200" cy="150" r="32" fill="none" stroke="${bothLevel ? "var(--sim-safe)" : "var(--sim-tick)"}" stroke-width="${bothLevel ? 2.5 : 1.5}"/>
            <line x1="88" y1="150" x2="312" y2="150" stroke="${rollColor}" stroke-width="1.6" opacity="0.72"/>
            <line x1="200" y1="38" x2="200" y2="262" stroke="${pitchColor}" stroke-width="1.6" opacity="0.72"/>
            <circle cx="${bx.toFixed(1)}" cy="${by.toFixed(1)}" r="22" fill="url(#bubbleGrad)" stroke="${bubbleColor}" stroke-width="2"/>
            <circle cx="${(bx - 6).toFixed(1)}" cy="${(by - 6).toFixed(1)}" r="5" fill="#ffffff" opacity="0.75"/>
          </svg>
        `;
      } else {
        const hx = 200 + Math.max(-88, Math.min(88, effRoll * 4.8));
        const vy = 150 + Math.max(-68, Math.min(68, effPitch * 3.8));
        const rollColor = rollLevel ? "var(--sim-safe)" : "var(--sim-accent)";
        const pitchColor = pitchLevel ? "var(--sim-safe)" : "var(--sim-warning)";

        stage.innerHTML = `
          <svg viewBox="0 0 400 300" role="img" aria-label="Dual orthogonal tubular vials showing roll ${effRoll.toFixed(1)} degrees and pitch ${effPitch.toFixed(1)} degrees">
            <!-- Horizontal Roll Tube -->
            <rect x="64" y="70" width="272" height="52" rx="26" fill="var(--sim-surface)" stroke="${rollColor}" stroke-width="2"/>
            <line x1="176" y1="70" x2="176" y2="122" stroke="var(--sim-tick)" stroke-width="1.5"/>
            <line x1="224" y1="70" x2="224" y2="122" stroke="var(--sim-tick)" stroke-width="1.5"/>
            <rect x="${(hx - 24).toFixed(1)}" y="78" width="48" height="36" rx="18" fill="${rollColor}" opacity="0.88"/>
            <rect x="${(hx - 14).toFixed(1)}" y="83" width="20" height="7" rx="3.5" fill="#ffffff" opacity="0.55"/>
            <text x="64" y="58" fill="${rollColor}" font-family="monospace" font-size="11" font-weight="700">HORIZONTAL ROLL</text>

            <!-- Vertical Pitch Tube -->
            <rect x="174" y="144" width="52" height="132" rx="26" fill="var(--sim-surface)" stroke="${pitchColor}" stroke-width="2"/>
            <line x1="174" y1="194" x2="226" y2="194" stroke="var(--sim-tick)" stroke-width="1.5"/>
            <line x1="174" y1="226" x2="226" y2="226" stroke="var(--sim-tick)" stroke-width="1.5"/>
            <rect x="182" y="${(vy + 46).toFixed(1)}" width="36" height="28" rx="14" fill="${pitchColor}" opacity="0.9"/>
            <text x="240" y="214" fill="${pitchColor}" font-family="monospace" font-size="11" font-weight="700">VERTICAL PITCH</text>
          </svg>
        `;
      }
      return;
    }

    if (state.mode === "protractor") {
      const target = 45.0;
      const snapped = Math.abs(state.protractorAngle - target) <= 0.5;
      const tiltLevel = Math.abs(state.protractorTilt) <= 0.5;
      const angleColor = snapped ? "var(--sim-safe)" : "var(--sim-accent)";
      const tiltColor = tiltLevel ? "var(--sim-safe)" : "var(--sim-warning)";

      readout1.dataset.axis = "roll";
      readout1.dataset.state = snapped ? "level" : "active";
      readout1Label.textContent = "ANGLE";
      readout1Val.textContent = formatAngle(state.protractorAngle, unit.id);

      readout2.dataset.axis = "pitch";
      readout2.dataset.state = tiltLevel ? "level" : "active";
      readout2Label.textContent = "TILT";
      readout2Val.textContent = formatAngle(state.protractorTilt, unit.id);

      badgeLeft.textContent = state.protractorLocked ? "HUB LOCKED" : "TARGET · 45.0°";
      badgeLeft.dataset.tone = state.protractorLocked ? "target" : snapped ? "safe" : "";
      badgeRight.textContent = snapped ? "TARGET SNAPPED" : "360° DIAL";
      badgeRight.dataset.tone = snapped ? "safe" : "";

      let ticks = "";
      for (let deg = 0; deg < 360; deg += 5) {
        const rad = ((deg - 90) * Math.PI) / 180;
        const isMajor = deg % 30 === 0;
        const rOuter = 114;
        const rInner = isMajor ? 99 : 107;
        const x1 = 200 + Math.cos(rad) * rInner;
        const y1 = 150 + Math.sin(rad) * rInner;
        const x2 = 200 + Math.cos(rad) * rOuter;
        const y2 = 150 + Math.sin(rad) * rOuter;
        ticks += `<line x1="${x1.toFixed(1)}" y1="${y1.toFixed(1)}" x2="${x2.toFixed(1)}" y2="${y2.toFixed(1)}" stroke="${isMajor ? "var(--sim-tick)" : "var(--sim-tick-minor)"}" stroke-width="${isMajor ? 1.8 : 1}"/>`;
      }

      const angleRad = ((state.protractorAngle - 90) * Math.PI) / 180;
      const targetRad = ((target - 90) * Math.PI) / 180;
      const nx = 200 + Math.cos(angleRad) * 94;
      const ny = 150 + Math.sin(angleRad) * 94;
      const tx = 200 + Math.cos(targetRad) * 116;
      const ty = 150 + Math.sin(targetRad) * 116;

      stage.innerHTML = `
        <svg viewBox="0 0 400 300" role="img" aria-label="360 degree protractor dial set to ${state.protractorAngle.toFixed(1)} degrees with target snap at 45 degrees">
          <circle cx="200" cy="150" r="118" fill="none" stroke="var(--sim-border)" stroke-width="2"/>
          ${ticks}
          <!-- Target Marker at 45° -->
          <circle cx="${tx.toFixed(1)}" cy="${ty.toFixed(1)}" r="6" fill="${snapped ? "var(--sim-safe)" : "var(--sim-target)"}"/>
          <!-- Angle Needle -->
          <line x1="200" y1="150" x2="${nx.toFixed(1)}" y2="${ny.toFixed(1)}" stroke="${angleColor}" stroke-width="4" stroke-linecap="round"/>
          <!-- Center Hub -->
          <circle cx="200" cy="150" r="44" fill="var(--sim-dial)" stroke="${angleColor}" stroke-width="3"/>
          <text x="200" y="147" text-anchor="middle" fill="${angleColor}" font-family="monospace" font-size="18" font-weight="700">${state.protractorAngle.toFixed(1)}°</text>
          <text x="200" y="166" text-anchor="middle" fill="${tiltColor}" font-family="monospace" font-size="10" font-weight="700">${state.protractorLocked ? "LOCKED" : "HUB · TAP"}</text>
        </svg>
      `;
      return;
    }

    if (state.mode === "optical") {
      const deg = state.opticalAngle;
      const miter = deg / 2;
      const supp = 180 - deg;
      const standardAngles = [30, 45, 60, 90, 120, 135, 150];
      const snapped = standardAngles.some((s) => Math.abs(deg - s) <= 0.5);
      const arcColor = snapped ? "var(--sim-safe)" : "var(--sim-target)";

      readout1.dataset.axis = "optical";
      readout1.dataset.state = snapped ? "level" : "active";
      readout1Label.textContent = "INTERIOR θ";
      readout1Val.textContent = `${deg.toFixed(1)}°`;

      readout2.dataset.axis = "pitch";
      readout2.dataset.state = snapped ? "level" : "active";
      readout2Label.textContent = "½ MITER";
      readout2Val.textContent = `${miter.toFixed(1)}°`;

      badgeLeft.textContent = `SUPP: ${supp.toFixed(1)}°`;
      badgeLeft.dataset.tone = "target";
      badgeRight.textContent = snapped ? "STANDARD SNAP" : "2.5× LOUPE ACTIVE";
      badgeRight.dataset.tone = snapped ? "safe" : "";

      const vx = 152;
      const vy = 212;
      const len = 132;
      const rayA = { x: vx + len, y: vy };
      const radB = (-deg * Math.PI) / 180;
      const rayB = { x: vx + Math.cos(radB) * len, y: vy + Math.sin(radB) * len };
      const arcR = 54;
      const ax2 = vx + Math.cos(radB) * arcR;
      const ay2 = vy + Math.sin(radB) * arcR;
      const largeArc = deg > 180 ? 1 : 0;

      stage.innerHTML = `
        <svg viewBox="0 0 400 300" role="img" aria-label="2-Line optical photo protractor measuring ${deg.toFixed(1)} degrees with half miter ${miter.toFixed(1)} degrees">
          <!-- Stylized crown-molding / miter corner backdrop -->
          <rect x="0" y="0" width="400" height="300" fill="#10151f"/>
          <path d="M 30 212 L 370 212" stroke="rgba(255,255,255,0.12)" stroke-width="18"/>
          <path d="M ${vx} ${vy} L ${(vx + Math.cos(radB) * 210).toFixed(1)} ${(vy + Math.sin(radB) * 210).toFixed(1)}" stroke="rgba(255,255,255,0.12)" stroke-width="18"/>
          <!-- Shaded Angle Wedge -->
          <path d="M ${vx} ${vy} L ${vx + arcR} ${vy} A ${arcR} ${arcR} 0 ${largeArc} 0 ${ax2.toFixed(1)} ${ay2.toFixed(1)} Z" fill="${arcColor}" opacity="0.22"/>
          <path d="M ${vx + arcR} ${vy} A ${arcR} ${arcR} 0 ${largeArc} 0 ${ax2.toFixed(1)} ${ay2.toFixed(1)}" fill="none" stroke="${arcColor}" stroke-width="2.5"/>
          <!-- Rays -->
          <line x1="${vx}" y1="${vy}" x2="${rayA.x}" y2="${rayA.y}" stroke="#00e5ff" stroke-width="3" stroke-linecap="round"/>
          <line x1="${vx}" y1="${vy}" x2="${rayB.x.toFixed(1)}" y2="${rayB.y.toFixed(1)}" stroke="#ffd600" stroke-width="3" stroke-linecap="round"/>
          <!-- Handles -->
          <circle cx="${vx}" cy="${vy}" r="8" fill="#ff5722" stroke="#ffffff" stroke-width="2"/>
          <circle cx="${rayA.x}" cy="${rayA.y}" r="7" fill="#00e5ff" stroke="#0d1016" stroke-width="2"/>
          <circle cx="${rayB.x.toFixed(1)}" cy="${rayB.y.toFixed(1)}" r="7" fill="#ffd600" stroke="#0d1016" stroke-width="2"/>
          <!-- 2.5x Magnifier Loupe Inset -->
          <g transform="translate(316, 98)">
            <circle cx="0" cy="0" r="46" fill="#0b0f17" stroke="${arcColor}" stroke-width="2.5"/>
            <line x1="-26" y1="0" x2="26" y2="0" stroke="rgba(255,255,255,0.28)" stroke-width="1"/>
            <line x1="0" y1="-26" x2="0" y2="26" stroke="rgba(255,255,255,0.28)" stroke-width="1"/>
            <line x1="0" y1="0" x2="34" y2="0" stroke="#00e5ff" stroke-width="3"/>
            <line x1="0" y1="0" x2="${(Math.cos(radB) * 34).toFixed(1)}" y2="${(Math.sin(radB) * 34).toFixed(1)}" stroke="#ffd600" stroke-width="3"/>
            <circle cx="0" cy="0" r="4.5" fill="#ff5722"/>
            <text x="0" y="34" text-anchor="middle" fill="#ffffff" font-family="monospace" font-size="9" font-weight="700">2.5× LOUPE</text>
          </g>
        </svg>
      `;
      return;
    }

    // Mode 4: Reference-Scale Optical Tape Measure
    const mm = state.tapeMm;
    const cmStr = mm >= 100 ? `${(mm / 10).toFixed(1)} cm` : `${mm.toFixed(0)} mm`;
    const fracStr = formatFractionalInches(mm);

    readout1.dataset.axis = "roll";
    readout1.dataset.state = "level";
    readout1Label.textContent = state.tapeImperial ? "SPAN (1/16\")" : "SPAN (METRIC)";
    readout1Val.textContent = state.tapeImperial ? fracStr : cmStr;

    readout2.dataset.axis = "pitch";
    readout2.dataset.state = "active";
    readout2Label.textContent = "REF LOCKED";
    readout2Val.textContent = state.tapeImperial ? '3 3/8"' : "85.6 mm";

    badgeLeft.textContent = "REF: CREDIT CARD (85.6mm)";
    badgeLeft.dataset.tone = "target";
    badgeRight.textContent = state.tapeImperial ? "IMPERIAL 1/16\"" : "METRIC mm/cm";
    badgeRight.dataset.tone = "safe";

    const spanPx = Math.max(70, Math.min(280, (mm / 320) * 260 + 40));
    const x1 = 200 - spanPx / 2;
    const x2 = 200 + spanPx / 2;

    stage.innerHTML = `
      <svg viewBox="0 0 400 300" role="img" aria-label="Optical tape measure showing ${state.tapeImperial ? fracStr : cmStr} calibrated to a credit card reference">
        <rect x="0" y="0" width="400" height="300" fill="#10151f"/>
        <!-- Reference Credit Card Object -->
        <rect x="128" y="54" width="144" height="74" rx="10" fill="rgba(255,214,0,0.09)" stroke="rgba(255,214,0,0.45)" stroke-width="1.5"/>
        <line x1="142" y1="104" x2="258" y2="104" stroke="#ffd600" stroke-width="2.5" stroke-dasharray="6 4"/>
        <circle cx="142" cy="104" r="5.5" fill="#ffd600"/>
        <circle cx="258" cy="104" r="5.5" fill="#ffd600"/>
        <text x="200" y="82" text-anchor="middle" fill="#ffd600" font-family="monospace" font-size="10.5" font-weight="700">REF LOCKED · 85.6mm</text>

        <!-- Measured Span Bar -->
        <line x1="${x1.toFixed(1)}" y1="206" x2="${x2.toFixed(1)}" y2="206" stroke="#00e676" stroke-width="4" stroke-linecap="round"/>
        <line x1="${x1.toFixed(1)}" y1="190" x2="${x1.toFixed(1)}" y2="222" stroke="#00e676" stroke-width="2"/>
        <line x1="${x2.toFixed(1)}" y1="190" x2="${x2.toFixed(1)}" y2="222" stroke="#00e676" stroke-width="2"/>
        <circle cx="${x1.toFixed(1)}" cy="206" r="7" fill="#00e676" stroke="#0d1016" stroke-width="2"/>
        <circle cx="${x2.toFixed(1)}" cy="206" r="7" fill="#00e676" stroke="#0d1016" stroke-width="2"/>

        <!-- Floating Midpoint Callout Pill -->
        <rect x="136" y="156" width="128" height="30" rx="15" fill="#00e676"/>
        <text x="200" y="176" text-anchor="middle" fill="#0b1015" font-family="monospace" font-size="13" font-weight="700">${state.tapeImperial ? fracStr : cmStr}</text>
      </svg>
    `;
  };

  const syncControls = () => {
    shell.dataset.simTheme = state.theme;
    unitBtn.textContent = `Unit: ${UNITS[state.unitIndex].short}`;

    for (const btn of modeButtons) {
      btn.setAttribute("aria-pressed", String(btn.dataset.simMode === state.mode));
    }
    for (const btn of themeButtons) {
      btn.setAttribute("aria-pressed", String(btn.dataset.simThemeBtn === state.theme));
    }

    if (state.mode === "level") {
      slider1Row.hidden = false;
      slider2Row.hidden = false;
      slider1Label.textContent = "Roll (°)";
      slider1.min = "-20";
      slider1.max = "20";
      slider1.step = "0.2";
      slider1.value = String(state.roll);
      slider1Readout.textContent = `${state.roll.toFixed(1)}°`;

      slider2Label.textContent = "Pitch (°)";
      slider2.min = "-20";
      slider2.max = "20";
      slider2.step = "0.2";
      slider2.value = String(state.pitch);
      slider2Readout.textContent = `${state.pitch.toFixed(1)}°`;

      actionA.textContent = state.vialStyle === "bullseye" ? "Dual Tubes" : "2D Bull's-Eye";
      actionA.setAttribute("aria-pressed", String(state.vialStyle === "tubes"));
      actionB.textContent = state.tareActive ? "Clear Tare" : "Zero (Tare)";
      actionB.setAttribute("aria-pressed", String(state.tareActive));
    } else if (state.mode === "protractor") {
      slider1Row.hidden = false;
      slider2Row.hidden = true;
      slider1Label.textContent = "Angle (°)";
      slider1.min = "0";
      slider1.max = "180";
      slider1.step = "0.5";
      slider1.value = String(state.protractorAngle);
      slider1Readout.textContent = `${state.protractorAngle.toFixed(1)}°`;

      actionA.textContent = "Snap 45.0°";
      actionA.setAttribute("aria-pressed", String(Math.abs(state.protractorAngle - 45) <= 0.5));
      actionB.textContent = state.protractorLocked ? "Unlock Hub" : "Lock Hub";
      actionB.setAttribute("aria-pressed", String(state.protractorLocked));
    } else if (state.mode === "optical") {
      slider1Row.hidden = false;
      slider2Row.hidden = true;
      slider1Label.textContent = "Corner (°)";
      slider1.min = "30";
      slider1.max = "150";
      slider1.step = "0.2";
      slider1.value = String(state.opticalAngle);
      slider1Readout.textContent = `${state.opticalAngle.toFixed(1)}°`;

      actionA.textContent = "Crown 91.4°";
      actionA.setAttribute("aria-pressed", String(Math.abs(state.opticalAngle - 91.4) < 0.2));
      actionB.textContent = "Square 90.0°";
      actionB.setAttribute("aria-pressed", String(Math.abs(state.opticalAngle - 90) < 0.2));
    } else {
      slider1Row.hidden = false;
      slider2Row.hidden = true;
      slider1Label.textContent = "Span (mm)";
      slider1.min = "40";
      slider1.max = "320";
      slider1.step = "1";
      slider1.value = String(state.tapeMm);
      slider1Readout.textContent = `${state.tapeMm.toFixed(0)} mm`;

      actionA.textContent = state.tapeImperial ? "Switch Metric" : "Switch 1/16\"";
      actionA.setAttribute("aria-pressed", String(!state.tapeImperial));
      actionB.textContent = "Preset 8 7/16\"";
      actionB.setAttribute("aria-pressed", String(Math.abs(state.tapeMm - 214) <= 1));
    }

    renderSvg();
  };

  modeButtons.forEach((btn) => {
    btn.addEventListener("click", () => {
      state.mode = btn.dataset.simMode;
      syncControls();
    });
  });

  themeButtons.forEach((btn) => {
    btn.addEventListener("click", () => {
      state.theme = btn.dataset.simThemeBtn;
      syncControls();
    });
  });

  unitBtn.addEventListener("click", () => {
    state.unitIndex = (state.unitIndex + 1) % UNITS.length;
    syncControls();
  });

  slider1.addEventListener("input", () => {
    const val = parseFloat(slider1.value);
    if (state.mode === "level") state.roll = val;
    else if (state.mode === "protractor" && !state.protractorLocked) state.protractorAngle = val;
    else if (state.mode === "optical") state.opticalAngle = val;
    else if (state.mode === "tape") state.tapeMm = val;
    syncControls();
  });

  slider2.addEventListener("input", () => {
    state.pitch = parseFloat(slider2.value);
    syncControls();
  });

  actionA.addEventListener("click", () => {
    if (state.mode === "level") {
      state.vialStyle = state.vialStyle === "bullseye" ? "tubes" : "bullseye";
    } else if (state.mode === "protractor") {
      state.protractorLocked = false;
      state.protractorAngle = 45.0;
    } else if (state.mode === "optical") {
      state.opticalAngle = 91.4;
    } else {
      state.tapeImperial = !state.tapeImperial;
    }
    syncControls();
  });

  actionB.addEventListener("click", () => {
    if (state.mode === "level") {
      if (state.tareActive) {
        state.tareActive = false;
        state.tareRoll = 0;
        state.tarePitch = 0;
      } else {
        state.tareActive = true;
        state.tareRoll = state.roll;
        state.tarePitch = state.pitch;
      }
    } else if (state.mode === "protractor") {
      state.protractorLocked = !state.protractorLocked;
    } else if (state.mode === "optical") {
      state.opticalAngle = 90.0;
    } else {
      state.tapeMm = 214.0;
    }
    syncControls();
  });

  syncControls();
}

initSimulator();
