/**
 * DDS Level: Angle & Tape — Real-World Use Case Gallery Controller
 * Dual filtering (Feature + Regular/Pro Tier), progressive View Transitions
 * with reduced-motion safety, and live-localized Screen Inspector <dialog>.
 */

function initUseCaseGallery() {
  const grid = document.getElementById("usecase-grid");
  if (!grid) return;

  const cards = Array.from(grid.querySelectorAll(".usecase-card"));
  const featureBtns = Array.from(document.querySelectorAll("[data-filter-feature]"));
  const tierBtns = Array.from(document.querySelectorAll("[data-filter-tier]"));
  const countEl = document.getElementById("gallery-count");
  const emptyEl = document.getElementById("gallery-empty");
  const resetBtn = document.getElementById("gallery-reset-btn");

  // Modal elements
  const dialog = document.getElementById("usecase-dialog");
  const dlgFeature = document.getElementById("uc-dialog-feature");
  const dlgTier = document.getElementById("uc-dialog-tier");
  const dlgPhoto = document.getElementById("uc-dialog-photo");
  const dlgContext = document.getElementById("uc-dialog-context");
  const dlgScreen = document.getElementById("uc-dialog-screen");
  const dlgTitle = document.getElementById("uc-dialog-title");
  const dlgSummary = document.getElementById("uc-dialog-summary");
  const dlgSteps = document.getElementById("uc-dialog-steps");
  const dlgTip = document.getElementById("uc-dialog-tip");
  const dlgFree = document.getElementById("uc-dialog-free");
  const dlgPro = document.getElementById("uc-dialog-pro");
  const dlgGuide = document.getElementById("uc-dialog-guide");
  const dlgPrev = document.getElementById("uc-dialog-prev");
  const dlgNext = document.getElementById("uc-dialog-next");

  let activeFeature = "all";
  let activeTier = "all";
  let activeModalId = null;

  const prefersReducedMotion = () =>
    window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  const getVisibleCards = () => cards.filter((c) => !c.hidden);

  const updateCountLabel = (visibleCount) => {
    if (!countEl) return;
    const total = cards.length;
    // Preserve localized template if present, replacing any numbers cleanly
    const template = countEl.dataset.countTemplate || countEl.textContent || `Showing ${visibleCount} of ${total} real-world workflows`;
    if (!countEl.dataset.countTemplate) {
      countEl.dataset.countTemplate = template.replace(/\d+/g, (m, offset, str) => {
        // First number = {n}, second number = {total}
        const before = str.slice(0, offset);
        return /\d+/.test(before) ? "{total}" : "{n}";
      });
    }
    const tpl = countEl.dataset.countTemplate;
    if (tpl.includes("{n}") && tpl.includes("{total}")) {
      countEl.textContent = tpl.replace("{n}", String(visibleCount)).replace("{total}", String(total));
    } else {
      countEl.textContent = `${visibleCount} / ${total}`;
    }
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

  const applyFilters = (animate = true) => {
    featureBtns.forEach((btn) => {
      btn.setAttribute("aria-pressed", String(btn.dataset.filterFeature === activeFeature));
    });
    tierBtns.forEach((btn) => {
      btn.setAttribute("aria-pressed", String(btn.dataset.filterTier === activeTier));
    });

    if (animate && typeof document.startViewTransition === "function" && !prefersReducedMotion()) {
      const transition = document.startViewTransition(() => {
        applyFiltersDOM();
      });
      transition.ready.catch(() => {});
      transition.finished.catch(() => {});
      transition.updateCallbackDone.catch(() => {});
    } else {
      applyFiltersDOM();
    }
  };

  featureBtns.forEach((btn) => {
    btn.addEventListener("click", () => {
      const next = btn.dataset.filterFeature || "all";
      if (next === activeFeature) return;
      activeFeature = next;
      applyFilters(true);
    });
  });

  tierBtns.forEach((btn) => {
    btn.addEventListener("click", () => {
      const next = btn.dataset.filterTier || "all";
      if (next === activeTier) return;
      activeTier = next;
      applyFilters(true);
    });
  });

  resetBtn?.addEventListener("click", () => {
    activeFeature = "all";
    activeTier = "all";
    applyFilters(true);
  });

  // Populate & open Inspector Modal directly from live localized card DOM
  const populateModal = (card) => {
    if (!dialog || !card) return;
    activeModalId = card.dataset.ucId || null;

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
      dlgTier.className = card.dataset.tier === "pro" ? "pill pill-accent" : "pill pill-safe";
    }
    if (dlgPhoto && photoImg) {
      dlgPhoto.src = card.dataset.photo || photoImg.getAttribute("src") || "";
      dlgPhoto.alt = photoImg.getAttribute("alt") || "";
    }
    if (dlgScreen && screenImg) {
      dlgScreen.src = card.dataset.screen || screenImg.getAttribute("src") || "";
      dlgScreen.alt = screenImg.getAttribute("alt") || "";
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
    if (dlgGuide && card.dataset.guideHref) {
      dlgGuide.setAttribute("href", card.dataset.guideHref);
    }

    const visible = getVisibleCards();
    const canCycle = visible.length > 1;
    if (dlgPrev) dlgPrev.disabled = !canCycle;
    if (dlgNext) dlgNext.disabled = !canCycle;
  };

  const openModalForCard = (card) => {
    if (!dialog || !card) return;
    populateModal(card);
    if (!dialog.open && typeof dialog.showModal === "function") {
      dialog.showModal();
    }
  };

  cards.forEach((card) => {
    const inspectBtn = card.querySelector("[data-inspect-uc]");
    inspectBtn?.addEventListener("click", () => openModalForCard(card));

    const pip = card.querySelector(".usecase-phone-pip");
    pip?.addEventListener("click", () => openModalForCard(card));
  });

  const stepModal = (delta) => {
    const visible = getVisibleCards();
    if (visible.length < 2) return;
    const idx = visible.findIndex((c) => c.dataset.ucId === activeModalId);
    const nextIdx = idx === -1 ? 0 : (idx + delta + visible.length) % visible.length;
    populateModal(visible[nextIdx]);
  };

  dlgPrev?.addEventListener("click", () => stepModal(-1));
  dlgNext?.addEventListener("click", () => stepModal(1));

  // Refresh dynamic count template & open modal copy whenever site language changes
  window.addEventListener("dds:langchange", () => {
    if (countEl) {
      delete countEl.dataset.countTemplate;
      updateCountLabel(getVisibleCards().length);
    }
    if (dialog && dialog.open && activeModalId) {
      const currentCard = cards.find((c) => c.dataset.ucId === activeModalId);
      if (currentCard) populateModal(currentCard);
    }
  });

  // Initial sync
  applyFilters(false);
}

initUseCaseGallery();
