/**
 * DDS Level: Angle & Tape — Shared Site Interactions
 * Follows Modern Web Guidance patterns: native Popover navbar, <meta name="color-scheme">
 * sync, accessible Tabs with hidden="until-found" + beforematch, and native <dialog>.
 */

// 1. Conditional Popover Polyfill (loaded ONLY when native support is missing)
if (!Object.hasOwn(HTMLElement.prototype, "popover")) {
  import("https://unpkg.com/@oddbird/popover-polyfill@latest/dist/popover.min.js").catch(() => {});
}

// 2. Responsive Navbar with ResizeObserver & Popover Synchronization
function initResponsiveNav() {
  const header = document.querySelector(".site-header");
  const inner = header?.querySelector(".header-inner");
  const menu = header?.querySelector("#site-menu");
  if (!header || !inner || !menu) return;

  let lastCollapsedWidth = 0;

  const measure = () => {
    const wasWide = header.classList.contains("is-wide");
    const currentWidth = header.clientWidth;

    // While collapsed, only re-measure when the header actually grew
    if (!wasWide && currentWidth <= lastCollapsedWidth && lastCollapsedWidth > 0) {
      return;
    }

    const wasOpen = !wasWide && menu.matches(":popover-open");
    header.classList.add("is-measuring", "is-wide");
    menu.removeAttribute("popover");

    const fitsInline = inner.scrollWidth <= inner.clientWidth + 1;

    if (fitsInline) {
      header.classList.add("is-wide");
      menu.removeAttribute("popover");
      lastCollapsedWidth = 0;
    } else {
      header.classList.remove("is-wide");
      menu.setAttribute("popover", "auto");
      lastCollapsedWidth = currentWidth;
      if (wasOpen && typeof menu.showPopover === "function") {
        try {
          menu.showPopover();
        } catch {
          // Ignore if already open
        }
      }
    }

    requestAnimationFrame(() => {
      header.classList.remove("is-measuring");
    });
  };

  // Close mobile popover when clicking an in-page anchor link
  menu.addEventListener("click", (event) => {
    const link = event.target.closest("a[href^='#']");
    if (link && !header.classList.contains("is-wide") && typeof menu.hidePopover === "function") {
      try {
        menu.hidePopover();
      } catch {
        // Ignore if already closed
      }
    }
  });

  if ("ResizeObserver" in window) {
    const ro = new ResizeObserver(measure);
    ro.observe(header);
    ro.observe(menu);
  } else {
    window.addEventListener("resize", measure, { passive: true });
  }

  if (document.fonts && document.fonts.ready) {
    document.fonts.ready.then(measure);
  }
  window.addEventListener("dds:langchange", () => {
    lastCollapsedWidth = 0;
    requestAnimationFrame(measure);
  });
  measure();
}

// 3. Footer 3-State Color-Scheme Switcher (System / Dark / Light)
function initThemeSwitcher() {
  const meta = document.querySelector('meta[name="color-scheme"]');
  const switcher = document.querySelector(".theme-switcher");
  if (!meta || !switcher) return;

  const buttons = Array.from(switcher.querySelectorAll("button[data-scheme]"));

  const getStored = () => {
    try {
      return localStorage.getItem("color-scheme");
    } catch {
      return null;
    }
  };

  const applyScheme = (scheme) => {
    const normalized = scheme === "dark" || scheme === "light" ? scheme : "system";
    meta.content = normalized === "system" ? "light dark" : normalized;

    for (const btn of buttons) {
      btn.setAttribute("aria-pressed", String(btn.dataset.scheme === normalized));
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
      applyScheme(target);
    });
  }

  // Sync across open tabs
  window.addEventListener("storage", (event) => {
    if (event.key === "color-scheme") {
      applyScheme(event.newValue || "system");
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

    const selectTab = (selectedTab, shouldFocus = false) => {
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
      selectedTab.scrollIntoView({ block: "nearest", inline: "nearest" });
    };

    tabs.forEach((tab, index) => {
      tab.addEventListener("click", () => selectTab(tab, false));

      tab.addEventListener("keydown", (event) => {
        let nextIndex = null;
        if (event.key === "ArrowRight") nextIndex = (index + 1) % tabs.length;
        else if (event.key === "ArrowLeft") nextIndex = (index - 1 + tabs.length) % tabs.length;
        else if (event.key === "Home") nextIndex = 0;
        else if (event.key === "End") nextIndex = tabs.length - 1;

        if (nextIndex !== null) {
          event.preventDefault();
          selectTab(tabs[nextIndex], true);
        }
      });
    });

    // Keep tab state synced if browser Find-in-Page reveals a hidden="until-found" panel
    panels.forEach((panel) => {
      panel.addEventListener("beforematch", () => {
        const tabId = panel.getAttribute("aria-labelledby");
        const matchingTab = tabs.find((t) => t.id === tabId);
        if (matchingTab) selectTab(matchingTab, false);
      });
    });
  }
}

// 5. Native Modal Dialogs (with backdrop click fallback when closedby="any" isn't supported)
function initDialogs() {
  document.querySelectorAll("[data-open-dialog]").forEach((trigger) => {
    trigger.addEventListener("click", (event) => {
      const dialogId = trigger.getAttribute("data-open-dialog");
      const dialog = dialogId ? document.getElementById(dialogId) : null;
      if (dialog && typeof dialog.showModal === "function") {
        event.preventDefault();
        const currentDialog = trigger.closest("dialog");
        if (currentDialog && currentDialog !== dialog && currentDialog.open) {
          currentDialog.close();
        }
        dialog.showModal();
      }
    });
  });

  document.querySelectorAll("[data-close-dialog]").forEach((btn) => {
    btn.addEventListener("click", () => {
      btn.closest("dialog")?.close();
    });
  });

  document.querySelectorAll("dialog.app-dialog").forEach((dialog) => {
    dialog.addEventListener("click", (event) => {
      if (event.target === dialog) {
        dialog.close();
      }
    });
  });
}

// 6. User Guide Live Section Filter
function initGuideSearch() {
  const input = document.getElementById("guide-search");
  const status = document.getElementById("guide-search-status");
  const cards = Array.from(document.querySelectorAll(".doc-article > .doc-card"));
  if (!input || cards.length === 0) return;

  input.addEventListener("input", () => {
    const query = input.value.trim().toLowerCase();
    let visibleCount = 0;

    for (const card of cards) {
      const matches = !query || card.textContent.toLowerCase().includes(query);
      card.hidden = !matches;
      if (matches) visibleCount += 1;
    }

    if (status) {
      status.textContent = query
        ? `Showing ${visibleCount} of ${cards.length} guide sections for "${input.value.trim()}".`
        : "";
    }
  });
}

initResponsiveNav();
initThemeSwitcher();
initTabs();
initDialogs();
initGuideSearch();
