/**
 * DDS Level: Angle & Tape — Bubble Academy Learning Module Controller
 * Bidirectional screenshot Callout Pin <-> Step Button sync, lazy-loaded dockable
 * 3D Craftsman NPC theater orchestration, track filtering, 1-question Quick Checks
 * with right/wrong localized feedback, and private local-only progress persistence.
 */

const PROGRESS_KEY = "dds-academy-progress-v1";
const VALID_SIM_IDS = new Set([
  "uc-1",
  "uc-2",
  "uc-3",
  "uc-4",
  "uc-5",
  "uc-6",
  "uc-7",
  "uc-8",
  "uc-9",
  "uc-10",
]);

function readSimStrings() {
  const bank = document.getElementById("academy-sim-strings");
  const map = {};
  if (bank) {
    for (const el of bank.querySelectorAll("[data-sim-key]")) {
      map[el.dataset.simKey] = (el.textContent || "").trim();
    }
  }
  return (key, fallback = "") => map[key] || fallback;
}

function loadCompletedSet() {
  try {
    const raw = localStorage.getItem(PROGRESS_KEY);
    if (!raw) return new Set();
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? new Set(parsed.filter((x) => typeof x === "string")) : new Set();
  } catch {
    return new Set();
  }
}

function saveCompletedSet(set) {
  try {
    localStorage.setItem(PROGRESS_KEY, JSON.stringify(Array.from(set)));
  } catch {
    // Ignore storage quota / private mode restrictions
  }
}

const prefersReducedMotion = () =>
  Boolean(window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches);

async function initBubbleAcademy() {
  const modules = Array.from(document.querySelectorAll(".academy-module"));
  if (modules.length === 0) return;

  const totalModules = modules.length;
  const progressText = document.getElementById("academy-progress-text");
  const progressFill = document.getElementById("academy-progress-fill");
  const completeBanner = document.getElementById("academy-complete-banner");
  const printBtn = document.getElementById("academy-print-btn");
  const resetBtn = document.getElementById("academy-reset-btn");
  const srAnnouncer = document.getElementById("sim3d-sr-announcer");
  const tocItems = Array.from(document.querySelectorAll("#academy-toc-list li[data-toc-module]"));
  const filterBtns = Array.from(document.querySelectorAll("[data-academy-track]"));
  const routerBtns = Array.from(document.querySelectorAll("[data-route-module]"));
  const nextLinks = Array.from(document.querySelectorAll("[data-next-module]"));
  const dockBtns = Array.from(document.querySelectorAll("[data-dock-sim]"));
  const theater = document.getElementById("sim3d-theater");
  const homeSlot = document.getElementById("sim3d-home-slot");

  const completed = loadCompletedSet();

  // Capture base correct-answer explanations and Mark Complete labels (refreshed on langchange)
  const quizExplainMap = new Map();
  const quizzes = Array.from(document.querySelectorAll(".quick-check[data-correct]"));
  const snapshotQuizExplanations = () => {
    for (const q of quizzes) {
      const fb = q.querySelector(".quick-check-feedback");
      if (fb && q.dataset.quizState !== "wrong") {
        quizExplainMap.set(q, fb.textContent || "");
      }
    }
  };
  snapshotQuizExplanations();

  let defaultMarkLabel =
    modules[0]?.querySelector("[data-complete-module]")?.textContent || "Mark Lesson Complete";

  // 1. Progress UI Synchronization (100% localized markDone <-> markedDone)
  const syncProgressUI = () => {
    const tStr = readSimStrings();
    const markedDoneLabel = tStr("markedDone", "Lesson Completed ✓");
    const doneCount = modules.filter((m) => completed.has(m.id)).length;
    const pct = Math.round((doneCount / totalModules) * 100);
    progressFill?.style.setProperty("--academy-progress", `${pct}%`);

    if (progressText) {
      const tpl =
        progressText.dataset.statusTemplate ||
        "{n} of {total} lessons completed (saved locally on your device)";
      progressText.textContent = tpl
        .replace("{n}", String(doneCount))
        .replace("{total}", String(totalModules));
    }

    for (const mod of modules) {
      const isDone = completed.has(mod.id);
      mod.classList.toggle("is-completed", isDone);
      const btn = mod.querySelector("[data-complete-module]");
      if (btn) {
        btn.setAttribute("aria-pressed", String(isDone));
        btn.textContent = isDone ? markedDoneLabel : defaultMarkLabel;
      }
    }

    for (const li of tocItems) {
      const id = li.dataset.tocModule;
      li.classList.toggle("is-done", Boolean(id && completed.has(id)));
    }

    if (completeBanner) {
      completeBanner.hidden = doneCount < totalModules;
    }
  };

  for (const mod of modules) {
    const completeBtn = mod.querySelector("[data-complete-module]");
    completeBtn?.addEventListener("click", () => {
      if (completed.has(mod.id)) completed.delete(mod.id);
      else completed.add(mod.id);
      saveCompletedSet(completed);
      syncProgressUI();
    });
  }

  resetBtn?.addEventListener("click", () => {
    completed.clear();
    saveCompletedSet(completed);
    syncProgressUI();
  });

  printBtn?.addEventListener("click", () => {
    window.print();
  });

  window.addEventListener("dds:langchange", () => {
    // Capture freshly localized default "Mark Lesson Complete" from any uncompleted button
    // (or via i18n dictionary if all 11 are completed)
    const activeDict = window.__ddsGetActiveDict?.();
    const fromDict = window.__ddsGetByPath?.(activeDict, "academy.markDone");
    const firstBtn = modules.find((m) => !completed.has(m.id))?.querySelector("[data-complete-module]");
    if (typeof fromDict === "string" && fromDict) {
      defaultMarkLabel = fromDict;
    } else if (firstBtn?.textContent) {
      defaultMarkLabel = firstBtn.textContent;
    }

    // Refresh quiz explanations for current language
    const tStr = readSimStrings();
    for (const q of quizzes) {
      const fb = q.querySelector(".quick-check-feedback");
      if (!fb) continue;
      if (q.dataset.quizState === "wrong") {
        // Keep underlying localized explanation cached from dict if available, and display wrong prompt
        const key = fb.dataset.i18n;
        const dictVal = key ? window.__ddsGetByPath?.(activeDict, key) : null;
        if (typeof dictVal === "string") quizExplainMap.set(q, dictVal);
        fb.textContent = tStr("quizTryAgain", "Not quite — try one of the other options!");
      } else {
        quizExplainMap.set(q, fb.textContent || "");
      }
    }

    syncProgressUI();
  });

  syncProgressUI();

  // 2. Bidirectional Screenshot Callout Pins <-> Native Step Buttons
  for (const mod of modules) {
    const pins = Array.from(mod.querySelectorAll(".screen-pin[data-pin]"));
    const stepBtns = Array.from(mod.querySelectorAll(".academy-step-btn[data-step-pin]"));
    if (pins.length === 0 || stepBtns.length === 0) continue;

    const activatePin = (pinKey) => {
      for (const p of pins) {
        p.setAttribute("aria-pressed", String(p.dataset.pin === pinKey));
      }
      for (const b of stepBtns) {
        b.setAttribute("aria-pressed", String(b.dataset.stepPin === pinKey));
      }
    };

    for (const p of pins) {
      p.addEventListener("click", () => activatePin(p.dataset.pin));
    }
    for (const b of stepBtns) {
      b.addEventListener("click", () => activatePin(b.dataset.stepPin));
    }
  }

  // 3. 1-Question Quick Check Self-Tests (Distinct Wrong vs Correct Feedback!)
  for (const quiz of quizzes) {
    const correct = quiz.dataset.correct;
    const opts = Array.from(quiz.querySelectorAll(".quick-check-opt[data-opt]"));
    const feedback = quiz.querySelector(".quick-check-feedback");

    for (const opt of opts) {
      opt.addEventListener("click", () => {
        const chosen = opt.dataset.opt;
        const isRight = chosen === correct;
        const tStr = readSimStrings();

        for (const o of opts) {
          if (isRight && o.dataset.opt === correct) {
            o.dataset.result = "correct";
          } else if (!isRight && o === opt) {
            o.dataset.result = "wrong";
          } else if (o.dataset.result !== "correct") {
            delete o.dataset.result;
          }
        }

        if (feedback) {
          if (isRight) {
            quiz.dataset.quizState = "correct";
            feedback.textContent = quizExplainMap.get(quiz) || feedback.textContent;
          } else {
            quiz.dataset.quizState = "wrong";
            feedback.textContent = tStr(
              "quizTryAgain",
              "Not quite — try one of the other options!"
            );
          }
          feedback.hidden = false;
        }

        if (isRight) {
          const parentMod = quiz.closest(".academy-module");
          if (parentMod && !completed.has(parentMod.id)) {
            completed.add(parentMod.id);
            saveCompletedSet(completed);
            syncProgressUI();
          }
        }
      });
    }
  }

  // 4. Lazy-Load Shared 3D Blueprint Craftsman NPC Simulator (defers Three.js until needed)
  const canvas = document.getElementById("sim3d-canvas");
  const fallbackEl = document.getElementById("sim3d-fallback");
  const sliderEl = document.getElementById("sim3d-slider");
  const playBtnEl = document.getElementById("sim3d-play-btn");
  const mistakeBtnEl = document.getElementById("sim3d-mistake-btn");
  const auxBtnEl = document.getElementById("sim3d-aux-btn");
  const camPresetEls = Array.from(document.querySelectorAll("[data-cam-preset]"));
  const sceneSelectEl = document.getElementById("sim3d-scene-select");
  let sim = null;
  let simPromise = null;
  let pendingSceneReq = null;
  const pendingControls = {
    sliderVal: null,
    play: false,
    mistake: false,
    auxClicks: 0,
    camPreset: null,
  };

  const hasScene = (id) => Boolean(id && VALID_SIM_IDS.has(id));

  const ensureSimulator = () => {
    if (!canvas) return Promise.resolve(null);
    if (sim) return Promise.resolve(sim);
    if (!simPromise) {
      const bootScene = pendingSceneReq && hasScene(pendingSceneReq.simId) ? pendingSceneReq.simId : "uc-1";
      simPromise = import("./academy-sim3d.js?v=20261230e")
        .then(({ createAcademySimulator }) =>
          createAcademySimulator({
            canvas,
            fallbackEl,
            hudChip: document.getElementById("sim3d-hud-chip"),
            titleEl: document.getElementById("sim3d-scene-title"),
            telemetryVal: document.getElementById("sim3d-telemetry-val"),
            telemetryCoach: document.getElementById("sim3d-telemetry-coach"),
            srAnnouncer,
            slider: sliderEl,
            sliderLabel: document.getElementById("sim3d-slider-label"),
            sliderVal: document.getElementById("sim3d-slider-val"),
            playBtn: playBtnEl,
            mistakeBtn: mistakeBtnEl,
            auxBtn: auxBtnEl,
            camPresetBtns: camPresetEls,
            sceneSelect: sceneSelectEl,
            initialScene: bootScene,
          })
        )
        .then((instance) => {
          sim = instance;
          if (sim) {
            // Recover canvas visibility if a prior transient load failed
            canvas.hidden = false;
            if (fallbackEl) fallbackEl.hidden = true;

            if (pendingSceneReq && hasScene(pendingSceneReq.simId) && pendingSceneReq.simId !== bootScene) {
              sim.setScene(pendingSceneReq.simId, { announce: pendingSceneReq.announce });
            }
            if (pendingControls.sliderVal !== null) {
              sim.setSliderValue?.(pendingControls.sliderVal);
            }
            if (pendingControls.mistake) {
              sim.toggleMistake?.();
            }
            for (let i = 0; i < pendingControls.auxClicks; i += 1) {
              sim.cycleAux?.();
            }
            if (pendingControls.camPreset) {
              sim.applyCamPreset?.(pendingControls.camPreset, { announce: true });
            }
            if (pendingControls.play) {
              sim.togglePlay?.();
            }
            requestAnimationFrame(() => sim?.refreshRender());
          }
          pendingSceneReq = null;
          pendingControls.sliderVal = null;
          pendingControls.play = false;
          pendingControls.mistake = false;
          pendingControls.auxClicks = 0;
          pendingControls.camPreset = null;
          return sim;
        })
        .catch((err) => {
          console.error("[academy]", err);
          simPromise = null;
          if (fallbackEl) fallbackEl.hidden = false;
          canvas.hidden = true;
          return null;
        });
    }
    return simPromise;
  };

  if (theater) {
    // Warm up 3D simulator automatically as the theater approaches the viewport
    if ("IntersectionObserver" in window) {
      const simIo = new IntersectionObserver(
        (entries) => {
          if (entries.some((e) => e.isIntersecting)) {
            simIo.disconnect();
            ensureSimulator();
          }
        },
        { rootMargin: "320px 0px" }
      );
      simIo.observe(theater);
    } else {
      ensureSimulator();
    }

    // Load immediately on any pointer or keyboard focus/input inside the theater
    theater.addEventListener("pointerdown", () => ensureSimulator(), { once: true, passive: true });
    theater.addEventListener("focusin", () => ensureSimulator(), { once: true });
    theater.addEventListener("keydown", () => ensureSimulator(), { once: true });

    // Queue any early user control inputs while Three.js is still loading
    sceneSelectEl?.addEventListener("change", () => {
      if (!sim && hasScene(sceneSelectEl.value)) {
        pendingSceneReq = { simId: sceneSelectEl.value, announce: true };
        ensureSimulator();
      }
    });
    sliderEl?.addEventListener("input", () => {
      if (!sim) {
        pendingControls.sliderVal = Number(sliderEl.value);
        ensureSimulator();
      }
    });
    playBtnEl?.addEventListener("click", () => {
      if (!sim) {
        pendingControls.play = !pendingControls.play;
        ensureSimulator();
      }
    });
    mistakeBtnEl?.addEventListener("click", () => {
      if (!sim) {
        pendingControls.mistake = !pendingControls.mistake;
        ensureSimulator();
      }
    });
    auxBtnEl?.addEventListener("click", () => {
      if (!sim) {
        pendingControls.auxClicks += 1;
        ensureSimulator();
      }
    });
    for (const cBtn of camPresetEls) {
      cBtn.addEventListener("click", () => {
        if (!sim) {
          pendingControls.camPreset = cBtn.dataset.camPreset || "overview";
          ensureSimulator();
        }
      });
    }
  }

  // 5. Track Filtering & Dockable 3D Theater Orchestration
  let activeTrack = "all";

  const setTrackFilter = (track, { announce = false } = {}) => {
    activeTrack = track;
    for (const b of filterBtns) {
      b.setAttribute("aria-pressed", String(b.dataset.academyTrack === track));
    }
    let visibleCount = 0;
    for (const mod of modules) {
      const show = track === "all" || mod.dataset.track === track;
      if (!show && theater && homeSlot && mod.contains(theater)) {
        homeSlot.appendChild(theater);
      }
      mod.hidden = !show;
      if (show) visibleCount += 1;
    }
    sim?.refreshRender();
    if (announce && srAnnouncer) {
      const tStr = readSimStrings();
      const tpl = tStr("filterStatusTpl", "Showing {n} of {total} lessons");
      srAnnouncer.textContent = tpl
        .replace("{n}", String(visibleCount))
        .replace("{total}", String(totalModules));
    }
  };

  for (const btn of filterBtns) {
    btn.addEventListener("click", () => {
      setTrackFilter(btn.dataset.academyTrack || "all", { announce: true });
    });
  }

  const dockSimulatorToModule = (modEl, simId, { scroll = true, focus = false } = {}) => {
    if (activeTrack !== "all" && modEl && modEl.hidden) {
      setTrackFilter("all", { announce: false });
    }
    const slot = modEl?.querySelector(".module-sim-slot");
    if (theater && slot && !slot.contains(theater)) {
      slot.appendChild(theater);
    }
    if (hasScene(simId)) {
      if (sim) {
        sim.setScene(simId, { announce: true });
        requestAnimationFrame(() => sim.refreshRender());
      } else {
        pendingSceneReq = { simId, announce: true };
        ensureSimulator();
      }
    }
    if (modEl) {
      if (scroll) {
        modEl.scrollIntoView({
          behavior: prefersReducedMotion() ? "auto" : "smooth",
          block: "start",
        });
      }
      if (focus) {
        modEl.focus({ preventScroll: true });
      }
    }
  };

  for (const btn of dockBtns) {
    btn.addEventListener("click", () => {
      const simId = btn.dataset.dockSim;
      const modEl = btn.closest(".academy-module");
      dockSimulatorToModule(modEl, simId, { scroll: true, focus: false });
    });
  }

  for (const rBtn of routerBtns) {
    rBtn.addEventListener("click", () => {
      const modId = rBtn.dataset.routeModule;
      const simId = rBtn.dataset.routeSim;
      const modEl = modId ? document.getElementById(modId) : null;
      dockSimulatorToModule(modEl, simId, { scroll: true, focus: true });
    });
  }

  for (const nLink of nextLinks) {
    nLink.addEventListener("click", (e) => {
      const modId = nLink.dataset.nextModule;
      const simId = nLink.dataset.nextSim;
      const targetEl = modId ? document.getElementById(modId) : null;
      if (!targetEl) return;
      if (targetEl.hidden) {
        setTrackFilter("all", { announce: false });
      }
      if (simId && hasScene(simId)) {
        e.preventDefault();
        dockSimulatorToModule(targetEl, simId, { scroll: true, focus: true });
      }
    });
  }

  // 6. URL Deep-Link Auto-Activation (?sim=uc-6 or #module-6)
  try {
    const params = new URLSearchParams(location.search);
    const qSim = params.get("sim");
    if (hasScene(qSim)) {
      const targetMod = document.querySelector(`.academy-module[data-sim-id="${qSim}"]`);
      dockSimulatorToModule(targetMod, qSim, { scroll: Boolean(targetMod), focus: false });
    } else if (location.hash && location.hash.startsWith("#module-")) {
      const hashMod = document.getElementById(location.hash.slice(1));
      const hashSim = hashMod?.dataset.simId;
      if (hashMod && hasScene(hashSim)) {
        dockSimulatorToModule(hashMod, hashSim, { scroll: false, focus: false });
      }
    }
  } catch {
    // Ignore URL parsing errors
  }
}

initBubbleAcademy();
