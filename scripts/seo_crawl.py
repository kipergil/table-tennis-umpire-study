#!/usr/bin/env python3
"""SEO crawl: reads a site's sitemap and reports on-page basics for every URL.

Standard library only. Usage:
    python3 scripts/seo_crawl.py https://table-tennis-umpire-study.vercel.app
    python3 scripts/seo_crawl.py http://localhost:8765 --json report.json
    python3 scripts/seo_crawl.py http://localhost:8765 --strict   # exit 1 on problems

If there is no sitemap, it crawls only the start URL. With --rebase, sitemap URLs
on another host (e.g. the live domain) are fetched from the start URL's host, so a
local server can be checked against the production sitemap.
"""
import argparse
import html.parser
import json
import re
import sys
import urllib.error
import urllib.parse
import urllib.request
import xml.etree.ElementTree as ET

UA = "seo-crawl/1.0 (+site audit)"
TITLE_MAX, DESC_MAX, HTML_MAX = 60, 155, 200_000


def fetch(url):
    req = urllib.request.Request(url, headers={"User-Agent": UA})
    try:
        with urllib.request.urlopen(req, timeout=20) as r:
            return r.status, r.geturl(), r.read()
    except urllib.error.HTTPError as e:
        return e.code, url, e.read() or b""
    except Exception as e:  # network error
        return 0, url, str(e).encode()


class Page(html.parser.HTMLParser):
    def __init__(self):
        super().__init__(convert_charrefs=True)
        self.title, self.desc, self.canonical, self.robots = None, None, None, None
        self.lang, self.h1, self.ld, self.links, self.text = None, 0, [], [], []
        self._in, self._buf, self._skip = None, [], 0

    def handle_starttag(self, tag, attrs):
        a = dict(attrs)
        if tag == "html":
            self.lang = a.get("lang")
        elif tag == "title":
            self._in, self._buf = "title", []
        elif tag == "meta" and (a.get("name") or "").lower() == "description":
            self.desc = a.get("content", "")
        elif tag == "meta" and (a.get("name") or "").lower() == "robots":
            self.robots = a.get("content", "")
        elif tag == "link" and "canonical" in (a.get("rel") or "").split():
            self.canonical = a.get("href")
        elif tag == "h1":
            self.h1 += 1
        elif tag == "script" and (a.get("type") or "") == "application/ld+json":
            self._in, self._buf = "ld", []
        elif tag in ("script", "style", "template"):
            self._skip += 1
        elif tag == "a" and a.get("href"):
            self.links.append(a["href"])

    def handle_endtag(self, tag):
        if tag == "title" and self._in == "title":
            self.title, self._in = "".join(self._buf).strip(), None
        elif tag == "script" and self._in == "ld":
            self.ld.append("".join(self._buf)), setattr(self, "_in", None)
        elif tag in ("script", "style", "template") and self._skip:
            self._skip -= 1

    def handle_data(self, data):
        if self._in:
            self._buf.append(data)
        elif not self._skip:
            self.text.append(data)


def ld_types(blocks):
    types, errors = [], 0
    for b in blocks:
        try:
            data = json.loads(b)
        except ValueError:
            errors += 1
            continue
        stack = data if isinstance(data, list) else [data]
        while stack:
            n = stack.pop()
            if isinstance(n, dict):
                t = n.get("@type")
                if t:
                    types.extend(t if isinstance(t, list) else [t])
                stack.extend(n.get("@graph", []))
    return sorted(set(types)), errors


def sitemap_urls(base):
    status, _, body = fetch(urllib.parse.urljoin(base, "/sitemap.xml"))
    if status != 200:
        return None
    try:
        root = ET.fromstring(body)
    except ET.ParseError:
        return None
    ns = "{http://www.sitemaps.org/schemas/sitemap/0.9}"
    urls = [e.text.strip() for e in root.iter(ns + "loc") if e.text]
    if root.tag == ns + "sitemapindex":
        out = []
        for sm in urls:
            s, _, b = fetch(sm)
            if s == 200:
                out += [e.text.strip() for e in ET.fromstring(b).iter(ns + "loc")]
        return out
    return urls


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("base")
    ap.add_argument("--json")
    ap.add_argument("--rebase", action="store_true")
    ap.add_argument("--strict", action="store_true")
    args = ap.parse_args()
    base = args.base.rstrip("/") + "/"
    urls = sitemap_urls(base)
    have_sitemap = urls is not None
    urls = urls or [base]
    rows, internal = [], set()
    for u in urls:
        fetch_url = u
        if args.rebase:
            p = urllib.parse.urlparse(u)
            fetch_url = urllib.parse.urljoin(base, p.path.lstrip("/") + (("?" + p.query) if p.query else ""))
        status, final, body = fetch(fetch_url)
        pg = Page()
        try:
            pg.feed(body.decode("utf-8", "replace"))
        except Exception:
            pass
        types, ld_err = ld_types(pg.ld)
        words = len(re.findall(r"\w+", " ".join(pg.text)))
        for href in pg.links:
            full = urllib.parse.urljoin(fetch_url, href).split("#")[0]
            if urllib.parse.urlparse(full).netloc == urllib.parse.urlparse(fetch_url).netloc:
                internal.add(full)
        rows.append({
            "url": u, "status": status, "title": pg.title, "title_len": len(pg.title or ""),
            "desc": pg.desc, "desc_len": len(pg.desc or ""), "h1": pg.h1, "lang": pg.lang,
            "canonical": pg.canonical, "robots": pg.robots, "jsonld": types,
            "jsonld_errors": ld_err, "html_bytes": len(body), "words": words,
        })

    broken = []
    for link in sorted(internal):
        if link.rstrip("/") + "/" in {r["url"].rstrip("/") + "/" for r in rows}:
            continue
        s, _, _ = fetch(link)
        if s >= 400 or s == 0:
            broken.append((link, s))

    problems = []
    def dup(field):
        seen = {}
        for r in rows:
            if r[field]:
                seen.setdefault(r[field], []).append(r["url"])
        return {k: v for k, v in seen.items() if len(v) > 1}
    for field in ("title", "desc"):
        for val, us in dup(field).items():
            problems.append(f"duplicate {field}: {val[:50]!r} on {len(us)} pages")
    for r in rows:
        u = r["url"]
        if r["status"] != 200: problems.append(f"{u}: status {r['status']}")
        if not r["title"]: problems.append(f"{u}: missing title")
        elif r["title_len"] > TITLE_MAX: problems.append(f"{u}: title {r['title_len']} chars")
        if not r["desc"]: problems.append(f"{u}: missing description")
        elif r["desc_len"] > DESC_MAX: problems.append(f"{u}: description {r['desc_len']} chars")
        if r["h1"] != 1: problems.append(f"{u}: {r['h1']} H1s")
        if not r["canonical"]: problems.append(f"{u}: no canonical")
        if r["robots"] and "noindex" in r["robots"].lower(): problems.append(f"{u}: noindex but in sitemap")
        if r["jsonld_errors"]: problems.append(f"{u}: {r['jsonld_errors']} JSON-LD block(s) do not parse")
        if r["html_bytes"] > HTML_MAX: problems.append(f"{u}: HTML {r['html_bytes']} bytes")
        if not r["lang"]: problems.append(f"{u}: no lang")
    for link, s in broken:
        problems.append(f"broken link {link} ({s})")
    if not have_sitemap:
        problems.append("no sitemap.xml")

    print(f"{'status':>6} {'T':>3} {'D':>3} {'H1':>2} {'words':>5} {'bytes':>7}  url / JSON-LD")
    for r in rows:
        print(f"{r['status']:>6} {r['title_len']:>3} {r['desc_len']:>3} {r['h1']:>2} {r['words']:>5} {r['html_bytes']:>7}  {r['url']}  {','.join(r['jsonld']) or '-'}")
    print(f"\n{len(rows)} URL(s), sitemap: {'yes' if have_sitemap else 'no'}, internal links checked: {len(internal)}")
    print(f"{len(problems)} problem(s)")
    for p in problems:
        print(" -", p)
    if args.json:
        json.dump({"rows": rows, "problems": problems, "broken": broken}, open(args.json, "w"), indent=1)
    if args.strict and problems:
        sys.exit(1)


if __name__ == "__main__":
    main()
