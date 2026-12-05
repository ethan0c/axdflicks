#!/usr/bin/env python3
"""Stamp the stylesheet and scripts in index.html with a fingerprint of their contents.

    python3 tools/stamp.py

GitHub Pages lets browsers keep css and js files for a while, and phones hold on to them even longer,
so a visitor can get the new page with last week's script. index.html asks for css/style.css?v=1a2b3c4d
instead: when a file changes, its fingerprint changes, and every browser fetches the new one.
Run it after changing anything in css/ or js/, before pushing.
"""
import hashlib
import re
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
FILES = ["css/style.css", "css/motif.css", "js/frames.js", "js/main.js"]


def main():
    page = ROOT / "index.html"
    html = page.read_text(encoding="utf-8")
    for name in FILES:
        # Windows checkouts can have \r\n line endings: hash as \n so the stamp matches on every computer
        stamp = hashlib.sha1((ROOT / name).read_bytes().replace(b"\r\n", b"\n")).hexdigest()[:8]
        html, n = re.subn(rf'(["\']){re.escape(name)}(?:\?v=[0-9a-f]*)?\1', rf"\g<1>{name}?v={stamp}\g<1>", html)
        if not n:
            raise SystemExit(f"{name} is not linked from index.html.")
        print(f"{name}?v={stamp}")
    page.write_bytes((html).encode("utf-8"))


if __name__ == "__main__":
    main()
