# [AxDflicks]

The website for [AxDflicks], a photo studio run by Ade and David (the A and the D). The page opens on a slow full-screen slideshow with [AxDflicks] in the middle and the film roll underneath, then a white wall of polaroids, one per frame. Clicking one opens a closeup with the film strip of every frame underneath.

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
| Intro | A full-screen slideshow that drifts and crossfades every few seconds, with [AxDflicks] over it and the header clear on top. Wide screens cycle the landscape frames, upright phones the portrait ones. Click it for the closeup of the frame showing, or "41 ↓" to jump to the gallery. |
| The roll | A slim film strip of every frame under the intro. The red circle follows the slideshow. Click a frame for its closeup. |
| Red circle | The grease-pencil mark. It circles the frame you last looked at, on both film strips and on its code in the gallery, and circles a menu word or frame code on hover. |
| Gallery | Every frame as a polaroid, all the same size, with its frame code on the lip. The filters above it narrow the wall by type; the red circle marks the one in use. |
| Closeup | Click a photo to see it alone, with the film strip below. Step with the strip, the arrows, the arrow keys, a click on either half of the photo, or a swipe. The × or Esc closes it. |
| Sessions | Three cards, one per kind of shoot: a photo, its frame code, and links to see those frames or book. |
| About | The last photo you viewed flips over to show the back of the print. |
| Book | Four buttons, one per shoot type. Tapping one opens a pre-written email to the studio. |
| Darkroom | In the footer. Turns the whole site safelight red. The choice is remembered. |
| Start screen | Once per visit: the name on white with "Tap to roll". Tapping starts the film leader with sound; "No sound" starts it silent. Skipped for people who prefer reduced motion. |
| Film leader | A hand-picked run of frames flashes past like film starting in a projector, slows frame by frame, and stops on the first intro photo, which then becomes the intro. A tap skips it. |
| Sound | "Sound off / on" at the bottom of the intro. Turning it on replays the leader with the tick, and each slide change ticks after that. Browsers only allow sound after a tap, so it is never on by itself. |

Direct links work: `#sessions`, `#about` and `#book` open straight to that screen, `#frame-3` opens the closeup of frame 3, and `#wall` skips the opening photo.

## Add photos

1. Put the new photos in `images/inbox/`, inside the folder for their type: `portraits`, `editorial`, `street` or `events`.
2. Run:
   ```
   python3 tools/add_photos.py
   ```
3. Refresh the site.

The script resizes each photo into `images/full`, `images/mid` and `images/thumb`, gives it the next frame number, and adds a line to `js/frames.js`. Originals move to `images/inbox/done`, which is not committed. It uses the `sips` tool, so it runs on macOS only.

Afterwards, open `js/frames.js` and replace the generic `alt` text with a short description of each photo. Screen readers use it.

## Change things

| To change | Edit |
|---|---|
| A photo's type or description, or the order of the photos | `js/frames.js` |
| Session descriptions, the About text, the booking wording on screen | `index.html` |
| The email address bookings go to, or the pre-written email text | `EMAIL` and `writeEmail` in `js/main.js` |
| Colours, type and spacing | The variables at the top of `css/style.css` |
| Which frames flash past in the film leader | `LEADER` at the top of `js/main.js` |
| The intro's first photo and its pace | `HERO_WIDE`, `HERO_TALL` and `SLIDE_MS` at the top of `js/main.js` |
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
images/mid          medium versions for the gallery and the film leader (NN.jpg)
images/thumb        small versions for the film strip and slow connections (NN.jpg)
images/inbox        drop new photos here
tools/add_photos.py adds photos from the inbox
```

## Credits

Photos and logo © AxDflicks. All rights reserved; please don't reuse them without asking.

Site made by [ocelabs.xyz](https://ocelabs.xyz).
