# [AxDflicks]

The website for [AxDflicks], a photo studio run by Ade and David (the A and the D). Home is one full-screen photo at a time with the name over it. Frames is a white wall of polaroids, one per photo. Clicking any photo opens a closeup with the film strip of every frame underneath.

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
| Start screen | Once per visit: the name on white with "Tap to roll". Tapping starts the film leader with sound; "No sound" starts it silent. Skipped for people who prefer reduced motion. |
| Film leader | About six seconds: a strip of film runs up the screen, fast and blurred, slows, and stops on the blue hoodie (7A). It grows to fill the screen, then flares and burns away like a projector lamp catching, with a light leak sweeping across, and the Home footage starts from its first frame underneath. With sound on, a recorded film projector (`audio/reel.mp3`) runs and clicks to a stop with the film. A tap skips it. |
| Home | The intro and nothing else. It is silent: full-screen footage (or one photo, changing every 8 seconds, if footage is off) with [AxDflicks] over it, no header and no words. Clicking the name or the footage goes to Frames, which is where the header appears. Footage is black and white with grain: one behind-the-scenes clip on upright phones (`video/home.mp4`), three side by side on wide screens (`video/home-wide.mp4`). Scrolling down shows the footer: Roll (replays the leader, stopping on a different photo each time: 7A, then 22A, then 19A, and round again, with the footage starting from a different shot to match), Instagram and the Darkroom switch. |
| Frames | Its own screen, from the menu. Every photo as a polaroid, all the same size, with its frame code on the lip. The filters narrow the wall by type; the red circle marks the one in use. Instagram and Darkroom are at the bottom. |
| Closeup | Click a photo to see it alone, with the film strip below. This is the only place the film strip appears. Step with the strip, the arrows, the arrow keys, a click on either half of the photo, or a swipe. The × or Esc closes it. |
| Red circle | The grease-pencil mark. It circles the frame you last looked at (on the film strip and on its polaroid), the active filter, the screen you are on in the menu, and whatever you point at. |
| About | A contact sheet from one shoot: black-and-white stills from the behind-the-scenes footage (`images/bts/`), two crossed out with a red ×, and the photo that made it (22A) circled in red with "this one" marked under it. Tapping it opens that photo. Beside it, the polaroid with a random photo flips over to the story. |
| Book | A photo lab order envelope: tick a kind of shoot (the box gets a red ×), write a date or note on the line, then tear-off stub: send by Instagram (copies the message and opens a chat) or Email (opens a pre-written email). The order number is the next frame on the roll. |
| Darkroom | The switch in the footer turns the lights off: the site goes dark under a red safelight, and on Frames the prints hang pegged to a drying line, swaying slightly, each one slowly coming up out of blank paper as if still in the developer tray. The choice is remembered. |

Direct links work: `#about` and `#book` open straight to that screen, `#frame-3` opens the closeup of frame 3, and `#frames` opens the polaroid wall.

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
| The About text, the booking wording on screen | `index.html` |
| Where bookings go, or the pre-written message | `EMAIL`, `INSTAGRAM` and `wireBooking` in `js/main.js` |
| The About contact sheet: which stills, which are crossed out, which photo is circled | `SHEET` in `js/main.js`; stills live in `images/bts/` |
| Leave a photo off the site without deleting it | Add `hide: true` to its line in `js/frames.js` |
| Fix a polaroid that crops badly | Add `at: 'x% y%'` to its line in `js/frames.js` (`50% 0%` keeps the top) |
| The Home footage, or turn it off | `HOME_VIDEO` (upright) and `HOME_VIDEO_WIDE` in `js/main.js`; set both to `''` for photos only |
| The projector sound | Replace `audio/reel.mp3`. It should be about 5 seconds, with its final click 4.6 seconds in (`ROLL_MS`) |
| Colours, type and spacing | The variables at the top of `css/style.css` |
| Which frames are on the film leader's strip, the ones it stops on (and where the footage starts after each), and how long it runs | `LEADER` and `LEADER_TAKES` at the top of `js/main.js`, and `ROLL_MS` further down |
| How long each Home photo stays (the first one is picked at random) | `SLIDE_MS` at the top of `js/main.js` |

One typeface, Host Grotesk (Google Fonts), in three sizes and two weights: capitals at 500 for everything you click or scan, sentence case at 400 only for real sentences and the [AxDflicks] name. Sizes: `--fs-s` 12px (labels, codes, small print), `--fs` 14px (everything else), `--fs-l` 22px (only the two card titles). Colour is black (`#141414`), white and one red (`#C3271B`); every grey is black at a lower opacity. All of it is set once at the top of `css/style.css`; Darkroom has its own safelight colours.

The logo is the name `[AxDflicks]`: black, with a red x, weight 500, 22px (`--logo`), never in capitals, wherever it appears (header, Home label, start screen, footers, Book envelope, 404). The hand mark (`images/mark.png`, black lines, no background) is only used as a stamp, always 64px (`--stamp`): on About, on Book, at the head of the film strip (white there), and as the browser tab icon.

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
