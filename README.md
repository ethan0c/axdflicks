# AxDflicks

The photography site for Ade and David. Browse the gallery, open a frame for a closer look, or book a shoot. The site is plain HTML, CSS, and JavaScript, with no dependencies or build step.

## Run locally

Open `index.html` in a browser. If your browser restricts local files, serve the folder:

```sh
python3 -m http.server 8000
```

Then open `http://localhost:8000`.

## Add photos

1. Put photos in a category folder under `images/inbox/`: `portraits`, `editorial`, `street`, or `events`.
2. Run `python3 tools/add_photos.py`. The script makes full (2048 px), medium (1280 px), and thumbnail (400 px tall) versions, each as a JPEG and a WebP copy about half the size (the site shows the WebP and falls back to the JPEG), adds them to `js/frames.js`, and moves the originals to `images/inbox/done`. On macOS it uses the built-in `sips`. On Windows or Linux it uses Pillow (`pip install pillow`, plus `pip install pillow-heif` for iPhone HEIC photos). The WebP copies use `cwebp` if it is installed (`brew install webp`), otherwise Pillow; `python3 tools/make_webp.py` makes any that are missing.
3. Replace each new photo's generic `alt` text in `js/frames.js` with a description, then run `python3 tools/build_seo.py`.
4. Check each new photo's `tone` in `js/frames.js` (blue, red, warm or mono: the script guesses from its colours and gets about five in six right), and put its photo number where it ranks in `WALL` in `js/main.js`. The site arranges the wall from those two: strongest first, and no row with two photos of the same tone.

The SEO script updates `sitemap.xml`, `llms.txt`, and the structured data in `index.html` from the photo list. It runs automatically when photos are added; rerun it after editing descriptions.

## Make changes

| Change | File |
| --- | --- |
| Photo descriptions, categories, or crop position (`at`) | `js/frames.js` |
| Gallery order (strongest first; the first 24 are the film leader), or booking destinations | `js/main.js` (`WALL`, `ROLL_MS`, `EMAIL`, `INSTAGRAM`, `TEXT_TO`) |
| About and booking text | `index.html` |
| Colors, typography, or layout | `css/style.css` |
| About card's zigzag motif strip (pattern and colours) | `tools/motif.py` (then run it, and `tools/stamp.py`) |
| Studio summary used in generated SEO files | `tools/build_seo.py` (then rerun it) |
| About photo, share image, or projector audio | `images/us.jpg`, `images/og.jpg`, `audio/reel.mp3` |

Direct links to `#about`, `#book`, and a frame by its code, `#ST12`, open those views (old `#frame-3` links still open the same photo). A code is PT, ED, ST or EV for the category and a number; `tools/add_photos.py` gives new photos the next one. Never change or reuse a code once it is out in the world. `404.html` is the custom not found page; preview it directly when using the local Python server.

## Publish

Publish the root of the `main` branch with GitHub Pages. After changing anything in `css/` or `js/`, run `python3 tools/stamp.py` before pushing, so browsers fetch the new files instead of an old saved copy.

The start screen shows once per visit. To see it again while testing, add `?intro` to the address.

Until the domain is connected, the site lives at https://ethan0c.github.io/axdflicks/.

**Live site switch:** `python3 tools/live.py` says where the site is. `python3 tools/live.py on` moves it to axdflicks.com, and `off` moves it back. The switch adds or removes the `CNAME` file and rewrites every address the site gives out (canonical link, share previews, sitemap, robots.txt, llms.txt, structured data, and the links on the not-found page). Commit and push after flipping it. Connect the DNS first: see [Connect axdflicks.com](docs/domain-connect.md).

## Credits

Photos and logo © AxDflicks. All rights reserved. Site by [ocelabs.xyz](https://ocelabs.xyz).
