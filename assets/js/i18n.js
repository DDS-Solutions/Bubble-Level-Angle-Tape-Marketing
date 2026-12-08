/**
 * DDS Level: Angle & Tape — Top-Tier Client-Side Internationalization (i18n)
 * Supports the exact 10 languages shipped in the Android app:
 * en, es, de, fr, pt, it, nl, pl, ja, ko
 *
 * Resolution priority:
 * 1. Explicit URL query param (?lang=xx)
 * 2. Saved manual selection in localStorage ("dds-lang")
 * 3. Automatic browser locale detection (navigator.languages / navigator.language)
 * 4. Default fallback ("en")
 */

const SUPPORTED_LANGS = ["en", "es", "de", "fr", "pt", "it", "nl", "pl", "ja", "ko"];
const AUTONYMS = {
  en: "English",
  es: "Español",
  de: "Deutsch",
  fr: "Français",
  pt: "Português",
  it: "Italiano",
  nl: "Nederlands",
  pl: "Polski",
  ja: "日本語",
  ko: "한국어"
};

const STORAGE_KEY = "dds-lang";
const dictCache = new Map();
let originalSnapshot = null;

function normalizeLang(raw) {
  if (!raw || typeof raw !== "string") return null;
  const base = raw.trim().toLowerCase().split(/[-_]/)[0];
  return SUPPORTED_LANGS.includes(base) ? base : null;
}

function detectBrowserLang() {
  const candidates =
    Array.isArray(navigator.languages) && navigator.languages.length > 0
      ? navigator.languages
      : [navigator.language || "en"];

  for (const cand of candidates) {
    const match = normalizeLang(cand);
    if (match) return match;
  }
  return "en";
}

function getStoredLang() {
  try {
    return normalizeLang(localStorage.getItem(STORAGE_KEY));
  } catch {
    return null;
  }
}

function resolveInitialLang() {
  const urlLang = normalizeLang(new URLSearchParams(location.search).get("lang"));
  if (urlLang) return urlLang;
  const stored = getStoredLang();
  if (stored) return stored;
  return detectBrowserLang();
}

function getByPath(obj, path) {
  if (!obj || !path) return undefined;
  return path.split(".").reduce((acc, part) => (acc && acc[part] !== undefined ? acc[part] : undefined), obj);
}

function captureOriginalSnapshot() {
  if (originalSnapshot) return originalSnapshot;

  const textNodes = [];
  document.querySelectorAll("[data-i18n]").forEach((el) => {
    textNodes.push([el, el.textContent]);
  });

  const htmlNodes = [];
  document.querySelectorAll("[data-i18n-html]").forEach((el) => {
    htmlNodes.push([el, el.innerHTML]);
  });

  const placeholders = [];
  document.querySelectorAll("[data-i18n-placeholder]").forEach((el) => {
    placeholders.push([el, el.getAttribute("placeholder") || ""]);
  });

  const arias = [];
  document.querySelectorAll("[data-i18n-aria]").forEach((el) => {
    arias.push([el, el.getAttribute("aria-label") || ""]);
  });

  const slides = [];
  document.querySelectorAll("[data-i18n-slide]").forEach((el) => {
    slides.push([
      el,
      {
        title: el.dataset.screenTitle || "",
        desc: el.dataset.screenDesc || "",
        marker: el.dataset.markerName || "",
        aria: el.getAttribute("aria-label") || ""
      }
    ]);
  });

  const metaDesc = document.querySelector('meta[name="description"]');
  originalSnapshot = {
    title: document.title,
    description: metaDesc ? metaDesc.getAttribute("content") || "" : "",
    textNodes,
    htmlNodes,
    placeholders,
    arias,
    slides
  };
  return originalSnapshot;
}

function restoreEnglishSnapshot() {
  if (!originalSnapshot) return;
  document.title = originalSnapshot.title;
  const metaDesc = document.querySelector('meta[name="description"]');
  if (metaDesc && originalSnapshot.description) {
    metaDesc.setAttribute("content", originalSnapshot.description);
  }
  for (const [el, val] of originalSnapshot.textNodes) el.textContent = val;
  for (const [el, val] of originalSnapshot.htmlNodes) el.innerHTML = val;
  for (const [el, val] of originalSnapshot.placeholders) el.setAttribute("placeholder", val);
  for (const [el, val] of originalSnapshot.arias) el.setAttribute("aria-label", val);
  for (const [el, s] of originalSnapshot.slides) {
    el.dataset.screenTitle = s.title;
    el.dataset.screenDesc = s.desc;
    el.dataset.markerName = s.marker;
    if (s.aria) el.setAttribute("aria-label", s.aria);
  }

  const tierTable = document.getElementById("tier-comparison-table");
  if (tierTable) {
    tierTable.style.removeProperty("--label-1");
    tierTable.style.removeProperty("--label-2");
    tierTable.style.removeProperty("--label-3");
  }
}

async function loadDictionary(lang) {
  if (lang === "en") return null;
  if (dictCache.has(lang)) return dictCache.get(lang);

  const base = document.body.dataset.i18nBase || "assets/i18n";
  const url = `${base}/${lang}.json`;
  const resp = await fetch(url, { cache: "default" });
  if (!resp.ok) throw new Error(`Failed to load locale ${lang}: ${resp.status}`);
  const data = await resp.json();
  dictCache.set(lang, data);
  return data;
}

function applyDictionary(lang, dict) {
  const page = document.body.dataset.page || "home";

  // Page metadata
  const pageTitle = getByPath(dict, `meta.${page}.title`);
  if (pageTitle) document.title = pageTitle;

  const pageDesc = getByPath(dict, `meta.${page}.description`);
  const metaDesc = document.querySelector('meta[name="description"]');
  if (metaDesc && pageDesc) metaDesc.setAttribute("content", pageDesc);

  // Plain text nodes
  document.querySelectorAll("[data-i18n]").forEach((el) => {
    const val = getByPath(dict, el.dataset.i18n);
    if (typeof val === "string") el.textContent = val;
  });

  // Trusted first-party inline HTML nodes (<strong>, <code>, <em>)
  document.querySelectorAll("[data-i18n-html]").forEach((el) => {
    const val = getByPath(dict, el.dataset.i18nHtml);
    if (typeof val === "string") el.innerHTML = val;
  });

  // Placeholders
  document.querySelectorAll("[data-i18n-placeholder]").forEach((el) => {
    const val = getByPath(dict, el.dataset.i18nPlaceholder);
    if (typeof val === "string") el.setAttribute("placeholder", val);
  });

  // ARIA labels
  document.querySelectorAll("[data-i18n-aria]").forEach((el) => {
    const val = getByPath(dict, el.dataset.i18nAria);
    if (typeof val === "string") el.setAttribute("aria-label", val);
  });

  // 1:1 Screenshot Carousel slides
  const slidesDict = getByPath(dict, "home.carousel.slides");
  const ofWord = getByPath(dict, "home.carousel.of") || "/";
  if (Array.isArray(slidesDict)) {
    const slideEls = document.querySelectorAll("[data-i18n-slide]");
    const total = slideEls.length;
    slideEls.forEach((el) => {
      const idx = Number(el.dataset.i18nSlide);
      const entry = slidesDict[idx];
      if (!entry) return;
      if (entry.title) el.dataset.screenTitle = entry.title;
      if (entry.desc) el.dataset.screenDesc = entry.desc;
      if (entry.marker) el.dataset.markerName = entry.marker;
      el.setAttribute("aria-label", `${idx + 1} ${ofWord} ${total}`);
    });
  }

  // Mobile responsive stacked table column labels
  const tierTable = document.getElementById("tier-comparison-table");
  if (tierTable) {
    const c1 = getByPath(dict, "home.table.col1");
    const c2 = getByPath(dict, "home.table.col2");
    const c3 = getByPath(dict, "home.table.col3");
    if (c1) tierTable.style.setProperty("--label-1", JSON.stringify(c1));
    if (c2) tierTable.style.setProperty("--label-2", JSON.stringify(c2));
    if (c3) tierTable.style.setProperty("--label-3", JSON.stringify(c3));
  }
}

async function setLanguage(lang, { persist = false, announce = false } = {}) {
  const normalized = normalizeLang(lang) || "en";
  captureOriginalSnapshot();

  const select = document.getElementById("lang-select");
  if (select && select.value !== normalized) {
    select.value = normalized;
  }

  document.documentElement.lang = normalized;
  document.documentElement.dataset.lang = normalized;

  if (persist) {
    try {
      localStorage.setItem(STORAGE_KEY, normalized);
    } catch {
      // Ignore storage failures in restricted contexts
    }
    // Keep ?lang= clean if user navigated via a shared ?lang= link
    const url = new URL(location.href);
    if (url.searchParams.has("lang")) {
      url.searchParams.set("lang", normalized);
      history.replaceState(null, "", url.toString());
    }
  }

  if (normalized === "en") {
    restoreEnglishSnapshot();
  } else {
    try {
      const dict = await loadDictionary(normalized);
      if (dict) {
        // Restore baseline English first so any untranslated fallback keys remain clean
        restoreEnglishSnapshot();
        applyDictionary(normalized, dict);
      }
    } catch (err) {
      console.error("[i18n]", err);
      restoreEnglishSnapshot();
    }
  }

  if (announce) {
    const announcer = document.getElementById("i18n-announcer");
    if (announcer) {
      announcer.textContent = `${AUTONYMS[normalized] || normalized}`;
    }
  }

  window.dispatchEvent(new CustomEvent("dds:langchange", { detail: { lang: normalized } }));
}

function initI18n() {
  const initialLang = resolveInitialLang();
  const select = document.getElementById("lang-select");

  if (select) {
    select.value = initialLang;
    select.addEventListener("change", () => {
      setLanguage(select.value, { persist: true, announce: true });
    });
  }

  // Only fetch/apply on load if non-English (English is already statically rendered!)
  if (initialLang !== "en") {
    setLanguage(initialLang, { persist: false, announce: false });
  } else {
    document.documentElement.lang = "en";
    document.documentElement.dataset.lang = "en";
  }

  // Sync manual language changes across open tabs
  window.addEventListener("storage", (event) => {
    if (event.key === STORAGE_KEY) {
      const next = normalizeLang(event.newValue) || detectBrowserLang();
      setLanguage(next, { persist: false, announce: false });
    }
  });
}

initI18n();
