"""Shared site routing, locale, and i18n invariant constants for build & verify scripts."""

from __future__ import annotations

import re

SITE_ORIGIN = "https://dds-solutions.github.io/Bubble-Level-Angle-Tape-Marketing"

LANGS = ["en", "es", "de", "fr", "pt", "it", "nl", "pl", "ja", "ko"]
NON_EN_LANGS = [lang for lang in LANGS if lang != "en"]

OG_LOCALES = {
    "en": "en_US",
    "es": "es_ES",
    "de": "de_DE",
    "fr": "fr_FR",
    "pt": "pt_BR",
    "it": "it_IT",
    "nl": "nl_NL",
    "pl": "pl_PL",
    "ja": "ja_JP",
    "ko": "ko_KR",
}

# (page_key, source_html_path, url_subpath)
PAGES = [
    ("home", "index.html", ""),
    ("guide", "guide/index.html", "guide/"),
    ("privacy", "privacy/index.html", "privacy/"),
    ("support", "support/index.html", "support/"),
    ("academy", "support/academy/index.html", "support/academy/"),
]

I18N_PAGES = [(key, src) for key, src, _ in PAGES] + [("404", "404.html")]
HTML_PAGES = [src for _, src in I18N_PAGES] + ["privacy-policy.html"]

# (data_i18n_attr, target_html_attr)
I18N_ATTR_BINDINGS = [
    ("data-i18n-placeholder", "placeholder"),
    ("data-i18n-aria", "aria-label"),
    ("data-i18n-alt", "alt"),
    ("data-i18n-roledesc", "aria-roledescription"),
    ("data-i18n-template", "data-status-template"),
]

ALLOWED_HTML_TAGS = {"strong", "code", "em", "a"}
SAFE_HREF_RE = re.compile(r"^(https://|\.\.?/|/|#)")
