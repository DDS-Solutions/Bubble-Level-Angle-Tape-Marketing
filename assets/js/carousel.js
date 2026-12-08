/**
 * DDS Level: Angle & Tape — Accessible 1:1 App Screenshot Carousel
 * Implements Modern Web Guidance carousel pattern:
 * - Native scroll-snap track with continuous looping via CSS order parking (zero DOM clones)
 * - RAF-throttled live marker & caption updates + scrollend (with debounced scroll fallback)
 * - Pending-target resolution for rapid Previous/Next clicks
 * - Respects prefers-reduced-motion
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

  if (canLoop && !CSS.supports("order: sibling-count()")) {
    track.style.setProperty("--children-count", String(count));
  }

  // Build marker buttons from slides' data-marker-name attributes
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
  let hasUserInteracted = false;
  let queuedDirection = null;

  const getVisualOrderSlides = () => {
    return slides
      .map((el, domIndex) => ({
        el,
        domIndex,
        order: Number(getComputedStyle(el).order) || 0,
        left: el.offsetLeft
      }))
      .sort((a, b) => a.left - b.left);
  };

  const getNearestDomIndex = () => {
    const center = track.scrollLeft + track.clientWidth / 2;
    let bestIdx = 0;
    let bestDist = Infinity;
    for (let i = 0; i < count; i++) {
      const slide = slides[i];
      const slideCenter = slide.offsetLeft + slide.offsetWidth / 2;
      const dist = Math.abs(slideCenter - center);
      if (dist < bestDist) {
        bestDist = dist;
        bestIdx = i;
      }
    }
    return bestIdx;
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
    const beforeLeft = currentSlide.offsetLeft;

    const prevSnap = track.style.scrollSnapType;
    track.style.scrollSnapType = "none";
    if (lockOverflow) {
      track.style.overflowX = "hidden";
    }

    track.style.setProperty("--current", nextProp);

    const afterLeft = currentSlide.offsetLeft;
    const delta = afterLeft - beforeLeft;
    if (delta !== 0) {
      track.scrollBy({ left: delta, behavior: "instant" });
    }

    track.style.scrollSnapType = prevSnap;
    if (lockOverflow) {
      requestAnimationFrame(() => {
        requestAnimationFrame(() => {
          track.style.overflowX = "";
        });
      });
    }
  };

  const releaseParkingToDomOrder = (currentIndex) => {
    if (!canLoop) return;
    const currentSlide = slides[currentIndex];
    const beforeLeft = currentSlide.offsetLeft;
    const prevSnap = track.style.scrollSnapType;
    track.style.scrollSnapType = "none";
    track.style.setProperty("--current", "initial");
    const afterLeft = currentSlide.offsetLeft;
    const delta = afterLeft - beforeLeft;
    if (delta !== 0) {
      track.scrollBy({ left: delta, behavior: "instant" });
    }
    track.style.scrollSnapType = prevSnap;
  };

  const scrollToSlide = (targetIndex) => {
    const slide = slides[targetIndex];
    if (!slide) return;
    const targetLeft = slide.offsetLeft - (track.clientWidth - slide.offsetWidth) / 2;
    const delta = targetLeft - track.scrollLeft;

    pendingTarget = targetIndex;
    pendingStartScrollLeft = track.scrollLeft;
    updateMetaUI(targetIndex);

    if (Math.abs(delta) < 1) {
      pendingTarget = null;
      pendingStartScrollLeft = null;
      handleSettle();
      return;
    }

    track.scrollBy({
      left: delta,
      behavior: reducedMotion() ? "instant" : "smooth"
    });

    if (reducedMotion()) {
      handleSettle();
    }
  };

  const stepDirection = (dir) => {
    hasUserInteracted = true;

    // If slides are temporarily unparked during a marker jump, queue this click until settle
    if (canLoop && track.style.getPropertyValue("--current") === "initial") {
      queuedDirection = dir;
      return;
    }

    const baseIndex = pendingTarget !== null ? pendingTarget : getNearestDomIndex();
    const visual = getVisualOrderSlides();
    const visPos = visual.findIndex((item) => item.domIndex === baseIndex);
    if (visPos === -1) return;

    const nextVisPos = visPos + dir;
    if (nextVisPos < 0 || nextVisPos >= visual.length) return;

    const nextDomIndex = visual[nextVisPos].domIndex;
    scrollToSlide(nextDomIndex);
  };

  const handleSettle = () => {
    // Ignore stale settle right where a new scroll was just requested
    if (
      pendingTarget !== null &&
      pendingStartScrollLeft !== null &&
      Math.abs(track.scrollLeft - pendingStartScrollLeft) < 2 &&
      getNearestDomIndex() !== pendingTarget
    ) {
      return;
    }

    const landedIndex = getNearestDomIndex();
    pendingTarget = null;
    pendingStartScrollLeft = null;

    const shouldSkipOverflowLock = queuedDirection !== null;
    applyParking(landedIndex, { lockOverflow: !shouldSkipOverflowLock });
    updateMetaUI(landedIndex);

    if (hasUserInteracted && landedIndex !== settledIndex && statusEl) {
      const slide = slides[landedIndex];
      const posLabel = slide.getAttribute("aria-label") || `${landedIndex + 1} / ${count}`;
      const title = slide.dataset.screenTitle || `${landedIndex + 1}`;
      statusEl.textContent = `${posLabel}: ${title}`;
    }
    settledIndex = landedIndex;

    if (queuedDirection !== null) {
      const dir = queuedDirection;
      queuedDirection = null;
      stepDirection(dir);
    }
  };

  // Controls wiring
  prevBtn?.addEventListener("click", () => stepDirection(-1));
  nextBtn?.addEventListener("click", () => stepDirection(1));

  markers.forEach((btn, targetIndex) => {
    btn.addEventListener("click", () => {
      hasUserInteracted = true;
      const current = pendingTarget !== null ? pendingTarget : getNearestDomIndex();
      if (targetIndex === current) return;
      if (canLoop) {
        releaseParkingToDomOrder(current);
      }
      scrollToSlide(targetIndex);
    });
  });

  // Live RAF-throttled marker updates during manual swipe/drag
  track.addEventListener(
    "scroll",
    () => {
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

      // Fallback settle detection only where native scrollend is unsupported
      if (!("onscrollend" in window)) {
        clearTimeout(settleTimer);
        settleTimer = setTimeout(handleSettle, 140);
      }
    },
    { passive: true }
  );

  if ("onscrollend" in window) {
    track.addEventListener("scrollend", handleSettle);
  }

  // Initial silent sync + initial CSS order parking
  updateMetaUI(0);
  applyParking(0, { lockOverflow: false });

  // Re-sync visible caption & marker labels whenever site language changes
  window.addEventListener("dds:langchange", () => {
    markers.forEach((btn, i) => {
      const slide = slides[i];
      btn.setAttribute("aria-label", slide.dataset.markerName || `Go to screen ${i + 1}`);
    });
    updateMetaUI(activeIndex);
  });
}

initScreenCarousels();
