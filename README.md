# [AxDflicks]

The website for [AxDflicks], a photo studio run by Ade and David (the A and the D). The first visit opens on a film leader that rolls and stops on one photo, which opens in the closeup. Behind it is the page itself: every photo on a white wall, each in its own shape. Clicking any photo opens the closeup, with the film strip of every frame underneath.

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
| Start screen | Once per visit: white, with everything pinned to an edge. The name's red label sits flush to the top-left corner, "Tap to roll" is a black bar flush to the right edge, and "No sound" sits under it. With a mouse, moving it leaves a trail of photos that pop up under the pointer and fade. Tapping starts the film leader with sound; "No sound" starts it silent. Skipped for people who prefer reduced motion, and for links straight to About or Book. |
| Film leader | About six seconds: a strip of 35mm motion picture film runs up the screen, slows, and stops on a photo (7A on the first roll; a link like `#frame-12` stops on that frame instead). The film is drawn to scale as a print with a sound track: Academy frames with a thick frame line, four rounded sprocket holes to a frame on each side, the wavy optical sound track between the left holes and the pictures, and the frame number and the stock (`AXDFLICKS 400`) printed in the border outside the holes. The closeup opens underneath, the photo flies from the strip to its place there, and the dark lifts. With sound on, a recorded film projector (`audio/reel.mp3`) runs and clicks to a stop with the film. A tap skips to the stop. |
| Roll | In the footer under the wall. Plays the film leader again, stopping on the next photo in `LEADER_STOPS` each time (7A, 22A, 19A, 8A, then round again). |
| Frames | The page. The header is pinned flat to the top: the name's red label in the left corner, the sections printed like film edge print (▸01 Frames, ▸02 About), and Book as a black bar in the right corner. Below it, every photo in a justified grid: each keeps its own shape, and each row grows or shrinks a little so its edges line up. The frame code sits under each photo. The filters are rolls of film (Roll 01 Portraits, 10 exp); the roll in use is printed white on a black label. Roll, Instagram and Darkroom are at the bottom. Clicking the name goes back to the top with every frame showing. |
| Closeup | Click a photo to see it alone, with a strip of 35mm film below, drawn to scale: every frame the same size (36 × 24mm), with portraits sitting on their side as they do on real film, rounded sprocket holes every 4.75mm along both edges (they scroll with the frames), and the frame codes and, every third frame, the stock printed in the margin. This is the only place the film strip appears. Step with the strip, the arrows, the arrow keys, a click on either half of the photo, or a swipe. The × or Esc closes it. |
| Where you are | The frame you are on has a thin white frame round it on the film strip, and its code is darker on the wall. The roll in use is on a black label, and the section you're on is darker in the header. |
| About | Opens under the header, which stays and marks ▸02 About. On the left, a contact sheet from one shoot: three strips of 35mm with black-and-white behind-the-scenes stills (`images/bts/`), two crossed out with a red ×, and the photo that made it (22A, "the one") outlined in white. Tapping it opens that photo. On the right, the credits, like the end of a film: one line, the story, then A Ade, D David, the rolls, how many frames are on the site, and who made the site. A black "Book a frame" bar sits flush to the right edge. |
| Book | Opens under the header; Book's arrow turns to a × while it is open. "Book a frame." over the roll, edge to edge: the last three frames shot, then an empty frame with the visitor's number on it (42A, "Yours"), then unexposed film. Under it, pick the kind of shoot (picked like the rolls on the wall) and write a date or note on the line. Two bars flush to the right edge send it: by email (opens a pre-written email) or by Instagram (copies the message and opens a chat). The order number is that next frame: one past the last photo in `js/frames.js`. |
| Darkroom | The switch in the footer turns the lights off: the site goes dark under a red safelight, and the prints on the wall hang pegged to drying lines, swaying slightly, each one slowly coming up out of blank paper as if still in the developer tray. The choice is remembered. |
| Motion | Kept small and quick, with one easing curve (`--ease`). Photos rise into place the first time they scroll into view; on hover a photo leans in inside its edges and a ▸ slides in front of its code. Switching rolls crossfades the wall. In the closeup the next photo slides in from the side the film moved. The name's label wipes to black on hover. Everything is switched off for people who prefer reduced motion. |
| Photo protection | Photos can't be dragged out or saved from the right-click or long-press menu, and the page asks AI crawlers not to train on them (`noai, noimageai`). These only slow people down: nothing on a web page can stop a screenshot. |

Direct links work: `#about` and `#book` open straight to that screen, and `#frame-3` opens the closeup of frame 3.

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
| The About contact sheet: which stills, which are crossed out, which photo made it | `SHEET` in `js/main.js`; stills live in `images/bts/` |
| Leave a photo off the site without deleting it | Add `hide: true` to its line in `js/frames.js` |
| Fix a photo that crops badly on the film leader or the film strip | Add `at: 'x% y%'` to its line in `js/frames.js` (`50% 0%` keeps the top). The wall and the closeup never crop. |
| The projector sound | Replace `audio/reel.mp3`. It should be about 5 seconds, with its final click 4.6 seconds in (`ROLL_MS`) |
| Colours, type and spacing | The variables at the top of `css/style.css` |
| Which frames are on the film leader's strip, the ones it stops on, and how long it runs | `LEADER` and `LEADER_STOPS` at the top of `js/main.js`, and `ROLL_MS` further down |

Two typefaces, both from Google Fonts. Host Grotesk does everything, in three sizes and two weights: capitals at 500 for everything you click or scan, sentence case at 400 only for real sentences. Sizes: `--fs-s` 12px (labels, codes, small print), `--fs` 14px (everything else), `--fs-l` 28 to 40px (only the About and Book titles). Krona One is only for the name. Colour is black (`#141414`), white and one red (`#C3271B`); every grey is black at a lower opacity. Red is the name's label and the × marks; black bars are the things to tap (Tap to roll, Book). Corners are square everywhere. All of it is set once at the top of `css/style.css`; Darkroom has its own safelight colours.

The logo is the name `axdflicks`: lowercase, Krona One, white on a red label that sits flush to an edge or corner, 18px (`--logo`, 15px on phones) everywhere (header, start screen, footer, 404). The browser tab icon is a white `a` on the red square (`images/icon.png`). The hand mark (`images/mark.png`, black lines, no background) is only used as a stamp, always 64px (`--stamp`): on About, on Book, and at the head of the film strip (white there).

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
images/bts          behind-the-scenes stills for the About contact sheet
audio/reel.mp3      the projector sound for the film leader
tools/add_photos.py adds photos from the inbox
```

## Credits

Photos and logo © AxDflicks. All rights reserved; please don't reuse them without asking.

Site made by [ocelabs.xyz](https://ocelabs.xyz).
