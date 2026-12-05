#!/usr/bin/env python3
"""Rebuild what search engines and AI assistants read about the site, from js/frames.js.

    python3 tools/build_seo.py

Writes three things, so they always match the photos on the wall:
  sitemap.xml   the page, plus every photo, for Google Images
  llms.txt      a plain summary of the studio for AI assistants, with every photo described
  index.html    the structured data block (between the ld+json markers): the studio and its photos

tools/add_photos.py runs this by itself. Run it again after editing the alt text in js/frames.js.
"""
import datetime
import json
import re
from collections import Counter
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
BASE = "https://axdflicks.com/"
NAME = "AxDflicks"
EMAIL = "AxDflicks@gmail.com"
INSTAGRAM = "https://www.instagram.com/axdflicks/"
SUMMARY = ("AxDflicks is a photo studio run by Ade and David, two college students who make photos together: "
           "portraits, editorial, street and event photography. One of them spots the shot, the other brings it to life, "
           "then they switch.")
RIGHTS = "© AxDflicks. All rights reserved."
ORDER = ["Portraits", "Street", "Editorial", "Events"]


def frames():
    text = (ROOT / "js" / "frames.js").read_text()
    rows = re.findall(r"^\s*\{ cat: '([^']*)', w: (\d+), h: (\d+),(?: at: '[^']*',)? alt: '([^']*)' \},?", text, flags=re.M)
    return [{"id": i + 1, "cat": c, "w": int(w), "h": int(h), "alt": a} for i, (c, w, h, a) in enumerate(rows)]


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
    lines = "\n".join(f"- [Frame {p['id']}A]({BASE}#frame-{p['id']}): {p['alt']} ({p['cat']})" for p in photos)
    return f"""# {NAME}

> {SUMMARY}

The website is one page: every photo on a single white wall. About and Book open over it, and every photo has its own link.

## Book a shoot

- [Instagram]({INSTAGRAM}): message @axdflicks. This is the fastest way, and where most bookings happen.
- Email: {EMAIL}
- On the site, Book now asks one thing: what you want shot. Sending it opens the Instagram chat with the message ready to paste. Names, dates and the rest get sorted out in the chat.

## What they shoot

{kinds}. {len(photos)} frames on the site in all.

## Pages

- [Frames]({BASE}): every photo
- [About]({BASE}#about): who Ade and David are
- [Book]({BASE}#book): one line to say what you want shot
- Any single photo: {BASE}#frame-1 to {BASE}#frame-{len(photos)}

## Using the photos

{RIGHTS} Please don't reuse the photos or train models on them. Link to the site instead.

## Optional

Every frame, in order:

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
                    "url": f"{BASE}#frame-{p['id']}", "name": f"Frame {p['id']}A", "description": p["alt"],
                    "width": p["w"], "height": p["h"], "genre": p["cat"],
                    "creator": {"@id": studio}, "creditText": NAME, "copyrightNotice": RIGHTS,
                } for p in photos],
            },
        ],
    }
    return json.dumps(data, ensure_ascii=False, indent=1)


def main():
    photos = frames()
    if not photos:
        raise SystemExit("No photos found in js/frames.js.")
    today = datetime.date.today().isoformat()
    (ROOT / "sitemap.xml").write_text(sitemap(photos, today))
    (ROOT / "llms.txt").write_text(llms(photos))

    page = ROOT / "index.html"
    html = page.read_text()
    start, end = "<!-- ld+json: written by tools/build_seo.py -->", "<!-- /ld+json -->"
    block = f'{start}\n<script type="application/ld+json">\n{structured(photos)}\n</script>\n{end}'
    if start in html:
        html = re.sub(re.escape(start) + r".*?" + re.escape(end), lambda m: block, html, flags=re.S)
    else:
        html = html.replace("</head>", block + "\n</head>", 1)
    page.write_text(html)
    print(f"sitemap.xml, llms.txt and the structured data in index.html now cover {len(photos)} photos.")


if __name__ == "__main__":
    main()
