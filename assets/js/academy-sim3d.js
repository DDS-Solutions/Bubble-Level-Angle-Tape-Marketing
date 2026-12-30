/**
 * DDS Level: Angle & Tape — Interactive 3D Blueprint Craftsman NPC Simulator Orchestrator
 * Coordinates the shared WebGL context, 3-preset camera system, touch/keyboard orbit controls,
 * and delegates HUD, rigs, and 10 parametric scenes to focused sibling ES modules.
 */

import {
  PALETTES,
  THEME_KEYS,
  UNITS,
  UNIT_STR_KEYS,
  AR_OVERLAY_KEYS,
  DWELL_KEYS,
  SCENE_CONFIGS,
  getActiveLang,
  readSimStrings,
  createPhoneHudRenderer,
} from "./academy-sim3d-hud.js?v=20261230f";
import { createRigSystem } from "./academy-sim3d-rigs.js?v=20261230f";
import { createSceneSystem } from "./academy-sim3d-scenes.js?v=20261230f";

export { SCENE_CONFIGS, readSimStrings };

export async function createAcademySimulator(dom) {
  const {
    canvas,
    fallbackEl,
    hudChip,
    titleEl,
    telemetryVal,
    telemetryCoach,
    srAnnouncer,
    slider,
    sliderLabel,
    sliderVal,
    playBtn,
    mistakeBtn,
    auxBtn,
    camPresetBtns,
    sceneSelect,
    initialScene,
  } = dom;

  const showFallback = () => {
    if (fallbackEl) fallbackEl.hidden = false;
    canvas.hidden = true;
  };

  let THREE;
  try {
    THREE = await import("./vendor/three.module.min.js?v=0.188.0-slim");
  } catch {
    showFallback();
    return null;
  }

  let renderer;
  try {
    renderer = new THREE.WebGLRenderer({
      canvas,
      antialias: true,
      alpha: false,
      powerPreference: "high-performance",
    });
  } catch {
    showFallback();
    return null;
  }

  try {
    let tStr = readSimStrings();

    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.setClearColor(0x0e1014, 1);

    const scene = new THREE.Scene();
    scene.fog = new THREE.Fog(0x0e1014, 7.5, 16);

    const camera = new THREE.PerspectiveCamera(40, 16 / 10, 0.1, 30);

    // Warm reflected light keeps skin and fabric readable under the cap and cuffs.
    const hemiLight = new THREE.HemisphereLight(0xc6dcff, 0xb49380, 1.52);
    scene.add(hemiLight);

    const dirLight = new THREE.DirectionalLight(0xfff5e8, 1.55);
    dirLight.position.set(3.2, 5.4, 3.6);
    scene.add(dirLight);

    const rimCyan = new THREE.DirectionalLight(0x70dbff, 0.85);
    rimCyan.position.set(-3.5, 2.4, -2.8);
    scene.add(rimCyan);

    const bounceOrange = new THREE.PointLight(0xff5722, 0.35, 8);
    bounceOrange.position.set(1.8, 0.7, 1.8);
    scene.add(bounceOrange);

    const gridMajor = new THREE.GridHelper(10, 20, 0x2a3546, 0x1a212c);
    scene.add(gridMajor);

    const { screenTexture, screenMat, drawPhoneHUD } = createPhoneHudRenderer(THREE, renderer);
    const rig = createRigSystem(THREE, { screenMat, dirLight });
    const { mats, npc, phone } = rig;
    scene.add(npc.root);
    scene.add(phone.group);

    const stageProps = new THREE.Group();
    scene.add(stageProps);

    const state = {
      sceneId: "uc-1",
      sliderVal: -24,
      mistake: false,
      unitIdx: 0,
      locked: false,
      lockedRoll: 0,
      overlayIdx: 0,
      halfMiter: true,
      tapeMetric: getActiveLang() !== "en",
      dwellIdx: 1,
      themeIdx: 0,
      playing: false,
      playClock: 0,
      playFrom: 0,
      poseBlend: null,
      yaw: 0.58,
      pitch: 0.36,
      dist: 3.35,
      targetY: 0.78,
      camPreset: "overview",
      camTargetX: 0,
      camTargetZ: -0.15,
      isVisible: true,
      contextLost: false,
      needsResize: true,
    };

    let rafId = null;
    let lastFrameMs = 0;
    let poseChange = null;

    const prefersReducedMotion = () =>
      Boolean(window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches);

    const announceSR = (msg) => {
      if (srAnnouncer && msg) srAnnouncer.textContent = msg;
    };

    const syncSliderProgressCss = () => {
      if (!slider) return;
      const min = Number(slider.min) || 0;
      const max = Number(slider.max) || 100;
      const val = Number(slider.value) || 0;
      const pct = max > min ? ((val - min) / (max - min)) * 100 : 50;
      slider.style.setProperty("--slider-progress", `${pct.toFixed(1)}%`);
    };

    const { activateSceneGeometry, applySceneFrame, setScreenView } = createSceneSystem(THREE, {
      mats,
      npc,
      phone,
      dirLight,
      stageProps,
      rig,
      drawPhoneHUD,
      state,
      getStrings: () => tStr,
      dom: { telemetryVal, telemetryCoach, hudChip, sliderVal, slider },
      syncSliderProgressCss,
    });

    function syncAuxButtonLabel() {
      if (!auxBtn) return;
      const auxType = SCENE_CONFIGS[state.sceneId]?.auxType;
      if (auxType === "unit") {
        const u = tStr(UNIT_STR_KEYS[UNITS[state.unitIdx]], "DEG °");
        auxBtn.textContent = tStr("auxUnitTpl", "Unit: {u}").replace("{u}", u);
      } else if (auxType === "lock") {
        auxBtn.textContent = state.locked ? tStr("auxUnlock", "Unlock Vial") : tStr("auxLock", "Lock Vial");
      } else if (auxType === "calstep") {
        auxBtn.textContent = tStr("auxNextStep", "Jump Next Step");
      } else if (auxType === "overlay") {
        const g = tStr(AR_OVERLAY_KEYS[state.overlayIdx], "RETICLE");
        auxBtn.textContent = tStr("auxGuideTpl", "Guide: {g}").replace("{g}", g);
      } else if (auxType === "miter") {
        auxBtn.textContent = state.halfMiter ? tStr("auxMiterOn", "½ Miter: ON") : tStr("auxMiterOff", "½ Miter: OFF");
      } else if (auxType === "tapeunit") {
        auxBtn.textContent = state.tapeMetric ? tStr("auxMetric", "Unit: Metric") : tStr("auxImperial", "Unit: in (1/16\")");
      } else if (auxType === "dwell") {
        const d = tStr(DWELL_KEYS[state.dwellIdx], "1.2s");
        auxBtn.textContent = tStr("auxDwellTpl", "Dwell: {d}").replace("{d}", d);
      } else if (auxType === "pdf") {
        auxBtn.textContent = tStr("auxPdf", "Preview A4 PDF");
      } else if (auxType === "theme") {
        const pal = PALETTES[THEME_KEYS[state.themeIdx]];
        const t = tStr(pal.nameKey, pal.fallbackName);
        auxBtn.textContent = tStr("auxThemeTpl", "Theme: {t}").replace("{t}", t);
      }
    }

    function syncSceneStaticChrome() {
      const meta = SCENE_CONFIGS[state.sceneId];
      if (!meta) return;
      const n = meta.idx;
      if (titleEl) titleEl.textContent = tStr(`t${n}`, titleEl.textContent);
      if (sliderLabel) sliderLabel.textContent = tStr(`sl${n}`, sliderLabel.textContent);
      if (mistakeBtn) mistakeBtn.textContent = tStr(`mk${n}`, mistakeBtn.textContent);
      syncAuxButtonLabel();
    }

    const tmpPhonePos = new THREE.Vector3();
    const tmpPhoneQuat = new THREE.Quaternion();
    const tmpPhoneNormal = new THREE.Vector3();
    const tmpPhoneUp = new THREE.Vector3();
    const camPresetList = Array.isArray(camPresetBtns) ? camPresetBtns : [];

    function syncCamPresetButtons() {
      for (const btn of camPresetList) {
        btn.setAttribute("aria-pressed", String(btn.dataset.camPreset === state.camPreset));
      }
    }

    function applyCamPreset(preset, { announce = false } = {}) {
      const meta = SCENE_CONFIGS[state.sceneId];
      if (!meta) return;
      state.camPreset = preset;
      if (preset === "overview") {
        state.yaw = meta.cam.yaw;
        state.pitch = meta.cam.pitch;
        state.dist = meta.cam.dist;
        state.targetY = meta.cam.targetY;
        state.camTargetX = 0;
        state.camTargetZ = -0.15;
      } else if (preset === "edge") {
        state.yaw = meta.cam.edgeYaw ?? meta.cam.yaw + 0.38;
        state.pitch = meta.cam.edgePitch ?? 0.2;
        state.dist = Math.max(1.05, Math.min(1.65, meta.cam.dist * 0.44));
      }
      syncCamPresetButtons();
      renderOnce();
      if (announce) {
        const activeBtn = camPresetList.find((b) => b.dataset.camPreset === preset);
        if (activeBtn) announceSR(activeBtn.textContent || preset);
      }
    }

    function updateCameraTransform() {
      setScreenView(state.camPreset === "screen");
      // Compensate for the dark pixels averaged into the small workshop view.
      screenMat.color.setScalar(state.camPreset === "screen" || state.themeIdx === 1 ? 1 : 1.6);
      if (state.camPreset === "edge") {
        // Keep the hand and tool in frame when the lesson moves the phone.
        phone.group.getWorldPosition(tmpPhonePos);
        state.camTargetX = tmpPhonePos.x;
        state.targetY = tmpPhonePos.y;
        state.camTargetZ = tmpPhonePos.z;
      }
      if (state.camPreset === "screen") {
        phone.group.updateWorldMatrix(true, false);
        phone.group.getWorldPosition(tmpPhonePos);
        phone.group.getWorldQuaternion(tmpPhoneQuat);
        // Phone lies flat in local XZ with OLED screen facing +Y and top edge toward -Z
        tmpPhoneNormal.set(0, 1, 0).applyQuaternion(tmpPhoneQuat).normalize();
        tmpPhoneUp.set(0, 0, -1).applyQuaternion(tmpPhoneQuat).normalize();
        // Frame the entire handset, including the enlarged calibration prop,
        // below the camera controls. Allow for roll in edge-on lessons.
        const margin = Math.min(0.2, 54 / renderer.domElement.clientHeight);
        const halfHeight = state.sceneId === "uc-2" ? 0.09 : 0.173;
        const halfWidth = state.sceneId === "uc-2" || state.sceneId === "uc-3" ? 0.173 : 0.112;
        const fit = Math.max(halfHeight / (1 - 2 * margin), halfWidth / (camera.aspect * 0.9));
        const camDist = phone.group.scale.x * (0.01 + fit / Math.tan(camera.fov * Math.PI / 360));
        camera.position.copy(tmpPhonePos).addScaledVector(tmpPhoneNormal, camDist);
        if (state.sceneId === "uc-8" || state.sceneId === "uc-9" || Math.abs(tmpPhoneNormal.y) > 0.92) {
          camera.up.copy(tmpPhoneUp);
        } else {
          camera.up.set(0, 1, 0);
        }
        camera.lookAt(tmpPhonePos);
        return;
      }
      camera.up.set(0, 1, 0);
      const cosP = Math.cos(state.pitch);
      camera.position.set(
        state.camTargetX + Math.sin(state.yaw) * cosP * state.dist,
        state.targetY + Math.sin(state.pitch) * state.dist,
        state.camTargetZ + Math.cos(state.yaw) * cosP * state.dist
      );
      camera.lookAt(state.camTargetX, state.targetY, state.camTargetZ);
    }

    function releaseScreenLockForManualOrbit() {
      if (state.camPreset === "screen") {
        phone.group.updateWorldMatrix(true, false);
        phone.group.getWorldPosition(tmpPhonePos);
        const offset = camera.position.clone().sub(tmpPhonePos);
        state.dist = Math.max(0.55, Math.min(6.2, offset.length()));
        state.pitch = Math.max(-1.45, Math.min(1.45, Math.asin(Math.max(-1, Math.min(1, offset.y / state.dist)))));
        state.yaw = Math.atan2(offset.x, offset.z);
        state.camTargetX = tmpPhonePos.x;
        state.targetY = tmpPhonePos.y;
        state.camTargetZ = tmpPhonePos.z;
      }
      if (state.camPreset !== "custom") {
        state.camPreset = "custom";
        syncCamPresetButtons();
      }
    }

    function resizeRendererIfNeeded() {
      if (!state.needsResize) return;
      const rect = canvas.getBoundingClientRect();
      if (!rect || rect.width < 10) return;
      state.needsResize = false;
      const w = Math.round(rect.width);
      const h = Math.max(1, Math.round(rect.height));
      renderer.setSize(w, h, false);
      camera.aspect = w / h;
      camera.zoom = Math.min(1, camera.aspect / 1.2);
      camera.updateProjectionMatrix();
    }

    function renderOnce() {
      if (!state.isVisible || state.contextLost) return;
      // Only blink during guided playback. Pausing mid-blink reopens the eyes.
      const blink = state.playing ? Math.max(0, 1 - Math.abs(state.playClock % 3.85 - 1.7) / 0.11) : 0;
      for (const { lids } of npc.eyes) lids.scale.y = 1 - 0.94 * blink;
      resizeRendererIfNeeded();
      updateCameraTransform();
      renderer.render(scene, camera);
    }

    function stopPlaying() {
      poseChange = null;
      state.poseBlend = null;
      state.playing = false;
      playBtn?.setAttribute("aria-pressed", "false");
      if (rafId !== null) {
        cancelAnimationFrame(rafId);
        rafId = null;
      }
    }

    function animatePose(enabled, duration) {
      if (prefersReducedMotion() || !state.isVisible) return;
      const from = state.poseBlend ?? Number(!enabled);
      state.poseBlend = from;
      poseChange = { from, to: Number(enabled), start: performance.now(), duration };
      if (rafId === null) rafId = requestAnimationFrame(tickLoop);
    }

    function advanceDemo(dt) {
      state.playClock += dt;
      const cfg = SCENE_CONFIGS[state.sceneId];
      const span = cfg.max - cfg.min;
      if (state.sceneId === "uc-1" || state.sceneId === "uc-2" || state.sceneId === "uc-5") {
        // Ease in from the current setting and return to level before each repeat.
        const cycle = state.playClock % 5.6;
        const fade = Math.min(1, cycle / 0.8);
        const start = state.playClock < 0.8 ? state.playFrom * (1 - fade * fade * (3 - 2 * fade)) : 0;
        const damped = Math.sin(cycle * 2.4) * Math.max(0, 1 - cycle / 4.4) ** 2;
        state.sliderVal = start + cfg.max * 0.85 * damped * fade;
      } else {
        const phase = Math.acos(1 - 2 * (state.playFrom - cfg.min) / span);
        const rate = state.sceneId === "uc-9" ? 0.4 : state.sceneId === "uc-8" ? 0.58 : 0.95;
        const wave = (1 - Math.cos(phase + state.playClock * rate)) / 2;
        state.sliderVal = cfg.min + wave * span;
      }
      if (slider) slider.value = String(state.sliderVal);
    }

    function tickLoop(nowMs) {
      rafId = null;
      if (!state.isVisible || state.contextLost || document.hidden || prefersReducedMotion()) {
        stopPlaying();
        applySceneFrame();
        renderOnce();
        return;
      }
      if (state.playing) {
        const dt = lastFrameMs ? Math.min(0.05, (nowMs - lastFrameMs) / 1000) : 0.016;
        lastFrameMs = nowMs;
        advanceDemo(dt);
      }
      if (poseChange) {
        const { start, duration, from, to } = poseChange;
        const t = Math.max(0, Math.min(1, (nowMs - start) / duration));
        state.poseBlend = from + (to - from) * t * t * (3 - 2 * t);
        if (t === 1) {
          state.poseBlend = null;
          poseChange = null;
        }
      }
      applySceneFrame();
      renderOnce();
      if (state.playing || poseChange) rafId = requestAnimationFrame(tickLoop);
    }

    function setScene(sceneId, { announce = false } = {}) {
      const cfg = Object.prototype.hasOwnProperty.call(SCENE_CONFIGS, sceneId) ? sceneId : "uc-1";
      const meta = SCENE_CONFIGS[cfg];
      stopPlaying();
      state.sceneId = cfg;
      state.mistake = false;
      state.locked = false;
      state.sliderVal = meta.initial;
      state.yaw = meta.cam.yaw;
      state.pitch = meta.cam.pitch;
      state.dist = meta.cam.dist;
      state.targetY = meta.cam.targetY;
      state.camTargetX = 0;
      state.camTargetZ = -0.15;
      state.camPreset = "overview";
      state.needsResize = true;
      if (cfg !== "uc-10") state.themeIdx = 0;
      syncCamPresetButtons();

      mistakeBtn?.setAttribute("aria-pressed", "false");
      if (sceneSelect && sceneSelect.value !== cfg) sceneSelect.value = cfg;

      if (slider) {
        slider.min = String(meta.min);
        slider.max = String(meta.max);
        slider.value = String(meta.initial);
      }

      activateSceneGeometry(cfg);
      syncSceneStaticChrome();
      applySceneFrame();
      renderOnce();
      if (announce && telemetryVal) {
        announceSR(`${titleEl?.textContent || ""} — ${telemetryVal.textContent}`);
      }
    }

    // Re-localize all dynamic simulator strings & decimal formatting on language change
    window.addEventListener("dds:langchange", () => {
      tStr = readSimStrings();
      state.tapeMetric = getActiveLang() !== "en";
      syncSceneStaticChrome();
      applySceneFrame();
      renderOnce();
    });

    document.addEventListener("visibilitychange", () => {
      if (document.hidden && (state.playing || poseChange)) {
        stopPlaying();
        applySceneFrame();
      } else if (!document.hidden) {
        renderOnce();
      }
    });

    canvas.addEventListener("webglcontextlost", (e) => {
      e.preventDefault();
      state.contextLost = true;
      stopPlaying();
      if (fallbackEl) fallbackEl.hidden = false;
    });

    canvas.addEventListener("webglcontextrestored", () => {
      state.contextLost = false;
      if (fallbackEl) fallbackEl.hidden = true;
      screenTexture.anisotropy = Math.min(8, renderer.capabilities.getMaxAnisotropy());
      screenTexture.needsUpdate = true;
      state.needsResize = true;
      renderOnce();
    });

    slider?.addEventListener("input", () => {
      stopPlaying();
      state.sliderVal = Number(slider.value);
      applySceneFrame();
      renderOnce();
    });

    slider?.addEventListener("change", () => {
      if (telemetryVal) announceSR(telemetryVal.textContent);
    });

    playBtn?.addEventListener("click", () => {
      if (prefersReducedMotion()) {
        const cfg = SCENE_CONFIGS[state.sceneId];
        const mid = Math.round((cfg.min + cfg.max) / 2);
        state.sliderVal = state.sliderVal === cfg.min ? mid : state.sliderVal === mid ? cfg.max : cfg.min;
        state.sliderVal = Math.max(cfg.min, Math.min(cfg.max, state.sliderVal));
        if (slider) slider.value = String(state.sliderVal);
        applySceneFrame();
        renderOnce();
        if (telemetryVal) announceSR(telemetryVal.textContent);
        return;
      }
      state.playing = !state.playing;
      state.playFrom = state.sliderVal;
      state.playClock = 0;
      lastFrameMs = 0;
      playBtn.setAttribute("aria-pressed", String(state.playing));
      if (state.playing && rafId === null) {
        rafId = requestAnimationFrame(tickLoop);
      }
    });

    mistakeBtn?.addEventListener("click", () => {
      state.mistake = !state.mistake;
      if (state.sceneId === "uc-6") animatePose(state.mistake, 1050);
      if (state.sceneId === "uc-7") animatePose(state.mistake, 430);
      mistakeBtn.setAttribute("aria-pressed", String(state.mistake));
      applySceneFrame();
      renderOnce();
      if (telemetryCoach) announceSR(`${telemetryVal?.textContent || ""} — ${telemetryCoach.textContent}`);
    });

    auxBtn?.addEventListener("click", () => {
      const auxType = SCENE_CONFIGS[state.sceneId]?.auxType;
      if (auxType === "unit") state.unitIdx = (state.unitIdx + 1) % UNITS.length;
      else if (auxType === "lock") {
        state.locked = !state.locked;
        animatePose(state.locked, 850);
        if (state.locked) {
          state.lockedRoll = state.sliderVal / 10 + (state.mistake ? 1.4 : 0);
        }
      } else if (auxType === "calstep") {
        state.sliderVal = state.sliderVal < 50 ? 55 : state.sliderVal < 95 ? 100 : 0;
        if (slider) slider.value = String(state.sliderVal);
      } else if (auxType === "overlay") state.overlayIdx = (state.overlayIdx + 1) % AR_OVERLAY_KEYS.length;
      else if (auxType === "miter") state.halfMiter = !state.halfMiter;
      else if (auxType === "tapeunit") state.tapeMetric = !state.tapeMetric;
      else if (auxType === "dwell") state.dwellIdx = (state.dwellIdx + 1) % DWELL_KEYS.length;
      else if (auxType === "pdf") {
        state.sliderVal = state.sliderVal < 90 ? 100 : 15;
        if (slider) slider.value = String(state.sliderVal);
      } else if (auxType === "theme") {
        state.themeIdx = (state.themeIdx + 1) % THEME_KEYS.length;
      }
      syncAuxButtonLabel();
      applySceneFrame();
      renderOnce();
      if (telemetryVal) announceSR(`${auxBtn.textContent} — ${telemetryVal.textContent}`);
    });

    for (const btn of camPresetList) {
      btn.addEventListener("click", () => {
        applyCamPreset(btn.dataset.camPreset || "overview", { announce: true });
      });
    }

    sceneSelect?.addEventListener("change", () => {
      setScene(sceneSelect.value, { announce: true });
    });

    // Keyboard 3D Camera Orbit & Zoom on focused canvas
    canvas.addEventListener("keydown", (e) => {
      let handled = true;
      if (e.key === "ArrowLeft") {
        releaseScreenLockForManualOrbit();
        state.yaw += 0.1;
      } else if (e.key === "ArrowRight") {
        releaseScreenLockForManualOrbit();
        state.yaw -= 0.1;
      } else if (e.key === "ArrowUp") {
        releaseScreenLockForManualOrbit();
        state.pitch = Math.min(1.45, state.pitch + 0.08);
      } else if (e.key === "ArrowDown") {
        releaseScreenLockForManualOrbit();
        state.pitch = Math.max(-1.45, state.pitch - 0.08);
      } else if (e.key === "+" || e.key === "=") {
        releaseScreenLockForManualOrbit();
        state.dist = Math.max(0.65, state.dist - 0.25);
      } else if (e.key === "-" || e.key === "_") {
        releaseScreenLockForManualOrbit();
        state.dist = Math.min(6.2, state.dist + 0.25);
      } else if (e.key === "0") {
        applyCamPreset("overview");
      } else if (e.key === "1") {
        applyCamPreset("overview", { announce: true });
      } else if (e.key === "2") {
        applyCamPreset("screen", { announce: true });
      } else if (e.key === "3") {
        applyCamPreset("edge", { announce: true });
      } else {
        handled = false;
      }
      if (handled) {
        e.preventDefault();
        renderOnce();
      }
    });

    // Touch-Scroll-Safe Orbit + 2-Finger Pinch-to-Zoom
    const activePointers = new Map();
    let orbitLockedId = null;
    let lastPinchDist = 0;

    canvas.addEventListener("pointerdown", (e) => {
      activePointers.set(e.pointerId, {
        x: e.clientX,
        y: e.clientY,
        startX: e.clientX,
        startY: e.clientY,
        type: e.pointerType,
      });

      if (activePointers.size === 2) {
        const pts = Array.from(activePointers.values());
        lastPinchDist = Math.hypot(pts[0].x - pts[1].x, pts[0].y - pts[1].y);
        orbitLockedId = null;
        try {
          canvas.setPointerCapture(e.pointerId);
        } catch {
          // Ignore
        }
      } else if (e.pointerType !== "touch") {
        // Mouse/pen locks orbit immediately
        orbitLockedId = e.pointerId;
        try {
          canvas.setPointerCapture(e.pointerId);
        } catch {
          // Ignore
        }
      }
    });

    canvas.addEventListener("pointermove", (e) => {
      const rec = activePointers.get(e.pointerId);
      if (!rec) return;

      const prevX = rec.x;
      const prevY = rec.y;
      rec.x = e.clientX;
      rec.y = e.clientY;

      if (activePointers.size >= 2) {
        const pts = Array.from(activePointers.values());
        const d = Math.hypot(pts[0].x - pts[1].x, pts[0].y - pts[1].y);
        if (lastPinchDist > 0 && d > 0) {
          releaseScreenLockForManualOrbit();
          const delta = lastPinchDist - d;
          state.dist = Math.max(0.65, Math.min(6.2, state.dist + delta * 0.014));
          renderOnce();
        }
        lastPinchDist = d;
        return;
      }

      if (rec.type === "touch" && orbitLockedId !== e.pointerId) {
        const totalDx = Math.abs(e.clientX - rec.startX);
        const totalDy = Math.abs(e.clientY - rec.startY);
        if (totalDy > totalDx && totalDy > 7) {
          // Vertical scroll gesture: release tracking so native pan-y scrolls smoothly
          activePointers.delete(e.pointerId);
          return;
        }
        if (totalDx > 7 && totalDx > totalDy) {
          orbitLockedId = e.pointerId;
          try {
            canvas.setPointerCapture(e.pointerId);
          } catch {
            // Ignore
          }
        } else {
          return;
        }
      }

      if (orbitLockedId === e.pointerId) {
        releaseScreenLockForManualOrbit();
        const dx = e.clientX - prevX;
        const dy = e.clientY - prevY;
        state.yaw -= dx * 0.0075;
        state.pitch = Math.max(-1.45, Math.min(1.45, state.pitch + dy * 0.006));
        renderOnce();
      }
    });

    const endPointer = (e) => {
      activePointers.delete(e.pointerId);
      if (orbitLockedId === e.pointerId) orbitLockedId = null;
      if (activePointers.size < 2) lastPinchDist = 0;
      try {
        if (canvas.hasPointerCapture(e.pointerId)) {
          canvas.releasePointerCapture(e.pointerId);
        }
      } catch {
        // Ignore
      }
    };
    canvas.addEventListener("pointerup", endPointer);
    canvas.addEventListener("pointercancel", endPointer);

    canvas.addEventListener(
      "wheel",
      (e) => {
        e.preventDefault();
        releaseScreenLockForManualOrbit();
        state.dist = Math.max(0.65, Math.min(6.2, state.dist + e.deltaY * 0.0025));
        renderOnce();
      },
      { passive: false }
    );

    if ("ResizeObserver" in window && canvas.parentElement) {
      const ro = new ResizeObserver(() => {
        state.needsResize = true;
        renderOnce();
      });
      ro.observe(canvas);
    } else {
      window.addEventListener(
        "resize",
        () => {
          state.needsResize = true;
          renderOnce();
        },
        { passive: true }
      );
    }

    if ("IntersectionObserver" in window) {
      const io = new IntersectionObserver(
        (entries) => {
          for (const entry of entries) {
            state.isVisible = entry.isIntersecting;
            if (state.isVisible) {
              state.needsResize = true;
              renderOnce();
            }
          }
        },
        { threshold: 0.05 }
      );
      io.observe(canvas);
    }

    const startScene = Object.prototype.hasOwnProperty.call(SCENE_CONFIGS, initialScene)
      ? initialScene
      : "uc-1";
    setScene(startScene);

    return {
      setScene,
      applyCamPreset,
      setSliderValue: (val) => {
        if (!slider) return;
        stopPlaying();
        const cfg = SCENE_CONFIGS[state.sceneId];
        state.sliderVal = Math.max(cfg.min, Math.min(cfg.max, Number(val)));
        slider.value = String(state.sliderVal);
        applySceneFrame();
        renderOnce();
      },
      togglePlay: () => playBtn?.click(),
      toggleMistake: () => mistakeBtn?.click(),
      cycleAux: () => auxBtn?.click(),
      refreshRender: () => {
        state.needsResize = true;
        renderOnce();
      },
    };
  } catch (err) {
    console.error("[academy-sim3d]", err);
    showFallback();
    return null;
  }
}
