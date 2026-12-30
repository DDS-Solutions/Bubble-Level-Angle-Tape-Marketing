#!/usr/bin/env python3
"""Automated repository invariant & quality verification gate for CI and local checks."""

from __future__ import annotations

import argparse
import html as html_mod
import json
import os
import re
import subprocess
import sys
import xml.etree.ElementTree as ET
from html.parser import HTMLParser

from site_config import (
    ALLOWED_HTML_TAGS,
    HTML_PAGES,
    I18N_ATTR_BINDINGS,
    I18N_PAGES,
    NON_EN_LANGS as LANGS,
    OG_LOCALES,
    PAGES,
    SAFE_HREF_RE,
    SITE_ORIGIN,
)

BARE_AMP_RE = re.compile(r"&(?!(?:[a-zA-Z][a-zA-Z0-9]{1,31}|#\d{1,7}|#x[0-9a-fA-F]{1,6});)")

errors: list[str] = []


def fail(msg: str) -> None:
    errors.append(msg)


def srgb(c: float) -> float:
    c = c / 255.0
    return c / 12.92 if c <= 0.03928 else ((c + 0.055) / 1.055) ** 2.4


def lum(rgb: tuple[int, int, int]) -> float:
    return 0.2126 * srgb(rgb[0]) + 0.7152 * srgb(rgb[1]) + 0.0722 * srgb(rgb[2])


def contrast(c1: tuple[int, int, int], c2: tuple[int, int, int]) -> float:
    l1, l2 = sorted((lum(c1), lum(c2)), reverse=True)
    return (l1 + 0.05) / (l2 + 0.05)


def blend(fg: tuple[int, int, int], alpha: float, bg: tuple[int, int, int]) -> tuple[int, int, int]:
    return tuple(round(fg[i] * alpha + bg[i] * (1.0 - alpha)) for i in range(3))


def parse_color(val: str) -> tuple[tuple[int, int, int], float]:
    val = val.strip()
    if val.startswith("#"):
        h = val[1:]
        return (int(h[0:2], 16), int(h[2:4], 16), int(h[4:6], 16)), 1.0
    m = re.match(r"rgba?\(\s*(\d+)\s*,\s*(\d+)\s*,\s*(\d+)\s*(?:,\s*([0-9.]+)\s*)?\)", val)
    if not m:
        raise ValueError(f"Unsupported color token: {val}")
    return (int(m.group(1)), int(m.group(2)), int(m.group(3))), float(m.group(4) or 1.0)


def check_js_syntax() -> None:
    js_files = [
        "assets/js/boot.js",
        "assets/js/i18n.js",
        "assets/js/site.js",
        "assets/js/carousel.js",
        "assets/js/gallery.js",
        "assets/js/academy.js",
        "assets/js/academy-sim3d.js",
        "assets/js/academy-sim3d-hud.js",
        "assets/js/academy-sim3d-rigs.js",
        "assets/js/academy-sim3d-craftsman.js",
        "assets/js/academy-sim3d-scenes.js",
        "assets/js/vendor/three.module.min.js",
        "assets/js/redirect-privacy.js",
        "sw.js",
    ]
    for path in js_files:
        if not os.path.isfile(path):
            fail(f"Missing JS file: {path}")
            continue
        res = subprocess.run(["node", "--check", path], capture_output=True, text=True)
        if res.returncode != 0:
            fail(f"JS syntax error in {path}: {res.stderr.strip()}")


def check_css_and_tokens() -> None:
    with open("assets/css/tokens.css", "r", encoding="utf-8") as f:
        tokens_css = f.read()
    if re.search(r"--shadow:\s*light-dark\(", tokens_css):
        fail("tokens.css uses IACVT light-dark() directly on --shadow")

    # Exclude @media (prefers-contrast: more) overrides so checks audit default theme tokens
    default_tokens_css = tokens_css.split("@media (prefers-contrast: more)")[0]
    tok_map = dict(re.findall(r"(--[a-z0-9-]+)\s*:\s*([^;]+);", default_tokens_css))

    with open("design-tokens.json", "r", encoding="utf-8") as f:
        dt = json.load(f)
    for required in ("shadows", "zIndex", "tierBadges"):
        if required not in dt:
            fail(f"design-tokens.json missing top-level section '{required}'")
    if "controlBorder" not in dt.get("themes", {}).get("workshopDark", {}):
        fail("design-tokens.json missing themes.workshopDark.controlBorder")
    if "controlBorder" not in dt.get("themes", {}).get("daylightLight", {}):
        fail("design-tokens.json missing themes.daylightLight.controlBorder")

    def camel_to_kebab(name: str) -> str:
        return re.sub(r"([A-Z])", lambda m: "-" + m.group(1).lower(), name)

    def norm_tok(val: str) -> str:
        return re.sub(r"\s+", "", val.strip().lower())

    token_pairs: list[tuple[str, str]] = []
    for k, obj in dt.get("brand", {}).items():
        token_pairs.append((f"--brand-{camel_to_kebab(k)}", str(obj["$value"])))
    for k, obj in dt.get("themes", {}).get("workshopDark", {}).items():
        token_pairs.append((f"--{camel_to_kebab(k)}-dark", str(obj["$value"])))
    for k, obj in dt.get("themes", {}).get("daylightLight", {}).items():
        token_pairs.append((f"--{camel_to_kebab(k)}-light", str(obj["$value"])))
    for k, obj in dt.get("themes", {}).get("highContrastAndroid", {}).items():
        token_pairs.append((f"--android-hc-{camel_to_kebab(k)}", str(obj["$value"])))
    for k, obj in dt.get("themes", {}).get("colorblindSafeAndroid", {}).items():
        token_pairs.append((f"--android-cb-{camel_to_kebab(k)}", str(obj["$value"])))
    for k, css_k in (("fontDisplay", "--font-display"), ("fontSans", "--font-sans"), ("fontMono", "--font-mono")):
        if k in dt.get("typography", {}):
            token_pairs.append((css_k, str(dt["typography"][k]["$value"])))
    for k, obj in dt.get("radii", {}).items():
        token_pairs.append((f"--radius-{camel_to_kebab(k)}", str(obj["$value"])))
    for k, obj in dt.get("zIndex", {}).items():
        token_pairs.append((f"--z-{camel_to_kebab(k)}", str(obj["$value"])))
    for k, obj in dt.get("motion", {}).items():
        css_k = "--ease-standard" if k == "easeStandard" else f"--duration-{camel_to_kebab(k)}"
        token_pairs.append((css_k, str(obj["$value"])))

    for css_var, json_val in token_pairs:
        css_val = tok_map.get(css_var)
        if css_val is None:
            fail(f"tokens.css missing '{css_var}' mirrored in design-tokens.json")
        elif norm_tok(css_val) != norm_tok(json_val):
            fail(f"Token drift on '{css_var}': tokens.css='{css_val.strip()}' vs design-tokens.json='{json_val}'")

    for css_path in ("assets/css/styles.css", "assets/css/academy.css"):
        with open(css_path, "r", encoding="utf-8") as f:
            css_text = f.read()
        non_print = css_text.split("@media print")[0]
        if "color-mix(" in non_print:
            fail(f"{css_path} contains unfallback'd color-mix() in non-print rules")
        if "rgba(" in non_print:
            fail(f"{css_path} contains raw rgba() outside tokens.css")
        hexes = re.findall(r"#[0-9a-fA-F]{3,8}\b", non_print)
        if hexes:
            fail(f"{css_path} contains raw hex colors outside @media print: {hexes}")
        if css_path == "assets/css/styles.css" and "@supports (animation-timeline: scroll(self inline))" not in css_text:
            fail("styles.css missing @supports guard around scroll(self inline)")

    # WCAG 2.2 AA contrast verification directly against live tokens.css values
    def rgb_of(name: str, bg: tuple[int, int, int] | None = None) -> tuple[int, int, int]:
        rgb, a = parse_color(tok_map[name])
        return blend(rgb, a, bg) if (a < 1.0 and bg is not None) else rgb

    text_checks = [
        ("Light primary text on --bg", "--text-light", "--bg-light", 7.0),
        ("Dark primary text on --bg", "--text-dark", "--bg-dark", 7.0),
        ("Light muted text on --bg", "--text-muted-light", "--bg-light", 4.5),
        ("Dark muted text on --bg", "--text-muted-dark", "--bg-dark", 4.5),
        ("Light accent on --pill-accent-bg", "--accent-light", "--pill-accent-bg-light", 4.5),
        ("Light safe on --pill-safe-bg", "--safe-light", "--pill-safe-bg-light", 4.5),
        ("Light target on --pill-target-bg", "--target-light", "--pill-target-bg-light", 4.5),
        ("Light warning on --pill-warning-bg", "--warning-light", "--pill-warning-bg-light", 4.5),
        ("Dark accent on --pill-accent-bg", "--accent-dark", "--pill-accent-bg-dark", 4.5),
        ("Dark safe on --pill-safe-bg", "--safe-dark", "--pill-safe-bg-dark", 4.5),
        ("Dark target on --pill-target-bg", "--target-dark", "--pill-target-bg-dark", 4.5),
        ("Dark warning on --pill-warning-bg", "--warning-dark", "--pill-warning-bg-dark", 4.5),
        ("CTA dark button rest", "--on-accent-dark", "--accent-dark", 4.5),
        ("CTA dark button hover", "--on-accent-dark", "--accent-hover-dark", 4.5),
        ("Overlay Free badge text", "--on-accent-light", "--overlay-free-bg", 4.5),
        ("Overlay Freemium badge text", "--on-accent-light", "--overlay-freemium-bg", 4.5),
        ("Overlay Pro badge text", "--on-accent-light", "--overlay-pro-bg", 4.5),
    ]
    for label, fg_tok, bg_tok, minimum in text_checks:
        bg_rgb = rgb_of(bg_tok)
        fg_rgb = rgb_of(fg_tok, bg_rgb)
        ratio = contrast(fg_rgb, bg_rgb)
        if ratio < minimum:
            fail(f"WCAG FAIL [{label}]: {ratio:.2f}:1 < {minimum:.1f}:1")

    border_checks = [
        ("Light control-border on --surface", "--control-border-light", "--surface-light"),
        ("Light control-border on --bg", "--control-border-light", "--bg-light"),
        ("Light control-border on --bg-alt", "--control-border-light", "--bg-alt-light"),
        ("Dark control-border on --bg", "--control-border-dark", "--bg-dark"),
        ("Dark control-border on --surface", "--control-border-dark", "--surface-dark"),
        ("Dark control-border on --surface-elevated", "--control-border-dark", "--surface-elevated-dark"),
        ("CTA ghost border on banner", "--cta-ghost-border", "--cta-banner-end"),
    ]
    for label, fg_tok, bg_tok in border_checks:
        bg_rgb = rgb_of(bg_tok)
        fg_rgb = rgb_of(fg_tok, bg_rgb)
        ratio = contrast(fg_rgb, bg_rgb)
        if ratio < 3.0:
            fail(f"WCAG 1.4.11 FAIL [{label}]: {ratio:.2f}:1 < 3.0:1")


class HtmlAuditor(HTMLParser):
    def __init__(self, path: str, root_dir: str):
        super().__init__(convert_charrefs=False)
        self.path = path
        self.root_dir = root_dir
        self.ids: set[str] = set()
        self.local_anchors: list[str] = []
        self.local_refs: list[str] = []
        self.cross_fragments: list[tuple[str, str]] = []
        self.has_csp = False
        self.has_referrer = False
        self.og_locale: str | None = None
        self.static_lang: str | None = None
        self.jsonld_objects: list[dict] = []
        self.in_jsonld = False
        self.jsonld_buf: list[str] = []
        self.button_depth = 0
        self.i18n_keys: dict[str, str] = {}
        self.bound_attrs: list[tuple[str, str, str, str | None]] = []
        self.in_select = False

    def handle_starttag(self, tag: str, attrs: list[tuple[str, str | None]]) -> None:
        ad = dict(attrs)
        if tag == "html":
            self.static_lang = ad.get("data-static-lang")
        if "id" in ad and ad["id"]:
            if ad["id"] in self.ids:
                fail(f"{self.path}: duplicate id='{ad['id']}'")
            self.ids.add(ad["id"])
        if "style" in ad:
            fail(f"{self.path}: inline style attribute on <{tag}>")
        if tag == "select":
            self.in_select = True
        if tag == "button" and not self.in_select:
            if self.button_depth > 0:
                fail(f"{self.path}: nested <button>")
            if ad.get("aria-hidden") == "true":
                fail(f"{self.path}: interactive <button> marked aria-hidden='true'")
            self.button_depth += 1
        if tag == "meta":
            if (ad.get("http-equiv") or "").lower() == "content-security-policy":
                self.has_csp = True
            if (ad.get("name") or "").lower() == "referrer":
                self.has_referrer = True
            if (ad.get("property") or "").lower() == "og:locale":
                self.og_locale = ad.get("content")
            if (ad.get("property") or "").lower() == "og:image" or (ad.get("name") or "").lower() == "twitter:image":
                img_url = (ad.get("content") or "").strip()
                prefix = f"{SITE_ORIGIN}/"
                if img_url.startswith(prefix):
                    rel_img = img_url.removeprefix(prefix).split("#")[0].split("?")[0]
                    self.local_refs.append(os.path.normpath(os.path.join(self.root_dir, rel_img)))
        if tag == "script":
            stype = (ad.get("type") or "").strip().lower()
            if stype == "application/ld+json":
                self.in_jsonld = True
                self.jsonld_buf = []
            elif "src" not in ad:
                fail(f"{self.path}: inline executable <script> violates strict script-src 'self'")

        for attr in ("src", "href", "data-photo", "data-screen"):
            val = ad.get(attr)
            if not val:
                continue
            if "fonts.googleapis.com" in val or "fonts.gstatic.com" in val or "unpkg.com" in val:
                fail(f"{self.path}: disallowed third-party URL {val}")
            if "play.google.com/store/apps/details" in val:
                fail(f"{self.path}: live link to unpublished Play Store URL {val}")
            if val.startswith(("https://", "http://", "mailto:", "tel:", "data:")):
                continue
            if val.startswith("#"):
                self.local_anchors.append(val[1:])
                continue
            if val.startswith("/Bubble-Level-Angle-Tape-Marketing/"):
                trimmed = val.removeprefix("/Bubble-Level-Angle-Tape-Marketing/")
                frag = trimmed.split("#", 1)[1] if "#" in trimmed else ""
                rel = trimmed.split("#")[0].split("?")[0]
                target = os.path.normpath(os.path.join(self.root_dir, rel or "index.html"))
                self.local_refs.append(target)
                if frag:
                    self.cross_fragments.append((target, frag))
                continue
            frag = val.split("#", 1)[1] if "#" in val else ""
            clean = val.split("#")[0].split("?")[0]
            if clean:
                base_dir = os.path.dirname(self.path)
                target = os.path.normpath(os.path.join(base_dir, clean))
                self.local_refs.append(target)
                if frag:
                    self.cross_fragments.append((target, frag))

        if "srcset" in ad and ad["srcset"]:
            base_dir = os.path.dirname(self.path)
            for item in ad["srcset"].split(","):
                tok = item.strip().split()
                if tok:
                    self.local_refs.append(os.path.normpath(os.path.join(base_dir, tok[0])))

        for da, kind in (
            ("data-i18n", "text"),
            ("data-i18n-html", "html"),
            *((attr, "text") for attr, _ in I18N_ATTR_BINDINGS),
        ):
            if da in ad and ad[da]:
                self.i18n_keys[ad[da]] = kind
        for da, ta in I18N_ATTR_BINDINGS:
            if da in ad and ad[da]:
                self.bound_attrs.append((da, ad[da], ta, ad.get(ta)))

    def handle_endtag(self, tag: str) -> None:
        if tag == "select":
            self.in_select = False
        if tag == "button" and not self.in_select and self.button_depth > 0:
            self.button_depth -= 1
        if tag == "script" and self.in_jsonld:
            self.in_jsonld = False
            raw = "".join(self.jsonld_buf).strip()
            try:
                parsed = json.loads(raw)
                if isinstance(parsed, dict):
                    self.jsonld_objects.append(parsed)
            except json.JSONDecodeError as exc:
                fail(f"{self.path}: invalid JSON-LD: {exc}")

    def handle_data(self, data: str) -> None:
        if self.in_jsonld:
            self.jsonld_buf.append(data)


def audit_html_file(path: str, root_dir: str = ".") -> HtmlAuditor:
    aud = HtmlAuditor(path, root_dir)
    with open(path, "r", encoding="utf-8") as f:
        aud.feed(f.read())
    if not aud.has_csp:
        fail(f"{path}: missing Content-Security-Policy meta tag")
    if not aud.has_referrer:
        fail(f"{path}: missing Referrer-Policy meta tag")
    for anchor in aud.local_anchors:
        if anchor and anchor not in aud.ids:
            fail(f"{path}: broken local anchor #{anchor}")
    for ref in aud.local_refs:
        target = os.path.join(ref, "index.html") if os.path.isdir(ref) else ref
        if not os.path.isfile(target):
            fail(f"{path}: missing referenced local file '{ref}'")
    return aud


def flatten(obj: dict, prefix: str = "") -> dict[str, str]:
    out: dict[str, str] = {}
    for k, v in obj.items():
        nk = f"{prefix}.{k}" if prefix else k
        if isinstance(v, dict):
            out.update(flatten(v, nk))
        elif isinstance(v, str):
            out[nk] = v
    return out


class SnippetValidator(HTMLParser):
    def __init__(self, loc: str, key: str):
        super().__init__(convert_charrefs=False)
        self.loc = loc
        self.key = key
        self.stack: list[str] = []

    def handle_starttag(self, tag: str, attrs: list[tuple[str, str | None]]) -> None:
        t = tag.lower()
        if t not in ALLOWED_HTML_TAGS:
            fail(f"{self.loc}.json [{self.key}]: disallowed HTML tag <{tag}>")
        ad = dict(attrs)
        for ak in ad:
            if ak.lower().startswith("on") or ak.lower() == "style":
                fail(f"{self.loc}.json [{self.key}]: disallowed attribute '{ak}'")
            if t != "a" or ak.lower() not in ("href", "rel"):
                fail(f"{self.loc}.json [{self.key}]: unexpected attribute '{ak}' on <{tag}>")
        if t == "a":
            href = (ad.get("href") or "").strip()
            if not SAFE_HREF_RE.match(href):
                fail(f"{self.loc}.json [{self.key}]: unsafe href '{href}'")
            if href.startswith("https://") and ad.get("rel") != "noopener noreferrer":
                fail(f"{self.loc}.json [{self.key}]: external link missing rel='noopener noreferrer'")
        self.stack.append(t)

    def handle_endtag(self, tag: str) -> None:
        t = tag.lower()
        if not self.stack or self.stack[-1] != t:
            fail(f"{self.loc}.json [{self.key}]: mismatched closing tag </{tag}>")
        else:
            self.stack.pop()


def check_i18n(expected_kinds: dict[str, str]) -> None:
    expected_keys = set(expected_kinds.keys()) | {"home.carousel.of"}
    for page, _ in I18N_PAGES:
        expected_keys.add(f"meta.{page}.title")
        if page != "404":
            expected_keys.add(f"meta.{page}.description")

    required_placeholders = {
        "guide.searchStatus": {"{n}", "{total}", "{q}"},
        "home.gallery.countTemplate": {"{n}", "{total}"},
        "academy.progressTpl": {"{n}", "{total}"},
        "academy.filterStatusTpl": {"{n}", "{total}"},
        "academy.sim.auxUnitTpl": {"{u}"},
        "academy.sim.auxGuideTpl": {"{g}"},
        "academy.sim.auxDwellTpl": {"{d}"},
        "academy.sim.auxThemeTpl": {"{t}"},
        "academy.sim.c8HoldTpl": {"{d}"},
        "a11y.zoomScreenTpl": {"{feature}"},
    }

    for lang in LANGS:
        path = f"assets/i18n/{lang}.json"
        with open(path, "r", encoding="utf-8") as f:
            data = json.load(f)
        flat = flatten(data)
        keys = set(flat.keys())
        missing = sorted(expected_keys - keys)
        extra = sorted(keys - expected_keys)
        if missing:
            fail(f"{path}: missing {len(missing)} keys: {missing[:10]}")
        if extra:
            fail(f"{path}: extra/unused {len(extra)} keys: {extra[:10]}")

        slides = data.get("home", {}).get("carousel", {}).get("slides", [])
        if not isinstance(slides, list) or len(slides) != 10:
            fail(f"{path}: expected 10 carousel slides, found {len(slides) if isinstance(slides, list) else type(slides)}")

        for k, val in flat.items():
            kind = expected_kinds.get(k, "text")
            if kind == "html":
                if BARE_AMP_RE.search(val):
                    fail(f"{path} [{k}]: unescaped bare '&' in HTML translation")
                sv = SnippetValidator(lang, k)
                sv.feed(val)
                if sv.stack:
                    fail(f"{path} [{k}]: unclosed tag(s) {sv.stack}")
            else:
                if re.search(r"<[a-zA-Z/][^>]*>", val):
                    fail(f"{path} [{k}]: unexpected HTML tag in plain-text key")
            if k in required_placeholders:
                for ph in required_placeholders[k]:
                    if ph not in val:
                        fail(f"{path} [{k}]: missing placeholder {ph}")

        # Guard against regressed factual bugs
        u3_pro = flat.get("home.gallery.u3Pro", "").lower()
        if any(bad in u3_pro for bad in ("unlimited history", "unbegrenzt", "ilimitado")):
            fail(f"{path} [home.gallery.u3Pro]: claims unlimited history instead of 100 entries")


def verify_cross_fragments(auditors: dict[str, HtmlAuditor]) -> None:
    for src_path, aud in auditors.items():
        for ref, frag in aud.cross_fragments:
            target = os.path.normpath(os.path.join(ref, "index.html")) if os.path.isdir(ref) else os.path.normpath(ref)
            target_aud = auditors.get(target)
            if target_aud is not None and frag not in target_aud.ids:
                fail(f"{src_path}: broken cross-file anchor '{ref}#{frag}' (id '{frag}' not found in {target})")


def check_built_site(out_dir: str) -> None:
    locale_dicts: dict[str, dict[str, str]] = {}
    for lang in LANGS:
        with open(f"assets/i18n/{lang}.json", "r", encoding="utf-8") as f:
            locale_dicts[lang] = flatten(json.load(f))

    built_auditors: dict[str, HtmlAuditor] = {}
    for lang in ["en"] + LANGS:
        for _, sub, _ in PAGES:
            p = os.path.join(out_dir, sub) if lang == "en" else os.path.join(out_dir, lang, sub)
            if not os.path.isfile(p):
                fail(f"Built page missing: {p}")
                continue
            aud = audit_html_file(p, root_dir=out_dir)
            built_auditors[os.path.normpath(p)] = aud
            if aud.static_lang != lang:
                fail(f"{p}: expected data-static-lang='{lang}', got '{aud.static_lang}'")
            if aud.og_locale != OG_LOCALES.get(lang):
                fail(f"{p}: expected og:locale='{OG_LOCALES.get(lang)}', got '{aud.og_locale}'")
            if lang != "en":
                flat = locale_dicts[lang]
                for key in aud.i18n_keys:
                    if key not in flat:
                        fail(f"{p}: corrupted or unknown data-i18n* key '{key}'")
                for da, key, ta, actual in aud.bound_attrs:
                    expected = flat.get(key)
                    if expected is not None and html_mod.unescape(actual or "") != expected:
                        fail(f"{p}: {ta} for {da}='{key}' was not localized")
                expected_root = f"{SITE_ORIGIN}/{lang}/"
                for obj in aud.jsonld_objects:
                    if obj.get("@type") == "SoftwareApplication" and obj.get("url") != expected_root:
                        fail(f"{p}: SoftwareApplication JSON-LD url not localized ({obj.get('url')})")
                    if obj.get("@type") == "BreadcrumbList":
                        items = obj.get("itemListElement") or []
                        if items and items[0].get("item") != expected_root:
                            fail(f"{p}: BreadcrumbList JSON-LD root url not localized ({items[0].get('item')})")
                    if obj.get("@type") == "Course":
                        if obj.get("inLanguage") != lang:
                            fail(f"{p}: Course JSON-LD inLanguage expected '{lang}', got '{obj.get('inLanguage')}'")
                        if obj.get("url") != f"{expected_root}support/academy/":
                            fail(f"{p}: Course JSON-LD url not localized ({obj.get('url')})")
                    if obj.get("@type") == "HowTo":
                        if obj.get("name") == "How to Calibrate Out a Phone Camera Bump Using 2-Step 180-Degree Reversal":
                            fail(f"{p}: HowTo JSON-LD name was not localized")

    verify_cross_fragments(built_auditors)

    # Sanity-check minified staged CSS (non-empty & balanced braces) and compacted i18n JSONs
    built_css_dir = os.path.join(out_dir, "assets", "css")
    for fname in ("fonts.css", "tokens.css", "styles.css", "academy.css"):
        cp = os.path.join(built_css_dir, fname)
        if not os.path.isfile(cp):
            fail(f"Missing staged CSS: {cp}")
            continue
        txt = open(cp, "r", encoding="utf-8").read()
        if not txt.strip():
            fail(f"Staged CSS is empty: {cp}")
        if txt.count("{") != txt.count("}"):
            fail(f"Staged CSS has unbalanced braces: {cp} ({txt.count('{')} vs {txt.count('}')})")

    for lang in LANGS:
        if lang == "en":
            continue
        jp = os.path.join(out_dir, "assets", "i18n", f"{lang}.json")
        try:
            with open(jp, "r", encoding="utf-8") as f:
                json.load(f)
        except Exception as exc:
            fail(f"Staged compacted i18n JSON invalid ({jp}): {exc}")

    sm_path = os.path.join(out_dir, "sitemap.xml")
    if not os.path.isfile(sm_path):
        fail(f"Missing {sm_path}")
    else:
        tree = ET.parse(sm_path)
        urls = tree.findall("{http://www.sitemaps.org/schemas/sitemap/0.9}url")
        if len(urls) != 50:
            fail(f"{sm_path}: expected 50 <url> entries, found {len(urls)}")


def check_sw_and_routing() -> None:
    with open("sw.js", "r", encoding="utf-8") as f:
        sw_src = f.read()
    m = re.search(r"const\s+PRECACHE_URLS\s*=\s*\[(.*?)\];", sw_src, re.S)
    if not m:
        fail("sw.js missing PRECACHE_URLS array")
    else:
        precached_set: set[str] = set()
        for url in re.findall(r'"([^"]+)"', m.group(1)):
            rel = url.removeprefix("./")
            target = os.path.join(rel, "index.html") if (not rel or rel.endswith("/")) else rel
            if not os.path.isfile(target):
                fail(f"sw.js PRECACHE_URLS references missing file: {url} -> {target}")
            else:
                precached_set.add(os.path.normpath(target))
        # Ensure local stylesheets referenced by precached HTML routes are also precached for offline parity
        for p_target in sorted(precached_set):
            if not p_target.endswith(".html"):
                continue
            html_src = open(p_target, "r", encoding="utf-8").read()
            base_dir = os.path.dirname(p_target)
            for href in re.findall(r'<link\b[^>]*rel="stylesheet"[^>]*href="([^"]+)"', html_src):
                clean = href.split("?")[0].split("#")[0]
                css_norm = os.path.normpath(os.path.join(base_dir, clean))
                if css_norm not in precached_set:
                    fail(f"sw.js PRECACHE_URLS caches '{p_target}' but omits its stylesheet '{css_norm}'")

    with open("assets/js/i18n.js", "r", encoding="utf-8") as f:
        i18n_src = f.read()
    for page_key, _, _ in PAGES:
        if page_key != "home" and f'"{page_key}"' not in i18n_src:
            fail(f"assets/js/i18n.js missing static locale routing handling for page='{page_key}'")


def main() -> int:
    parser = argparse.ArgumentParser()
    parser.add_argument("--check-built", metavar="DIR", help="Also verify staged output directory")
    args = parser.parse_args()

    check_js_syntax()
    check_css_and_tokens()
    check_sw_and_routing()

    expected_kinds: dict[str, str] = {}
    source_auditors: dict[str, HtmlAuditor] = {}
    for path in HTML_PAGES:
        aud = audit_html_file(path, root_dir=".")
        source_auditors[os.path.normpath(path)] = aud
        expected_kinds.update(aud.i18n_keys)
    verify_cross_fragments(source_auditors)

    check_i18n(expected_kinds)

    with open("manifest.webmanifest", "r", encoding="utf-8") as f:
        mf = json.load(f)
    if mf.get("theme_color") != "#0e1014":
        fail(f"manifest.webmanifest theme_color expected #0e1014, got {mf.get('theme_color')}")
    if not any("maskable" in ic.get("purpose", "") for ic in mf.get("icons", [])):
        fail("manifest.webmanifest missing maskable icon")

    if args.check_built:
        check_built_site(args.check_built)

    if errors:
        print(f"VERIFICATION FAILED ({len(errors)} issue(s)):", file=sys.stderr)
        for e in errors:
            print(f"  - {e}", file=sys.stderr)
        return 1

    print("ALL VERIFICATION CHECKS PASSED (0 errors).")
    return 0


if __name__ == "__main__":
    sys.exit(main())
