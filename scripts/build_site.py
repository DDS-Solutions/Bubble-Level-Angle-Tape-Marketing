#!/usr/bin/env python3
"""Stage public GitHub Pages site into _site/ with pre-rendered localized routes & hreflang."""

from __future__ import annotations

import html as html_mod
import json
import os
import re
import shutil
from datetime import date

SITE_ORIGIN = "https://dds-solutions.github.io/Bubble-Level-Angle-Tape-Marketing"
OUT_DIR = "_site"
LANGS = ["en", "es", "de", "fr", "pt", "it", "nl", "pl", "ja", "ko"]
PAGES = [
    ("home", "index.html", ""),
    ("guide", "guide/index.html", "guide/"),
    ("privacy", "privacy/index.html", "privacy/"),
    ("support", "support/index.html", "support/"),
]
ROOT_FILES = [
    "404.html",
    "privacy-policy.html",
    "manifest.webmanifest",
    "robots.txt",
    ".nojekyll",
    "sw.js",
]
ALLOWED_TAGS = {"strong", "code", "em", "a"}


def get_by_path(data: dict, path: str):
    cur = data
    for part in path.split("."):
        if isinstance(cur, dict) and part in cur:
            cur = cur[part]
        else:
            return None
    return cur


def esc_text(val: str) -> str:
    return html_mod.escape(val, quote=False)


def esc_attr(val: str) -> str:
    return html_mod.escape(val, quote=True)


def build_hreflang_block(subpath: str) -> str:
    lines = []
    for code in LANGS:
        href = f"{SITE_ORIGIN}/{subpath}" if code == "en" else f"{SITE_ORIGIN}/{code}/{subpath}"
        lines.append(f'  <link rel="alternate" hreflang="{code}" href="{href}">')
    lines.append(f'  <link rel="alternate" hreflang="x-default" href="{SITE_ORIGIN}/{subpath}">')
    return "\n".join(lines)


def inject_canonical_and_hreflang(doc: str, lang: str, subpath: str) -> str:
    canonical = f"{SITE_ORIGIN}/{subpath}" if lang == "en" else f"{SITE_ORIGIN}/{lang}/{subpath}"
    hreflang = build_hreflang_block(subpath)
    doc = re.sub(
        r'<link rel="canonical" href="[^"]+">',
        f'<link rel="canonical" href="{canonical}">\n{hreflang}',
        doc,
        count=1,
    )
    doc = re.sub(
        r'<meta property="og:url" content="[^"]+">',
        f'<meta property="og:url" content="{canonical}">',
        doc,
        count=1,
    )
    return doc


def prefix_relative_assets(doc: str) -> str:
    """Shift asset-only relative paths up one directory for _site/{lang}/... routes."""

    def shift_url(url: str) -> str:
        if url.startswith(("assets/", "manifest.webmanifest", "sw.js")):
            return "../" + url
        if url.startswith(("../assets/", "../manifest.webmanifest", "../sw.js")):
            return "../" + url
        return url

    def repl_attr(m: re.Match) -> str:
        attr, val = m.group(1), m.group(2)
        return f'{attr}="{shift_url(val)}"'

    doc = re.sub(
        r'\b(src|href|data-i18n-base|data-sw-path|data-photo|data-screen)="([^"]+)"',
        repl_attr,
        doc,
    )

    def repl_srcset(m: re.Match) -> str:
        parts = []
        for item in m.group(1).split(","):
            seg = item.strip()
            if not seg:
                continue
            tokens = seg.split()
            tokens[0] = shift_url(tokens[0])
            parts.append(" ".join(tokens))
        return f'srcset="{", ".join(parts)}"'

    doc = re.sub(r'\bsrcset="([^"]+)"', repl_srcset, doc)
    return doc


def replace_element_inner(doc: str, attr_name: str, dictionary: dict, is_html: bool) -> str:
    """Replace inner content of leaf/inline elements annotated with data-i18n or data-i18n-html."""
    tag_re = re.compile(
        rf'(<([a-zA-Z][a-zA-Z0-9]*)\b[^>]*\b{attr_name}="([^"]+)"[^>]*>)',
        re.S,
    )
    out = []
    pos = 0
    for m in tag_re.finditer(doc):
        if m.start() < pos:
            continue
        open_tag, tag_name, key = m.group(1), m.group(2).lower(), m.group(3)
        val = get_by_path(dictionary, key)
        if not isinstance(val, str):
            continue
        # Walk forward tracking matching nested tags of the same tag_name
        scan = m.end()
        depth = 1
        nested_re = re.compile(rf"<(/?){re.escape(tag_name)}\b[^>]*>", re.I)
        end_start = None
        end_stop = None
        for nm in nested_re.finditer(doc, scan):
            if nm.group(1) == "/":
                depth -= 1
                if depth == 0:
                    end_start, end_stop = nm.start(), nm.end()
                    break
            elif not nm.group(0).endswith("/>"):
                depth += 1
        if end_start is None:
            continue
        out.append(doc[pos : m.end()])
        out.append(val if is_html else esc_text(val))
        out.append(doc[end_start:end_stop])
        pos = end_stop
    out.append(doc[pos:])
    return "".join(out)


def replace_attr_binding(doc: str, data_attr: str, target_attr: str, dictionary: dict) -> str:
    tag_re = re.compile(rf'<[a-zA-Z][^>]*\b{data_attr}="([^"]+)"[^>]*>', re.S)

    def repl(m: re.Match) -> str:
        tag = m.group(0)
        key = m.group(1)
        val = get_by_path(dictionary, key)
        if not isinstance(val, str):
            return tag
        escaped = esc_attr(val)
        if re.search(rf'\b{target_attr}="[^"]*"', tag):
            return re.sub(
                rf'\b{target_attr}="[^"]*"',
                lambda _: f'{target_attr}="{escaped}"',
                tag,
                count=1,
            )
        return tag[:-1] + f' {target_attr}="{escaped}">'

    return tag_re.sub(repl, doc)


def localize_html(doc: str, page: str, lang: str, subpath: str, dictionary: dict) -> str:
    doc = doc.replace('<html lang="en">', f'<html lang="{lang}" data-static-lang="{lang}">', 1)

    title = get_by_path(dictionary, f"meta.{page}.title")
    if isinstance(title, str):
        t_esc = esc_text(title)
        t_attr = esc_attr(title)
        doc = re.sub(r"<title>.*?</title>", lambda _: f"<title>{t_esc}</title>", doc, count=1, flags=re.S)
        doc = re.sub(r'<meta property="og:title" content="[^"]*">', lambda _: f'<meta property="og:title" content="{t_attr}">', doc, count=1)
        doc = re.sub(r'<meta name="twitter:title" content="[^"]*">', lambda _: f'<meta name="twitter:title" content="{t_attr}">', doc, count=1)

    desc = get_by_path(dictionary, f"meta.{page}.description")
    if isinstance(desc, str):
        d_attr = esc_attr(desc)
        doc = re.sub(r'<meta name="description" content="[^"]*">', lambda _: f'<meta name="description" content="{d_attr}">', doc, count=1)
        doc = re.sub(r'<meta property="og:description" content="[^"]*">', lambda _: f'<meta property="og:description" content="{d_attr}">', doc, count=1)
        doc = re.sub(r'<meta name="twitter:description" content="[^"]*">', lambda _: f'<meta name="twitter:description" content="{d_attr}">', doc, count=1)

    doc = replace_element_inner(doc, "data-i18n", dictionary, is_html=False)
    doc = replace_element_inner(doc, "data-i18n-html", dictionary, is_html=True)
    doc = replace_attr_binding(doc, "data-i18n-placeholder", "placeholder", dictionary)
    doc = replace_attr_binding(doc, "data-i18n-aria", "aria-label", dictionary)
    doc = replace_attr_binding(doc, "data-i18n-alt", "alt", dictionary)
    doc = replace_attr_binding(doc, "data-i18n-roledesc", "aria-roledescription", dictionary)
    doc = replace_attr_binding(doc, "data-i18n-template", "data-status-template", dictionary)

    # Mark matching <option> selected for clean frame-0 paint
    doc = doc.replace(f'<option value="{lang}" lang="{lang}">', f'<option value="{lang}" lang="{lang}" selected>', 1)

    # Update initial #gallery-count text using localized template (10 of 10)
    if page == "home":
        cnt_tpl = get_by_path(dictionary, "home.gallery.countTemplate")
        if isinstance(cnt_tpl, str):
            rendered_cnt = esc_text(cnt_tpl.replace("{n}", "10").replace("{total}", "10"))
            doc = re.sub(
                r'(<p id="gallery-count"[^>]*>).*?(</p>)',
                lambda m: f"{m.group(1)}{rendered_cnt}{m.group(2)}",
                doc,
                count=1,
                flags=re.S,
            )

        # Update carousel slide data-* metadata and initial caption bar
        slides = get_by_path(dictionary, "home.carousel.slides")
        of_word = get_by_path(dictionary, "home.carousel.of") or "/"
        if isinstance(slides, list):
            total = len(slides)

            def repl_slide(m: re.Match) -> str:
                tag = m.group(0)
                idx = int(m.group(1))
                if idx >= total:
                    return tag
                entry = slides[idx]
                for attr, field in (
                    ("data-marker-name", "marker"),
                    ("data-screen-title", "title"),
                    ("data-screen-desc", "desc"),
                ):
                    if field in entry:
                        val = esc_attr(entry[field])
                        tag = re.sub(rf'{attr}="[^"]*"', lambda _: f'{attr}="{val}"', tag, count=1)
                aria = esc_attr(f"{idx + 1} {of_word} {total}")
                tag = re.sub(r'aria-label="[^"]*"', lambda _: f'aria-label="{aria}"', tag, count=1)
                return tag

            doc = re.sub(r'<figure class="carousel-slide"[^>]*data-i18n-slide="(\d+)"[^>]*>', repl_slide, doc, flags=re.S)
            if slides:
                s0 = slides[0]
                if "title" in s0:
                    doc = re.sub(
                        r'(<span class="carousel-caption-title">).*?(</span>)',
                        lambda m: f"{m.group(1)}{esc_text(s0['title'])}{m.group(2)}",
                        doc,
                        count=1,
                        flags=re.S,
                    )
                if "desc" in s0:
                    doc = re.sub(
                        r'(<p class="carousel-caption-desc">).*?(</p>)',
                        lambda m: f"{m.group(1)}{esc_text(s0['desc'])}{m.group(2)}",
                        doc,
                        count=1,
                        flags=re.S,
                    )

    doc = prefix_relative_assets(doc)
    doc = inject_canonical_and_hreflang(doc, lang, subpath)
    return doc


def write_sitemap(out_path: str) -> None:
    lastmod = date.today().isoformat()
    priorities = {"": "1.0", "guide/": "0.9", "privacy/": "0.8", "support/": "0.8"}
    lines = [
        '<?xml version="1.0" encoding="UTF-8"?>',
        '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9"',
        '        xmlns:xhtml="http://www.w3.org/1999/xhtml">',
    ]
    for _, _, subpath in PAGES:
        prio = priorities[subpath]
        alts = []
        for alt_lang in LANGS:
            alt_href = f"{SITE_ORIGIN}/{subpath}" if alt_lang == "en" else f"{SITE_ORIGIN}/{alt_lang}/{subpath}"
            alts.append(f'    <xhtml:link rel="alternate" hreflang="{alt_lang}" href="{alt_href}"/>')
        alts.append(f'    <xhtml:link rel="alternate" hreflang="x-default" href="{SITE_ORIGIN}/{subpath}"/>')
        for lang in LANGS:
            loc = f"{SITE_ORIGIN}/{subpath}" if lang == "en" else f"{SITE_ORIGIN}/{lang}/{subpath}"
            lines.append("  <url>")
            lines.append(f"    <loc>{loc}</loc>")
            lines.append(f"    <lastmod>{lastmod}</lastmod>")
            lines.append(f"    <priority>{prio}</priority>")
            lines.extend(alts)
            lines.append("  </url>")
    lines.append("</urlset>")
    with open(out_path, "w", encoding="utf-8", newline="\n") as f:
        f.write("\n".join(lines) + "\n")


def main() -> None:
    if os.path.exists(OUT_DIR):
        shutil.rmtree(OUT_DIR)
    os.makedirs(OUT_DIR, exist_ok=True)

    for fname in ROOT_FILES:
        shutil.copy2(fname, os.path.join(OUT_DIR, fname))
    shutil.copytree("assets", os.path.join(OUT_DIR, "assets"))

    dicts = {}
    for lang in LANGS:
        if lang == "en":
            continue
        with open(os.path.join("assets", "i18n", f"{lang}.json"), "r", encoding="utf-8") as f:
            dicts[lang] = json.load(f)

    built_count = 0
    for page, src_path, subpath in PAGES:
        with open(src_path, "r", encoding="utf-8") as f:
            raw_en = f.read()

        # English canonical page with full hreflang links
        en_out = os.path.join(OUT_DIR, src_path)
        os.makedirs(os.path.dirname(en_out) or OUT_DIR, exist_ok=True)
        with open(en_out, "w", encoding="utf-8", newline="\n") as f:
            f.write(inject_canonical_and_hreflang(raw_en, "en", subpath))
        built_count += 1

        # Pre-rendered localized copies
        for lang, dictionary in dicts.items():
            loc_out = os.path.join(OUT_DIR, lang, src_path)
            os.makedirs(os.path.dirname(loc_out), exist_ok=True)
            with open(loc_out, "w", encoding="utf-8", newline="\n") as f:
                f.write(localize_html(raw_en, page, lang, subpath, dictionary))
            built_count += 1

    write_sitemap(os.path.join(OUT_DIR, "sitemap.xml"))
    print(f"Built {built_count} HTML pages + multilingual sitemap.xml into {OUT_DIR}/")


if __name__ == "__main__":
    main()
