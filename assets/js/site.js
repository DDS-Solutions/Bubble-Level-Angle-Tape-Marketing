/**
 * DDS Level: Angle & Tape — Shared Site Interactions
 * Native Popover navbar (self-hosted polyfill fallback), color-scheme + theme-color
 * sync, accessible Tabs with hidden="until-found" + beforematch, focus-safe native
 * <dialog> orchestration, diacritic-aware User Guide search, and Service Worker registration.
 */

// 1. Conditional self-hosted Popover Polyfill (zero third-party CDN / SRI gap)
const supportsNativePopover = Object.hasOwn(HTMLElement.prototype, "popover");
if (!supportsNativePopover) {
  import("./vendor/popover-polyfill.min.js?v=0.7.3").catch(() => {
    // Graceful degradation if module load fails offline
  });
}

function isPopoverOpen(el) {
  if (!el) return false;
  try {
    return el.matches(":popover-open") || el.classList.contains(":popover-open");
  } catch {
    return el.classList.contains(":popover-open");
  }
}

// 2. Responsive Navbar with ResizeObserver & Popover Synchronization
function initResponsiveNav() {
  const header = document.querySelector(".site-header");
  const inner = header?.querySelector(".header-inner");
  const menu = header?.querySelector("#site-menu");
  if (!header || !inner || !menu) return;

  const dropdowns = Array.from(menu.querySelectorAll(".nav-dropdown"))
    .map((item) => {
      const trigger = item.querySelector(".dropdown-trigger");
      const submenu = item.querySelector(".dropdown-list");
      return {
        item,
        trigger,
        submenu,
        popoverTargetId: trigger?.getAttribute("popovertarget") || submenu?.id || "",
        hoverPreviewed: false,
      };
    })
    .filter((d) => d.trigger && d.submenu);

  let lastLayoutMode = null;
  let requiredWideWidth = 0;
  let measureRaf = null;
  let clearMeasuringRaf = null;

  const syncSubmenusForLayout = (isWide) => {
    const modeChanged = lastLayoutMode !== isWide;
    lastLayoutMode = isWide;
    for (const d of dropdowns) {
      d.hoverPreviewed = false;
      if (isWide) {
        if (d.popoverTargetId) d.trigger.setAttribute("popovertarget", d.popoverTargetId);
        d.submenu.setAttribute("popover", "auto");
        d.submenu.hidden = false;
        d.trigger.setAttribute("aria-expanded", String(isPopoverOpen(d.submenu)));
      } else {
        if (isPopoverOpen(d.submenu) && typeof d.submenu.hidePopover === "function") {
          try {
            d.submenu.hidePopover();
          } catch {
            // Ignore
          }
        }
        d.trigger.removeAttribute("popovertarget");
        d.submenu.removeAttribute("popover");
        if (modeChanged) {
          const hasCurrent = Boolean(d.submenu.querySelector('[aria-current="page"]'));
          d.submenu.hidden = !hasCurrent;
        }
        d.trigger.setAttribute("aria-expanded", String(!d.submenu.hidden));
      }
    }
  };

  const measure = () => {
    measureRaf = null;
    const wasWide = header.classList.contains("is-wide");
    const currentWidth = header.clientWidth;

    // While collapsed (especially if popover is open), avoid stripping popover on every widening
    // pixel until the header has grown enough to potentially fit inline links.
    if (!wasWide && requiredWideWidth > 0 && currentWidth < requiredWideWidth) {
      document.documentElement.classList.remove("boot-wide");
      syncSubmenusForLayout(false);
      return;
    }

    const wasOpen = !wasWide && isPopoverOpen(menu);
    header.classList.add("is-measuring", "is-wide");
    document.documentElement.classList.remove("boot-wide");
    menu.removeAttribute("popover");

    const overflow = inner.scrollWidth - inner.clientWidth;
    const fitsInline = overflow <= 1;

    if (fitsInline) {
      header.classList.add("is-wide");
      menu.removeAttribute("popover");
      requiredWideWidth = 0;
      syncSubmenusForLayout(true);
    } else {
      header.classList.remove("is-wide");
      menu.setAttribute("popover", "auto");
      requiredWideWidth = Math.ceil(currentWidth + overflow);
      syncSubmenusForLayout(false);
      if (wasOpen && typeof menu.showPopover === "function") {
        try {
          menu.showPopover();
        } catch {
          // Ignore if already open
        }
      }
    }

    if (clearMeasuringRaf !== null) cancelAnimationFrame(clearMeasuringRaf);
    clearMeasuringRaf = requestAnimationFrame(() => {
      clearMeasuringRaf = null;
      header.classList.remove("is-measuring");
    });
  };

  const scheduleMeasure = (resetThreshold = false) => {
    if (resetThreshold) requiredWideWidth = 0;
    if (measureRaf !== null) cancelAnimationFrame(measureRaf);
    measureRaf = requestAnimationFrame(measure);
  };

  // Nested dropdown submenus (Popover in wide inline mode; inline disclosure in collapsed drawer)
  const supportsAnchorArea =
    typeof CSS !== "undefined" && typeof CSS.supports === "function" && CSS.supports("position-area", "block-end");

  for (const d of dropdowns) {
    d.submenu.addEventListener("toggle", (event) => {
      if (!header.classList.contains("is-wide")) return;
      const isOpen = event.newState === "open";
      d.trigger.setAttribute("aria-expanded", String(isOpen));
      if (!isOpen) {
        d.hoverPreviewed = false;
      } else if (!supportsAnchorArea) {
        const tr = d.trigger.getBoundingClientRect();
        const sr = d.submenu.getBoundingClientRect();
        let top = tr.bottom + 7;
        if (top + sr.height > window.innerHeight - 8) {
          top = Math.max(8, tr.top - sr.height - 7);
        }
        const left = Math.min(Math.max(8, tr.left), Math.max(8, window.innerWidth - sr.width - 8));
        d.submenu.style.top = `${Math.round(top)}px`;
        d.submenu.style.left = `${Math.round(left)}px`;
      }
    });

    d.trigger.addEventListener("click", (event) => {
      if (!header.classList.contains("is-wide")) {
        event.preventDefault();
        d.submenu.hidden = !d.submenu.hidden;
        d.trigger.setAttribute("aria-expanded", String(!d.submenu.hidden));
        return;
      }
      if (d.hoverPreviewed && isPopoverOpen(d.submenu)) {
        d.hoverPreviewed = false;
        event.preventDefault();
      }
    });

    d.item.addEventListener("pointerenter", (event) => {
      if (
        !header.classList.contains("is-wide") ||
        event.pointerType === "touch" ||
        !window.matchMedia?.("(hover: hover)").matches ||
        isPopoverOpen(d.submenu) ||
        typeof d.submenu.showPopover !== "function"
      ) {
        return;
      }
      try {
        d.hoverPreviewed = true;
        d.submenu.showPopover({ source: d.trigger });
      } catch {
        try {
          d.submenu.showPopover();
        } catch {
          d.hoverPreviewed = false;
        }
      }
    });

    d.item.addEventListener("pointerleave", (event) => {
      if (!header.classList.contains("is-wide") || event.pointerType === "touch" || !d.hoverPreviewed) return;
      d.hoverPreviewed = false;
      if (isPopoverOpen(d.submenu) && typeof d.submenu.hidePopover === "function") {
        try {
          d.submenu.hidePopover();
        } catch {
          // Ignore
        }
      }
    });

    d.item.addEventListener("focusout", (event) => {
      if (!header.classList.contains("is-wide")) return;
      const next = event.relatedTarget;
      if (next && !d.item.contains(next) && isPopoverOpen(d.submenu) && typeof d.submenu.hidePopover === "function") {
        d.hoverPreviewed = false;
        try {
          d.submenu.hidePopover();
        } catch {
          // Ignore
        }
      }
    });
  }

  // Close mobile popover when clicking an in-page anchor link or modal dialog trigger
  menu.addEventListener("click", (event) => {
    const dismissTrigger = event.target.closest("a[href^='#'], [data-open-dialog]");
    if (dismissTrigger && !header.classList.contains("is-wide") && typeof menu.hidePopover === "function") {
      try {
        menu.hidePopover();
      } catch {
        // Ignore if already closed
      }
    }
  });

  if ("ResizeObserver" in window) {
    const ro = new ResizeObserver(() => scheduleMeasure(false));
    ro.observe(header);
  } else {
    window.addEventListener("resize", () => scheduleMeasure(false), { passive: true });
  }

  if (document.fonts && document.fonts.ready) {
    document.fonts.ready.then(() => scheduleMeasure(true));
  }
  window.addEventListener("dds:langchange", () => scheduleMeasure(true));
  measure();
}

// 3. Footer 3-State Color-Scheme Switcher (System / Dark / Light)
function syncThemeColorMeta(normalized) {
  const head = document.head;
  if (!head) return;
  const existing = Array.from(head.querySelectorAll('meta[name="theme-color"]'));
  existing.forEach((node) => node.remove());

  if (normalized === "dark" || normalized === "light") {
    const meta = document.createElement("meta");
    meta.name = "theme-color";
    meta.content = normalized === "dark" ? "#0e1014" : "#f4f6f9";
    head.appendChild(meta);
  } else {
    const darkMeta = document.createElement("meta");
    darkMeta.name = "theme-color";
    darkMeta.media = "(prefers-color-scheme: dark)";
    darkMeta.content = "#0e1014";
    const lightMeta = document.createElement("meta");
    lightMeta.name = "theme-color";
    lightMeta.media = "(prefers-color-scheme: light)";
    lightMeta.content = "#f4f6f9";
    head.append(darkMeta, lightMeta);
  }
}

function initThemeSwitcher() {
  const csMeta = document.querySelector('meta[name="color-scheme"]');
  const switcher = document.querySelector(".theme-switcher");
  if (!csMeta || !switcher) return;

  const root = document.documentElement;
  const buttons = Array.from(switcher.querySelectorAll("button[data-scheme]"));

  const getStored = () => {
    try {
      return localStorage.getItem("color-scheme");
    } catch {
      return null;
    }
  };

  let themeSwitchRaf1 = null;
  let themeSwitchRaf2 = null;

  const applyScheme = (scheme, { disableTransitions = false } = {}) => {
    const normalized = scheme === "dark" || scheme === "light" ? scheme : "system";
    if (disableTransitions) {
      root.classList.add("is-theme-switching");
      if (themeSwitchRaf1 !== null) cancelAnimationFrame(themeSwitchRaf1);
      if (themeSwitchRaf2 !== null) cancelAnimationFrame(themeSwitchRaf2);
    }
    csMeta.content = normalized === "system" ? "light dark" : normalized;
    if (normalized === "system") {
      delete root.dataset.colorScheme;
    } else {
      root.dataset.colorScheme = normalized;
    }
    syncThemeColorMeta(normalized);

    for (const btn of buttons) {
      btn.setAttribute("aria-pressed", String(btn.dataset.scheme === normalized));
    }

    if (disableTransitions) {
      // Clear after two frames so off-screen content-visibility sections never hold stale colors
      themeSwitchRaf1 = requestAnimationFrame(() => {
        themeSwitchRaf1 = null;
        themeSwitchRaf2 = requestAnimationFrame(() => {
          themeSwitchRaf2 = null;
          root.classList.remove("is-theme-switching");
        });
      });
    }
  };

  applyScheme(getStored() || "system");

  for (const btn of buttons) {
    btn.addEventListener("click", () => {
      const target = btn.dataset.scheme;
      try {
        if (target === "system") {
          localStorage.removeItem("color-scheme");
        } else {
          localStorage.setItem("color-scheme", target);
        }
      } catch {
        // Persist skipped if storage is blocked; still apply live
      }
      applyScheme(target, { disableTransitions: true });
    });
  }

  window.addEventListener("storage", (event) => {
    if (event.key === "color-scheme") {
      applyScheme(event.newValue || "system", { disableTransitions: true });
    }
  });
}

// 4. Accessible Tabs (selection follows focus + hidden="until-found" + beforematch)
function initTabs() {
  const tabGroups = document.querySelectorAll("[data-tabs]");
  for (const group of tabGroups) {
    const tablist = group.querySelector('[role="tablist"]');
    const tabs = Array.from(group.querySelectorAll('[role="tab"]'));
    const panels = Array.from(group.querySelectorAll('[role="tabpanel"]'));
    if (!tablist || tabs.length === 0) continue;

    const selectTab = (selectedTab, { shouldFocus = false, shouldScroll = true } = {}) => {
      const targetId = selectedTab.id;
      for (const tab of tabs) {
        const isSelected = tab === selectedTab;
        tab.setAttribute("aria-selected", String(isSelected));
        tab.tabIndex = isSelected ? 0 : -1;
      }

      for (const panel of panels) {
        const isMatch = panel.getAttribute("aria-labelledby") === targetId;
        if (isMatch) {
          panel.hidden = false;
          panel.tabIndex = 0;
        } else {
          panel.hidden = "until-found";
          panel.removeAttribute("tabindex");
        }
      }

      if (shouldFocus) {
        selectedTab.focus();
      }
      if (shouldScroll) {
        selectedTab.scrollIntoView({ block: "nearest", inline: "nearest" });
      }
    };

    tabs.forEach((tab, index) => {
      tab.addEventListener("click", () => selectTab(tab, { shouldFocus: false, shouldScroll: true }));

      tab.addEventListener("keydown", (event) => {
        let nextIndex = null;
        if (event.key === "ArrowRight") nextIndex = (index + 1) % tabs.length;
        else if (event.key === "ArrowLeft") nextIndex = (index - 1 + tabs.length) % tabs.length;
        else if (event.key === "Home") nextIndex = 0;
        else if (event.key === "End") nextIndex = tabs.length - 1;

        if (nextIndex !== null) {
          event.preventDefault();
          selectTab(tabs[nextIndex], { shouldFocus: true, shouldScroll: true });
        }
      });
    });

    // Keep tab state synced without fighting the browser's Find-in-Page scroll target
    panels.forEach((panel) => {
      panel.addEventListener("beforematch", () => {
        const tabId = panel.getAttribute("aria-labelledby");
        const matchingTab = tabs.find((t) => t.id === tabId);
        if (matchingTab) selectTab(matchingTab, { shouldFocus: false, shouldScroll: false });
      });
    });
  }
}

// 5. Native Modal Dialogs (focus-safe chaining across dialogs & mobile popover + closedby fallback)
function isFocusableVisible(el) {
  if (!el || !el.isConnected || typeof el.focus !== "function") return false;
  if (el.closest("[hidden]")) return false;
  const style = getComputedStyle(el);
  if (style.display === "none" || style.visibility === "hidden") return false;
  return el.getClientRects().length > 0;
}

function resolveSafeReturnTarget(trigger, currentDialog) {
  // Handing off from an open dialog (e.g. #usecase-dialog -> #play-dialog)
  if (currentDialog) {
    const inherited = window.__ddsGetDialogInvoker?.(currentDialog);
    if (inherited && inherited.isConnected) return inherited;
  }
  // Launched from inside the collapsed mobile #site-menu popover -> return to the Menu button
  const header = document.querySelector(".site-header");
  if (trigger.closest("#site-menu") && header && !header.classList.contains("is-wide")) {
    return header.querySelector(".menu-button") || trigger;
  }
  return trigger;
}

function initDialogs() {
  const invokers = new WeakMap();
  const prevGetter = window.__ddsGetDialogInvoker;
  window.__ddsGetDialogInvoker = (dlg) => invokers.get(dlg) || prevGetter?.(dlg) || null;

  document.querySelectorAll("[data-open-dialog]").forEach((trigger) => {
    trigger.addEventListener("click", (event) => {
      const dialogId = trigger.getAttribute("data-open-dialog");
      const dialog = dialogId ? document.getElementById(dialogId) : null;
      if (dialog && typeof dialog.showModal === "function") {
        event.preventDefault();
        const currentDialog = trigger.closest("dialog");
        const returnTarget = resolveSafeReturnTarget(trigger, currentDialog);
        if (returnTarget) {
          invokers.set(dialog, returnTarget);
        }
        if (currentDialog && currentDialog !== dialog && currentDialog.open) {
          currentDialog.dataset.handingOff = "true";
          currentDialog.close();
          delete currentDialog.dataset.handingOff;
        }
        dialog.showModal();
      }
    });
  });

  // Close open dialog cleanly when clicking an in-page hash link inside it (e.g. #beta-testing on /support/)
  document.querySelectorAll('dialog.app-dialog a[href^="#"]').forEach((link) => {
    link.addEventListener("click", () => {
      const dialog = link.closest("dialog");
      const targetId = link.getAttribute("href")?.slice(1);
      const targetEl = targetId ? document.getElementById(targetId) : null;
      if (dialog && dialog.open) {
        invokers.delete(dialog);
        dialog.close();
      }
      if (targetEl && typeof targetEl.focus === "function") {
        requestAnimationFrame(() => targetEl.focus({ preventScroll: true }));
      }
    });
  });

  document.querySelectorAll("dialog.app-dialog").forEach((dialog) => {
    if (dialog.id === "usecase-dialog") return;
    dialog.addEventListener("close", () => {
      const returnTarget = invokers.get(dialog);
      dialog.returnValue = "";
      invokers.delete(dialog);
      if (dialog.dataset.handingOff === "true") return;
      if (
        isFocusableVisible(returnTarget) &&
        (document.activeElement === document.body ||
          document.activeElement === null ||
          dialog.contains(document.activeElement) ||
          !isFocusableVisible(document.activeElement))
      ) {
        returnTarget.focus({ preventScroll: true });
      }
    });
  });

  if (!("closedBy" in HTMLDialogElement.prototype)) {
    const isOutside = (event, dialog) => {
      const rect = dialog.getBoundingClientRect();
      return (
        event.clientX < rect.left ||
        event.clientX > rect.right ||
        event.clientY < rect.top ||
        event.clientY > rect.bottom
      );
    };

    document.querySelectorAll('dialog[closedby="any"]').forEach((dialog) => {
      let pressedOutside = false;
      dialog.addEventListener("pointerdown", (event) => {
        pressedOutside =
          event.isPrimary &&
          event.button === 0 &&
          event.target === dialog &&
          isOutside(event, dialog);
      });
      dialog.addEventListener("pointerup", (event) => {
        if (
          pressedOutside &&
          event.isPrimary &&
          event.button === 0 &&
          event.target === dialog &&
          isOutside(event, dialog)
        ) {
          dialog.close();
        }
        pressedOutside = false;
      });
      dialog.addEventListener("pointercancel", () => {
        pressedOutside = false;
      });
    });
  }
}

// 6. User Guide Live Section Filter (diacritic- & fullwidth-insensitive)
function foldSearchText(value) {
  return String(value || "")
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .normalize("NFKC")
    .toLowerCase();
}

function initGuideSearch() {
  const input = document.getElementById("guide-search");
  const status = document.getElementById("guide-search-status");
  const emptyEl = document.getElementById("guide-empty");
  const clearBtn = document.getElementById("guide-clear-btn");
  const cards = Array.from(document.querySelectorAll(".doc-article > .doc-card"));
  if (!input || cards.length === 0) return;

  const applyFilter = () => {
    const raw = input.value.trim();
    const query = foldSearchText(raw);
    let visibleCount = 0;

    for (const card of cards) {
      const matches = !query || foldSearchText(card.textContent).includes(query);
      card.hidden = !matches;
      if (matches) visibleCount += 1;
    }

    if (emptyEl) {
      emptyEl.hidden = !query || visibleCount > 0;
    }

    if (status) {
      if (!query) {
        status.textContent = "";
      } else {
        const tpl = status.dataset.statusTemplate || 'Showing {n} of {total} guide sections for "{q}".';
        status.textContent = tpl
          .replace("{n}", () => String(visibleCount))
          .replace("{total}", () => String(cards.length))
          .replace("{q}", () => raw);
      }
    }
  };

  clearBtn?.addEventListener("click", () => {
    input.value = "";
    input.dispatchEvent(new Event("input"));
    input.focus();
  });

  // Reveal filtered-out section automatically if the user clicks its link in the TOC
  document.querySelectorAll('.doc-toc a[href^="#"]').forEach((link) => {
    link.addEventListener("click", () => {
      if (!input.value.trim()) return;
      const targetId = link.getAttribute("href")?.slice(1);
      const targetCard = targetId ? document.getElementById(targetId) : null;
      if (targetCard && targetCard.hidden) {
        input.value = "";
        input.dispatchEvent(new Event("input"));
      }
    });
  });

  input.addEventListener("input", applyFilter);
  window.addEventListener("dds:langchange", applyFilter);
}

// 7. State-Aware Sticky Header Shadow
function initStickyHeaderState() {
  const header = document.querySelector(".site-header");
  if (!header) return;
  const sync = () => {
    header.classList.toggle("is-stuck", window.scrollY > 4);
  };
  window.addEventListener("scroll", sync, { passive: true });
  sync();
}

// 8. Documentation Table of Contents Scrollspy (native scroll-target-group + IO fallback)
function initTocScrollspy() {
  const toc = document.querySelector(".doc-toc");
  const links = toc ? Array.from(toc.querySelectorAll('a[href^="#"]')) : [];
  const sections = Array.from(document.querySelectorAll(".doc-article > .doc-card[id]"));
  if (!toc || links.length === 0 || sections.length === 0) return;

  const searchInput = document.getElementById("guide-search");

  const setActiveLink = (activeLink) => {
    for (const link of links) {
      const isActive = link === activeLink;
      link.classList.toggle("target-current", isActive);
      if (isActive) {
        link.setAttribute("aria-current", "location");
      } else {
        link.removeAttribute("aria-current");
      }
    }
  };

  if (typeof CSS !== "undefined" && CSS.supports("scroll-target-group: auto")) {
    let syncTimer = null;
    let syncRaf1 = null;
    let syncRaf2 = null;

    const readAndSyncAria = () => {
      let current = null;
      try {
        current = toc.querySelector("a:target-current");
      } catch {
        current = null;
      }
      for (const link of links) {
        if (link === current) {
          link.setAttribute("aria-current", "location");
        } else {
          link.removeAttribute("aria-current");
        }
      }
    };

    const scheduleSyncAria = () => {
      if (syncTimer !== null) {
        clearTimeout(syncTimer);
        syncTimer = null;
      }
      if (syncRaf1 !== null) cancelAnimationFrame(syncRaf1);
      if (syncRaf2 !== null) cancelAnimationFrame(syncRaf2);
      // Wait two frames so Chromium commits updated :target-current matching after scroll/filter/locale changes
      syncRaf1 = requestAnimationFrame(() => {
        syncRaf1 = null;
        syncRaf2 = requestAnimationFrame(() => {
          syncRaf2 = null;
          readAndSyncAria();
        });
      });
    };

    const onScrollFallback = () => {
      if (syncTimer !== null) clearTimeout(syncTimer);
      syncTimer = setTimeout(() => {
        syncTimer = null;
        scheduleSyncAria();
      }, 160);
    };

    scheduleSyncAria();
    document.addEventListener("scrollend", scheduleSyncAria, { passive: true });
    window.addEventListener("scroll", onScrollFallback, { passive: true });
    window.addEventListener("hashchange", scheduleSyncAria, { passive: true });
    window.addEventListener("dds:langchange", scheduleSyncAria);
    searchInput?.addEventListener("input", scheduleSyncAria);
    return;
  }

  if (!("IntersectionObserver" in window)) return;

  const visibleIds = new Set();
  const pickCurrent = () => {
    const activeSection = sections.find((sec) => !sec.hidden && visibleIds.has(sec.id));
    if (!activeSection) {
      setActiveLink(null);
      return;
    }
    const match = links.find((a) => a.getAttribute("href") === `#${activeSection.id}`);
    setActiveLink(match || null);
  };

  const observer = new IntersectionObserver(
    (entries) => {
      for (const entry of entries) {
        if (entry.isIntersecting) visibleIds.add(entry.target.id);
        else visibleIds.delete(entry.target.id);
      }
      pickCurrent();
    },
    { rootMargin: "-18% 0px -65% 0px", threshold: 0 }
  );

  sections.forEach((sec) => observer.observe(sec));
  window.addEventListener("dds:langchange", () => requestAnimationFrame(pickCurrent));
  searchInput?.addEventListener("input", () => requestAnimationFrame(pickCurrent));
}

// 9. Offline Field Manual Service Worker Registration
function initServiceWorker() {
  const swPath = document.body?.dataset.swPath;
  if (!swPath || !("serviceWorker" in navigator)) return;
  const isSecure =
    location.protocol === "https:" ||
    location.hostname === "localhost" ||
    location.hostname === "127.0.0.1";
  if (!isSecure) return;
  window.addEventListener("load", () => {
    navigator.serviceWorker
      .register(swPath, { updateViaCache: "none" })
      .then((reg) => reg.update().catch(() => {}))
      .catch(() => {
        // Non-fatal if SW registration is unavailable
      });
  });
}

initResponsiveNav();
initStickyHeaderState();
initThemeSwitcher();
initTabs();
initDialogs();
initGuideSearch();
initTocScrollspy();
initServiceWorker();
