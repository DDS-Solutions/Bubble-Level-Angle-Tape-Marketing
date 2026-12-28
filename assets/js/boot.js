/**
 * DDS Level: Angle & Tape — Synchronous Pre-Paint Bootstrap
 * Runs synchronously in <head> (external file for strict script-src 'self' CSP):
 * 1. Applies saved theme via <meta name="color-scheme">, data-color-scheme, and theme-color.
 * 2. Resolves initial language cleanly even if localStorage throws SecurityError.
 * 3. Adds desktop boot-wide nav hint to prevent mobile Menu -> inline nav paint flash.
 */
(() => {
  const root = document.documentElement;
  // Intentionally mirrors SUPPORTED_LANGS and STORAGE_KEY ("dds-lang") in i18n.js
  // so this <head> script runs synchronously before paint with zero module delay.
  const supported = ["en", "es", "de", "fr", "pt", "it", "nl", "pl", "ja", "ko"];
  const pick = (value) => {
    if (!value) return null;
    const base = String(value).trim().toLowerCase().split(/[-_]/)[0];
    return supported.includes(base) ? base : null;
  };

  // 1. Theme bootstrap (isolated storage read)
  let savedScheme = null;
  try {
    savedScheme = localStorage.getItem("color-scheme");
  } catch {
    savedScheme = null;
  }

  if (savedScheme === "dark" || savedScheme === "light") {
    root.dataset.colorScheme = savedScheme;
    const csMeta = document.querySelector('meta[name="color-scheme"]');
    if (csMeta) csMeta.content = savedScheme;
    const themeColor = savedScheme === "dark" ? "#0e1014" : "#f4f6f9";
    const tcMetas = document.querySelectorAll('meta[name="theme-color"]');
    tcMetas.forEach((meta, idx) => {
      if (idx === 0) {
        meta.removeAttribute("media");
        meta.content = themeColor;
      } else {
        meta.remove();
      }
    });
  }

  // 2. Language bootstrap (storage read isolated so blocked cookies never skip ?lang= or navigator)
  const staticLang = pick(root.dataset.staticLang);
  let qpLang = null;
  try {
    qpLang = pick(new URLSearchParams(location.search).get("lang"));
  } catch {
    qpLang = null;
  }

  let savedLang = null;
  try {
    savedLang = pick(localStorage.getItem("dds-lang"));
  } catch {
    savedLang = null;
  }

  let navLang = null;
  try {
    const navs =
      Array.isArray(navigator.languages) && navigator.languages.length > 0
        ? navigator.languages
        : [navigator.language || "en"];
    for (const candidate of navs) {
      navLang = pick(candidate);
      if (navLang) break;
    }
  } catch {
    navLang = null;
  }

  const lang = qpLang || (staticLang && staticLang !== "en" ? staticLang : null) || savedLang || navLang || "en";
  root.lang = lang;
  root.dataset.lang = lang;

  // 3. Pre-paint wide navbar hint (replaced once site.js ResizeObserver measures exact fit)
  if (window.innerWidth >= 1080) {
    root.classList.add("boot-wide");
  }
})();
