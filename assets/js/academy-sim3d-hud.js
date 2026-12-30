/**
 * DDS Level: Angle & Tape — Interactive 3D Blueprint Craftsman NPC Simulator
 * Single shared WebGL context rendering 10 parametric workshop & job-site scenes
 * with an articulated 3D Human Craftsperson NPC, live 512x1024 CanvasTexture phone HUD,
 * full 10-language localization, 2-finger pinch zoom, touch-scroll safety,
 * keyboard orbit controls, WebGL context recovery, and 1:1 Android math parity.
 */

export const PALETTES = {
  workshop: {
    nameKey: "thWorkshop",
    fallbackName: "Workshop Dark",
    bgTop: "#141414",
    bgBot: "#0d0d0d",
    dial: "#121212",
    ring: "rgba(255,255,255,0.22)",
    text: "#ffffff",
    roll: "#ff5722",
    pitch: "#ffd600",
    safe: "#00e676",
    target: "#00e5ff",
  },
  daylight: {
    nameKey: "thDaylight",
    fallbackName: "Direct Sunlight",
    bgTop: "#f4f6f9",
    bgBot: "#e4e9f0",
    dial: "#ffffff",
    ring: "rgba(15,23,42,0.28)",
    text: "#0f172a",
    roll: "#bf360c",
    pitch: "#7d4800",
    safe: "#00793b",
    target: "#006b8f",
  },
  hc: {
    nameKey: "thHc",
    fallbackName: "High-Contrast",
    bgTop: "#000000",
    bgBot: "#050505",
    dial: "#050505",
    ring: "rgba(255,255,255,0.88)",
    text: "#ffffff",
    roll: "#ffd600",
    pitch: "#00f0ff", // Exact BubbleLevelColors.kt HighContrast pitchAxisColor (Cyan)
    safe: "#00ff7f",
    target: "#00f0ff",
  },
  cb: {
    nameKey: "thCb",
    fallbackName: "Colorblind-Safe",
    bgTop: "#11161d",
    bgBot: "#0a0e14",
    dial: "#0e141c",
    ring: "rgba(226,236,255,0.32)",
    text: "#ffffff",
    roll: "#e69f00",
    pitch: "#f0e442",
    safe: "#56b4e9", // Exact Okabe-Ito Sky Blue level lock
    target: "#cc79a7",
  },
};

export const THEME_KEYS = ["workshop", "daylight", "hc", "cb"];
export const UNITS = ["deg", "pct", "roof", "mmm"];
export const UNIT_STR_KEYS = { deg: "uDeg", pct: "uPct", roof: "uRoof", mmm: "uMmm" };
export const AR_OVERLAY_KEYS = ["ovReticle", "ovPlumb", "ovGrid"];
export const DWELL_KEYS = ["dwFast", "dwBal", "dwSteady"];
export const DWELL_LATCH_THRESHOLDS = [45, 60, 75];

export const SCENE_CONFIGS = {
  "uc-1": {
    idx: 1,
    min: -35,
    max: 35,
    initial: -24,
    cam: { yaw: 0.8, pitch: 0.33, dist: 3.05, targetY: 0.59, edgePitch: 0.48 },
    auxType: "unit",
  },
  "uc-2": {
    idx: 2,
    min: -40,
    max: 40,
    initial: 26,
    cam: { yaw: 0.32, pitch: 0.22, dist: 3.1, targetY: 1.25 },
    auxType: "lock",
  },
  "uc-3": {
    idx: 3,
    min: 0,
    max: 60,
    initial: 45,
    cam: { yaw: 0.95, pitch: 0.24, dist: 3.5, targetY: 1.02, edgeYaw: 0.85 },
    auxType: "unit",
  },
  "uc-4": {
    idx: 4,
    min: 0,
    max: 100,
    initial: 0,
    cam: { yaw: 0.52, pitch: 0.42, dist: 2.95, targetY: 0.9, edgePitch: 0.36 },
    auxType: "calstep",
  },
  "uc-5": {
    idx: 5,
    min: -25,
    max: 25,
    initial: -8,
    cam: { yaw: -0.52, pitch: 0.24, dist: 4.1, targetY: 1.32, edgeYaw: -0.84 },
    auxType: "overlay",
  },
  "uc-6": {
    idx: 6,
    min: 84,
    max: 98,
    initial: 91,
    cam: { yaw: -0.55, pitch: 0.2, dist: 3.65, targetY: 1.42, edgeYaw: -0.82 },
    auxType: "miter",
  },
  "uc-7": {
    idx: 7,
    min: 95,
    max: 240,
    initial: 132,
    cam: { yaw: 0.78, pitch: 0.2, dist: 3.15, targetY: 1.24, edgeYaw: 0.83 },
    auxType: "tapeunit",
  },
  "uc-8": {
    idx: 8,
    min: 0,
    max: 100,
    initial: 25,
    cam: { yaw: 0.62, pitch: 0.025, dist: 3.85, targetY: 1.42, edgePitch: -0.16 },
    auxType: "dwell",
  },
  "uc-9": {
    idx: 9,
    min: 0,
    max: 100,
    initial: 35,
    cam: { yaw: 0.56, pitch: 0.36, dist: 4.65, targetY: 0.78, edgePitch: 0.68 },
    auxType: "pdf",
  },
  "uc-10": {
    idx: 10,
    min: 0,
    max: 100,
    initial: 80,
    cam: { yaw: 0.52, pitch: 0.32, dist: 3.45, targetY: 0.92, edgePitch: 0.44 },
    auxType: "theme",
  },
};

// Safe rounded-rect helper supporting older Android 12 WebViews (Chromium < 99)
function pathRoundRect(ctx, x, y, w, h, r) {
  if (typeof ctx.roundRect === "function") {
    ctx.roundRect(x, y, w, h, r);
    return;
  }
  const rad = Math.min(r, w / 2, h / 2);
  ctx.moveTo(x + rad, y);
  ctx.arcTo(x + w, y, x + w, y + h, rad);
  ctx.arcTo(x + w, y + h, x, y + h, rad);
  ctx.arcTo(x, y + h, x, y, rad);
  ctx.arcTo(x, y, x + w, y, rad);
  ctx.closePath();
}

export function getActiveLang() {
  return document.documentElement.lang || "en";
}

const _numFmtCache = new Map();

export function fmtNum(val, decimals = 1) {
  const lang = getActiveLang();
  const key = `${lang}:${decimals}`;
  try {
    let nf = _numFmtCache.get(key);
    if (!nf) {
      nf = new Intl.NumberFormat(lang, {
        minimumFractionDigits: decimals,
        maximumFractionDigits: decimals,
      });
      _numFmtCache.set(key, nf);
    }
    return nf.format(val);
  } catch {
    return Number(val).toFixed(decimals);
  }
}

// 1:1 parity with Android AngleFormatter.kt (mod-180 slope wrapping, overflow bounds, 0.1 mm/m)
export function formatAngleUnit(deg, unitKey) {
  if (unitKey === "deg") {
    const clean = Math.abs(deg) < 0.05 ? 0 : deg;
    return `${fmtNum(clean, 1)}°`;
  }
  let slopeAngle = deg % 180;
  if (slopeAngle > 90) slopeAngle -= 180;
  if (slopeAngle < -90) slopeAngle += 180;

  const suffix = unitKey === "pct" ? "%" : unitKey === "roof" ? ":12" : " mm/m";
  const limit = unitKey === "mmm" ? 9999 : 999;
  if (Math.abs(slopeAngle) === 90) {
    return `${slopeAngle < 0 ? "<-" : ">"}${limit}${suffix}`;
  }
  const slope = Math.tan((slopeAngle * Math.PI) / 180);
  const raw =
    unitKey === "pct" ? slope * 100 : unitKey === "roof" ? slope * 12 : slope * 1000;
  if (Math.abs(raw) > limit) {
    return `${raw < 0 ? "<-" : ">"}${limit}${suffix}`;
  }
  const mag = Math.abs(raw) < 0.05 ? 0 : Math.abs(raw);
  const sign = mag === 0 ? "" : raw < 0 ? "-" : "";
  return `${sign}${fmtNum(mag, 1)}${suffix}`;
}

export function formatSixteenths(mm) {
  const total16 = Math.round((mm * 16) / 25.4);
  const whole = Math.floor(total16 / 16);
  const rem = total16 % 16;
  if (rem === 0) return `${whole}"`;
  let num = rem;
  let den = 16;
  while (num % 2 === 0 && den % 2 === 0) {
    num /= 2;
    den /= 2;
  }
  return whole === 0 ? `${num}/${den}"` : `${whole} ${num}/${den}"`;
}

export function readSimStrings() {
  const bank = document.getElementById("academy-sim-strings");
  const map = {};
  if (bank) {
    bank.querySelectorAll("[data-sim-key]").forEach((el) => {
      map[el.dataset.simKey] = el.textContent || "";
    });
  }
  return (key, fallback = "") => map[key] || fallback;
}

export function createPhoneHudRenderer(THREE, renderer) {
  const screenCanvas = document.createElement("canvas");
  screenCanvas.width = 512;
  screenCanvas.height = 1024;
  const sctx = screenCanvas.getContext("2d");
  const screenTexture = new THREE.CanvasTexture(screenCanvas);
  screenTexture.colorSpace = THREE.SRGBColorSpace;
  screenTexture.anisotropy = Math.min(8, renderer.capabilities.getMaxAnisotropy());
  screenTexture.minFilter = THREE.LinearMipmapLinearFilter;
  screenTexture.magFilter = THREE.LinearFilter;
  // Keep the live display in front of the dark glass on lower-precision
  // depth buffers, especially when the handset is small or nearly edge-on.
  const screenMat = new THREE.MeshBasicMaterial({
    map: screenTexture, toneMapped: false,
    polygonOffset: true, polygonOffsetUnits: -2,
  });

  function drawPhoneHUD(hud, themeIdx = 0) {
    const tKey = hud.forceCameraDark ? "workshop" : THEME_KEYS[themeIdx] || "workshop";
    const pal = PALETTES[tKey] || PALETTES.workshop;
    const isLight = !hud.forceCameraDark && tKey === "daylight";
    const isHc = !hud.forceCameraDark && tKey === "hc";
    const glassFill = isLight
      ? "rgba(15,23,42,0.075)"
      : isHc
        ? "rgba(255,255,255,0.12)"
        : "rgba(255,255,255,0.085)";
    const glassBorder = isLight
      ? "rgba(15,23,42,0.24)"
      : isHc
        ? "rgba(255,255,255,0.86)"
        : "rgba(255,255,255,0.2)";
    const iconFg = isLight ? "#0f172a" : "#f8fafc";
    const mutedFg = isLight ? "#475569" : "#94a3b8";
    const onAccentFg = isLight ? "#ffffff" : "#0b0d10";
    const w = 512;
    const h = 1024;
    const cx = w / 2;

    sctx.save();
    // Clip whole screen inside realistic rounded OLED corners
    sctx.fillStyle = "#05070a";
    sctx.fillRect(0, 0, w, h);
    sctx.beginPath();
    pathRoundRect(sctx, 4, 4, w - 8, h - 8, 42);
    sctx.clip();

    const grad = sctx.createLinearGradient(0, 0, 0, h);
    grad.addColorStop(0, hud.forceCameraDark ? "#0d1118" : pal.bgTop);
    grad.addColorStop(1, hud.forceCameraDark ? "#080a0f" : pal.bgBot);
    sctx.fillStyle = grad;
    sctx.fillRect(0, 0, w, h);

    const drawStatusBar = (lightText = !isLight) => {
      const fg = lightText ? "#f8fafc" : "#0f172a";
      sctx.fillStyle = fg;
      sctx.font = "600 20px sans-serif";
      sctx.textAlign = "left";
      sctx.fillText("9:41", 30, 38);
      // Signal bars
      for (let b = 0; b < 4; b++) {
        const bh = 7 + b * 4;
        sctx.fillRect(408 + b * 7, 37 - bh, 4.5, bh);
      }
      // Battery outline + fill
      sctx.strokeStyle = fg;
      sctx.lineWidth = 2;
      sctx.beginPath();
      pathRoundRect(sctx, 448, 22, 30, 15, 3);
      sctx.stroke();
      sctx.fillRect(451, 25, 22, 9);
      sctx.fillRect(479, 26, 3, 7);
    };

    const drawHomeBar = (lightBar = !isLight) => {
      sctx.fillStyle = lightBar ? "rgba(255,255,255,0.8)" : "rgba(15,23,42,0.45)";
      sctx.beginPath();
      pathRoundRect(sctx, cx - 76, h - 22, 152, 6, 3);
      sctx.fill();
    };

    const drawGlassCircle = (x, y, r, opts = {}) => {
      sctx.fillStyle = opts.fill || glassFill;
      sctx.beginPath();
      sctx.arc(x, y, r, 0, Math.PI * 2);
      sctx.fill();
      sctx.strokeStyle = opts.border || glassBorder;
      sctx.lineWidth = opts.borderW || (isHc ? 2.5 : 1.8);
      sctx.stroke();
    };

    const drawGlassRoundBox = (x, y, bw, bh, rad, opts = {}) => {
      sctx.fillStyle = opts.fill || glassFill;
      sctx.beginPath();
      pathRoundRect(sctx, x, y, bw, bh, rad);
      sctx.fill();
      sctx.strokeStyle = opts.border || glassBorder;
      sctx.lineWidth = opts.borderW || (isHc ? 2.5 : 1.8);
      sctx.stroke();
    };

    const drawCrosshairIcon = (x, y, r, color) => {
      sctx.strokeStyle = color;
      sctx.lineWidth = 2.6;
      sctx.beginPath();
      sctx.arc(x, y, r * 0.65, 0, Math.PI * 2);
      sctx.stroke();
      sctx.beginPath();
      sctx.moveTo(x - r, y);
      sctx.lineTo(x - r * 0.45, y);
      sctx.moveTo(x + r * 0.45, y);
      sctx.lineTo(x + r, y);
      sctx.moveTo(x, y - r);
      sctx.lineTo(x, y - r * 0.45);
      sctx.moveTo(x, y + r * 0.45);
      sctx.lineTo(x, y + r);
      sctx.stroke();
      sctx.fillStyle = color;
      sctx.beginPath();
      sctx.arc(x, y, 3, 0, Math.PI * 2);
      sctx.fill();
    };

    const drawMainAppChrome = (opts = {}) => {
      const isProtractor = Boolean(opts.protractor);
      const isTare = Boolean(opts.rel);
      const isLocked = Boolean(opts.locked);
      const isAutoHeld = Boolean(opts.autoHeld);
      const isAutoArm = Boolean(opts.autoArm);
      const voiceOn = Boolean(opts.voiceOn);
      const soundOn = Boolean(opts.soundOn);

      drawStatusBar(!isLight);

      // 1. Top-left Hamburger Menu button (Pin 1)
      drawGlassCircle(54, 92, 29);
      sctx.strokeStyle = iconFg;
      sctx.lineWidth = 3;
      sctx.lineCap = "round";
      for (const dy of [-8, 0, 8]) {
        sctx.beginPath();
        sctx.moveTo(42, 92 + dy);
        sctx.lineTo(66, 92 + dy);
        sctx.stroke();
      }

      // 2. Top-center Level | Protractor Segmented Mode Pill (Pin 2)
      drawGlassRoundBox(134, 60, 244, 64, 32);
      sctx.fillStyle = pal.roll;
      sctx.beginPath();
      pathRoundRect(sctx, isProtractor ? 256 : 140, 66, 116, 52, 26);
      sctx.fill();
      sctx.font = "700 20px sans-serif";
      sctx.textAlign = "center";
      sctx.fillStyle = isProtractor ? iconFg : onAccentFg;
      sctx.fillText("Level", 198, 99);
      sctx.fillStyle = isProtractor ? onAccentFg : iconFg;
      sctx.fillText("Protractor", 314, 99);

      // 3. Left Rail: Tare (Pin 3), Sub-mode / Target (Pin 4), Camera & Optical (Pin 5)
      if (isTare) {
        drawGlassRoundBox(25, 146, 102, 54, 27, {
          fill: isLight ? pal.pitch : "rgba(255,214,0,0.22)",
          border: pal.pitch,
          borderW: 2.2,
        });
        drawCrosshairIcon(50, 173, 12, isLight ? "#ffffff" : pal.pitch);
        sctx.fillStyle = isLight ? "#ffffff" : pal.pitch;
        sctx.font = "700 17px monospace";
        sctx.textAlign = "left";
        sctx.fillText("REL", 69, 179);
      } else {
        drawGlassCircle(54, 173, 28);
        drawCrosshairIcon(54, 173, 13, iconFg);
      }

      // Sub-mode / Target button
      drawGlassCircle(54, 246, 28, {
        fill: isProtractor ? "rgba(0,229,255,0.2)" : glassFill,
        border: isProtractor ? pal.target : glassBorder,
      });
      if (isProtractor) {
        drawCrosshairIcon(54, 246, 13, pal.target);
      } else if (opts.vialsMode) {
        sctx.strokeStyle = iconFg;
        sctx.lineWidth = 2.6;
        sctx.beginPath();
        sctx.arc(54, 246, 12, 0, Math.PI * 2);
        sctx.stroke();
        sctx.fillStyle = iconFg;
        sctx.beginPath();
        sctx.arc(54, 246, 4.5, 0, Math.PI * 2);
        sctx.fill();
      } else {
        // 3x3 orange grid icon for switching to Dual Vials
        sctx.strokeStyle = pal.roll;
        sctx.lineWidth = 2.2;
        sctx.strokeRect(43, 235, 22, 22);
        sctx.beginPath();
        sctx.moveTo(50, 235);
        sctx.lineTo(50, 257);
        sctx.moveTo(58, 235);
        sctx.lineTo(58, 257);
        sctx.moveTo(43, 242);
        sctx.lineTo(65, 242);
        sctx.moveTo(43, 250);
        sctx.lineTo(65, 250);
        sctx.stroke();
      }

      // Camera & Optical Launcher (cyan-bordered circle)
      drawGlassCircle(54, 319, 28, { border: pal.target, borderW: 2.2 });
      sctx.fillStyle = pal.target;
      sctx.beginPath();
      pathRoundRect(sctx, 41, 311, 26, 18, 4);
      sctx.fill();
      sctx.fillRect(48, 307, 12, 5);
      sctx.fillStyle = isLight ? "#ffffff" : "#0d1015";
      sctx.beginPath();
      sctx.arc(54, 320, 5.2, 0, Math.PI * 2);
      sctx.fill();

      // 4. Right Action Rail: Audio/Voice (Pin 6), History (Pin 9), Save (Pin 10)
      drawGlassRoundBox(424, 142, 62, 62, 18, {
        fill: soundOn ? pal.roll : glassFill,
        border: voiceOn ? pal.target : glassBorder,
        borderW: voiceOn ? 3 : 1.8,
      });
      const spkColor = voiceOn && !soundOn ? pal.target : soundOn ? onAccentFg : iconFg;
      sctx.fillStyle = spkColor;
      sctx.beginPath();
      sctx.moveTo(442, 168);
      sctx.lineTo(449, 168);
      sctx.lineTo(458, 160);
      sctx.lineTo(458, 186);
      sctx.lineTo(449, 178);
      sctx.lineTo(442, 178);
      sctx.closePath();
      sctx.fill();
      sctx.strokeStyle = spkColor;
      sctx.lineWidth = 2.6;
      if (soundOn || voiceOn) {
        sctx.beginPath();
        sctx.arc(460, 173, 7, -0.7, 0.7);
        sctx.stroke();
        sctx.beginPath();
        sctx.arc(460, 173, 12, -0.7, 0.7);
        sctx.stroke();
      } else {
        sctx.beginPath();
        sctx.moveTo(442, 160);
        sctx.lineTo(468, 186);
        sctx.stroke();
      }
      if (voiceOn) {
        sctx.fillStyle = pal.target;
        sctx.beginPath();
        sctx.arc(477, 152, 9, 0, Math.PI * 2);
        sctx.fill();
      }

      // History FAB (clock icon)
      drawGlassRoundBox(424, 224, 62, 62, 18);
      sctx.strokeStyle = iconFg;
      sctx.lineWidth = 2.6;
      sctx.beginPath();
      sctx.arc(455, 255, 13, 0.4, Math.PI * 2);
      sctx.stroke();
      sctx.beginPath();
      sctx.moveTo(455, 248);
      sctx.lineTo(455, 255);
      sctx.lineTo(461, 259);
      sctx.stroke();

      // Save FAB (floppy disk icon)
      drawGlassRoundBox(424, 306, 62, 62, 18);
      sctx.fillStyle = iconFg;
      sctx.beginPath();
      pathRoundRect(sctx, 442, 324, 26, 26, 4);
      sctx.fill();
      sctx.fillStyle = isLight ? "#f4f6f9" : "#1a1f28";
      sctx.fillRect(447, 326, 14, 9);
      sctx.fillRect(448, 340, 14, 9);

      // 5. Bottom Digital HUD (Unit Pill + P / R Readouts) for Spirit Level screens
      if (!isProtractor && opts.showHud !== false) {
        const uTxt = opts.unitLabel || "DEG °";
        drawGlassRoundBox(cx - 72, 818, 144, 40, 14);
        sctx.fillStyle = iconFg;
        sctx.font = "700 18px monospace";
        sctx.textAlign = "center";
        sctx.fillText(`${uTxt} ⇄`, cx, 844, 132);

        const pCol = Math.abs(opts.p || 0) <= 0.5 ? pal.safe : pal.pitch;
        const rCol = Math.abs(opts.r || 0) <= 0.5 ? pal.safe : pal.roll;
        sctx.textAlign = "center";
        sctx.font = "700 22px monospace";
        sctx.fillStyle = pCol;
        sctx.fillText("P", 76, 906);
        sctx.font = "700 42px monospace";
        sctx.fillText(opts.pStr || "0.0°", 162, 908, 152);

        sctx.font = "700 22px monospace";
        sctx.fillStyle = rCol;
        sctx.fillText("R", 294, 906);
        sctx.font = "700 42px monospace";
        sctx.fillText(opts.rStr || "0.0°", 384, 908, 156);
      }

      // 6. Bottom 4-Button Control Panel: Lock (12), Calibrate (8), Reset (13), Rotate (11)
      const lockBorder = isAutoHeld
        ? pal.pitch
        : isAutoArm
          ? pal.target
          : isLocked
            ? pal.roll
            : glassBorder;
      const lockFill = isAutoHeld
        ? "rgba(255,214,0,0.25)"
        : isLocked
          ? "rgba(255,87,34,0.25)"
          : glassFill;
      drawGlassCircle(76, 962, 29, { fill: lockFill, border: lockBorder, borderW: isAutoHeld || isAutoArm || isLocked ? 3 : 1.8 });
      if (opts.autoHoldProgress > 0 && opts.autoHoldProgress < 1) {
        sctx.strokeStyle = pal.target;
        sctx.lineWidth = 4;
        sctx.beginPath();
        sctx.arc(76, 962, 27, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * opts.autoHoldProgress);
        sctx.stroke();
      }
      const lockIconCol = isAutoHeld ? pal.pitch : isAutoArm ? pal.target : iconFg;
      sctx.strokeStyle = lockIconCol;
      sctx.lineWidth = 2.6;
      sctx.strokeRect(66, 960, 20, 15);
      sctx.beginPath();
      sctx.arc(76, 960, 7, Math.PI, isLocked || isAutoHeld ? Math.PI * 2 : Math.PI * 1.72);
      sctx.stroke();

      // Calibrate Pill
      drawGlassRoundBox(132, 933, 170, 58, 16);
      drawCrosshairIcon(164, 962, 11, iconFg);
      sctx.fillStyle = iconFg;
      sctx.font = "700 20px sans-serif";
      sctx.textAlign = "left";
      sctx.fillText("Calibrate", 186, 969, 106);

      // Reset Calibration Circle
      drawGlassCircle(350, 962, 29);
      sctx.strokeStyle = iconFg;
      sctx.lineWidth = 2.8;
      sctx.beginPath();
      sctx.arc(350, 962, 11, 0.5, Math.PI * 1.9);
      sctx.stroke();

      // Rotate Display Circle
      drawGlassCircle(434, 962, 29);
      sctx.strokeStyle = iconFg;
      sctx.lineWidth = 2.4;
      sctx.save();
      sctx.translate(434, 962);
      sctx.rotate(-0.65);
      sctx.strokeRect(-7, -11, 14, 22);
      sctx.restore();

      drawHomeBar(!isLight);
    };

    const drawBullseyeGauge = (pDeg, rDeg, cy = 576) => {
      const isLvl = Math.abs(pDeg) <= 0.5 && Math.abs(rDeg) <= 0.5;
      const ringCol = isLvl ? pal.safe : glassBorder;
      const rad = 186;

      // Subtle dial surface backing
      sctx.fillStyle = isLight ? "rgba(15,23,42,0.03)" : "rgba(255,255,255,0.02)";
      sctx.beginPath();
      sctx.arc(cx, cy, rad, 0, Math.PI * 2);
      sctx.fill();

      // Outer level ring + cardinal tick marks
      sctx.strokeStyle = ringCol;
      sctx.lineWidth = isLvl ? 5.5 : 3.5;
      sctx.beginPath();
      sctx.arc(cx, cy, rad, 0, Math.PI * 2);
      sctx.stroke();

      sctx.strokeStyle = isLvl ? pal.safe : mutedFg;
      sctx.lineWidth = 3;
      for (let a = 0; a < 4; a++) {
        const ang = (a * Math.PI) / 2;
        sctx.beginPath();
        sctx.moveTo(cx + Math.cos(ang) * (rad - 14), cy + Math.sin(ang) * (rad - 14));
        sctx.lineTo(cx + Math.cos(ang) * rad, cy + Math.sin(ang) * rad);
        sctx.stroke();
      }

      // Crosshairs + inner center target circle (uses palette-safe color for CB-Safe Okabe-Ito compliance)
      sctx.save();
      sctx.strokeStyle = isLvl ? pal.safe : glassBorder;
      if (isLvl) sctx.globalAlpha = 0.45;
      sctx.lineWidth = 2;
      sctx.beginPath();
      sctx.moveTo(cx - rad, cy);
      sctx.lineTo(cx + rad, cy);
      sctx.moveTo(cx, cy - rad);
      sctx.lineTo(cx, cy + rad);
      sctx.stroke();
      sctx.restore();

      sctx.strokeStyle = glassBorder;
      sctx.lineWidth = 2.4;
      sctx.beginPath();
      sctx.arc(cx, cy, 86, 0, Math.PI * 2);
      sctx.stroke();

      // Glossy floating bubble
      const bx = cx + Math.max(-132, Math.min(132, rDeg * 34));
      const by = cy - Math.max(-132, Math.min(132, pDeg * 34));
      const bCol = isLvl ? pal.safe : pal.roll;
      const bGrad = sctx.createRadialGradient(bx - 12, by - 14, 6, bx, by, 44);
      bGrad.addColorStop(0, "#ffffff");
      bGrad.addColorStop(0.28, bCol);
      bGrad.addColorStop(1, bCol);
      sctx.fillStyle = bGrad;
      sctx.beginPath();
      sctx.arc(bx, by, 40, 0, Math.PI * 2);
      sctx.fill();
      sctx.strokeStyle = isLight ? "rgba(15,23,42,0.35)" : "rgba(255,255,255,0.65)";
      sctx.lineWidth = 2.5;
      sctx.stroke();
    };

    const drawOpticalFooter = () => {
      // Bottom 3-button optical bar (Reset, large green Save, Live) matching 05 & 06 screenshots
      drawGlassCircle(116, 916, 36, { fill: "rgba(255,255,255,0.08)", border: "rgba(255,255,255,0.22)" });
      sctx.strokeStyle = "#ffffff";
      sctx.lineWidth = 3;
      sctx.beginPath();
      sctx.arc(116, 916, 12, 0.5, Math.PI * 1.9);
      sctx.stroke();

      sctx.fillStyle = "#00e676";
      sctx.beginPath();
      sctx.arc(cx, 916, 46, 0, Math.PI * 2);
      sctx.fill();
      sctx.strokeStyle = "#ffffff";
      sctx.lineWidth = 4.5;
      sctx.stroke();
      sctx.fillStyle = "#07110b";
      sctx.beginPath();
      pathRoundRect(sctx, cx - 15, 901, 30, 30, 4);
      sctx.fill();
      sctx.fillStyle = "#00e676";
      sctx.fillRect(cx - 9, 904, 16, 10);
      sctx.fillRect(cx - 8, 919, 16, 10);

      drawGlassCircle(396, 916, 36, { fill: "rgba(255,255,255,0.08)", border: "rgba(255,255,255,0.22)" });
      sctx.fillStyle = "#ffffff";
      sctx.beginPath();
      pathRoundRect(sctx, 381, 906, 22, 20, 4);
      sctx.fill();
      sctx.beginPath();
      sctx.moveTo(404, 913);
      sctx.lineTo(413, 907);
      sctx.lineTo(413, 925);
      sctx.lineTo(404, 919);
      sctx.closePath();
      sctx.fill();

      sctx.fillStyle = "#cbd5e1";
      sctx.font = "600 16px sans-serif";
      sctx.textAlign = "center";
      sctx.fillText("Reset", 116, 974);
      sctx.fillStyle = "#ffffff";
      sctx.font = "700 17px sans-serif";
      sctx.fillText("Save", cx, 984);
      sctx.fillStyle = "#cbd5e1";
      sctx.font = "600 16px sans-serif";
      sctx.fillText("Live", 396, 974);
      drawHomeBar(true);
    };

    const drawCrosshairHandle = (x, y, ringCol) => {
      sctx.fillStyle = "rgba(8,12,18,0.72)";
      sctx.beginPath();
      sctx.arc(x, y, 24, 0, Math.PI * 2);
      sctx.fill();
      sctx.strokeStyle = ringCol;
      sctx.lineWidth = 4;
      sctx.stroke();
      sctx.strokeStyle = "#ffffff";
      sctx.lineWidth = 2;
      sctx.beginPath();
      sctx.moveTo(x - 16, y);
      sctx.lineTo(x + 16, y);
      sctx.moveTo(x, y - 16);
      sctx.lineTo(x, y + 16);
      sctx.stroke();
      sctx.fillStyle = "#ffffff";
      sctx.beginPath();
      sctx.arc(x, y, 4.5, 0, Math.PI * 2);
      sctx.fill();
    };

    // ==================== PER-SCENE 1:1 REAL ANDROID UI RENDERERS ====================
    if (hud.kind === "bullseye") {
      drawMainAppChrome({
        unitLabel: hud.unitLabel,
        p: hud.p,
        r: hud.r,
        pStr: hud.pStr,
        rStr: hud.rStr,
      });
      if (hud.themeDots) {
        // Scene 10: Floating active theme swatch pill linking live screen to Settings theme cards
        drawGlassRoundBox(cx - 146, 152, 292, 46, 23, { border: pal.safe, borderW: 2.2 });
        hud.themeDots.forEach((col, i) => {
          sctx.fillStyle = col;
          sctx.beginPath();
          sctx.arc(cx - 120 + i * 20, 175, 7, 0, Math.PI * 2);
          sctx.fill();
          sctx.strokeStyle = glassBorder;
          sctx.lineWidth = 1.5;
          sctx.stroke();
        });
        sctx.fillStyle = iconFg;
        sctx.font = "700 18px sans-serif";
        sctx.textAlign = "left";
        sctx.fillText(hud.modeTitle || "Workshop Dark", cx - 64, 181, 198);
      } else if (hud.warnBanner) {
        drawGlassRoundBox(cx - 134, 152, 268, 44, 22, { fill: "rgba(255,87,34,0.22)", border: "#ff5722", borderW: 2.4 });
        sctx.fillStyle = "#ff8a65";
        sctx.font = "700 19px monospace";
        sctx.textAlign = "center";
        sctx.fillText(hud.warnBanner, cx, 181, 248);
      }
      drawBullseyeGauge(hud.p, hud.r, 576);
    } else if (hud.kind === "vials") {
      drawMainAppChrome({
        vialsMode: true,
        locked: hud.locked,
        unitLabel: hud.unitLabel,
        p: hud.p,
        r: hud.r,
        pStr: hud.pStr,
        rStr: hud.rStr,
      });
      if (hud.locked) {
        drawGlassRoundBox(cx - 96, 152, 192, 42, 12, { fill: "rgba(255,214,0,0.22)", border: pal.pitch, borderW: 2.4 });
        sctx.fillStyle = pal.pitch;
        sctx.font = "700 19px monospace";
        sctx.textAlign = "center";
        sctx.fillText(hud.badge || "HOLD", cx, 179, 176);
      } else if (hud.warnBanner) {
        drawGlassRoundBox(cx - 132, 152, 264, 42, 12, { fill: "rgba(255,87,34,0.22)", border: "#ff5722", borderW: 2.4 });
        sctx.fillStyle = "#ff8a65";
        sctx.font = "700 18px monospace";
        sctx.textAlign = "center";
        sctx.fillText(hud.warnBanner, cx, 179, 246);
      }

      const cy = 572;
      const pLvl = Math.abs(hud.p) <= 0.5;
      const rLvl = Math.abs(hud.r) <= 0.5;
      const pCol = pLvl ? pal.safe : pal.pitch;
      const rCol = rLvl ? pal.safe : pal.roll;

      // Vertical Pitch Vial (matches 02-dual-tubular-vials.webp)
      sctx.fillStyle = "rgba(255,255,255,0.06)";
      sctx.beginPath();
      pathRoundRect(sctx, cx - 32, cy - 196, 64, 392, 32);
      sctx.fill();
      sctx.strokeStyle = pCol;
      sctx.lineWidth = 3;
      sctx.stroke();

      // Horizontal Roll Vial
      sctx.fillStyle = "rgba(255,255,255,0.06)";
      sctx.beginPath();
      pathRoundRect(sctx, cx - 208, cy - 32, 416, 64, 32);
      sctx.fill();
      sctx.strokeStyle = rCol;
      sctx.lineWidth = 3;
      sctx.stroke();

      // Center tolerance markings on both tubes
      sctx.strokeStyle = pCol;
      sctx.lineWidth = 2.5;
      sctx.beginPath();
      sctx.moveTo(cx - 32, cy - 36);
      sctx.lineTo(cx + 32, cy - 36);
      sctx.moveTo(cx - 32, cy + 36);
      sctx.lineTo(cx + 32, cy + 36);
      sctx.stroke();

      sctx.strokeStyle = rCol;
      sctx.beginPath();
      sctx.moveTo(cx - 36, cy - 32);
      sctx.lineTo(cx - 36, cy + 32);
      sctx.moveTo(cx + 36, cy - 32);
      sctx.lineTo(cx + 36, cy + 32);
      sctx.stroke();

      // Pitch pill bubble
      const py = cy - Math.max(-130, Math.min(130, hud.p * 34));
      sctx.fillStyle = pCol;
      sctx.beginPath();
      pathRoundRect(sctx, cx - 24, py - 34, 48, 68, 24);
      sctx.fill();
      sctx.strokeStyle = "rgba(255,255,255,0.5)";
      sctx.lineWidth = 2;
      sctx.stroke();

      // Roll pill bubble
      const rx = cx + Math.max(-140, Math.min(140, hud.r * 34));
      sctx.fillStyle = rCol;
      sctx.beginPath();
      pathRoundRect(sctx, rx - 34, cy - 24, 68, 48, 24);
      sctx.fill();
      sctx.strokeStyle = "rgba(255,255,255,0.5)";
      sctx.lineWidth = 2;
      sctx.stroke();
    } else if (hud.kind === "protractor") {
      const snapped = Boolean(hud.snapped);
      drawMainAppChrome({
        protractor: true,
        rel: hud.isRel,
        showHud: false,
      });

      // Top-center Target 45.0° badge (matches 03-protractor-360-target.webp!)
      drawGlassRoundBox(cx - 64, 146, 128, 60, 14, {
        fill: snapped ? "rgba(0,230,118,0.22)" : "rgba(0,229,255,0.18)",
        border: snapped ? pal.safe : pal.target,
        borderW: 2.6,
      });
      sctx.fillStyle = snapped ? pal.safe : pal.target;
      sctx.font = "700 22px monospace";
      sctx.textAlign = "center";
      sctx.fillText(hud.isRel ? "REL 0.0°" : `◎ ${fmtNum(45, 1)}°`, cx, 184, 116);

      // Full 360° Protractor Dial (matches 03-protractor-360-target.webp)
      const cy = 580;
      const rad = 204;
      sctx.strokeStyle = snapped ? pal.safe : glassBorder;
      sctx.lineWidth = snapped ? 4.5 : 3;
      sctx.beginPath();
      sctx.arc(cx, cy, rad, 0, Math.PI * 2);
      sctx.stroke();

      // 36 tick marks around the 360° ring
      for (let degTick = 0; degTick < 360; degTick += 10) {
        const isMajor = degTick % 90 === 0;
        const isMed = degTick % 30 === 0;
        const a = ((degTick - 90) * Math.PI) / 180;
        const inner = isMajor ? rad - 30 : isMed ? rad - 18 : rad - 11;
        sctx.strokeStyle = isMajor ? iconFg : mutedFg;
        sctx.lineWidth = isMajor ? 4.5 : 2;
        sctx.beginPath();
        sctx.moveTo(cx + Math.cos(a) * inner, cy + Math.sin(a) * inner);
        sctx.lineTo(cx + Math.cos(a) * rad, cy + Math.sin(a) * rad);
        sctx.stroke();
      }

      // Cyan Target Marker tick (clockwise from 12 o'clock: 0 deg in REL, 45 deg in absolute)
      const tRad = (((hud.isRel ? 0 : 45) - 90) * Math.PI) / 180;
      sctx.strokeStyle = snapped ? pal.safe : pal.target;
      sctx.lineWidth = 7;
      sctx.lineCap = "round";
      sctx.beginPath();
      sctx.moveTo(cx + Math.cos(tRad) * (rad - 64), cy + Math.sin(tRad) * (rad - 64));
      sctx.lineTo(cx + Math.cos(tRad) * (rad - 8), cy + Math.sin(tRad) * (rad - 8));
      sctx.stroke();

      // Sweeping Orange/Yellow Protractor Needle (clockwise from 12 o'clock matching 03-protractor-360-target.webp)
      const needleDeg = hud.isRel ? hud.relDeg || 0 : hud.angle;
      const aRad = ((needleDeg - 90) * Math.PI) / 180;
      const nGrad = sctx.createLinearGradient(
        cx + Math.cos(aRad) * 110,
        cy + Math.sin(aRad) * 110,
        cx + Math.cos(aRad) * rad,
        cy + Math.sin(aRad) * rad
      );
      nGrad.addColorStop(0, snapped ? pal.safe : pal.pitch);
      nGrad.addColorStop(1, snapped ? pal.safe : pal.roll);
      sctx.strokeStyle = nGrad;
      sctx.lineWidth = 7;
      sctx.beginPath();
      sctx.moveTo(cx + Math.cos(aRad) * 112, cy + Math.sin(aRad) * 112);
      sctx.lineTo(cx + Math.cos(aRad) * (rad - 12), cy + Math.sin(aRad) * (rad - 12));
      sctx.stroke();

      // Center interactive hub circle
      sctx.fillStyle = pal.dial;
      sctx.beginPath();
      sctx.arc(cx, cy, 114, 0, Math.PI * 2);
      sctx.fill();
      sctx.strokeStyle = snapped ? pal.safe : pal.roll;
      sctx.lineWidth = 3.5;
      sctx.stroke();

      sctx.fillStyle = snapped ? pal.safe : pal.roll;
      sctx.font = "700 44px monospace";
      sctx.textAlign = "center";
      sctx.fillText(hud.centerText || "45.0°", cx, cy + 4, 200);

      sctx.fillStyle = pal.pitch;
      sctx.font = "700 20px monospace";
      sctx.fillText(hud.subText || "TILT 45.0°", cx, cy + 42, 188);
    } else if (hud.kind === "wizard") {
      // Scene 4: Dimmed 2D Spirit Level screen + authentic 2-Step Calibration Wizard Modal (07-calibration-wizard.webp)
      drawMainAppChrome({ unitLabel: "DEG °", p: hud.p, r: hud.r, pStr: hud.pStr, rStr: hud.rStr });
      drawBullseyeGauge(hud.p, hud.r, 576);
      sctx.fillStyle = "rgba(0,0,0,0.68)";
      sctx.fillRect(0, 0, w, h);

      // Modal dialog card
      drawGlassRoundBox(42, 260, w - 84, 504, 30, {
        fill: "#171a20",
        border: hud.warn ? "#ff5722" : "rgba(255,255,255,0.16)",
        borderW: 2.5,
      });

      // Green sparkle + Title + Step Badge
      sctx.fillStyle = hud.warn ? "#ff5722" : "#00e676";
      sctx.font = "700 32px sans-serif";
      sctx.textAlign = "left";
      sctx.fillText("✦", 68, 326);
      sctx.fillStyle = "#ffffff";
      sctx.font = "700 24px sans-serif";
      sctx.fillText("2-Step Calibration", 104, 316, 210);
      sctx.fillText("Wizard", 104, 344, 210);

      const stepCol = hud.warn ? "#ff5722" : hud.step === 3 ? "#00e676" : "#ff8a65";
      drawGlassRoundBox(332, 294, 114, 44, 12, {
        fill: hud.step === 3 ? "rgba(0,230,118,0.18)" : "rgba(255,255,255,0.08)",
        border: stepCol,
        borderW: 2,
      });
      sctx.fillStyle = stepCol;
      sctx.font = "700 17px monospace";
      sctx.textAlign = "center";
      sctx.fillText(hud.badge || "STEP 1/2", 389, 322, 102);

      // Circular icon medallion
      sctx.fillStyle = hud.step === 3 ? "rgba(0,230,118,0.2)" : "rgba(255,87,34,0.2)";
      sctx.beginPath();
      sctx.arc(cx, 428, 44, 0, Math.PI * 2);
      sctx.fill();
      sctx.strokeStyle = hud.step === 3 ? "#00e676" : "#ff5722";
      sctx.lineWidth = 4;
      if (hud.step === 3) {
        sctx.beginPath();
        sctx.moveTo(cx - 16, 428);
        sctx.lineTo(cx - 4, 440);
        sctx.lineTo(cx + 18, 414);
        sctx.stroke();
      } else {
        sctx.strokeRect(cx - 14, 408, 28, 40);
        if (hud.step === 2) {
          sctx.beginPath();
          sctx.arc(cx, 428, 32, -0.4, Math.PI - 0.4);
          sctx.stroke();
        }
      }

      // Step Title & Live Raw Pill
      sctx.fillStyle = "#ffffff";
      sctx.font = "700 22px sans-serif";
      sctx.textAlign = "center";
      sctx.fillText(hud.stepTitle || "Step 1: Place on flat surface", cx, 508, 396);
      sctx.fillStyle = "#cbd5e1";
      sctx.font = "500 17px sans-serif";
      sctx.fillText(hud.stepSub || "Hold steady, then rotate 180°", cx, 538, 396);

      drawGlassRoundBox(82, 566, w - 164, 52, 14, { fill: "rgba(255,255,255,0.06)", border: "rgba(255,255,255,0.14)" });
      sctx.fillStyle = hud.step === 3 ? "#00e676" : "#ffd600";
      sctx.font = "700 19px monospace";
      sctx.fillText(hud.rawLine || "Live Raw: P: +1.6° | R: +1.0°", cx, 599, w - 184);

      // Cancel & Primary Orange CTA button
      sctx.fillStyle = "#cbd5e1";
      sctx.font = "600 20px sans-serif";
      sctx.fillText("Cancel", 148, 694);
      sctx.fillStyle = hud.step === 3 ? "#00e676" : "#ff5722";
      sctx.beginPath();
      pathRoundRect(sctx, 224, 658, 212, 58, 16);
      sctx.fill();
      sctx.fillStyle = "#0b0d10";
      sctx.font = "700 20px sans-serif";
      sctx.fillText(hud.ctaText || "Record Step 1", 330, 694, 194);
    } else if (hud.kind === "ar") {
      // Scene 5: Live AR Camera Inclinometer Viewfinder (CameraOverlayControls.kt & CameraGridOverlay.kt)
      const sky = sctx.createLinearGradient(0, 0, 0, h);
      sky.addColorStop(0, "#152336");
      sky.addColorStop(0.55, "#1b2838");
      sky.addColorStop(1, "#0d131c");
      sctx.fillStyle = sky;
      sctx.fillRect(0, 0, w, h);

      // Subtle distant roofline silhouette seen through camera lens
      sctx.fillStyle = "rgba(15,23,42,0.55)";
      sctx.beginPath();
      sctx.moveTo(40, 560);
      sctx.lineTo(cx, 395);
      sctx.lineTo(w - 40, 560);
      sctx.lineTo(w - 40, 820);
      sctx.lineTo(40, 820);
      sctx.closePath();
      sctx.fill();
      sctx.strokeStyle = "rgba(196,139,84,0.65)";
      sctx.lineWidth = 6;
      sctx.beginPath();
      sctx.moveTo(32, 566);
      sctx.lineTo(cx, 395);
      sctx.lineTo(w - 32, 566);
      sctx.stroke();

      drawStatusBar(true);

      // Top floating camera bar: Close (X), SIGHT/FROZEN pill, Grid button, Torch button
      drawGlassCircle(54, 96, 28, { fill: "rgba(0,0,0,0.55)", border: "rgba(255,255,255,0.28)" });
      sctx.strokeStyle = "#ffffff";
      sctx.lineWidth = 3;
      sctx.beginPath();
      sctx.moveTo(44, 86);
      sctx.lineTo(64, 106);
      sctx.moveTo(64, 86);
      sctx.lineTo(44, 106);
      sctx.stroke();

      drawGlassRoundBox(126, 68, 178, 54, 27, {
        fill: hud.frozen ? "#ffd600" : "rgba(0,0,0,0.6)",
        border: hud.frozen ? "#ffd600" : "#00e5ff",
        borderW: 2.6,
      });
      sctx.fillStyle = hud.frozen ? "#0b0d10" : "#00e5ff";
      sctx.font = "700 20px monospace";
      sctx.textAlign = "center";
      sctx.fillText(hud.badge || "SIGHT", 215, 102, 160);

      drawGlassCircle(354, 96, 28, { fill: "rgba(0,0,0,0.55)", border: "#00e5ff", borderW: 2 });
      sctx.strokeStyle = "#00e5ff";
      sctx.lineWidth = 2.4;
      sctx.strokeRect(343, 85, 22, 22);

      drawGlassCircle(454, 96, 28, { fill: "rgba(0,0,0,0.55)", border: "rgba(255,255,255,0.28)" });
      sctx.fillStyle = "#ffd600";
      sctx.font = "700 24px sans-serif";
      sctx.fillText("⚡", 454, 105);

      // Live Gravity-Stabilized AR Optical Overlay
      const isLvl = Math.abs(hud.r) <= 0.5;
      const ovCol = isLvl ? "#00e676" : "#00e5ff";
      const cy = 500;
      const rRad = (-hud.r * Math.PI) / 180;
      sctx.save();
      sctx.translate(cx, cy);
      sctx.rotate(rRad);
      if (hud.overlayIdx === 1) {
        // Vertical Plumb Line dual-layer laser
        sctx.strokeStyle = "rgba(0,229,255,0.3)";
        sctx.lineWidth = 10;
        sctx.beginPath();
        sctx.moveTo(0, -320);
        sctx.lineTo(0, 320);
        sctx.stroke();
        sctx.strokeStyle = ovCol;
        sctx.lineWidth = 3.5;
        sctx.beginPath();
        sctx.moveTo(0, -320);
        sctx.lineTo(0, 320);
        sctx.moveTo(-26, 0);
        sctx.lineTo(26, 0);
        sctx.stroke();
      } else if (hud.overlayIdx === 2) {
        // Framing / Tile Grid
        sctx.strokeStyle = "rgba(0,229,255,0.58)";
        sctx.lineWidth = 2;
        for (let g = -180; g <= 180; g += 60) {
          sctx.beginPath();
          sctx.moveTo(g, -260);
          sctx.lineTo(g, 260);
          sctx.moveTo(-220, g);
          sctx.lineTo(220, g);
          sctx.stroke();
        }
      } else {
        // Theodolite Reticle Sight + horizon + ±5° / ±10° pitch rungs
        sctx.strokeStyle = ovCol;
        sctx.lineWidth = 3.2;
        sctx.beginPath();
        sctx.arc(0, 0, 74, 0, Math.PI * 2);
        sctx.stroke();
        sctx.strokeStyle = isLvl ? "#00e676" : "#ffd600";
        sctx.lineWidth = 3.5;
        sctx.beginPath();
        sctx.moveTo(-195, 0);
        sctx.lineTo(-42, 0);
        sctx.moveTo(42, 0);
        sctx.lineTo(195, 0);
        sctx.stroke();
        sctx.strokeStyle = "rgba(255,255,255,0.72)";
        sctx.lineWidth = 2;
        for (const dy of [-90, -45, 45, 90]) {
          sctx.beginPath();
          sctx.moveTo(-36, dy);
          sctx.lineTo(36, dy);
          sctx.stroke();
        }
        sctx.fillStyle = ovCol;
        sctx.beginPath();
        sctx.arc(0, 0, 6, 0, Math.PI * 2);
        sctx.fill();
      }
      sctx.restore();

      // Floating AR Telemetry Pill
      drawGlassRoundBox(cx - 178, 774, 356, 54, 18, { fill: "rgba(10,14,20,0.82)", border: ovCol, borderW: 2.2 });
      sctx.fillStyle = "#ffffff";
      sctx.font = "700 24px monospace";
      sctx.textAlign = "center";
      sctx.fillText(hud.footer || "P 26.6°  R 0.0°", cx, 810, 336);

      // Bottom 72dp Orange Shutter + 52dp Cyan 2-Line Optical shortcut
      sctx.fillStyle = "#ff5722";
      sctx.beginPath();
      sctx.arc(cx, 916, 48, 0, Math.PI * 2);
      sctx.fill();
      sctx.strokeStyle = "#ffffff";
      sctx.lineWidth = 5;
      sctx.stroke();

      drawGlassCircle(404, 916, 36, { fill: "rgba(0,0,0,0.65)", border: "#00e5ff", borderW: 3 });
      sctx.strokeStyle = "#00e5ff";
      sctx.lineWidth = 3.2;
      sctx.beginPath();
      sctx.moveTo(392, 926);
      sctx.lineTo(418, 926);
      sctx.moveTo(392, 926);
      sctx.lineTo(404, 902);
      sctx.stroke();
      drawHomeBar(true);
    } else if (hud.kind === "optical-angle") {
      // Scene 6: Exact 05-optical-protractor.webp 2-Line Optical Protractor + 2.5x Loupe
      sctx.strokeStyle = "rgba(255,255,255,0.05)";
      sctx.lineWidth = 1;
      for (let gx = 0; gx < w; gx += 32) {
        sctx.beginPath();
        sctx.moveTo(gx, 0);
        sctx.lineTo(gx, h);
        sctx.stroke();
      }
      for (let gy = 0; gy < h; gy += 32) {
        sctx.beginPath();
        sctx.moveTo(0, gy);
        sctx.lineTo(w, gy);
        sctx.stroke();
      }
      drawStatusBar(true);

      // Top-left Close (X) & Top-right Import Gallery buttons
      drawGlassCircle(54, 90, 28, { fill: "rgba(255,255,255,0.08)", border: "rgba(255,255,255,0.22)" });
      sctx.strokeStyle = "#ffffff";
      sctx.lineWidth = 3;
      sctx.beginPath();
      sctx.moveTo(45, 81);
      sctx.lineTo(63, 99);
      sctx.moveTo(63, 81);
      sctx.lineTo(45, 99);
      sctx.stroke();

      drawGlassCircle(458, 90, 28, { fill: "rgba(255,255,255,0.08)", border: "rgba(255,255,255,0.22)" });
      sctx.strokeStyle = "#ffffff";
      sctx.lineWidth = 2.4;
      sctx.strokeRect(446, 79, 24, 21);

      // Top Rounded HUD Card matching 05-optical-protractor.webp
      const cardBorder = hud.warn ? "#ff5722" : "#00e676";
      drawGlassRoundBox(32, 134, w - 64, 244, 28, { fill: "rgba(15,19,26,0.92)", border: cardBorder, borderW: 3 });

      // Angle | Tape segmented toggle
      drawGlassRoundBox(cx - 102, 152, 204, 52, 26, { fill: "rgba(255,255,255,0.08)", border: "rgba(255,255,255,0.2)" });
      sctx.fillStyle = "#00e5ff";
      sctx.beginPath();
      pathRoundRect(sctx, cx - 96, 158, 96, 40, 20);
      sctx.fill();
      sctx.fillStyle = "#081218";
      sctx.font = "700 19px sans-serif";
      sctx.textAlign = "center";
      sctx.fillText("Angle", cx - 48, 185);
      sctx.fillStyle = "#cbd5e1";
      sctx.fillText("Tape", cx + 48, 185);

      // Big Angle + Miter/Supp readout
      sctx.fillStyle = hud.warn ? "#ff5722" : "#00e676";
      sctx.font = "700 50px monospace";
      sctx.fillText(`${fmtNum(hud.angle, 1)}°`, cx, 260, 410);
      sctx.fillStyle = hud.warn ? "#ff8a65" : "#4ade80";
      sctx.font = "600 19px monospace";
      sctx.fillText(
        hud.showMiter
          ? `Miter: ${fmtNum(hud.angle / 2, 1)}°  •  Supp: ${fmtNum(180 - hud.angle, 1)}°`
          : `Supplement: ${fmtNum(180 - hud.angle, 1)}°`,
        cx,
        294,
        410
      );

      // Interior <=180° & 1/2 Miter pills
      drawGlassRoundBox(92, 314, 174, 46, 23, { fill: "rgba(255,255,255,0.08)", border: "rgba(255,255,255,0.24)" });
      sctx.fillStyle = "#ffffff";
      sctx.font = "700 17px sans-serif";
      sctx.fillText("Interior ≤180°", 179, 343);

      drawGlassRoundBox(282, 314, 138, 46, 23, {
        fill: hud.showMiter ? "#00e5ff" : "rgba(255,255,255,0.08)",
        border: "#00e5ff",
      });
      sctx.fillStyle = hud.showMiter ? "#07131a" : "#cbd5e1";
      sctx.fillText("½ Miter", 351, 343);

      if (hud.warn) {
        drawGlassRoundBox(46, 392, w - 92, 42, 14, { fill: "rgba(255,87,34,0.26)", border: "#ff5722", borderW: 2.4 });
        sctx.fillStyle = "#ff8a65";
        sctx.font = "700 18px monospace";
        sctx.fillText(hud.badge || "HOLD LENS PARALLEL!", cx, 420, w - 110);
      }

      // Molding corner prop + Orange Vertex V, Cyan Ray A, Yellow Ray B + Shaded Arc
      sctx.fillStyle = "rgba(139,94,56,0.85)";
      sctx.fillRect(88, 560, 336, 92);
      sctx.strokeStyle = "rgba(255,255,255,0.35)";
      sctx.lineWidth = 2;
      sctx.strokeRect(88, 560, 336, 92);

      const vx = 178;
      const vy = 708;
      const radB = (-hud.angle * Math.PI) / 180;
      const ax = vx + 165;
      const ay = vy;
      const bx = vx + Math.cos(radB) * 165;
      const by = vy + Math.sin(radB) * 165;

      // Shaded sector arc
      sctx.fillStyle = hud.warn ? "rgba(255,87,34,0.24)" : "rgba(0,230,118,0.24)";
      sctx.beginPath();
      sctx.moveTo(vx, vy);
      sctx.arc(vx, vy, 74, radB, 0);
      sctx.closePath();
      sctx.fill();
      sctx.strokeStyle = hud.warn ? "#ff5722" : "#00e676";
      sctx.lineWidth = 3;
      sctx.beginPath();
      sctx.arc(vx, vy, 74, radB, 0);
      sctx.stroke();

      // Cyan & Yellow rays + dashed sightlines
      sctx.strokeStyle = "#00e5ff";
      sctx.lineWidth = 5;
      sctx.beginPath();
      sctx.moveTo(vx, vy);
      sctx.lineTo(ax, ay);
      sctx.stroke();
      sctx.setLineDash([10, 8]);
      sctx.lineWidth = 2.4;
      sctx.beginPath();
      sctx.moveTo(ax, ay);
      sctx.lineTo(w - 18, ay);
      sctx.stroke();

      sctx.setLineDash([]);
      sctx.strokeStyle = "#ffd600";
      sctx.lineWidth = 5;
      sctx.beginPath();
      sctx.moveTo(vx, vy);
      sctx.lineTo(bx, by);
      sctx.stroke();
      sctx.setLineDash([10, 8]);
      sctx.lineWidth = 2.4;
      sctx.beginPath();
      sctx.moveTo(bx, by);
      sctx.lineTo(vx + Math.cos(radB) * 280, vy + Math.sin(radB) * 280);
      sctx.stroke();
      sctx.setLineDash([]);

      drawCrosshairHandle(vx, vy, "#ff5722");
      drawCrosshairHandle(ax, ay, "#00e5ff");
      drawCrosshairHandle(bx, by, "#ffd600");

      // 2.5x Magnifier Loupe inset (spaced cleanly below warning banner)
      sctx.fillStyle = "#101620";
      sctx.beginPath();
      sctx.arc(410, 504, 46, 0, Math.PI * 2);
      sctx.fill();
      sctx.strokeStyle = "#00e5ff";
      sctx.lineWidth = 3.5;
      sctx.stroke();
      sctx.strokeStyle = "#ff5722";
      sctx.lineWidth = 2.4;
      sctx.beginPath();
      sctx.moveTo(388, 504);
      sctx.lineTo(432, 504);
      sctx.moveTo(410, 482);
      sctx.lineTo(410, 526);
      sctx.stroke();
      sctx.fillStyle = "#00e5ff";
      sctx.font = "700 14px monospace";
      sctx.fillText("2.5×", 410, 543);

      drawOpticalFooter();
    } else if (hud.kind === "optical-tape") {
      // Scene 7: Exact 06-optical-tape-measure.webp Reference-Scale Optical Tape Measure
      sctx.strokeStyle = "rgba(255,255,255,0.05)";
      sctx.lineWidth = 1;
      for (let gx = 0; gx < w; gx += 32) {
        sctx.beginPath();
        sctx.moveTo(gx, 0);
        sctx.lineTo(gx, h);
        sctx.stroke();
      }
      for (let gy = 0; gy < h; gy += 32) {
        sctx.beginPath();
        sctx.moveTo(0, gy);
        sctx.lineTo(w, gy);
        sctx.stroke();
      }
      drawStatusBar(true);

      drawGlassCircle(54, 90, 28, { fill: "rgba(255,255,255,0.08)", border: "rgba(255,255,255,0.22)" });
      sctx.strokeStyle = "#ffffff";
      sctx.lineWidth = 3;
      sctx.beginPath();
      sctx.moveTo(45, 81);
      sctx.lineTo(63, 99);
      sctx.moveTo(63, 81);
      sctx.lineTo(45, 99);
      sctx.stroke();

      drawGlassCircle(458, 90, 28, { fill: "rgba(255,255,255,0.08)", border: "rgba(255,255,255,0.22)" });
      sctx.strokeStyle = "#ffffff";
      sctx.lineWidth = 2.4;
      sctx.strokeRect(446, 79, 24, 21);

      // Top Rounded HUD Card matching 06-optical-tape-measure.webp
      drawGlassRoundBox(32, 134, w - 64, 244, 28, {
        fill: "rgba(15,19,26,0.92)",
        border: hud.warn ? "#ff5722" : "rgba(255,255,255,0.22)",
        borderW: hud.warn ? 3 : 2,
      });

      // Angle | Tape segmented toggle (Tape active Spring Green!)
      drawGlassRoundBox(cx - 102, 152, 204, 52, 26, { fill: "rgba(255,255,255,0.08)", border: "rgba(255,255,255,0.2)" });
      sctx.fillStyle = "#00e676";
      sctx.beginPath();
      pathRoundRect(sctx, cx + 4, 158, 92, 40, 20);
      sctx.fill();
      sctx.font = "700 19px sans-serif";
      sctx.textAlign = "center";
      sctx.fillStyle = "#cbd5e1";
      sctx.fillText("Angle", cx - 48, 185);
      sctx.fillStyle = "#06140c";
      sctx.fillText("Tape", cx + 50, 185);

      // Primary & secondary distance readout
      sctx.fillStyle = hud.warn ? "#ff5722" : "#00e676";
      sctx.font = "700 48px monospace";
      sctx.fillText(hud.primaryText || "5 3/16\"", cx, 258, 410);
      sctx.fillStyle = hud.warn ? "#ff8a65" : "#4ade80";
      sctx.font = "600 19px monospace";
      sctx.fillText(hud.subText || "5.21\"  •  13.2 cm", cx, 294, 410);

      // 3 bottom pills: Ref Scale, Ref Locked, Cyan Unit Pill
      drawGlassRoundBox(48, 314, 174, 46, 23, { fill: "rgba(255,214,0,0.1)", border: "#ffd600", borderW: 2.2 });
      sctx.fillStyle = "#ffd600";
      sctx.font = "700 15px sans-serif";
      sctx.fillText(hud.refPill || "Ref: 3 3/8\"", 135, 343, 158);

      drawGlassRoundBox(232, 314, 114, 46, 23, { fill: "rgba(255,255,255,0.08)", border: "rgba(255,255,255,0.28)" });
      sctx.fillStyle = "#ffffff";
      sctx.fillText("Ref Locked", 289, 343, 102);

      drawGlassRoundBox(356, 314, 108, 46, 23, { fill: "#00e5ff", border: "#00e5ff" });
      sctx.fillStyle = "#07131a";
      sctx.fillText(hud.tapeUnitPill || "in (1/16\")", 410, 343, 98);

      if (hud.warn) {
        drawGlassRoundBox(46, 392, w - 92, 42, 14, { fill: "rgba(255,87,34,0.26)", border: "#ff5722", borderW: 2.4 });
        sctx.fillStyle = "#ff8a65";
        sctx.font = "700 18px monospace";
        sctx.fillText(hud.badge || "NOT COPLANAR!", cx, 420, w - 110);
      }

      // Reference Credit Card prop + Yellow Dashed REF bar + Green Solid Span bar
      drawGlassRoundBox(132, 462, 212, 126, 14, { fill: "#1e3a8a", border: "rgba(255,255,255,0.35)", borderW: 2 });
      sctx.fillStyle = "#eab308";
      sctx.beginPath();
      pathRoundRect(sctx, 162, 504, 34, 26, 5);
      sctx.fill();

      sctx.setLineDash([14, 10]);
      sctx.strokeStyle = "#ffd600";
      sctx.lineWidth = 5;
      sctx.beginPath();
      sctx.moveTo(132, 608);
      sctx.lineTo(344, 608);
      sctx.stroke();
      sctx.setLineDash([]);
      drawCrosshairHandle(132, 608, "#ffd600");
      drawCrosshairHandle(344, 608, "#ffd600");

      // Green solid measurement bar + floating pill
      const spanCol = hud.warn ? "#ff5722" : "#00e676";
      sctx.strokeStyle = spanCol;
      sctx.lineWidth = 6;
      sctx.beginPath();
      sctx.moveTo(76, 738);
      sctx.lineTo(436, 738);
      sctx.stroke();
      drawCrosshairHandle(76, 738, spanCol);
      drawCrosshairHandle(436, 738, spanCol);

      drawGlassRoundBox(cx - 72, 682, 144, 38, 19, { fill: "rgba(10,16,22,0.92)", border: spanCol, borderW: 2.2 });
      sctx.fillStyle = spanCol;
      sctx.font = "700 20px monospace";
      sctx.fillText(hud.primaryText || "5 3/16\"", cx, 708, 132);

      drawOpticalFooter();
    } else if (hud.kind === "autohold") {
      // Scene 8: Live Main Level Screen with Auto-Hold Progress Ring, AUTO-HOLD Banner & Active VOICE Badge
      drawMainAppChrome({
        autoHeld: hud.latched,
        autoArm: !hud.latched,
        autoHoldProgress: hud.latched ? 0 : hud.holdProgress,
        voiceOn: true,
        soundOn: false,
        unitLabel: "DEG °",
        p: 0,
        r: 0,
        pStr: "0.0°",
        rStr: "0.0°",
      });

      // Cyan VOICE active badge + yellow HOLDING… / AUTO-HOLD banner
      drawGlassRoundBox(cx - 58, 146, 116, 36, 18, { fill: "rgba(0,229,255,0.18)", border: "#00e5ff", borderW: 2 });
      sctx.fillStyle = "#00e5ff";
      sctx.font = "700 17px monospace";
      sctx.textAlign = "center";
      sctx.fillText("VOICE", cx, 170);

      drawGlassRoundBox(cx - 148, 194, 296, 44, 14, {
        fill: hud.latched ? "rgba(255,214,0,0.24)" : "rgba(0,229,255,0.16)",
        border: hud.latched ? "#ffd600" : "#00e5ff",
        borderW: 2.4,
      });
      sctx.fillStyle = hud.latched ? "#ffd600" : "#00e5ff";
      sctx.font = "700 18px monospace";
      sctx.fillText(hud.badge || "HOLDING…", cx, 223, 280);

      drawBullseyeGauge(0, 0, 580);
    } else if (hud.kind === "history") {
      // Scene 9: Dimmed Main Level Screen + Authentic Measurement History Bottom Sheet (08-history-pdf-reports.webp) or A4 PDF Preview
      drawMainAppChrome({ unitLabel: "DEG °", p: 0, r: 0, pStr: "0.0°", rStr: "0.0°" });
      drawBullseyeGauge(0, 0, 576);
      sctx.fillStyle = "rgba(0,0,0,0.52)";
      sctx.fillRect(0, 0, w, h);

      if (hud.showPdf) {
        // Multi-page A4 PDF Job-Site Report preview card
        drawGlassRoundBox(36, 128, w - 72, 792, 24, { fill: "#f8fafc", border: "#00e5ff", borderW: 3 });
        sctx.fillStyle = "#0f172a";
        sctx.beginPath();
        pathRoundRect(sctx, 52, 146, w - 104, 88, 14);
        sctx.fill();
        sctx.fillStyle = "#ffffff";
        sctx.font = "700 22px sans-serif";
        sctx.textAlign = "left";
        sctx.fillText("ADA Ramp Audit — A4 PDF", 70, 186, 360);
        sctx.fillStyle = "#00e676";
        sctx.font = "700 16px monospace";
        sctx.fillText("DDS LEVEL · 100% OFFLINE REPORT", 70, 214, 360);

        const rows = hud.rows || [];
        rows.forEach((row, idx) => {
          const ry = 266 + idx * 144;
          drawGlassRoundBox(54, ry, w - 108, 122, 14, {
            fill: "#ffffff",
            border: row.ok ? "#16a34a" : "#ea580c",
            borderW: 2.4,
          });
          sctx.fillStyle = "#0f172a";
          sctx.font = "700 20px sans-serif";
          sctx.textAlign = "left";
          sctx.fillText(row.title || `Checkpoint #${idx + 1}`, 74, ry + 38, 280);
          sctx.fillStyle = row.ok ? "#15803d" : "#c2410c";
          sctx.font = "700 22px monospace";
          sctx.fillText(row.txt, 74, ry + 78, 300);
          sctx.fillStyle = "#64748b";
          sctx.font = "500 15px sans-serif";
          sctx.fillText("ADA Max 1:12 (4.76° / 8.33%)", 74, ry + 106, 280);
          // Status pill
          sctx.fillStyle = row.ok ? "#dcfce7" : "#ffedd5";
          sctx.beginPath();
          pathRoundRect(sctx, 360, ry + 20, 84, 34, 10);
          sctx.fill();
          sctx.fillStyle = row.ok ? "#15803d" : "#c2410c";
          sctx.font = "700 16px monospace";
          sctx.textAlign = "center";
          sctx.fillText(row.ok ? "PASS" : "FAIL", 402, ry + 43);
        });

        sctx.fillStyle = "#475569";
        sctx.font = "600 16px monospace";
        sctx.textAlign = "center";
        sctx.fillText("Page 1 of 1  •  Verified Locally", cx, 892);
        drawHomeBar(true);
      } else {
        // Authentic Measurement History Bottom Sheet (08-history-pdf-reports.webp)
        drawGlassRoundBox(8, 492, w - 16, 526, 36, { fill: "#13161b", border: "rgba(255,255,255,0.16)", borderW: 2 });
        sctx.fillStyle = "rgba(255,255,255,0.45)";
        sctx.beginPath();
        pathRoundRect(sctx, cx - 34, 512, 68, 7, 3.5);
        sctx.fill();

        sctx.fillStyle = "#ffffff";
        sctx.font = "700 26px sans-serif";
        sctx.textAlign = "left";
        sctx.fillText("Measurement History", 32, 570, 274);

        // Top-right colored action icons: Cyan PDF, Green CSV, Orange Share
        drawGlassRoundBox(326, 542, 42, 42, 8, { fill: "rgba(0,229,255,0.14)", border: "#00e5ff", borderW: 2 });
        sctx.fillStyle = "#00e5ff";
        sctx.font = "700 14px monospace";
        sctx.textAlign = "center";
        sctx.fillText("PDF", 347, 569);

        sctx.strokeStyle = "#00e676";
        sctx.lineWidth = 3.2;
        sctx.beginPath();
        sctx.moveTo(404, 548);
        sctx.lineTo(404, 574);
        sctx.moveTo(394, 564);
        sctx.lineTo(404, 574);
        sctx.lineTo(414, 564);
        sctx.moveTo(392, 581);
        sctx.lineTo(416, 581);
        sctx.stroke();

        sctx.fillStyle = "#ff5722";
        for (const [sx, sy] of [
          [452, 563],
          [468, 553],
          [468, 573],
        ]) {
          sctx.beginPath();
          sctx.arc(sx, sy, 5, 0, Math.PI * 2);
          sctx.fill();
        }
        sctx.strokeStyle = "#ff5722";
        sctx.lineWidth = 2.4;
        sctx.beginPath();
        sctx.moveTo(452, 563);
        sctx.lineTo(468, 553);
        sctx.moveTo(452, 563);
        sctx.lineTo(468, 573);
        sctx.stroke();

        // Logged measurement cards
        const rows = (hud.rows || []).slice(0, hud.visibleCount || 3);
        rows.forEach((row, idx) => {
          const ry = 602 + idx * 124;
          drawGlassRoundBox(28, ry, w - 56, 108, 18, {
            fill: "#1c2028",
            border: row.ok ? "rgba(255,255,255,0.12)" : "#ff5722",
            borderW: row.ok ? 1.5 : 2.2,
          });
          sctx.fillStyle = "#ffffff";
          sctx.font = "700 20px sans-serif";
          sctx.textAlign = "left";
          sctx.fillText(row.title || `Ramp Bay #${idx + 1}`, 48, ry + 36, 330);
          sctx.fillStyle = row.ok ? "#00e676" : "#ff8a65";
          sctx.font = "700 21px monospace";
          sctx.fillText(row.txt, 48, ry + 70, 340);
          sctx.fillStyle = "#94a3b8";
          sctx.font = "500 15px sans-serif";
          sctx.fillText("Logged locally • Tap photo to re-measure", 48, ry + 95, 340);
          // Yellow delete trash icon on right
          sctx.fillStyle = "#ffd600";
          sctx.fillRect(432, ry + 42, 18, 22);
          sctx.fillRect(429, ry + 37, 24, 4);
        });
        drawHomeBar(true);
      }
    }

    sctx.restore();
    screenTexture.needsUpdate = true;
  }

  return { screenTexture, screenMat, drawPhoneHUD };
}
