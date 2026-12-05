#!/usr/bin/env python3
"""Make a WebP copy of every photo, for the site to show. About half the size of the JPEG, and no visible difference.

    python3 tools/make_webp.py

Writes images/{full,mid,thumb}/NN.webp beside each NN.jpg, for any that are missing or older than their JPEG.
The JPEGs stay: browsers that can't show WebP fall back to them, and search engines and link previews use them.
tools/add_photos.py runs this by itself. Uses cwebp if it is installed (brew install webp), otherwise Pillow (pip install pillow).
If neither is there it says so and stops: the site still works, it shows the JPEG wherever a WebP is missing.
"""
import shutil
import subprocess
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
QUALITY = "86"  # checked side by side at 100%: no visible change from the JPEG


def encoder():
    if shutil.which("cwebp"):
        return lambda jpg, webp: subprocess.run(
            ["cwebp", "-quiet", "-q", QUALITY, "-m", "6", "-sharp_yuv", "-metadata", "none", str(jpg), "-o", str(webp)], check=True)
    try:
        from PIL import Image
    except ImportError:
        return None
    return lambda jpg, webp: Image.open(jpg).save(webp, "WEBP", quality=int(QUALITY), method=6)


def main():
    encode = encoder()
    if not encode:
        print("No WebP copies made: install cwebp (brew install webp) or Pillow (pip install pillow). The site shows the JPEGs meanwhile.")
        return
    made = 0
    for folder in ("full", "mid", "thumb"):
        for jpg in sorted((ROOT / "images" / folder).glob("*.jpg")):
            webp = jpg.with_suffix(".webp")
            if webp.exists() and webp.stat().st_mtime >= jpg.stat().st_mtime:
                continue
            encode(jpg, webp)
            made += 1
    print(f"{made} WebP cop{'y' if made == 1 else 'ies'} made.")


if __name__ == "__main__":
    main()
