/**
 * DDS Level: Angle & Tape — Real-World Use Case Gallery Controller
 * Dual filtering (Feature + Tier) with URL deep-linking, progressive View Transitions
 * with reduced-motion and sync try/catch safety, template-based i18n counts (no regex
 * digit scraping), and focus-safe live-localized Screen Inspector <dialog>.
 */

// Corners of each visible display in its 960 × 600 job-site photo, clockwise
// from the top left of the app. Leave backs, edge views and empty scenes alone.
const phoneFaces = {
  "uc-1": [[666, 244], [710, 230], [839, 261], [799, 278]],
  "uc-2": [[326, 298], [316, 221], [444, 218], [455, 291]],
  "uc-4": [[650, 169], [907, 204], [612, 445], [305, 385]],
  "uc-5": [[661, 253], [655, 199], [750, 166], [756, 229]],
  "uc-6": [[600, 171], [633, 158], [659, 244], [629, 261]],
  "uc-9": [[513, 433], [540, 438], [496, 469], [470, 462]],
  "uc-10": [[600, 439], [625, 434], [706, 449], [676, 455]],
};

function showPhotoScreen(photo, card) {
  const corners = phoneFaces[card.dataset.ucId];
  let frame = photo.closest(".usecase-scene");
  if (frame?.classList.contains(card.dataset.photoClass)) return;
  frame?.querySelector(".usecase-scene-screen")?.remove();
  if (frame) frame.className = "usecase-scene";
  if (!corners || !card.dataset.screen || !CSS.supports("width", "1cqi")) return;
  if (!frame) {
    frame = document.createElement("span");
    photo.before(frame);
    frame.append(photo);
  }
  frame.className = "usecase-scene " + card.dataset.photoClass;
  const screen = document.createElement("img");
  screen.className = "usecase-scene-screen";
  screen.alt = "";
  screen.loading = "lazy";
  screen.src = card.dataset.screen;

  // Project the existing app capture onto the four corners. Normalizing the
  // perspective distance to the frame width keeps the fit across srcset sizes.
  const [[x, y], [rx, ry], [bx, by], [lx, ly]] = corners;
  const dx = x - rx + bx - lx;
  const dy = y - ry + by - ly;
  const det = (rx - bx) * (ly - by) - (ry - by) * (lx - bx);
  const u = (dx * (ly - by) - dy * (lx - bx)) / det;
  const v = (dy * (rx - bx) - dx * (ry - by)) / det;
  const a = (1 + u) / 960;
  const b = (1 + v) / 600;
  screen.style.left = `${100 * x / 960}%`;
  screen.style.top = `${100 * y / 600}%`;
  screen.style.transform = `perspective(100cqi) matrix3d(
    ${(rx - x) * a}, ${(ry - y) * a}, ${-u}, 0,
    ${(lx - x) * b}, ${(ly - y) * b}, ${-v * 960 / 600}, 0,
    0, 0, 1, 0, 0, 0, 0, 1)`;
  frame.append(screen);
}

function initUseCaseGallery() {
  const grid = document.getElementById("usecase-grid");
  if (!grid) return;

  const cards = Array.from(grid.querySelectorAll(".usecase-card"));
  for (const card of cards) {
    const photo = card.querySelector(".usecase-photo");
    if (photo) showPhotoScreen(photo, card);
  }
  const featureBtns = Array.from(document.querySelectorAll("[data-filter-feature]"));
  const tierBtns = Array.from(document.querySelectorAll("[data-filter-tier]"));
  const countEl = document.getElementById("gallery-count");
  const emptyEl = document.getElementById("gallery-empty");
  const resetBtn = document.getElementById("gallery-reset-btn");

  const validFeatures = new Set(featureBtns.map((b) => b.dataset.filterFeature).filter(Boolean));
  const validTiers = new Set(tierBtns.map((b) => b.dataset.filterTier).filter(Boolean));

  // Modal elements
  const dialog = document.getElementById("usecase-dialog");
  const dlgGrid = document.getElementById("uc-dialog-grid");
  const dlgFeature = document.getElementById("uc-dialog-feature");
  const dlgTier = document.getElementById("uc-dialog-tier");
  const dlgCounter = document.getElementById("uc-dialog-counter");
  const dlgZoomBtn = document.getElementById("uc-dialog-zoom-btn");
  const dlgZoomControls = dialog ? Array.from(dialog.querySelectorAll("[data-toggle-uc-zoom]")) : [];
  const dlgPhoto = document.getElementById("uc-dialog-photo");
  const dlgContext = document.getElementById("uc-dialog-context");
  const dlgScreen = document.getElementById("uc-dialog-screen");
  const dlgTitle = document.getElementById("uc-dialog-title");
  const dlgSummary = document.getElementById("uc-dialog-summary");
  const dlgSteps = document.getElementById("uc-dialog-steps");
  const dlgTip = document.getElementById("uc-dialog-tip");
  const dlgFree = document.getElementById("uc-dialog-free");
  const dlgPro = document.getElementById("uc-dialog-pro");
  const dlgAcademy = document.getElementById("uc-dialog-academy");
  const dlgGuide = document.getElementById("uc-dialog-guide");
  const dlgPrev = document.getElementById("uc-dialog-prev");
  const dlgNext = document.getElementById("uc-dialog-next");

  let activeFeature = "all";
  let activeTier = "all";
  let activeModalId = null;
  let activeTransition = null;
  let lastInvoker = null;

  // Expose invoker lookup so chained dialogs (#usecase-dialog -> #play-dialog) preserve focus return
  const prevGetter = window.__ddsGetDialogInvoker;
  window.__ddsGetDialogInvoker = (dlg) => {
    if (dlg === dialog && lastInvoker) return lastInvoker;
    return prevGetter?.(dlg) || null;
  };

  // Read optional initial filter state from URL query params
  try {
    const params = new URLSearchParams(location.search);
    const f = params.get("feature");
    const t = params.get("tier");
    if (f && validFeatures.has(f)) activeFeature = f;
    if (t && validTiers.has(t)) activeTier = t;
  } catch {
    // Ignore URL parse errors
  }

  const syncFilterUrl = () => {
    try {
      const url = new URL(location.href);
      if (activeFeature === "all") url.searchParams.delete("feature");
      else url.searchParams.set("feature", activeFeature);
      if (activeTier === "all") url.searchParams.delete("tier");
      else url.searchParams.set("tier", activeTier);
      history.replaceState(null, "", url.toString());
    } catch {
      // Ignore history restrictions
    }
  };

  const prefersReducedMotion = () =>
    window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  const getVisibleCards = () => cards.filter((c) => !c.hidden);

  const setZoom = (zoomed) => {
    if (!dialog) return;
    if (zoomed) {
      dialog.dataset.zoomed = "true";
    } else {
      delete dialog.dataset.zoomed;
    }
    dlgZoomControls.forEach((ctrl) => {
      ctrl.setAttribute("aria-pressed", String(zoomed));
    });
  };

  const updateCountLabel = (visibleCount) => {
    if (!countEl) return;
    const total = cards.length;
    const tpl = countEl.dataset.statusTemplate || "Showing {n} of {total} workflows";
    countEl.textContent = tpl
      .replace("{n}", () => String(visibleCount))
      .replace("{total}", () => String(total));
  };

  const applyFiltersDOM = () => {
    let visibleCount = 0;

    for (const card of cards) {
      const cardFeatures = (card.dataset.features || "").split(/\s+/).filter(Boolean);
      const cardTier = card.dataset.tier || "free";

      const featureMatch = activeFeature === "all" || cardFeatures.includes(activeFeature);
      const tierMatch = activeTier === "all" || cardTier === activeTier;
      const show = featureMatch && tierMatch;

      card.hidden = !show;
      if (show) visibleCount += 1;
    }

    if (emptyEl) emptyEl.hidden = visibleCount > 0;
    updateCountLabel(visibleCount);
  };

  const applyFilters = (animate = true, updateUrl = false) => {
    featureBtns.forEach((btn) => {
      btn.setAttribute("aria-pressed", String(btn.dataset.filterFeature === activeFeature));
    });
    tierBtns.forEach((btn) => {
      btn.setAttribute("aria-pressed", String(btn.dataset.filterTier === activeTier));
    });

    if (updateUrl) syncFilterUrl();

    if (animate && typeof document.startViewTransition === "function" && !prefersReducedMotion()) {
      try {
        activeTransition?.skipTransition();
        const transition = document.startViewTransition(() => {
          applyFiltersDOM();
        });
        activeTransition = transition;
        transition.ready.catch(() => {});
        transition.updateCallbackDone.catch(() => {});
        transition.finished
          .catch(() => {})
          .finally(() => {
            if (activeTransition === transition) activeTransition = null;
          });
      } catch {
        activeTransition = null;
        applyFiltersDOM();
      }
    } else {
      applyFiltersDOM();
    }
  };

  featureBtns.forEach((btn) => {
    btn.addEventListener("click", () => {
      const next = btn.dataset.filterFeature || "all";
      if (next === activeFeature) return;
      activeFeature = next;
      applyFilters(true, true);
    });
  });

  tierBtns.forEach((btn) => {
    btn.addEventListener("click", () => {
      const next = btn.dataset.filterTier || "all";
      if (next === activeTier) return;
      activeTier = next;
      applyFilters(true, true);
    });
  });

  resetBtn?.addEventListener("click", () => {
    activeFeature = "all";
    activeTier = "all";
    applyFilters(true, true);
  });

  const populateModal = (card, { resetZoom = true } = {}) => {
    if (!dialog || !card) return;
    activeModalId = card.dataset.ucId || null;
    dialog.dataset.tier = card.dataset.tier === "pro" ? "pro" : "free";
    if (card.dataset.tierBadge === "freemium") {
      dialog.dataset.tierBadge = "freemium";
    } else {
      delete dialog.dataset.tierBadge;
    }

    const featureBadge = card.querySelector(".usecase-feature-badge");
    const tierBadge = card.querySelector(".usecase-tier-badge");
    const photoImg = card.querySelector(".usecase-photo");
    const screenImg = card.querySelector(".usecase-app-screen");
    const contextEl = card.querySelector(".usecase-context");
    const titleEl = card.querySelector(".usecase-header h3");
    const summaryEl = card.querySelector(".usecase-summary");
    const stepEls = Array.from(card.querySelectorAll(".usecase-steps li"));
    const tipEl = card.querySelector(".usecase-tip");
    const tierSpans = card.querySelectorAll(".usecase-tier-compare .tier-row span");

    if (dlgFeature && featureBadge) dlgFeature.textContent = featureBadge.textContent;
    if (dlgTier && tierBadge) {
      dlgTier.textContent = tierBadge.textContent;
      if (card.dataset.tierBadge === "freemium") {
        dlgTier.className = "pill pill-target";
      } else {
        dlgTier.className = card.dataset.tier === "pro" ? "pill pill-accent" : "pill pill-safe";
      }
    }
    if (dlgPhoto && photoImg) {
      const nextPhoto = card.dataset.photo || photoImg.getAttribute("src") || "";
      if (dlgPhoto.getAttribute("src") !== nextPhoto) {
        dlgPhoto.removeAttribute("src");
        dlgPhoto.src = nextPhoto;
      }
      dlgPhoto.alt = photoImg.getAttribute("alt") || "";
      const posClass = card.dataset.photoClass || "";
      dlgPhoto.className = posClass;
      showPhotoScreen(dlgPhoto, card);
    }
    if (dlgScreen && screenImg) {
      const nextScreen = card.dataset.screen || screenImg.getAttribute("src") || "";
      if (dlgScreen.getAttribute("src") !== nextScreen) {
        dlgScreen.removeAttribute("src");
        dlgScreen.src = nextScreen;
      }
      dlgScreen.alt = screenImg.getAttribute("alt") || "";
    }
    if (dlgZoomBtn && featureBadge) {
      const baseVerb = dlgZoomBtn.dataset.statusTemplate || "Toggle 1:1 screen zoom: {feature}";
      dlgZoomBtn.setAttribute("aria-label", baseVerb.replace("{feature}", () => featureBadge.textContent || ""));
    }
    if (dlgContext && contextEl) dlgContext.textContent = contextEl.textContent;
    if (dlgTitle && titleEl) dlgTitle.textContent = titleEl.textContent;
    if (dlgSummary && summaryEl) dlgSummary.textContent = summaryEl.textContent;
    if (dlgSteps) {
      dlgSteps.replaceChildren(
        ...stepEls.map((li) => {
          const item = document.createElement("li");
          item.textContent = li.textContent;
          return item;
        })
      );
    }
    if (dlgTip && tipEl) dlgTip.textContent = tipEl.textContent;
    if (dlgFree && tierSpans[0]) dlgFree.textContent = tierSpans[0].textContent;
    if (dlgPro && tierSpans[1]) dlgPro.textContent = tierSpans[1].textContent;
    if (dlgAcademy && card.dataset.academyHref) {
      const rawAcademyHref = card.dataset.academyHref;
      dlgAcademy.dataset.baseHref = rawAcademyHref;
      dlgAcademy.setAttribute("href", window.__ddsWithLang ? window.__ddsWithLang(rawAcademyHref) : rawAcademyHref);
    }
    if (dlgGuide && card.dataset.guideHref) {
      const rawHref = card.dataset.guideHref;
      dlgGuide.dataset.baseHref = rawHref;
      dlgGuide.setAttribute("href", window.__ddsWithLang ? window.__ddsWithLang(rawHref) : rawHref);
    }

    const visible = getVisibleCards();
    const currentIdx = visible.findIndex((c) => c.dataset.ucId === activeModalId);
    if (dlgCounter) {
      const pos = currentIdx >= 0 ? currentIdx + 1 : 1;
      dlgCounter.textContent = `${pos} / ${Math.max(visible.length, 1)}`;
    }

    const canCycle = visible.length > 1;
    if (dlgPrev) dlgPrev.disabled = !canCycle;
    if (dlgNext) dlgNext.disabled = !canCycle;

    if (resetZoom) {
      setZoom(false);
    }
  };

  const openModalForCard = (card, invoker = null) => {
    if (!dialog || !card) return;
    lastInvoker = invoker || card.querySelector(".usecase-phone-trigger") || document.activeElement;
    populateModal(card, { resetZoom: true });
    if (!dialog.open && typeof dialog.showModal === "function") {
      dialog.showModal();
      (dlgGrid || dialog).scrollTop = 0;
    }
  };

  cards.forEach((card) => {
    card.querySelectorAll("[data-inspect-uc]").forEach((trigger) => {
      trigger.addEventListener("click", () => openModalForCard(card, trigger));
    });
  });

  const stepModal = (delta) => {
    const visible = getVisibleCards();
    if (visible.length < 2) return;
    const idx = visible.findIndex((c) => c.dataset.ucId === activeModalId);
    const nextIdx = idx === -1 ? 0 : (idx + delta + visible.length) % visible.length;
    populateModal(visible[nextIdx], { resetZoom: true });
    if (dlgGrid || dialog) (dlgGrid || dialog).scrollTop = 0;
  };

  dlgPrev?.addEventListener("click", () => stepModal(-1));
  dlgNext?.addEventListener("click", () => stepModal(1));

  dlgZoomControls.forEach((ctrl) => {
    ctrl.addEventListener("click", () => {
      const nextZoom = dialog?.dataset.zoomed !== "true";
      setZoom(nextZoom);
      if (dlgGrid || dialog) {
        (dlgGrid || dialog).scrollTop = 0;
      }
    });
  });

  dialog?.addEventListener("keydown", (event) => {
    if (!dialog.open || event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return;
    const tag = event.target?.tagName;
    if (tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT") return;
    if (event.key === "ArrowLeft") {
      event.preventDefault();
      stepModal(-1);
    } else if (event.key === "ArrowRight") {
      event.preventDefault();
      stepModal(1);
    }
  });

  dialog?.addEventListener("close", () => {
    const returnTarget = lastInvoker;
    const handingOff = dialog.dataset.handingOff === "true";
    dialog.returnValue = "";
    activeModalId = null;
    lastInvoker = null;
    setZoom(false);
    if (handingOff) return;
    if (
      returnTarget &&
      returnTarget.isConnected &&
      typeof returnTarget.focus === "function" &&
      (document.activeElement === document.body ||
        document.activeElement === null ||
        dialog.contains(document.activeElement))
    ) {
      returnTarget.focus({ preventScroll: true });
    }
  });

  window.addEventListener("dds:langchange", () => {
    updateCountLabel(getVisibleCards().length);
    if (dialog && dialog.open && activeModalId) {
      const currentCard = cards.find((c) => c.dataset.ucId === activeModalId);
      if (currentCard) populateModal(currentCard, { resetZoom: false });
    }
  });

  // Initial filter application without mutating URL or triggering transitions
  applyFilters(false, false);
}

initUseCaseGallery();
