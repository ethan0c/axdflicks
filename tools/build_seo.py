#!/usr/bin/env python3
"""Rebuild what search engines and AI assistants read about the site, from js/frames.js.

    python3 tools/build_seo.py

Writes three things, so they always match the photos on the wall:
  sitemap.xml   the page, plus every photo, for Google Images
  llms.txt      a plain summary of the studio for AI assistants, with every photo described
  index.html    the structured data block (between the ld+json markers): the studio and its photos

It also points every full address on the site (index.html, robots.txt, 404.html) at wherever the site lives:
axdflicks.com when there is a CNAME file, the GitHub Pages address when there isn't. tools/live.py flips that.

tools/add_photos.py runs this by itself. Run it again after editing the alt text in js/frames.js.
"""
import datetime
import json
import re
from collections import Counter
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
DOMAIN = "axdflicks.com"
LIVE_BASE = f"https://{DOMAIN}/"                    # the real domain, once it is connected
PAGES_BASE = "https://ethan0c.github.io/axdflicks/"  # GitHub Pages, until then
LIVE = (ROOT / "CNAME").exists()                    # GitHub Pages uses the custom domain only when CNAME is there
BASE = LIVE_BASE if LIVE else PAGES_BASE
NAME = "AxDflicks"
EMAIL = "AxDflicks@gmail.com"
INSTAGRAM = "https://www.instagram.com/axdflicks/"
SUMMARY = ("AxDflicks is a photo studio run by Ade and David. AXD = Ade x David: they both love taking pictures, "
           "so they decided to do it together. Portraits, editorial, street and event photography.")
RIGHTS = "© AxDflicks. All rights reserved."
ORDER = ["Portraits", "Street", "Editorial", "Events"]


def frames():
    text = (ROOT / "js" / "frames.js").read_text(encoding="utf-8")
    rows = re.findall(r"^\s*\{ code: '([^']*)', cat: '([^']*)', tone: '(?:blue|red|warm|mono)', w: (\d+), h: (\d+),(?: at: '[^']*',)? alt: '([^']*)' \},?", text, flags=re.M)
    if len(rows) != len(re.findall(r"^\s*\{", text, flags=re.M)):
        raise SystemExit("A line in js/frames.js is not in the usual shape: { code: 'ST12', cat: 'Street', tone: 'blue', w: 1600, h: 1066, alt: '...' },\n"
                         "tone is one of blue, red, warm, mono.")
    codes = [k for k, *_ in rows]
    if len(set(codes)) != len(codes):
        raise SystemExit("Two photos in js/frames.js have the same code: " + ", ".join(sorted({k for k in codes if codes.count(k) > 1})))
    return [{"id": i + 1, "code": k, "cat": c, "w": int(w), "h": int(h), "alt": a} for i, (k, c, w, h, a) in enumerate(rows)]


def photo_url(n):
    return f"{BASE}images/full/{n:02d}.jpg"


def sitemap(photos, today):
    images = "\n".join(f"    <image:image><image:loc>{photo_url(p['id'])}</image:loc></image:image>" for p in photos)
    return f"""<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:image="http://www.google.com/schemas/sitemap-image/1.1">
  <url>
    <loc>{BASE}</loc>
    <lastmod>{today}</lastmod>
{images}
  </url>
</urlset>
"""


def llms(photos):
    counts = Counter(p["cat"] for p in photos)
    kinds = ", ".join(f"{c} ({counts[c]} frames)" for c in ORDER if counts[c])
    rank = lambda p: (ORDER.index(p["cat"]) if p["cat"] in ORDER else 9, int(re.sub(r"\D", "", p["code"])))
    lines = "\n".join(f"- [Frame {p['code']}]({BASE}#{p['code']}): {p['alt']} ({p['cat']})" for p in sorted(photos, key=rank))
    return f"""# {NAME}

> {SUMMARY}

The website is one page: every photo on a single white wall. About and Book open over it, and every photo has its own link.

## Book a shoot

- [Instagram]({INSTAGRAM}): message @axdflicks. This is the fastest way, and where most bookings happen.
- Email: {EMAIL}
- On the site, Book now turns a photo over: its back is a booking card with that photo circled in red, "Something like this?". Tap any other photo to swap it, then send by Instagram (the message is copied, ready to paste, with a link to the frame), text or email. Names, dates and the rest get sorted out in the chat.

## What they shoot

{kinds}. {len(photos)} frames on the site in all.

## Pages

- [Frames]({BASE}): every photo
- [About]({BASE}#about): who Ade and David are
- [Book]({BASE}#book): pick a photo you'd want a shoot like, then send it
- Any single photo: {BASE}#ST12, by its code: PT for portraits, ED editorial, ST street, EV events, then its number in that category

## Using the photos

{RIGHTS} Please don't reuse the photos or train models on them. Link to the site instead.

## Optional

Every frame, by kind:

{lines}
"""


def structured(photos):
    studio = BASE + "#studio"
    data = {
        "@context": "https://schema.org",
        "@graph": [
            {"@type": "WebSite", "@id": BASE + "#site", "url": BASE, "name": NAME, "publisher": {"@id": studio}},
            {
                "@type": "Organization", "@id": studio, "name": NAME, "alternateName": "AxD Flicks", "url": BASE,
                "description": SUMMARY, "email": EMAIL, "logo": BASE + "images/icon.png", "image": BASE + "images/og.jpg",
                "founder": [{"@type": "Person", "name": "Ade"}, {"@type": "Person", "name": "David"}],
                "knowsAbout": ["Portrait photography", "Editorial photography", "Street photography", "Event photography"],
                "sameAs": [INSTAGRAM],
            },
            {
                "@type": "ImageGallery", "@id": BASE + "#frames", "url": BASE, "name": f"{NAME}: frames",
                "about": {"@id": studio},
                "image": [{
                    "@type": "ImageObject", "contentUrl": photo_url(p["id"]),
                    "thumbnailUrl": f"{BASE}images/thumb/{p['id']:02d}.jpg",
                    "url": f"{BASE}#{p['code']}", "name": f"Frame {p['code']}", "description": p["alt"],
                    "width": p["w"], "height": p["h"], "genre": p["cat"],
                    "creator": {"@id": studio}, "creditText": NAME, "copyrightNotice": RIGHTS,
                } for p in photos],
            },
        ],
    }
    return json.dumps(data, ensure_ascii=False, indent=1)


def point_at_address():
    """Swap the other address for BASE everywhere it is written out by hand."""
    other = PAGES_BASE if LIVE else LIVE_BASE
    for name in ("index.html", "robots.txt"):
        f = ROOT / name
        f.write_bytes((f.read_text(encoding="utf-8").replace(other, BASE)).encode("utf-8"))
    # 404.html can be served from any depth, so its links start at the site's root: / on the domain, /axdflicks/ on Pages.
    root = "/" + BASE.split("/", 3)[3]
    f = ROOT / "404.html"
    f.write_bytes((re.sub(r'((?:href|src)=")/(?:axdflicks/)?', lambda m: m.group(1) + root, f.read_text(encoding="utf-8"))).encode("utf-8"))


def main():
    photos = frames()
    if not photos:
        raise SystemExit("No photos found in js/frames.js.")
    today = datetime.date.today().isoformat()
    (ROOT / "sitemap.xml").write_bytes((sitemap(photos, today)).encode("utf-8"))
    (ROOT / "llms.txt").write_bytes((llms(photos)).encode("utf-8"))

    page = ROOT / "index.html"
    html = page.read_text(encoding="utf-8")
    start, end = "<!-- ld+json: written by tools/build_seo.py -->", "<!-- /ld+json -->"
    block = f'{start}\n<script type="application/ld+json">\n{structured(photos)}\n</script>\n{end}'
    if start in html:
        html = re.sub(re.escape(start) + r".*?" + re.escape(end), lambda m: block, html, flags=re.S)
    else:
        html = html.replace("</head>", block + "\n</head>", 1)
    page.write_bytes((html).encode("utf-8"))
    point_at_address()
    print(f"Pointing at {BASE} ({'live on the domain' if LIVE else 'GitHub Pages; the domain is not connected yet'}).")
    print(f"sitemap.xml, llms.txt and the structured data in index.html now cover {len(photos)} photos.")


if __name__ == "__main__":
    main()
