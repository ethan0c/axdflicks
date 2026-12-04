# AxDflicks

The website for AxDflicks, a photo studio run by two college students, Ade and David (the A and the D). It is a single screen built around a contact sheet: a large photo viewer, a film strip of every frame, and a film-strip nav bar.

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
| Frames | The viewer and film strip. Click a frame, use the arrows, the arrow keys, or swipe. Filters in the header narrow the strip by type. |
| Sessions | Three photos side by side. Pointing at one opens it and shows its details. |
| About | The photo you were viewing flips over to show the back of the print. |
| Book | Four buttons, one per shoot type. Tapping one opens a pre-written email to the studio. |
| Darkroom | Turns the whole site safelight red. The choice is remembered. |
| Loader | The logo, shown once per visit. Click to skip. |

Direct links work: `#sessions`, `#about` and `#book` open straight to that screen.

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
| A photo's type or description, or the order of the strip | `js/frames.js` |
| Session descriptions, the About text, the booking wording on screen | `index.html` |
| The email address bookings go to, or the pre-written email text | `EMAIL` and `writeEmail` in `js/main.js` |
| Colours, type and spacing | The variables at the top of `css/style.css` |
| The three Sessions photos | The `images/full/NN.jpg` paths in the Sessions block of `index.html` |

The typeface is Host Grotesk, loaded from Google Fonts.

## Publish

The site is hosted with GitHub Pages from the `main` branch. In the repository, go to Settings, then Pages, choose "Deploy from a branch", and select `main` and `/ (root)`. Every push to `main` then updates the live site within a couple of minutes.

## Layout

```
index.html          the page
css/style.css       all styles
js/frames.js        the list of photos
js/main.js          viewer, filters, panels, darkroom, loader
images/full         large photos (NN.jpg)
images/thumb        film-strip thumbnails (NN.jpg)
images/inbox        drop new photos here
tools/add_photos.py adds photos from the inbox
```

## Credits

Photos and logo © AxDflicks. All rights reserved; please don't reuse them without asking.

Site made by [ocelabs.xyz](https://ocelabs.xyz).
