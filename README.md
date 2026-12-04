# AxDflicks

The website for AxDflicks, a photo studio run by Ade and David (the A and the D). The page opens on one full-width photo, then a white wall of every frame. Clicking one opens a closeup with the film strip of every frame underneath.

Plain HTML, CSS and JavaScript. There is no build step and nothing to install.

## Run it locally

Open `index.html` in a browser. If something looks off when opened as a file, serve the folder instead:

```
python3 -m http.server 8000
```

Then visit `http://localhost:8000`.

## What's on the site

| Part | What it does |
|---|---|
| Opening | One photo filling the screen under the header. Click it for its closeup, or "41 frames ↓" to jump to the gallery. |
| The roll | A slim film strip of every frame under the opening photo. Click a frame for its closeup. |
| Red circle | The grease-pencil mark. It circles the frame you last looked at, on both film strips and on its code in the gallery, and circles a menu word or frame code on hover. |
| Gallery | Every photo, large, on white, each with its frame code underneath. The filters above it narrow the wall by type; the red circle marks the one in use. |
| Closeup | Click a photo to see it alone, with the film strip below. Step with the strip, the arrows, the arrow keys, a click on either half of the photo, or a swipe. The × or Esc closes it. |
| Sessions | Three cards, one per kind of shoot: a photo, its frame code, a line about it, and links to see those frames or book. |
| About | The last photo you viewed flips over to show the back of the print. |
| Book | Four buttons, one per shoot type. Tapping one opens a pre-written email to the studio. |
| Darkroom | In the footer. Turns the whole site safelight red. The choice is remembered. |
| Loader | A × D, shown once per visit. Click to skip. |

Direct links work: `#sessions`, `#about` and `#book` open straight to that screen, `#frame-3` opens the closeup of frame 3, and `#wall` skips the opening photo.

## Add photos

1. Put the new photos in `images/inbox/`, inside the folder for their type: `portraits`, `editorial`, `street` or `events`.
2. Run:
   ```
   python3 tools/add_photos.py
   ```
3. Refresh the site.

The script resizes each photo into `images/full` and `images/thumb`, gives it the next frame number, and adds a line to `js/frames.js`. Originals move to `images/inbox/done`, which is not committed. It uses the `sips` tool, so it runs on macOS only.

Afterwards, open `js/frames.js` and replace the generic `alt` text with a short description of each photo. Screen readers use it.

## Change things

| To change | Edit |
|---|---|
| A photo's type or description, or the order of the photos | `js/frames.js` |
| Session descriptions, the About text, the booking wording on screen | `index.html` |
| The email address bookings go to, or the pre-written email text | `EMAIL` and `writeEmail` in `js/main.js` |
| Colours, type and spacing | The variables at the top of `css/style.css` |
| The opening photo | `HERO_WIDE` (wide screens) and `HERO_TALL` (upright phones) at the top of `js/main.js` |
| The three Sessions photos | The `images/full/NN.jpg` paths in the Sessions block of `index.html` |

The typeface is Host Grotesk; frame codes are set in IBM Plex Mono. Both load from Google Fonts.

## Publish

The site is hosted with GitHub Pages from the `main` branch. In the repository, go to Settings, then Pages, choose "Deploy from a branch", and select `main` and `/ (root)`. Every push to `main` then updates the live site within a couple of minutes.

## Layout

```
index.html          the page
css/style.css       all styles
js/frames.js        the list of photos
js/main.js          gallery, closeup, filters, panels, darkroom, loader
images/full         large photos (NN.jpg)
images/thumb        small versions for the film strip and slow connections (NN.jpg)
images/inbox        drop new photos here
tools/add_photos.py adds photos from the inbox
```

## Credits

Photos and logo © AxDflicks. All rights reserved; please don't reuse them without asking.

Site made by [ocelabs.xyz](https://ocelabs.xyz).
