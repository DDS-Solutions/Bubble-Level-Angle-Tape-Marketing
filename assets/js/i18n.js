/**
 * DDS Level: Angle & Tape — Client-Side Internationalization (i18n)
 * Supports the exact 10 languages shipped in the Android app:
 * en, es, de, fr, pt, it, nl, pl, ja, ko
 *
 * Resolution priority:
 * 1. Explicit URL query param (?lang=xx)
 * 2. Pre-rendered static locale attribute (<html data-static-lang="xx">)
 * 3. Saved manual selection in localStorage ("dds-lang")
 * 4. Automatic browser locale detection (navigator.languages / navigator.language)
 * 5. Default fallback ("en")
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
const ALLOWED_TAGS = new Set(["STRONG", "CODE", "EM", "A"]);
const SAFE_HREF_RE = /^(https:\/\/|\.\.?\/|\/|#)/;

// Declarative table of attribute-based i18n bindings (keep in sync with scripts/site_config.py)
const ATTR_BINDINGS = [
  { key: "placeholders", dataAttr: "data-i18n-placeholder", datasetKey: "i18nPlaceholder", targetAttr: "placeholder" },
  { key: "arias", dataAttr: "data-i18n-aria", datasetKey: "i18nAria", targetAttr: "aria-label" },
  { key: "alts", dataAttr: "data-i18n-alt", datasetKey: "i18nAlt", targetAttr: "alt" },
  { key: "roleDescs", dataAttr: "data-i18n-roledesc", datasetKey: "i18nRoledesc", targetAttr: "aria-roledescription" },
  { key: "templates", dataAttr: "data-i18n-template", datasetKey: "i18nTemplate", targetAttr: "data-status-template", targetDatasetKey: "statusTemplate" }
];

const TABLE_LABEL_MAPPINGS = [
  ["tier-comparison-table", ["home.table.col1", "home.table.col2", "home.table.col3"]],
  ["shortcuts-table", ["guide.thControl", "guide.thTap", "guide.thLong"]],
  ["competitor-table", ["home.compare.col1", "home.compare.col2", "home.compare.col3", "home.compare.col4"]],
  ["cheatsheet-slope-table", ["academy.csCol1", "academy.csCol2", "academy.csCol3", "academy.csCol4"]]
];

const dictCache = new Map();
const pendingFetches = new Map();
let originalSnapshot = null;
let activeRequestId = 0;
let appliedLang = "en";

function normalizeLang(raw) {
  if (!raw || typeof raw !== "string") return null;
  const base = raw.trim().toLowerCase().split(/[-_]/)[0];
  return SUPPORTED_LANGS.includes(base) ? base : null;
}

function getStaticLang() {
  return normalizeLang(document.documentElement.dataset.staticLang) || "en";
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
  const staticLang = normalizeLang(document.documentElement.dataset.staticLang);
  if (staticLang && staticLang !== "en") return staticLang;
  const stored = getStoredLang();
  if (stored) return stored;
  return detectBrowserLang();
}

function getByPath(obj, path) {
  if (!obj || !path) return undefined;
  let acc = obj;
  for (const part of path.split(".")) {
    if (acc === null || typeof acc !== "object" || !Object.hasOwn(acc, part)) {
      return undefined;
    }
    acc = acc[part];
  }
  return acc;
}

/**
 * Sanitizes inline translation HTML strictly to <strong>, <code>, <em>, and safe <a> nodes.
 */
function setSanitizedHtml(targetEl, rawHtml) {
  const tpl = document.createElement("template");
  tpl.innerHTML = rawHtml;

  const sanitizeNode = (node) => {
    if (node.nodeType === Node.TEXT_NODE) {
      return document.createTextNode(node.nodeValue || "");
    }
    if (node.nodeType !== Node.ELEMENT_NODE) {
      return null;
    }
    const tag = node.tagName.toUpperCase();
    if (!ALLOWED_TAGS.has(tag)) {
      const frag = document.createDocumentFragment();
      for (const child of node.childNodes) {
        const clean = sanitizeNode(child);
        if (clean) frag.appendChild(clean);
      }
      return frag;
    }
    const el = document.createElement(tag.toLowerCase());
    if (tag === "A") {
      const href = (node.getAttribute("href") || "").trim();
      if (SAFE_HREF_RE.test(href)) {
        el.setAttribute("href", href);
        if (href.startsWith("https://")) {
          el.setAttribute("rel", "noopener noreferrer");
        }
      }
    }
    for (const child of node.childNodes) {
      const clean = sanitizeNode(child);
      if (clean) el.appendChild(clean);
    }
    return el;
  };

  const out = document.createDocumentFragment();
  for (const child of tpl.content.childNodes) {
    const clean = sanitizeNode(child);
    if (clean) out.appendChild(clean);
  }
  targetEl.replaceChildren(out);
}

function withLangParam(rawHref, lang = appliedLang) {
  if (!rawHref || rawHref.startsWith("#") || /^(https?:|mailto:|tel:|javascript:)/i.test(rawHref)) {
    return rawHref;
  }
  const staticLang = normalizeLang(document.documentElement.dataset.staticLang);
  if (staticLang && staticLang === lang) {
    return rawHref;
  }
  try {
    const base = new URL(location.href);
    const resolved = new URL(rawHref, base);
    if (resolved.origin !== base.origin) return rawHref;
    const hashIdx = rawHref.indexOf("#");
    const hash = hashIdx >= 0 ? rawHref.slice(hashIdx) : "";
    const beforeHash = hashIdx >= 0 ? rawHref.slice(0, hashIdx) : rawHref;
    const qIdx = beforeHash.indexOf("?");
    const pathPart = qIdx >= 0 ? beforeHash.slice(0, qIdx) : beforeHash;
    const params = new URLSearchParams(qIdx >= 0 ? beforeHash.slice(qIdx + 1) : "");
    if (lang && lang !== "en") {
      params.set("lang", lang);
    } else {
      params.delete("lang");
    }
    const qs = params.toString();
    return `${pathPart}${qs ? `?${qs}` : ""}${hash}`;
  } catch {
    return rawHref;
  }
}

function syncInternalLangLinks(lang) {
  const staticLang = normalizeLang(document.documentElement.dataset.staticLang);
  if (staticLang && staticLang === lang && !document.querySelector("a[data-base-href]")) {
    return;
  }
  document.querySelectorAll("a[href]").forEach((anchor) => {
    const current = anchor.getAttribute("href") || "";
    if (!current || current.startsWith("#") || /^(https?:|mailto:|tel:|javascript:)/i.test(current)) {
      return;
    }
    if (!anchor.dataset.baseHref) {
      anchor.dataset.baseHref = current;
    }
    anchor.setAttribute("href", withLangParam(anchor.dataset.baseHref, lang));
  });
}

window.__ddsWithLang = (href) => withLangParam(href, appliedLang);
window.__ddsGetLang = () => appliedLang;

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

  const attrSnapshots = {};
  for (const binding of ATTR_BINDINGS) {
    const entries = [];
    document.querySelectorAll(`[${binding.dataAttr}]`).forEach((el) => {
      const val = binding.targetDatasetKey
        ? el.dataset[binding.targetDatasetKey] || ""
        : el.getAttribute(binding.targetAttr) || "";
      entries.push([el, val]);
    });
    attrSnapshots[binding.key] = entries;
  }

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
    lang: getStaticLang(),
    title: document.title,
    description: metaDesc ? metaDesc.getAttribute("content") || "" : "",
    textNodes,
    htmlNodes,
    attrSnapshots,
    slides
  };
  return originalSnapshot;
}

function restoreBaseSnapshot() {
  if (!originalSnapshot) return;
  document.title = originalSnapshot.title;
  const metaDesc = document.querySelector('meta[name="description"]');
  if (metaDesc && originalSnapshot.description) {
    metaDesc.setAttribute("content", originalSnapshot.description);
  }
  for (const [el, val] of originalSnapshot.textNodes) el.textContent = val;
  for (const [el, val] of originalSnapshot.htmlNodes) setSanitizedHtml(el, val);
  for (const binding of ATTR_BINDINGS) {
    for (const [el, val] of originalSnapshot.attrSnapshots[binding.key]) {
      if (binding.targetDatasetKey) {
        el.dataset[binding.targetDatasetKey] = val;
      } else {
        el.setAttribute(binding.targetAttr, val);
      }
    }
  }
  for (const [el, s] of originalSnapshot.slides) {
    el.dataset.screenTitle = s.title;
    el.dataset.screenDesc = s.desc;
    el.dataset.markerName = s.marker;
    if (s.aria) el.setAttribute("aria-label", s.aria);
  }

  for (const [tableId] of TABLE_LABEL_MAPPINGS) {
    const table = document.getElementById(tableId);
    if (table) {
      table.style.removeProperty("--label-1");
      table.style.removeProperty("--label-2");
      table.style.removeProperty("--label-3");
      table.style.removeProperty("--label-4");
    }
  }
}

async function loadDictionary(lang) {
  if (lang === getStaticLang()) return null;
  if (dictCache.has(lang)) return dictCache.get(lang);
  if (pendingFetches.has(lang)) return pendingFetches.get(lang);

  const base = document.body.dataset.i18nBase || "assets/i18n";
  const url = `${base}/${lang}.json`;
  const promise = fetch(url, { cache: "default" })
    .then((resp) => {
      if (!resp.ok) throw new Error(`Failed to load locale ${lang}: ${resp.status}`);
      return resp.json();
    })
    .then((data) => {
      dictCache.set(lang, data);
      return data;
    })
    .finally(() => {
      pendingFetches.delete(lang);
    });

  pendingFetches.set(lang, promise);
  return promise;
}

function applyDictionary(dict) {
  const page = document.body.dataset.page || "home";

  const pageTitle = getByPath(dict, `meta.${page}.title`);
  if (typeof pageTitle === "string") document.title = pageTitle;

  const pageDesc = getByPath(dict, `meta.${page}.description`);
  const metaDesc = document.querySelector('meta[name="description"]');
  if (metaDesc && typeof pageDesc === "string") metaDesc.setAttribute("content", pageDesc);

  document.querySelectorAll("[data-i18n]").forEach((el) => {
    const val = getByPath(dict, el.dataset.i18n);
    if (typeof val === "string") el.textContent = val;
  });

  // Sanitized first-party inline HTML nodes (<strong>, <code>, <em>, safe <a>)
  document.querySelectorAll("[data-i18n-html]").forEach((el) => {
    const val = getByPath(dict, el.dataset.i18nHtml);
    if (typeof val === "string") setSanitizedHtml(el, val);
  });

  for (const binding of ATTR_BINDINGS) {
    document.querySelectorAll(`[${binding.dataAttr}]`).forEach((el) => {
      const val = getByPath(dict, el.dataset[binding.datasetKey]);
      if (typeof val !== "string") return;
      if (binding.targetDatasetKey) {
        el.dataset[binding.targetDatasetKey] = val;
      } else {
        el.setAttribute(binding.targetAttr, val);
      }
    });
  }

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
  for (const [tableId, keys] of TABLE_LABEL_MAPPINGS) {
    const tbl = document.getElementById(tableId);
    if (!tbl) continue;
    keys.forEach((key, idx) => {
      const label = getByPath(dict, key);
      if (typeof label === "string") {
        tbl.style.setProperty(`--label-${idx + 1}`, JSON.stringify(label));
      }
    });
  }
}

function commitLanguageState(lang, { persist, announce }) {
  appliedLang = lang;
  const select = document.getElementById("lang-select");
  if (select && select.value !== lang) {
    select.value = lang;
  }

  document.documentElement.lang = lang;
  document.documentElement.dataset.lang = lang;

  if (persist) {
    try {
      localStorage.setItem(STORAGE_KEY, lang);
    } catch {
      // Ignore storage failures in restricted contexts
    }
    const staticLang = normalizeLang(document.documentElement.dataset.staticLang);
    const url = new URL(location.href);
    if (!staticLang) {
      if (lang === "en") {
        url.searchParams.delete("lang");
      } else {
        url.searchParams.set("lang", lang);
      }
      history.replaceState(null, "", url.toString());
    } else if (url.searchParams.has("lang") && lang === staticLang) {
      url.searchParams.delete("lang");
      history.replaceState(null, "", url.toString());
    }
  }

  syncInternalLangLinks(lang);

  if (announce) {
    const announcer = document.getElementById("i18n-announcer");
    if (announcer) {
      announcer.textContent = AUTONYMS[lang] || lang;
    }
  }

  window.dispatchEvent(new CustomEvent("dds:langchange", { detail: { lang } }));
}

function tryStaticLocaleNavigate(targetLang, { persist = false } = {}) {
  const staticLang = normalizeLang(document.documentElement.dataset.staticLang);
  if (!staticLang || targetLang === staticLang) return false;

  let dest = null;
  if (staticLang !== "en") {
    const marker = `/${staticLang}/`;
    const idx = location.pathname.indexOf(marker);
    if (idx === -1) return false;
    const prefix = location.pathname.slice(0, idx);
    const rest = location.pathname.slice(idx + marker.length);
    dest = targetLang === "en" ? `${prefix}/${rest}` : `${prefix}/${targetLang}/${rest}`;
  } else {
    const page = document.body?.dataset.page || "home";
    if (page === "home") {
      const hasIndex = location.pathname.endsWith("/index.html");
      const baseDir = hasIndex
        ? location.pathname.slice(0, -"index.html".length)
        : location.pathname.endsWith("/")
          ? location.pathname
          : `${location.pathname}/`;
      dest = `${baseDir}${targetLang}/${hasIndex ? "index.html" : ""}`;
    } else if (page === "guide" || page === "privacy" || page === "support" || page === "academy") {
      const subpath = page === "academy" ? "support/academy" : page;
      const marker = `/${subpath}/`;
      const idx = location.pathname.lastIndexOf(marker);
      if (idx === -1) return false;
      const prefix = location.pathname.slice(0, idx);
      const rest = location.pathname.slice(idx + 1);
      dest = `${prefix}/${targetLang}/${rest}`;
    } else {
      return false;
    }
  }

  if (persist) {
    try {
      localStorage.setItem(STORAGE_KEY, targetLang);
    } catch {
      // Ignore storage block
    }
  }

  const params = new URLSearchParams(location.search);
  params.delete("lang");
  const query = params.toString();
  location.assign(`${dest}${query ? `?${query}` : ""}${location.hash}`);
  return true;
}

async function setLanguage(lang, { persist = false, announce = false } = {}) {
  const normalized = normalizeLang(lang) || "en";
  const baseLang = getStaticLang();

  // Navigate to clean static locale route on explicit picker change, or whenever English
  // is requested on a non-English static route (no standalone en.json exists).
  if ((persist || (normalized === "en" && baseLang !== "en")) && tryStaticLocaleNavigate(normalized, { persist })) {
    return;
  }

  const requestId = ++activeRequestId;

  if (normalized === baseLang) {
    restoreBaseSnapshot();
    commitLanguageState(baseLang, { persist, announce });
    return;
  }

  try {
    const dict = await loadDictionary(normalized);
    if (requestId !== activeRequestId) return; // Superseded by newer selection
    if (!dict) return;
    restoreBaseSnapshot();
    applyDictionary(dict);
    commitLanguageState(normalized, { persist, announce });
  } catch (err) {
    if (requestId !== activeRequestId) return;
    console.error("[i18n]", err);
    // Roll back visible picker and attributes strictly to the last successfully rendered locale
    const select = document.getElementById("lang-select");
    if (select) select.value = appliedLang;
    document.documentElement.lang = appliedLang;
    document.documentElement.dataset.lang = appliedLang;
  }
}

function syncTableLabelsFromDom() {
  for (const [tableId] of TABLE_LABEL_MAPPINGS) {
    const tbl = document.getElementById(tableId);
    if (!tbl) continue;
    tbl.querySelectorAll("thead th").forEach((th, idx) => {
      const text = th.textContent?.trim();
      if (text) tbl.style.setProperty(`--label-${idx + 1}`, JSON.stringify(text));
    });
  }
}

function initI18n() {
  // Capture pristine static DOM snapshot synchronously before other modules mutate dynamic nodes
  captureOriginalSnapshot();
  appliedLang = getStaticLang();

  const initialLang = resolveInitialLang();
  const select = document.getElementById("lang-select");

  if (select) {
    select.value = appliedLang;
    select.addEventListener("change", () => {
      setLanguage(select.value, { persist: true, announce: true });
    });
  }

  if (initialLang !== appliedLang) {
    // Reset lang attributes to currently rendered base DOM until target JSON finishes loading
    document.documentElement.lang = appliedLang;
    document.documentElement.dataset.lang = appliedLang;
    setLanguage(initialLang, { persist: false, announce: false });
  } else {
    document.documentElement.lang = appliedLang;
    document.documentElement.dataset.lang = appliedLang;
    syncTableLabelsFromDom();
    syncInternalLangLinks(appliedLang);
  }

  window.addEventListener("storage", (event) => {
    if (event.key === STORAGE_KEY) {
      const next = normalizeLang(event.newValue) || detectBrowserLang();
      if (next !== appliedLang) {
        setLanguage(next, { persist: false, announce: false });
      }
    }
  });
  window.__ddsGetActiveDict = () => dictCache.get(appliedLang) || null;
  window.__ddsGetByPath = getByPath;
}

initI18n();
