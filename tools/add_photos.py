#!/usr/bin/env python3
"""Add new photos to the site.

1. Drop photos into images/inbox/<category>/ where <category> is one of
   portraits, editorial, street, events  (e.g. images/inbox/portraits/shoot1.jpg)
2. Run:  python3 tools/add_photos.py
3. Refresh the site.

Each photo is resized into images/full, images/mid and images/thumb, given the next frame
number and code, and appended to js/frames.js. Originals are moved to images/inbox/done.
Its tone (blue, red, warm or mono, for the wall's colour grading) is a guess from its colours: check it.
Then edit the `alt` text in js/frames.js to describe each photo, put its number where it ranks in WALL in js/main.js,
and run tools/build_seo.py again.

macOS uses the built-in `sips` tool. Windows and Linux use Pillow (`pip install pillow`);
for iPhone HEIC photos there, also `pip install pillow-heif`.
"""
import colorsys
import re
import shutil
import subprocess
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
INBOX = ROOT / "images" / "inbox"
FULL = ROOT / "images" / "full"
MID = ROOT / "images" / "mid"
THUMB = ROOT / "images" / "thumb"
FRAMES = ROOT / "js" / "frames.js"
CATS = {"portraits": "Portraits", "editorial": "Editorial", "street": "Street", "events": "Events"}
PREFIX = {"Portraits": "PT", "Editorial": "ED", "Street": "ST", "Events": "EV"}  # a frame's code: PT07, ED04, ST12, EV03 (see js/frames.js)
EXTS = {".jpg", ".jpeg", ".png", ".heic", ".tif", ".tiff", ".webp"}

# (folder, JPEG quality, how to size it). "edge" = longest side, "height" = exact height.
# full must stay at 2048: js/main.js tells the browser the full file is 2048 wide.
SIZES = [(FULL, 86, "edge", 2048), (MID, 72, "edge", 1280), (THUMB, 80, "height", 400)]

USE_SIPS = sys.platform == "darwin" and shutil.which("sips") is not None


# ---- macOS: sips ---------------------------------------------------------

def sips(*args):
    subprocess.run(["sips", *args], check=True, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)


def make_sizes_sips(src, name):
    for folder, quality, mode, px in SIZES:
        how = ["-Z", str(px)] if mode == "edge" else ["--resampleHeight", str(px)]
        sips("-s", "format", "jpeg", "-s", "formatOptions", str(quality), *how, str(src), "--out", str(folder / name))
    out = subprocess.run(["sips", "-g", "pixelWidth", "-g", "pixelHeight", str(FULL / name)],
                         check=True, capture_output=True, text=True).stdout
    w, h = (int(x) for x in re.findall(r"pixel(?:Width|Height): (\d+)", out))
    return w, h


# ---- Windows / Linux: Pillow ---------------------------------------------

def load_pillow():
    try:
        from PIL import Image, ImageOps
    except ImportError:
        sys.exit("Pillow is needed to resize photos here. Install it with:  pip install pillow")
    try:
        import pillow_heif
        pillow_heif.register_heif_opener()
    except ImportError:
        pass  # HEIC files get a clear message below instead
    return Image, ImageOps


def make_sizes_pillow(src, name):
    Image, ImageOps = load_pillow()
    try:
        img = Image.open(src)
    except Exception:
        if src.suffix.lower() == ".heic":
            sys.exit(f"Can't open {src.name}: HEIC needs one more install:  pip install pillow-heif")
        raise
    icc = img.info.get("icc_profile")  # keep the colour profile so colours match the original
    img = ImageOps.exif_transpose(img)  # stand phone photos upright, as sips does
    if img.mode in ("RGBA", "LA") or (img.mode == "P" and "transparency" in img.info):
        img = img.convert("RGBA")
        flat = Image.new("RGB", img.size, "white")
        flat.paste(img, mask=img.split()[-1])
        img = flat
    elif img.mode != "RGB":
        img = img.convert("RGB")

    w0, h0 = img.size
    result = None
    for folder, quality, mode, px in SIZES:
        if mode == "edge":
            scale = px / max(w0, h0)
        else:
            scale = px / h0
        size = (max(1, round(w0 * scale)), max(1, round(h0 * scale)))
        out = img.resize(size, Image.LANCZOS)
        out.save(folder / name, "JPEG", quality=quality, optimize=True, progressive=True, icc_profile=icc)
        if folder == FULL:
            result = size
    return result


# ---- Tone ----------------------------------------------------------------

def guess_tone(path):
    """blue, red, warm or mono: which colour the photo reads as on the wall. Right about five times in six; check it."""
    try:
        from PIL import Image
    except ImportError:
        print("  (Pillow is not installed, so the tone can't be read: set it by hand in js/frames.js)")
        return "mono"
    im = Image.open(path).convert("RGB")
    im.thumbnail((96, 96))
    pixels = list(im.get_flattened_data()) if hasattr(im, "get_flattened_data") else list(im.getdata())
    weight = {"blue": 0.0, "red": 0.0, "warm": 0.0}
    for r, g, b in pixels:
        h, s, v = colorsys.rgb_to_hsv(r / 255, g / 255, b / 255)
        if s < .25 or v < .15:
            continue  # greys and near-black say nothing about colour
        deg = h * 360
        if deg >= 335 or deg < 20 or deg >= 285:
            weight["red"] += s * v  # red, pink, magenta
        elif deg < 55:
            weight["warm"] += s * v  # orange, brown, gold
        else:
            weight["blue"] += s * v  # green, cyan, blue: the cool side
    if sum(weight.values()) / len(pixels) < .025:
        return "mono"  # black and white, or too dark to read as a colour
    return max(weight, key=weight.get)


# ---- Main ----------------------------------------------------------------

def main():
    make_sizes = make_sizes_sips if USE_SIPS else make_sizes_pillow
    text = FRAMES.read_text(encoding="utf-8")
    count = len(re.findall(r"^\s*\{ code:", text, flags=re.M))
    # the next number in each category: one past the highest code already used, so a code is never reused
    taken = {}
    for prefix, n in re.findall(r"code: '([A-Z]+)(\d+)'", text):
        taken[prefix] = max(taken.get(prefix, 0), int(n))
    new_lines = []

    for folder, cat in CATS.items():
        src_dir = INBOX / folder
        if not src_dir.is_dir():
            continue
        for src in sorted(p for p in src_dir.iterdir() if p.suffix.lower() in EXTS):
            count += 1
            name = f"{count:02d}.jpg"
            w, h = make_sizes(src, name)
            prefix = PREFIX[cat]
            taken[prefix] = taken.get(prefix, 0) + 1
            code = f"{prefix}{taken[prefix]:02d}"
            tone = guess_tone(MID / name)
            new_lines.append(f"  {{ code: '{code}', cat: '{cat}', tone: '{tone}', w: {w}, h: {h}, alt: '{cat} photo by AxDflicks' }},")
            done = INBOX / "done" / folder
            done.mkdir(parents=True, exist_ok=True)
            shutil.move(str(src), str(done / src.name))
            print(f"added {src.name} as {code}, tone {tone} (photo {count}: put it in WALL in js/main.js where it ranks)")

    if not new_lines:
        print("Nothing to add. Put photos in images/inbox/portraits, editorial, street or events.")
        return
    end = text.rindex("];")
    FRAMES.write_bytes((text[:end] + "\n".join(new_lines) + "\n" + text[end:]).encode("utf-8"))
    print(f"{len(new_lines)} photo(s) added. Total frames: {count}.")
    # sys.executable = whichever Python is running this, so it works whether that's called python3, python or py
    subprocess.run([sys.executable, str(ROOT / "tools" / "make_webp.py")], check=True)  # the lighter copies the site shows
    subprocess.run([sys.executable, str(ROOT / "tools" / "build_seo.py")], check=True)  # sitemap, llms.txt, structured data
    subprocess.run([sys.executable, str(ROOT / "tools" / "stamp.py")], check=True)  # so browsers fetch the new js/frames.js


if __name__ == "__main__":
    main()
