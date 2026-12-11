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
  if (staticLang) return staticLang;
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
  if (normalizeLang(document.documentElement.dataset.staticLang)) {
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
  if (normalizeLang(document.documentElement.dataset.staticLang)) return;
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

  const placeholders = [];
  document.querySelectorAll("[data-i18n-placeholder]").forEach((el) => {
    placeholders.push([el, el.getAttribute("placeholder") || ""]);
  });

  const arias = [];
  document.querySelectorAll("[data-i18n-aria]").forEach((el) => {
    arias.push([el, el.getAttribute("aria-label") || ""]);
  });

  const alts = [];
  document.querySelectorAll("[data-i18n-alt]").forEach((el) => {
    alts.push([el, el.getAttribute("alt") || ""]);
  });

  const roleDescs = [];
  document.querySelectorAll("[data-i18n-roledesc]").forEach((el) => {
    roleDescs.push([el, el.getAttribute("aria-roledescription") || ""]);
  });

  const templates = [];
  document.querySelectorAll("[data-i18n-template]").forEach((el) => {
    templates.push([el, el.dataset.statusTemplate || ""]);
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
    lang: getStaticLang(),
    title: document.title,
    description: metaDesc ? metaDesc.getAttribute("content") || "" : "",
    textNodes,
    htmlNodes,
    placeholders,
    arias,
    alts,
    roleDescs,
    templates,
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
  for (const [el, val] of originalSnapshot.placeholders) el.setAttribute("placeholder", val);
  for (const [el, val] of originalSnapshot.arias) el.setAttribute("aria-label", val);
  for (const [el, val] of originalSnapshot.alts) el.setAttribute("alt", val);
  for (const [el, val] of originalSnapshot.roleDescs) el.setAttribute("aria-roledescription", val);
  for (const [el, val] of originalSnapshot.templates) el.dataset.statusTemplate = val;
  for (const [el, s] of originalSnapshot.slides) {
    el.dataset.screenTitle = s.title;
    el.dataset.screenDesc = s.desc;
    el.dataset.markerName = s.marker;
    if (s.aria) el.setAttribute("aria-label", s.aria);
  }

  for (const tableId of ["tier-comparison-table", "shortcuts-table", "competitor-table"]) {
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

  document.querySelectorAll("[data-i18n-placeholder]").forEach((el) => {
    const val = getByPath(dict, el.dataset.i18nPlaceholder);
    if (typeof val === "string") el.setAttribute("placeholder", val);
  });

  document.querySelectorAll("[data-i18n-aria]").forEach((el) => {
    const val = getByPath(dict, el.dataset.i18nAria);
    if (typeof val === "string") el.setAttribute("aria-label", val);
  });

  document.querySelectorAll("[data-i18n-alt]").forEach((el) => {
    const val = getByPath(dict, el.dataset.i18nAlt);
    if (typeof val === "string") el.setAttribute("alt", val);
  });

  document.querySelectorAll("[data-i18n-roledesc]").forEach((el) => {
    const val = getByPath(dict, el.dataset.i18nRoledesc);
    if (typeof val === "string") el.setAttribute("aria-roledescription", val);
  });

  document.querySelectorAll("[data-i18n-template]").forEach((el) => {
    const val = getByPath(dict, el.dataset.i18nTemplate);
    if (typeof val === "string") el.dataset.statusTemplate = val;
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
  const tableMappings = [
    ["tier-comparison-table", ["home.table.col1", "home.table.col2", "home.table.col3"]],
    ["shortcuts-table", ["guide.thControl", "guide.thTap", "guide.thLong"]],
    ["competitor-table", ["home.compare.col1", "home.compare.col2", "home.compare.col3", "home.compare.col4"]]
  ];
  for (const [tableId, keys] of tableMappings) {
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
    if (!normalizeLang(document.documentElement.dataset.staticLang)) {
      const url = new URL(location.href);
      if (lang === "en") {
        url.searchParams.delete("lang");
      } else {
        url.searchParams.set("lang", lang);
      }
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

function tryStaticLocaleNavigate(targetLang) {
  const staticLang = normalizeLang(document.documentElement.dataset.staticLang);
  if (!staticLang || targetLang === staticLang) return false;
  try {
    localStorage.setItem(STORAGE_KEY, targetLang);
  } catch {
    // Ignore storage block
  }
  const marker = `/${staticLang}/`;
  const idx = location.pathname.indexOf(marker);
  if (idx === -1) return false;
  const prefix = location.pathname.slice(0, idx);
  const rest = location.pathname.slice(idx + marker.length);
  const dest = targetLang === "en" ? `${prefix}/${rest}` : `${prefix}/${targetLang}/${rest}`;
  const params = new URLSearchParams(location.search);
  params.delete("lang");
  const query = params.toString();
  location.assign(`${dest}${query ? `?${query}` : ""}${location.hash}`);
  return true;
}

async function setLanguage(lang, { persist = false, announce = false } = {}) {
  const normalized = normalizeLang(lang) || "en";
  if (persist && tryStaticLocaleNavigate(normalized)) {
    return;
  }

  const requestId = ++activeRequestId;
  const baseLang = getStaticLang();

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
  for (const tableId of ["tier-comparison-table", "shortcuts-table", "competitor-table"]) {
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
}

initI18n();
