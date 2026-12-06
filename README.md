# AxDflicks

Ade and David's photography site. Browse the gallery, open a frame, or book a shoot. It uses plain HTML, CSS, and JavaScript, with no build step.

## Run locally

Open `index.html` in a browser, or serve the folder and visit `http://localhost:8000`:

```sh
python3 -m http.server 8000
```

Add `?intro` to the URL to replay the start screen while testing.

## Add photos

1. Put photos in a category folder under `images/inbox/`: `portraits`, `editorial`, `street`, or `events`.
2. Run `python3 tools/add_photos.py`. It creates JPEG and WebP sizes, adds the photos to `js/frames.js`, and moves the originals to `images/inbox/done`. It uses `sips` on macOS or Pillow on Windows and Linux (`pip install pillow`; HEIC files also need `pillow-heif`).
3. Write a useful `alt` description and check the `tone` for each new frame in `js/frames.js`. Add each photo number to `WALL` in `js/main.js` where it should appear.
4. Run `python3 tools/build_seo.py` to refresh the sitemap, `llms.txt`, and structured data after editing descriptions. Run `python3 tools/stamp.py` after changing CSS or JavaScript so browsers load the new files.

## Where to edit

| Change | File |
| --- | --- |
| Photos, categories, descriptions, or crop positions | `js/frames.js` |
| Gallery order, film roll, or booking destinations | `js/main.js` |
| About and booking text | `index.html` |
| Colors and layout | `css/style.css` |
| About card pattern | `tools/motif.py` (regenerate `css/motif.css`) |
| Studio summary in generated search files | `tools/build_seo.py` |

Photos and logo © AxDflicks. All rights reserved. Site by [ocelabs.xyz](https://ocelabs.xyz).
