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
| Film leader | About six seconds: a strip of 35mm motion picture film runs up the screen, slows, and stops on a photo picked at random (a link like `#frame-12` stops on that frame instead). The film is plain: frames with a thick line between them and four square sprocket holes to a frame on each side, nothing printed on it. The closeup opens underneath, the photo flies from the strip to its place there, and the dark lifts. With sound on, a recorded film projector (`audio/reel.mp3`) runs and clicks to a stop with the film; if the recording has not loaded yet, the film runs silent. A tap skips to the stop. |
| Roll | In the header, beside About, styled like the other links. Plays the film leader again and stops on a photo picked at random; the same one can come up twice. |
| Frames | The page. The header is pinned flat to the top with no line under it: the name's red label in the left corner, Frames, About and Roll in the dead centre (on phones the Frames link drops out, since the name already goes back to the frames), then an Instagram link (hidden below 800px wide, where it is still on the About card), and Book now as a black block in the right corner. The two corner blocks are the same width (`--corner`) and wipe on hover the same way: the name wipes to black from the left, Book now wipes to red from the right. Below it, all 41 photos in one justified grid, shown big, with no filters and no text. Tall photos are cut to 4:5 on the wall, so opening one always shows it bigger and whole (on a phone, a photo alone in its row is already screen-wide and keeps its own shape). The order is fixed (the same every visit: the film leader's frames first, then the rest). Every row runs the full width with two or three photos (one or two on a phone), each keeping its own shape; `layRows` in `js/main.js` takes three to a row, or two when three would make the row too short. With a mouse, the photo under the pointer gets a red line round it and stays exactly where it is, and its frame number rides with the pointer on a small red label, which keeps up even when the page scrolls under a still mouse; nothing else on the wall changes. There is no footer. Clicking the name goes back to the top. |
| Closeup | Click a photo to see it alone, as big as the screen allows: always bigger than it is on the wall. On wide screens it gets the full height and the strip of film runs down the right edge, with the × above it, the arrows below, and a red Book now at the foot; on phones and upright tablets a slimmer strip runs across the foot and the photo goes edge to edge, with Book now top left (phones step by swipe or tap, without arrows). Book now there books "something like this one". The strip is 35mm film drawn to scale: every frame the same size (36 × 24mm, portraits cropped to fit), square sprocket holes along both edges (they scroll with the frames), and the frame number only under the frame you're on (or point at). This is the only place the film strip appears. Step with the strip, the arrows, the arrow keys (any of the four), a click on either half of the photo, or a swipe. The × or Esc closes it. |
| Where you are | The frame you are on has a thin white frame round it on the film strip, and its code is darker on the wall. The roll in use is on a black label, and the section you're on is darker in the header. |
| About | Not a separate screen. Pressing About turns over the photo nearest the middle of the screen, wherever you are on the wall, and a short introduction is on its back: a big photo of Ade and David together (`images/us.jpg`), edge to edge, then one short paragraph, Instagram, the Darkroom switch, and who made the site. No headline. The page only scrolls if part of that photo is off the screen. Tap the back, press About again, press Esc, or scroll it out of sight and it turns back. |
| Book | Built for the fewest taps. Not a separate screen: the wall dims and a black strip rises at the foot of the screen with one line, "What do you want shot?", already in focus (on a phone the keyboard comes straight up). No name, no date fields: who they are comes with the message. Send (or Enter) copies the message and opens the Instagram chat with @axdflicks, ready to paste, since Instagram can't be handed a message; the line can be left empty. Under the line, "Text us" (phones only) opens Messages with the request already written as a group text to both Ade and David, and "Email us" opens a pre-written email. Opened from a photo's Book now, the frame shows in front of the line (tap it to take it out) and the message says "Something like 17A" with a link to it. Book now in the header reads Close × while it is open; the ×, Esc or a tap on the wall closes it. |
| Not found | Any address that doesn't exist (say `/axdflicks/dude`) gets `404.html`: the same header (without Roll), a strip of film with a blank frame and a red × where the page should be, "That frame isn't on the roll.", and a black bar back to the frames. GitHub Pages serves it; the local Python test server shows its own plain error instead, so open `/404.html` directly to preview it (its photos and links only load on the live site). |
| Darkroom | The switch on the About card turns the lights off. The site goes near-black, the only light is a red safelight glowing from the top of the screen, and every print on the wall (and on the film strip) is seen under it, in red, each one coming up out of blank paper as if still in the developer tray. Point at a print and it comes into the light in its own colours; open one and the closeup shows it in full colour. The wall keeps its normal grid. The choice is remembered. |
| Motion | Kept small and very quick, with one easing curve (`--ease`): hover feedback answers in under a tenth of a second, and nothing hijacks the scroll. Each photo simply fades in once it has loaded; nothing moves as you scroll. With a mouse, a red line appears round the photo under the pointer and its number follows the pointer. The About photo turns over in place; the Book strip rises from the foot of the screen and sinks back the same way. In the closeup the next photo slides in from the side the film moved. The name's label wipes to black on hover, and every block button (Book now, Tap to roll, both Sends, Back to the frames on the 404) wipes to red from its right edge. Hover effects only exist where there is a mouse: phones and tablets don't get them, so nothing sticks after a tap. Everything is switched off for people who prefer reduced motion. |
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
| A photo's type or description | `js/frames.js` |
| The photo of Ade and David on the About card | Replace `images/us.jpg` (any shape; the card crops it to fit, and `object-position` on `.back .us img` in `css/style.css` keeps their faces in). If the file goes missing, a behind-the-scenes still stands in |
| The order of the photos on the wall | `LEADER` at the top of `js/main.js` lists the frames that come first, in order; the rest follow in the order of `js/frames.js` |
| The About text, the booking wording on screen | `index.html` |
| Where bookings go, or the pre-written message | `EMAIL`, `INSTAGRAM`, `TEXT_TO` (the two numbers for Text us) and `wireBooking` in `js/main.js` |
| Fix a photo that crops badly on the film leader or the film strip | Add `at: 'x% y%'` to its line in `js/frames.js` (`50% 0%` keeps the top). It also places tall photos cut to 4:5 on the wall. The closeup never crops. |
| The projector sound | Replace `audio/reel.mp3`. It should be about 5 seconds, with its final click 4.6 seconds in (`ROLL_MS`) |
| Colours, type and spacing | The variables at the top of `css/style.css` |
| Which frames are on the film leader's strip, and how long it runs | `LEADER` and `ROLL_MS` at the top of `js/main.js` (where it stops is random: `takeStop`) |

Two typefaces, both from Google Fonts. Host Grotesk does everything, in three sizes and two weights: capitals at 500 for everything you click or scan, sentence case at 400 only for real sentences. Sizes: `--fs-s` 12px (labels, codes, small print), `--fs` 14px (everything else), `--fs-l` 28 to 40px (only the Book title). Krona One is only for the name. Colour is black (`#141414`), white and one red (`#C3271B`); every grey is black at a lower opacity. Red is the name's label and the × marks; black bars are the things to tap (Tap to roll, Book now). Corners are square everywhere. All of it is set once at the top of `css/style.css`; Darkroom has its own safelight colours.

The logo is the name `axdflicks`: lowercase, Krona One, white on a red label that sits flush to an edge or corner, 18px (`--logo`, 15px on phones) everywhere (header, start screen, 404). The browser tab icon is a white `a` on the red square (`images/icon.png`). The hand mark (`images/mark.png`, black lines, no background) is only used at the head of the film strip, in white.

## Publish

The site is hosted with GitHub Pages from the `main` branch. In the repository, go to Settings, then Pages, choose "Deploy from a branch", and select `main` and `/ (root)`. Every push to `main` then updates the live site within a couple of minutes.

## Layout

```
index.html          the page
404.html            the not-found page (self-contained: its own styles, links from /axdflicks/)
css/style.css       all styles
js/frames.js        the list of photos
js/main.js          gallery, closeup, panels, darkroom, loader
images/full         large photos (NN.jpg)
images/mid          medium versions for the gallery and the film leader (NN.jpg)
images/thumb        small versions for the film strip and slow connections (NN.jpg)
images/inbox        drop new photos here
images/bts          behind-the-scenes stills (not used on the site at the moment)
audio/reel.mp3      the projector sound for the film leader
tools/add_photos.py adds photos from the inbox
```

## Credits

Photos and logo © AxDflicks. All rights reserved; please don't reuse them without asking.

Site made by [ocelabs.xyz](https://ocelabs.xyz).
