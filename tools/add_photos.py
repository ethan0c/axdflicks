#!/usr/bin/env python3
"""Add new photos to the site.

1. Drop photos into images/inbox/<category>/ where <category> is one of
   portraits, editorial, street, events  (e.g. images/inbox/portraits/shoot1.jpg)
2. Run:  python3 tools/add_photos.py
3. Refresh the site.

Each photo is resized into images/full, images/mid and images/thumb, given the next frame
number, and appended to js/frames.js. Originals are moved to images/inbox/done.
Edit the `alt` text in js/frames.js afterwards to describe each photo, then run tools/build_seo.py again.
macOS only (uses the built-in `sips` tool).
"""
import re
import shutil
import subprocess
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
INBOX = ROOT / "images" / "inbox"
FULL = ROOT / "images" / "full"
MID = ROOT / "images" / "mid"
THUMB = ROOT / "images" / "thumb"
FRAMES = ROOT / "js" / "frames.js"
CATS = {"portraits": "Portraits", "editorial": "Editorial", "street": "Street", "events": "Events"}
EXTS = {".jpg", ".jpeg", ".png", ".heic", ".tif", ".tiff", ".webp"}


def sips(*args):
    subprocess.run(["sips", *args], check=True, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)


def size(path):
    out = subprocess.run(["sips", "-g", "pixelWidth", "-g", "pixelHeight", str(path)],
                         check=True, capture_output=True, text=True).stdout
    w, h = (int(x) for x in re.findall(r"pixel(?:Width|Height): (\d+)", out))
    return w, h


def main():
    text = FRAMES.read_text()
    count = len(re.findall(r"^\s*\{ cat:", text, flags=re.M))
    new_lines = []

    for folder, cat in CATS.items():
        src_dir = INBOX / folder
        if not src_dir.is_dir():
            continue
        for src in sorted(p for p in src_dir.iterdir() if p.suffix.lower() in EXTS):
            count += 1
            name = f"{count:02d}.jpg"
            sips("-s", "format", "jpeg", "-s", "formatOptions", "86", "-Z", "2400", str(src), "--out", str(FULL / name))
            sips("-s", "format", "jpeg", "-s", "formatOptions", "72", "-Z", "1280", str(src), "--out", str(MID / name))
            sips("-s", "format", "jpeg", "-s", "formatOptions", "80", "--resampleHeight", "400", str(src), "--out", str(THUMB / name))
            w, h = size(FULL / name)
            new_lines.append(f"  {{ cat: '{cat}', w: {w}, h: {h}, alt: '{cat} photo by AxDflicks' }},")
            done = INBOX / "done" / folder
            done.mkdir(parents=True, exist_ok=True)
            shutil.move(str(src), str(done / src.name))
            print(f"added {src.name} as frame {count} ({cat})")

    if not new_lines:
        print("Nothing to add. Put photos in images/inbox/portraits, editorial, street or events.")
        return
    end = text.rindex("];")
    FRAMES.write_text(text[:end] + "\n".join(new_lines) + "\n" + text[end:])
    print(f"{len(new_lines)} photo(s) added. Total frames: {count}.")
    subprocess.run(["python3", str(ROOT / "tools" / "build_seo.py")], check=True)  # sitemap, llms.txt, structured data
    subprocess.run(["python3", str(ROOT / "tools" / "stamp.py")], check=True)  # so browsers fetch the new js/frames.js


if __name__ == "__main__":
    main()
