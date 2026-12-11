/**
 * DDS Level: Angle & Tape — Accessible 1:1 App Screenshot Carousel
 * - Native scroll-snap track with continuous looping via CSS order parking (zero DOM clones)
 * - RAF-throttled marker & caption updates + scrollend with watchdog timer fallback
 * - Multi-step direction queue, keyboard navigation (RTL-aware), ResizeObserver re-seating
 * - Localized live region refresh on dds:langchange
 */

function initScreenCarousels() {
  const carousels = document.querySelectorAll(".screen-carousel");
  for (const root of carousels) {
    setupCarousel(root);
  }
}

function setupCarousel(root) {
  const track = root.querySelector(".carousel-track");
  const prevBtn = root.querySelector('[data-direction="previous"]');
  const nextBtn = root.querySelector('[data-direction="next"]');
  const markersNav = root.querySelector(".carousel-markers");
  const statusEl = root.querySelector('[role="status"]');
  const counterEl = root.querySelector(".carousel-counter");
  const titleEl = root.querySelector(".carousel-caption-title");
  const descEl = root.querySelector(".carousel-caption-desc");

  if (!track || !markersNav) return;

  const slides = Array.from(track.children);
  const count = slides.length;
  if (count === 0) return;

  const canLoop = count >= 3;
  const reducedMotion = () => matchMedia("(prefers-reduced-motion: reduce)").matches;
  const isRtl = () => getComputedStyle(track).direction === "rtl";

  if (canLoop && !CSS.supports("order: sibling-count()")) {
    track.style.setProperty("--children-count", String(count));
  }

  const markers = slides.map((slide, index) => {
    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = "carousel-marker";
    btn.setAttribute("aria-label", slide.dataset.markerName || `Go to screen ${index + 1}`);
    btn.dataset.index = String(index);
    markersNav.appendChild(btn);
    return btn;
  });

  let activeIndex = 0;
  let settledIndex = 0;
  let pendingTarget = null;
  let pendingStartScrollLeft = null;
  let rafId = null;
  let settleTimer = null;
  let watchdogTimer = null;
  let resizeRaf = null;
  let hasUserInteracted = false;
  let queuedSteps = 0;
  let isProgrammaticParking = false;
  let unlockRaf1 = null;
  let unlockRaf2 = null;
  let parkingClearRaf = null;

  const cancelOverflowUnlock = () => {
    if (unlockRaf1 !== null) cancelAnimationFrame(unlockRaf1);
    if (unlockRaf2 !== null) cancelAnimationFrame(unlockRaf2);
    unlockRaf1 = null;
    unlockRaf2 = null;
  };

  const clearWatchdog = () => {
    if (watchdogTimer !== null) {
      clearTimeout(watchdogTimer);
      watchdogTimer = null;
    }
  };

  const armWatchdog = () => {
    clearWatchdog();
    watchdogTimer = setTimeout(() => {
      watchdogTimer = null;
      handleSettle(true);
    }, 650);
  };

  const markProgrammaticScroll = () => {
    isProgrammaticParking = true;
    if (parkingClearRaf !== null) cancelAnimationFrame(parkingClearRaf);
    parkingClearRaf = requestAnimationFrame(() => {
      parkingClearRaf = requestAnimationFrame(() => {
        isProgrammaticParking = false;
        parkingClearRaf = null;
      });
    });
  };

  const getVisualOrderSlides = () => {
    const list = slides.map((el, domIndex) => ({
      el,
      domIndex,
      left: el.getBoundingClientRect().left
    }));
    return isRtl() ? list.sort((a, b) => b.left - a.left) : list.sort((a, b) => a.left - b.left);
  };

  const getNearestDomIndex = () => {
    const trackRect = track.getBoundingClientRect();
    const center = trackRect.left + trackRect.width / 2;
    let bestIdx = 0;
    let bestDist = Infinity;
    for (let i = 0; i < count; i++) {
      const rect = slides[i].getBoundingClientRect();
      const slideCenter = rect.left + rect.width / 2;
      const dist = Math.abs(slideCenter - center);
      if (dist < bestDist) {
        bestDist = dist;
        bestIdx = i;
      }
    }
    return bestIdx;
  };

  const getDeltaToCenter = (slide) => {
    const trackRect = track.getBoundingClientRect();
    const slideRect = slide.getBoundingClientRect();
    return slideRect.left + slideRect.width / 2 - (trackRect.left + trackRect.width / 2);
  };

  const updateStatusText = (index) => {
    if (!statusEl) return;
    const slide = slides[index];
    const posLabel = slide.getAttribute("aria-label") || `${index + 1} / ${count}`;
    const title = slide.dataset.screenTitle || `${index + 1}`;
    statusEl.textContent = `${posLabel}: ${title}`;
  };

  const updateMetaUI = (index) => {
    activeIndex = index;
    markers.forEach((btn, i) => {
      if (i === index) btn.setAttribute("aria-current", "true");
      else btn.removeAttribute("aria-current");
    });

    const slide = slides[index];
    if (counterEl) {
      counterEl.textContent = `${String(index + 1).padStart(2, "0")} / ${String(count).padStart(2, "0")}`;
    }
    if (titleEl && slide.dataset.screenTitle) {
      titleEl.textContent = slide.dataset.screenTitle;
    }
    if (descEl && slide.dataset.screenDesc) {
      descEl.textContent = slide.dataset.screenDesc;
    }
  };

  const applyParking = (index, { lockOverflow = true } = {}) => {
    if (!canLoop) return;
    const prevProp = track.style.getPropertyValue("--current");
    const nextProp = String(index);
    if (prevProp === nextProp) return;

    const currentSlide = slides[index];
    const beforeLeft = currentSlide.getBoundingClientRect().left;
    const prevSnap = track.style.scrollSnapType;
    track.style.scrollSnapType = "none";
    cancelOverflowUnlock();

    if (lockOverflow) {
      track.style.overflowX = "hidden";
    } else {
      track.style.overflowX = "";
    }

    track.style.setProperty("--current", nextProp);

    const afterLeft = currentSlide.getBoundingClientRect().left;
    const delta = afterLeft - beforeLeft;
    if (Math.abs(delta) >= 0.5) {
      markProgrammaticScroll();
      track.scrollBy({ left: delta, behavior: "instant" });
    }

    track.style.scrollSnapType = prevSnap;
    if (lockOverflow) {
      unlockRaf1 = requestAnimationFrame(() => {
        unlockRaf1 = null;
        unlockRaf2 = requestAnimationFrame(() => {
          unlockRaf2 = null;
          track.style.overflowX = "";
        });
      });
    }
  };

  const releaseParkingToDomOrder = (currentIndex) => {
    if (!canLoop) return;
    cancelOverflowUnlock();
    track.style.overflowX = "";
    const currentSlide = slides[currentIndex];
    const beforeLeft = currentSlide.getBoundingClientRect().left;
    const prevSnap = track.style.scrollSnapType;
    track.style.scrollSnapType = "none";
    track.style.setProperty("--current", "initial");
    const afterLeft = currentSlide.getBoundingClientRect().left;
    const delta = afterLeft - beforeLeft;
    if (Math.abs(delta) >= 0.5) {
      markProgrammaticScroll();
      track.scrollBy({ left: delta, behavior: "instant" });
    }
    track.style.scrollSnapType = prevSnap;
  };

  const scrollToSlide = (targetIndex, { instant = false } = {}) => {
    const slide = slides[targetIndex];
    if (!slide) return;
    const delta = getDeltaToCenter(slide);

    pendingTarget = targetIndex;
    pendingStartScrollLeft = track.scrollLeft;
    updateMetaUI(targetIndex);

    if (Math.abs(delta) < 1) {
      pendingTarget = null;
      pendingStartScrollLeft = null;
      handleSettle(true);
      return;
    }

    const useInstant = instant || reducedMotion();
    track.scrollBy({
      left: delta,
      behavior: useInstant ? "instant" : "smooth"
    });

    if (useInstant) {
      handleSettle(true);
    } else {
      armWatchdog();
    }
  };

  const jumpToDomIndex = (targetIndex) => {
    hasUserInteracted = true;
    queuedSteps = 0;
    const current = pendingTarget !== null ? pendingTarget : getNearestDomIndex();
    if (targetIndex === current) return;
    if (canLoop) {
      releaseParkingToDomOrder(current);
    }
    scrollToSlide(targetIndex);
  };

  const stepDirection = (dir) => {
    hasUserInteracted = true;

    if (canLoop && track.style.getPropertyValue("--current") === "initial") {
      queuedSteps = Math.max(-count, Math.min(count, queuedSteps + dir));
      armWatchdog();
      return;
    }

    const baseIndex = pendingTarget !== null ? pendingTarget : getNearestDomIndex();
    const visual = getVisualOrderSlides();
    const visPos = visual.findIndex((item) => item.domIndex === baseIndex);
    if (visPos === -1) return;

    const nextVisPos = visPos + dir;
    if (nextVisPos < 0 || nextVisPos >= visual.length) {
      if (canLoop) {
        queuedSteps = Math.max(-count, Math.min(count, queuedSteps + dir));
        armWatchdog();
      }
      return;
    }

    scrollToSlide(visual[nextVisPos].domIndex);
  };

  const handleSettle = (force = false) => {
    clearWatchdog();
    if (
      !force &&
      pendingTarget !== null &&
      pendingStartScrollLeft !== null &&
      Math.abs(track.scrollLeft - pendingStartScrollLeft) < 2 &&
      getNearestDomIndex() !== pendingTarget
    ) {
      armWatchdog();
      return;
    }

    const landedIndex = getNearestDomIndex();
    pendingTarget = null;
    pendingStartScrollLeft = null;

    const shouldSkipOverflowLock = queuedSteps !== 0;
    applyParking(landedIndex, { lockOverflow: !shouldSkipOverflowLock });
    updateMetaUI(landedIndex);

    if (hasUserInteracted && landedIndex !== settledIndex) {
      updateStatusText(landedIndex);
    }
    settledIndex = landedIndex;

    if (queuedSteps !== 0) {
      const dir = queuedSteps > 0 ? 1 : -1;
      queuedSteps -= dir;
      stepDirection(dir);
    }
  };

  // Controls wiring
  prevBtn?.addEventListener("click", () => stepDirection(-1));
  nextBtn?.addEventListener("click", () => stepDirection(1));

  // Keyboard navigation directly on the focusable carousel track
  track.addEventListener("keydown", (event) => {
    if (event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return;
    const rtlFactor = isRtl() ? -1 : 1;
    if (event.key === "ArrowRight") {
      event.preventDefault();
      stepDirection(1 * rtlFactor);
    } else if (event.key === "ArrowLeft") {
      event.preventDefault();
      stepDirection(-1 * rtlFactor);
    } else if (event.key === "Home") {
      event.preventDefault();
      jumpToDomIndex(0);
    } else if (event.key === "End") {
      event.preventDefault();
      jumpToDomIndex(count - 1);
    }
  });

  markers.forEach((btn, targetIndex) => {
    btn.addEventListener("click", () => jumpToDomIndex(targetIndex));
  });

  track.addEventListener(
    "scroll",
    () => {
      if (isProgrammaticParking) return;
      hasUserInteracted = true;
      if (pendingTarget === null && rafId === null) {
        rafId = requestAnimationFrame(() => {
          rafId = null;
          const nearest = getNearestDomIndex();
          if (nearest !== activeIndex) {
            updateMetaUI(nearest);
          }
        });
      }

      if (!("onscrollend" in window)) {
        clearTimeout(settleTimer);
        settleTimer = setTimeout(() => handleSettle(false), 140);
      } else if (canLoop && track.style.getPropertyValue("--current") === "initial") {
        armWatchdog();
      }
    },
    { passive: true }
  );

  if ("onscrollend" in window) {
    track.addEventListener("scrollend", () => handleSettle(false));
  }

  // Re-seat active slide cleanly on container resize / orientation change
  if ("ResizeObserver" in window) {
    const ro = new ResizeObserver(() => {
      if (resizeRaf !== null) cancelAnimationFrame(resizeRaf);
      resizeRaf = requestAnimationFrame(() => {
        resizeRaf = null;
        if (pendingTarget !== null) return;
        const delta = getDeltaToCenter(slides[activeIndex]);
        if (Math.abs(delta) >= 1) {
          markProgrammaticScroll();
          track.scrollBy({ left: delta, behavior: "instant" });
        }
      });
    });
    ro.observe(track);
  }

  updateMetaUI(0);
  applyParking(0, { lockOverflow: false });

  window.addEventListener("dds:langchange", () => {
    markers.forEach((btn, i) => {
      const slide = slides[i];
      btn.setAttribute("aria-label", slide.dataset.markerName || `Go to screen ${i + 1}`);
    });
    updateMetaUI(activeIndex);
    if (hasUserInteracted) {
      updateStatusText(activeIndex);
    }
  });
}

initScreenCarousels();
