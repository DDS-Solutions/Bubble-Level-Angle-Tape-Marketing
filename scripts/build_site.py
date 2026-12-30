#!/usr/bin/env python3
"""Stage public GitHub Pages site into _site/ with pre-rendered localized routes & hreflang."""

from __future__ import annotations

import html as html_mod
import json
import os
import re
import shutil
from datetime import date

from site_config import I18N_ATTR_BINDINGS, LANGS, OG_LOCALES, PAGES, SITE_ORIGIN

OUT_DIR = "_site"
ROOT_FILES = [
    "404.html",
    "privacy-policy.html",
    "manifest.webmanifest",
    "robots.txt",
    ".nojekyll",
    "sw.js",
]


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


def strip_html_to_text(raw: str) -> str:
    no_tags = re.sub(r"<[^>]+>", "", raw)
    return re.sub(r"\s+", " ", html_mod.unescape(no_tags)).strip()


def build_og_locale_block(lang: str) -> str:
    primary = OG_LOCALES.get(lang, "en_US")
    lines = [f'  <meta property="og:locale" content="{primary}">']
    for code in LANGS:
        if code != lang:
            lines.append(f'  <meta property="og:locale:alternate" content="{OG_LOCALES[code]}">')
    return "\n".join(lines)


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
    og_locales = build_og_locale_block(lang)
    doc = re.sub(
        r'<link rel="canonical" href="[^"]+">',
        f'<link rel="canonical" href="{canonical}">\n{hreflang}',
        doc,
        count=1,
    )
    doc = re.sub(
        r'<meta property="og:url" content="[^"]+">',
        f'<meta property="og:url" content="{canonical}">\n{og_locales}',
        doc,
        count=1,
    )
    return doc


def prepare_english_static_html(doc: str, subpath: str) -> str:
    doc = doc.replace('<html lang="en">', '<html lang="en" data-static-lang="en">', 1)
    doc = doc.replace('<option value="en" lang="en">', '<option value="en" lang="en" selected>', 1)
    return inject_canonical_and_hreflang(doc, "en", subpath)


def localize_jsonld(doc: str, page: str, lang: str, subpath: str, dictionary: dict) -> str:
    lang_root = f"{SITE_ORIGIN}/{lang}/"
    page_url = f"{SITE_ORIGIN}/{lang}/{subpath}"
    jsonld_re = re.compile(
        r'(<script\s+type="application/ld\+json">\s*)(\{.*?\})(\s*</script>)',
        re.S,
    )

    def repl_block(m: re.Match) -> str:
        prefix, raw_json, suffix = m.group(1), m.group(2), m.group(3)
        try:
            data = json.loads(raw_json)
        except json.JSONDecodeError:
            return m.group(0)

        schema_type = data.get("@type")
        if schema_type == "SoftwareApplication":
            data["url"] = lang_root
            if isinstance(data.get("softwareHelp"), dict):
                data["softwareHelp"]["url"] = f"{lang_root}guide/"
            desc = get_by_path(dictionary, "meta.home.description")
            if isinstance(desc, str):
                data["description"] = strip_html_to_text(desc)
            offers = data.get("offers")
            if isinstance(offers, list) and len(offers) >= 2:
                free_name = get_by_path(dictionary, "home.table.col2")
                pro_name = get_by_path(dictionary, "home.pricing.proTitle")
                if isinstance(free_name, str):
                    offers[0]["name"] = strip_html_to_text(free_name)
                if isinstance(pro_name, str):
                    offers[1]["name"] = strip_html_to_text(pro_name)
            feat_keys = (
                "home.features.c1Title",
                "home.features.c2Title",
                "home.features.c3Title",
                "home.features.c4Title",
                "home.lab.t1",
                "home.lab.t2",
                "home.lab.t3",
                "home.lab.t4",
            )
            localized_feats = [
                strip_html_to_text(v)
                for fk in feat_keys
                if isinstance((v := get_by_path(dictionary, fk)), str)
            ]
            if len(localized_feats) == len(feat_keys):
                data["featureList"] = localized_feats

        elif schema_type == "FAQPage":
            entities = data.get("mainEntity")
            if isinstance(entities, list):
                for idx, item in enumerate(entities, start=1):
                    q = get_by_path(dictionary, f"home.faq.q{idx}")
                    a = get_by_path(dictionary, f"home.faq.a{idx}")
                    if isinstance(q, str):
                        item["name"] = strip_html_to_text(q)
                    if isinstance(a, str) and isinstance(item.get("acceptedAnswer"), dict):
                        item["acceptedAnswer"]["text"] = strip_html_to_text(a)

        elif schema_type == "BreadcrumbList":
            items = data.get("itemListElement")
            if isinstance(items, list) and len(items) >= 2:
                home_lbl = get_by_path(dictionary, "nav.home")
                if isinstance(home_lbl, str):
                    items[0]["name"] = strip_html_to_text(home_lbl)
                items[0]["item"] = lang_root
                if len(items) >= 3 and page == "academy":
                    sup_lbl = get_by_path(dictionary, "support.eyebrow")
                    if isinstance(sup_lbl, str):
                        items[1]["name"] = strip_html_to_text(sup_lbl)
                    items[1]["item"] = f"{lang_root}support/"
                    acad_lbl = get_by_path(dictionary, "nav.academy")
                    if isinstance(acad_lbl, str):
                        items[2]["name"] = strip_html_to_text(acad_lbl)
                    items[2]["item"] = page_url
                else:
                    page_key_map = {
                        "guide": "nav.guide",
                        "privacy": "footer.linkPrivacy",
                        "support": "support.eyebrow",
                    }
                    lbl_key = page_key_map.get(page)
                    page_lbl = get_by_path(dictionary, lbl_key) if lbl_key else None
                    if isinstance(page_lbl, str):
                        items[1]["name"] = strip_html_to_text(page_lbl)
                    items[1]["item"] = page_url

        elif schema_type == "Course":
            c_name = get_by_path(dictionary, "meta.academy.title")
            c_desc = get_by_path(dictionary, "meta.academy.description")
            if isinstance(c_name, str):
                data["name"] = strip_html_to_text(c_name)
            if isinstance(c_desc, str):
                data["description"] = strip_html_to_text(c_desc)
            data["url"] = page_url
            data["inLanguage"] = lang
            if isinstance(data.get("provider"), dict):
                data["provider"]["url"] = lang_root

        elif schema_type == "HowTo":
            h_name = get_by_path(dictionary, "guide.s4h2")
            h_desc = get_by_path(dictionary, "guide.s4Lead")
            if isinstance(h_name, str):
                data["name"] = strip_html_to_text(h_name)
            if isinstance(h_desc, str):
                data["description"] = strip_html_to_text(h_desc)
            steps = data.get("step")
            if isinstance(steps, list) and len(steps) >= 3:
                w1 = get_by_path(dictionary, "guide.s4w1") or ""
                w2 = get_by_path(dictionary, "guide.s4w2") or ""
                w3 = get_by_path(dictionary, "guide.s4w3") or ""
                w4 = get_by_path(dictionary, "guide.s4w4") or ""
                c1 = get_by_path(dictionary, "home.features.cal1Title")
                c2 = get_by_path(dictionary, "home.features.cal2Title")
                c3 = get_by_path(dictionary, "home.features.cal3Title")
                if isinstance(c1, str):
                    steps[0]["name"] = strip_html_to_text(c1)
                if w1 or w2:
                    steps[0]["text"] = strip_html_to_text(f"{w1} {w2}")
                if isinstance(c2, str):
                    steps[1]["name"] = strip_html_to_text(c2)
                if w3:
                    steps[1]["text"] = strip_html_to_text(w3)
                if isinstance(c3, str):
                    steps[2]["name"] = strip_html_to_text(c3)
                if w4:
                    steps[2]["text"] = strip_html_to_text(w4)

        serialized = json.dumps(data, ensure_ascii=False, indent=6).replace("</", "<\\/")
        return f"{prefix}{serialized}{suffix}"

    return jsonld_re.sub(repl_block, doc)


def prefix_relative_assets(doc: str) -> str:
    """Shift asset-only relative paths up one directory for _site/{lang}/... routes."""

    def shift_url(url: str) -> str:
        if re.match(r"^(?:\.\./)*(?:assets/|manifest\.webmanifest$|sw\.js$)", url):
            return "../" + url
        return url

    def repl_attr(m: re.Match) -> str:
        attr, val = m.group(1), m.group(2)
        return f'{attr}="{shift_url(val)}"'

    doc = re.sub(
        r'(?<![-\w])(src|href|data-i18n-base|data-sw-path|data-photo|data-screen)="([^"]+)"',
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

    doc = re.sub(r'(?<![-\w])srcset="([^"]+)"', repl_srcset, doc)
    return doc


def replace_element_inner(doc: str, attr_name: str, dictionary: dict, is_html: bool) -> str:
    """Replace inner content of leaf/inline elements annotated with data-i18n or data-i18n-html."""
    tag_re = re.compile(
        rf'(<([a-zA-Z][a-zA-Z0-9]*)\b[^>]*?(?<![-\w]){re.escape(attr_name)}="([^"]+)"[^>]*>)',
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
    tag_re = re.compile(rf'<[a-zA-Z][^>]*?(?<![-\w]){re.escape(data_attr)}="([^"]+)"[^>]*>', re.S)
    target_re = re.compile(rf'(?<![-\w]){re.escape(target_attr)}="[^"]*"')

    def repl(m: re.Match) -> str:
        tag = m.group(0)
        key = m.group(1)
        val = get_by_path(dictionary, key)
        if not isinstance(val, str):
            return tag
        escaped = esc_attr(val)
        if target_re.search(tag):
            return target_re.sub(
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

    og_alt = get_by_path(dictionary, "meta.academy.description" if page == "academy" else "meta.home.description")
    if isinstance(og_alt, str):
        alt_attr = esc_attr(og_alt)
        doc = re.sub(r'<meta property="og:image:alt" content="[^"]*">', lambda _: f'<meta property="og:image:alt" content="{alt_attr}">', doc, count=1)
        doc = re.sub(r'<meta name="twitter:image:alt" content="[^"]*">', lambda _: f'<meta name="twitter:image:alt" content="{alt_attr}">', doc, count=1)

    doc = replace_element_inner(doc, "data-i18n", dictionary, is_html=False)
    doc = replace_element_inner(doc, "data-i18n-html", dictionary, is_html=True)
    for data_attr, target_attr in I18N_ATTR_BINDINGS:
        doc = replace_attr_binding(doc, data_attr, target_attr, dictionary)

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
                        tag = re.sub(rf'(?<![-\w]){re.escape(attr)}="[^"]*"', lambda _: f'{attr}="{val}"', tag, count=1)
                aria = esc_attr(f"{idx + 1} {of_word} {total}")
                tag = re.sub(r'(?<![-\w])aria-label="[^"]*"', lambda _: f'aria-label="{aria}"', tag, count=1)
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

    doc = localize_jsonld(doc, page, lang, subpath, dictionary)
    doc = prefix_relative_assets(doc)
    doc = inject_canonical_and_hreflang(doc, lang, subpath)
    return doc


def write_sitemap(out_path: str) -> None:
    lastmod = date.today().isoformat()
    priorities = {"": "1.0", "guide/": "0.9", "privacy/": "0.8", "support/": "0.8", "support/academy/": "0.9"}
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


def minify_css_safe(css: str) -> str:
    """Zero-dependency safe CSS minifier: strips comments & redundant whitespace while preserving strings & calc()."""
    out: list[str] = []
    i = 0
    n = len(css)
    while i < n:
        ch = css[i]
        # Preserve quoted string literals verbatim
        if ch in ('"', "'"):
            quote = ch
            start = i
            i += 1
            while i < n:
                if css[i] == "\\" and i + 1 < n:
                    i += 2
                    continue
                if css[i] == quote:
                    i += 1
                    break
                i += 1
            out.append(css[start:i])
            continue
        # Strip /* ... */ comments
        if ch == "/" and i + 1 < n and css[i + 1] == "*":
            end = css.find("*/", i + 2)
            i = n if end == -1 else end + 2
            continue
        # Collapse whitespace runs to a single space
        if ch in " \t\r\n\f":
            while i < n and css[i] in " \t\r\n\f":
                i += 1
            out.append(" ")
            continue
        out.append(ch)
        i += 1

    # Re-join and remove spaces around structural punctuation outside quoted strings
    tokens = []
    for part in out:
        if part and part[0] in ('"', "'"):
            tokens.append(part)
        else:
            if tokens and not (tokens[-1] and tokens[-1][0] in ('"', "'")):
                tokens[-1] += part
            else:
                tokens.append(part)

    for idx, seg in enumerate(tokens):
        if seg and seg[0] in ('"', "'"):
            continue
        seg = re.sub(r"\s*([{};,])\s*", r"\1", seg)
        seg = seg.replace(";}", "}")
        tokens[idx] = seg

    return "".join(tokens).strip()


def optimize_staged_assets(out_dir: str) -> None:
    """Minify staged CSS and compact locale JSONs inside _site/ while keeping source files readable."""
    css_dir = os.path.join(out_dir, "assets", "css")
    if os.path.isdir(css_dir):
        for fname in os.listdir(css_dir):
            if not fname.endswith(".css"):
                continue
            p = os.path.join(css_dir, fname)
            with open(p, "r", encoding="utf-8") as f:
                raw = f.read()
            minified = minify_css_safe(raw)
            with open(p, "w", encoding="utf-8", newline="\n") as f:
                f.write(minified + "\n")

    i18n_dir = os.path.join(out_dir, "assets", "i18n")
    if os.path.isdir(i18n_dir):
        for fname in os.listdir(i18n_dir):
            if not fname.endswith(".json"):
                continue
            p = os.path.join(i18n_dir, fname)
            with open(p, "r", encoding="utf-8") as f:
                data = json.load(f)
            with open(p, "w", encoding="utf-8", newline="\n") as f:
                json.dump(data, f, ensure_ascii=False, separators=(",", ":"))


def main() -> None:
    if os.path.exists(OUT_DIR):
        shutil.rmtree(OUT_DIR)
    os.makedirs(OUT_DIR, exist_ok=True)

    for fname in ROOT_FILES:
        shutil.copy2(fname, os.path.join(OUT_DIR, fname))
    shutil.copytree("assets", os.path.join(OUT_DIR, "assets"))
    optimize_staged_assets(OUT_DIR)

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

        # English canonical page with full hreflang links & static route marker
        en_out = os.path.join(OUT_DIR, src_path)
        os.makedirs(os.path.dirname(en_out) or OUT_DIR, exist_ok=True)
        with open(en_out, "w", encoding="utf-8", newline="\n") as f:
            f.write(prepare_english_static_html(raw_en, subpath))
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
