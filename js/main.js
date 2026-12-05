// AxDflicks — the wall of photos, the closeup, About, Book and the film leader.
// The list of photos lives in js/frames.js. To add photos, see tools/add_photos.py.

const EMAIL = 'AxDflicks@gmail.com';
const INSTAGRAM = 'axdflicks';
const TEXT_TO = ['+17062545344', '+14705562569']; // "Text us" starts a group text to both of these
// The photos by strength, best first, by photo number (its line in js/frames.js). To place a new photo, put its number where it
// ranks; a photo missing from this list goes on the end. The site does the colour: see grade().
const WALL = [7, 42, 1, 24, 19, 2, 17, 4, 10, 3, 33, 31, 22, 6, 39, 23, 15, 12, 16, 36, 5, 28, 30, 25,
  11, 27, 26, 21, 38, 14, 32, 37, 8, 40, 13, 9, 35, 18, 29, 20, 34, 41];

// The wall graded by colour: down the ranking, each photo is the strongest of the next few whose tone differs from the two before it,
// so any row on the wall, three across or two, never has two photos of the same tone (blue, red, warm, black and white).
// A photo is never moved more than a few places from its rank; when none of the next few will do, the strongest goes anyway.
function grade(ranked) {
  const out = [];
  const rest = [...ranked];
  while (rest.length) {
    const near = new Set(out.slice(-2).map((id) => FRAMES[id - 1].tone));
    const k = rest.slice(0, 7).findIndex((id) => !near.has(FRAMES[id - 1].tone));
    out.push(...rest.splice(Math.max(k, 0), 1));
  }
  return out;
}
const ROLL_MS = 4600; // how long the film travels. audio/reel.mp3 is cut so its last click lands as the film stops.

const pad = (n) => String(n).padStart(2, '0');
const $ = (sel) => document.querySelector(sel);
// size: thumb, mid or full. WebP, half the weight of the JPEG and no visible difference (tools/make_webp.py makes them).
const src = (size, id) => `images/${size}/${pad(id)}.webp`;

// A photo whose download fails or stalls (patchy phone signal, a slow moment at the host) tries again by itself, so nobody has to refresh:
// after 1.5, 4, 10 and 20 seconds, then again whenever the connection comes back or the page comes back into view.
// Each try asks for a fresh copy (?r=2), so a bad copy held anywhere on the way can't come back, and asks for the JPEG:
// a browser that can't show WebP gets it at once.
const RETRY_MS = [1500, 4000, 10000, 20000];
const stuck = new Set(); // photos that are out of tries, waiting for the connection
const fresh = (url, n) => `${url.split('?')[0].replace(/\.webp$/, '.jpg')}?r=${n}`;
function tryAgain(img, count = true) {
  const n = count ? (img.tries = (img.tries || 0) + 1) : 0;
  if (img.srcset) img.srcset = img.srcset.split(', ').map((part) => { const [u, w] = part.split(' '); return `${fresh(u, n)} ${w}`; }).join(', ');
  img.src = fresh(img.src, n);
}
function keepTrying(img) {
  img.addEventListener('error', () => {
    if (/\.webp/.test(img.currentSrc || img.src)) { tryAgain(img, false); return; } // straight to the JPEG; that doesn't use up a try
    const n = img.tries || 0;
    if (n < RETRY_MS.length) setTimeout(() => tryAgain(img), RETRY_MS[n]);
    else stuck.add(img);
  });
  img.addEventListener('load', () => stuck.delete(img));
  return img;
}
const unstick = () => { stuck.forEach((img) => { stuck.delete(img); img.tries = 0; tryAgain(img); }); };
addEventListener('online', unstick);
document.addEventListener('visibilitychange', () => { if (!document.hidden) unstick(); });
// A download can also hang without ever failing. Any photo on screen that still hasn't arrived after 15 seconds starts over.
const stalled = 'IntersectionObserver' in window && new IntersectionObserver((seen) => seen.forEach((e) => {
  const img = e.target;
  clearTimeout(img.watch);
  if (e.isIntersecting && !img.complete) img.watch = setTimeout(() => { if (!img.complete) tryAgain(img); }, 15000);
}));
const code = (id) => FRAMES[id - 1].code; // the frame's name on the site and in links: ST12 (js/frames.js)
const codeHTML = (c) => c.replace(/\d+$/, '<b>$&</b>'); // ST<b>12</b>: on the film the number is the heavier part
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
const mouse = matchMedia('(hover: hover) and (pointer: fine)').matches;

// sel: the frame last opened. mode: 'about', 'book' or 'home' for neither. open: a closeup is showing.
const state = { sel: 3, mode: 'home', open: false };
const root = document.documentElement;
// Focus rings show only after Tab: arrow keys, Escape and clicks never leave a red square behind (see :focus-visible in style.css).
addEventListener('keydown', (e) => { if (e.key === 'Tab') root.classList.add('tabbing'); });
addEventListener('pointerdown', () => root.classList.remove('tabbing'));
const gallery = $('#gallery');
const closeup = $('#viewer');
const viewer = $('.viewer-photo');
const viewerImg = $('#viewer-img');
const strip = $('#row');
const tiles = []; // the photos on the wall, by frame number
const frameButtons = []; // the frames on the film strip under a closeup, by frame number

// ---- The wall ------------------------------------------------------------

// The order on the wall and the strip, the same every visit.
const ORDER = grade([...new Set([...WALL, ...FRAMES.map((f, i) => i + 1)])].filter((id) => FRAMES[id - 1]));
// The first 24 run past on the film leader and turn over on the start screen, and the film only ever stops on one of them.
const LEADER = ORDER.slice(0, 24);

function buildGallery() {
  FRAMES.forEach((f, i) => {
    const id = i + 1;
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'tile';
    btn.setAttribute('aria-label', `Open frame ${f.code}: ${f.alt}`);
    btn.innerHTML = '<span class="shot"><img class="ph" decoding="async"></span>';

    const img = btn.querySelector('img');
    img.alt = f.alt; // what the photo shows: search engines read it (screen readers hear the button's label instead)
    if (f.at) img.style.objectPosition = f.at;
    if (ORDER.indexOf(id) < 3) img.fetchPriority = 'high'; // the first row comes first
    else if (ORDER.indexOf(id) > 5) img.loading = 'lazy';
    img.addEventListener('load', () => img.classList.add('in')); // not on an error: it stays the pale grey box while it tries again
    keepTrying(img);
    if (stalled) stalled.observe(img);
    // Phones get the middle size, big screens the full one. A portrait file is narrower than its long edge.
    const width = (edge) => Math.round(f.w >= f.h ? edge : (edge * f.w) / f.h);
    img.sizes = '(max-width: 640px) 100vw, 50vw';
    img.srcset = `${src('mid', id)} ${width(1280)}w, ${src('full', id)} ${width(2048)}w`;
    img.src = src('full', id);

    btn.addEventListener('click', () => (state.mode === 'book' ? swapRef(id) : openCloseup(id))); // while Book is open, a tap puts it on the card
    tiles.push(btn);
  });
  layRows();
  let wide = innerWidth;
  addEventListener('resize', () => {
    if (innerWidth === wide) return; // a phone's address bar sliding away is not a resize
    wide = innerWidth;
    setMode('home');
    layRows();
  });
}

// Rows of three photos, or two when three would make the row too short (one or two on a phone).
// A row's shape is its photos' shapes added up: the bigger the number, the shorter the row comes out.
// Every photo on the wall starts loading the moment the site opens (during the start screen), in wall order, four at a time,
// so each is already there when you scroll to it. Left to itself, the browser waits until a photo is nearly on screen.
// The film strip's small prints follow. Not with Data Saver on: then each loads as it comes into view.
function warmWall() {
  if (navigator.connection?.saveData) return;
  const queue = [...ORDER.map((id) => tiles[id - 1].querySelector('img')), ...frameButtons.filter(Boolean).map((b) => b.querySelector('img'))]
    .filter((img) => img.loading === 'lazy');
  const next = () => {
    const img = queue.shift();
    if (!img) return;
    const done = () => { clearTimeout(wait); img.removeEventListener('load', done); img.removeEventListener('error', done); next(); };
    const wait = setTimeout(done, 10000); // one slow photo doesn't hold up the rest
    img.addEventListener('load', done);
    img.addEventListener('error', done);
    img.loading = 'eager';
  };
  for (let i = 0; i < 4; i++) next();
}

// Once you're down among the photos, the words in the middle of the header (Frames, About, Roll, Instagram) fade away
// and the header's white band with them, so the photos run under it; only the two corners stay, the name and Book now.
// The words come back the moment you scroll up, near the top, or (with a mouse) when the pointer goes up to the header.
function quietHeader() {
  let lastY = scrollY;
  let near = false; // the mouse is up at the header
  const set = (quiet) => root.classList.toggle('quiet', quiet && !near && state.mode === 'home');
  addEventListener('scroll', () => {
    if (lockedAt !== null) return; // a closeup holds the page still
    const y = scrollY;
    if (y < 80) set(false);
    else if (y > lastY + 3) set(true);
    else if (y < lastY - 3) set(false);
    else return; // a twitch of a finger: wait for more
    lastY = y;
  }, { passive: true });
  if (mouse) addEventListener('pointermove', (e) => {
    const was = near;
    near = e.clientY < 90;
    if (near && !was) set(false);
  }, { passive: true });
}

function layRows() {
  const phone = matchMedia('(max-width: 640px)').matches;
  const rows = [];
  for (let i = 0; i < ORDER.length;) {
    const shape = (n) => ORDER.slice(i, i + n).reduce((sum, id) => sum + FRAMES[id - 1].w / FRAMES[id - 1].h, 0);
    let n;
    if (phone) n = shape(2) < 1.5 ? 2 : 1; // two portraits share a row; anything wider gets its own
    else n = shape(3) < 3.4 || shape(2) < 1.7 ? 3 : 2; // two is right unless they are both portraits
    if (!phone && ORDER.length - i - n === 1) n = n === 3 ? 2 : 3; // never one photo alone at the end
    rows.push(ORDER.slice(i, i + n));
    i += n;
  }
  gallery.replaceChildren(...rows.map((ids) => {
    const row = document.createElement('div');
    row.className = 'row';
    // Tall photos are cut to 4:5 on the wall, so the closeup is always the bigger, whole picture.
    // Alone in a row on a phone, a photo is already as wide as the screen, so it keeps its own shape.
    ids.forEach((id) => { const f = FRAMES[id - 1]; tiles[id - 1].style.setProperty('--ar', ids.length > 1 ? Math.max(f.w / f.h, 0.8) : f.w / f.h); });
    row.append(...ids.map((id) => tiles[id - 1]));
    return row;
  }));
}

// With a mouse: the frame's number rides with the pointer on a small red label. The photo itself stays put.
// It moves once per screen refresh, and when the page scrolls under a still pointer it switches to the photo now under it.
function wireTag() {
  if (!mouse) return;
  const tag = document.createElement('span');
  tag.className = 'tag';
  tag.setAttribute('aria-hidden', 'true');
  document.body.append(tag);
  let x = -99, y = -99, over = null, queued = false;
  const draw = () => {
    queued = false;
    const tile = document.elementFromPoint(x, y)?.closest('#gallery .tile');
    if (tile !== over) {
      over = tile;
      if (tile) tag.innerHTML = codeHTML(code(tiles.indexOf(tile) + 1));
      tag.classList.toggle('on', !!tile);
    }
    tag.style.transform = `translate3d(${x}px, ${y}px, 0)`;
  };
  const queue = () => { if (!queued) { queued = true; requestAnimationFrame(draw); } };
  addEventListener('pointermove', (e) => { if (e.pointerType === 'mouse') { x = e.clientX; y = e.clientY; queue(); } }, { passive: true });
  addEventListener('scroll', queue, { passive: true });
  document.addEventListener('pointerleave', () => { x = y = -99; queue(); });
}

// ---- Closeup: one photo, with the film strip under it -----------------------

function buildStrip() {
  // The mark sits at the head of the roll and opens About.
  const leader = document.createElement('button');
  leader.type = 'button';
  leader.className = 'fr leader';
  leader.setAttribute('aria-label', 'About AxDflicks');
  leader.innerHTML = '<span class="gate"><img src="images/mark.png" alt=""></span><span class="code">A<span class="x">×</span>D</span>';
  leader.addEventListener('click', () => setMode('about'));
  strip.append(leader);

  ORDER.forEach((id) => { // in the wall's order
    const f = FRAMES[id - 1];
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'fr';
    btn.setAttribute('aria-label', `Enlarge frame ${f.code}: ${f.alt}`);
    btn.innerHTML = `<span class="gate"><img class="ph" src="${src('thumb', id)}" alt="" loading="lazy"></span><span class="code">${codeHTML(f.code)}</span>`;
    if (f.at) btn.querySelector('img').style.objectPosition = f.at;
    keepTrying(btn.querySelector('img'));
    btn.addEventListener('click', () => select(id));
    strip.append(btn);
    frameButtons[id - 1] = btn;
  });
}

// While a closeup or the Book card is up, the wall behind it stays put: a stray scroll can't knock you out of booking. overflow: hidden alone doesn't hold it on iPhones,
// so the page is pinned where it is and put back on the same spot after.
let lockedAt = null;
function syncLock() {
  const lock = state.open || state.mode === 'book';
  if (lock === (lockedAt !== null)) return;
  root.classList.toggle('lock', lock);
  if (lock) {
    lockedAt = scrollY;
    Object.assign(document.body.style, { position: 'fixed', top: `${-lockedAt}px`, left: '0', right: '0' });
  } else {
    Object.assign(document.body.style, { position: '', top: '', left: '', right: '' });
    scrollTo(0, lockedAt);
    lockedAt = null;
  }
}

// Keep the address in step, so About, Book or a single frame can be linked to.
function syncHash() {
  const hash = state.mode !== 'home' ? `#${state.mode}` : state.open ? `#${code(state.sel)}` : '';
  try { history.replaceState(null, '', hash || location.pathname + location.search); } catch (e) { /* file:// */ }
}

// The frame a link names (#ST12), if there is one. Links from before the codes (#frame-7, by photo number) still work,
// and the address is rewritten to the code as the frame opens.
function linkedFrame() {
  const h = decodeURIComponent(location.hash.slice(1)).toUpperCase();
  // as people type them: sto5 or ST5 for ST05 (no code has an O in its number)
  const typed = /^([A-Z]+?)([\dO]+)$/.exec(h);
  const k = typed ? typed[1] + String(Number(typed[2].replace(/O/g, '0'))).padStart(2, '0') : h;
  const i = FRAMES.findIndex((f) => f.code === k);
  if (i >= 0) return i + 1;
  const old = /^FRAME-(\d+)$/.exec(h);
  return old && FRAMES[old[1] - 1] ? Number(old[1]) : null;
}

// Open whatever the address names: About, Book or a frame. Anything else is the wall.
function readHash() {
  const id = linkedFrame();
  if (id) { setMode('home'); openCloseup(id); return; }
  closeCloseup();
  setMode(location.hash.slice(1));
}

let opener; // the photo the closeup was opened from, by keyboard; focus goes back to it on close

function openCloseup(id) {
  if (!state.open) opener = document.activeElement.matches(':focus-visible') ? document.activeElement : null; // a mouse click leaves nothing to return to
  state.open = true;
  closeup.hidden = false;
  void closeup.offsetWidth; // let the closed state paint so the opening animates
  closeup.classList.add('open');
  syncLock();
  select(id, 0, true);
  $('#viewer-close').focus({ preventScroll: true });
}

function closeCloseup() {
  if (!state.open) return;
  state.open = false;
  closeup.classList.remove('open');
  closeup.hidden = true;
  syncLock();
  if (opener) opener.focus({ preventScroll: true });
  syncHash();
}

// Show a frame in the closeup. dir: which way the film moved (1 forward, -1 back, 0 straight to it); the photo slides in from that side.
function select(id, dir = 0, jump = false) {
  state.sel = id;
  const f = FRAMES[id - 1];
  const full = src('full', id);

  if (!viewerImg.src.endsWith(full)) {
    // Stepping along the roll: the photo on screen slides off one side and the next comes in from the other, like turning a page.
    // Opening one: fetch it first and swap the moment it is ready, so the screen never goes blank.
    const sliding = dir !== 0 && !calm && viewerImg.src !== '';
    if (sliding) slideOut(dir);
    // If it fails: the JPEG at once, then again after a moment, and again; then the smaller copy rather than leave the screen empty.
    const fetched = new Image();
    const fallbacks = [[fresh(full, 1), 0], [fresh(full, 2), 1500], [fresh(full, 3), 4000], [fresh(src('mid', id), 4), 0], [fresh(src('mid', id), 5), 8000]];
    fetched.onerror = () => {
      const [url, wait] = fallbacks.shift() || [];
      if (url && state.sel === id) setTimeout(() => { if (state.sel === id) fetched.src = url; }, wait);
    };
    fetched.onload = () => {
      if (state.sel !== id) return; // a newer pick won
      viewerImg.src = fetched.src;
      viewerImg.alt = f.alt;
      if (sliding) slideIn(dir);
    };
    fetched.src = full;
  } else settle();

  $('#viewer-info').textContent = f.code;
  frameButtons.forEach((b, i) => b.classList.toggle('picked', i + 1 === id));
  // Bring the frame to the middle of the strip, which runs across the foot on phones and down the side on big screens.
  const fr = frameButtons[id - 1];
  strip.scrollTo({
    left: fr.offsetLeft - (strip.clientWidth - fr.offsetWidth) / 2,
    top: fr.offsetTop - (strip.clientHeight - fr.offsetHeight) / 2,
    behavior: jump || calm ? 'auto' : 'smooth',
  });
  syncHash();
  [next(id, 1), next(id, -1)].forEach((n) => { new Image().src = src('full', n); }); // so stepping feels instant
}

// The frame after (dir 1) or before (dir -1) this one; the roll runs round.
const next = (id, dir) => ORDER[(ORDER.indexOf(id) + dir + ORDER.length) % ORDER.length];
const step = (dir) => select(next(state.sel, dir), dir);

// The slide between frames. The photo leaving is a copy that glides off and is removed; the real one waits out of sight, then glides in.
// Both start from wherever the photo is right now (under a finger, or partway through the last slide), so nothing ever jumps.
const SLIDE = { duration: 420, easing: 'cubic-bezier(.22, 1, .36, 1)' };
const shift = (el) => parseFloat(getComputedStyle(el).translate) || 0; // how far it sits off centre, in px
const away = () => viewer.clientWidth + 24; // all the way out of the photo's box, with a gap between the two
function slideOut(dir) {
  const from = shift(viewerImg);
  viewerImg.getAnimations().forEach((a) => a.cancel());
  viewerImg.style.translate = '';
  const leaving = viewerImg.cloneNode();
  leaving.removeAttribute('id');
  leaving.alt = '';
  leaving.classList.add('leaving');
  viewer.append(leaving);
  leaving.animate([{ translate: `${from}px 0` }, { translate: `${-dir * away()}px 0` }], { ...SLIDE, fill: 'forwards' })
    .finished.then(() => leaving.remove(), () => leaving.remove());
  viewerImg.style.visibility = 'hidden'; // until the next photo is ready to come in
}
function slideIn(dir) {
  viewerImg.style.visibility = '';
  viewerImg.animate([{ translate: `${dir * away()}px 0` }, { translate: '0 0' }], SLIDE);
}
// A drag that didn't go far enough: the photo springs back to the middle.
function settle() {
  const from = shift(viewerImg);
  viewerImg.style.translate = '';
  if (from && !calm) viewerImg.animate([{ translate: `${from}px 0` }, { translate: '0 0' }], { duration: 300, easing: SLIDE.easing });
}

function wireViewer() {
  $('#prev').addEventListener('click', () => step(-1));
  $('#next').addEventListener('click', () => step(1));

  // Click the left half of the photo for the previous frame, the right half for the next.
  const isLeft = (e) => e.clientX < viewer.getBoundingClientRect().left + viewer.clientWidth / 2;
  viewerImg.addEventListener('click', (e) => step(isLeft(e) ? -1 : 1));
  viewerImg.addEventListener('mousemove', (e) => viewer.classList.toggle('left', isLeft(e)));

  $('#viewer-close').addEventListener('click', closeCloseup);

  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') { if (state.mode !== 'home') setMode('home'); else if (state.open) closeCloseup(); }
    if (!state.open || state.mode !== 'home' || e.target.closest('input, select, textarea')) return;
    if (e.key === 'ArrowLeft' || e.key === 'ArrowUp') { e.preventDefault(); step(-1); }
    if (e.key === 'ArrowRight' || e.key === 'ArrowDown') { e.preventDefault(); step(1); }
  });

  // Swipe on touch screens: the photo follows the finger, and a long enough or quick enough flick carries it off to the next one.
  let touch = null;
  viewer.addEventListener('touchstart', (e) => {
    const t = e.touches[0];
    touch = { x: t.clientX, y: t.clientY, at: performance.now(), from: shift(viewerImg), sideways: null };
  }, { passive: true });
  viewer.addEventListener('touchmove', (e) => {
    if (!touch || e.touches.length > 1) return;
    const dx = e.touches[0].clientX - touch.x, dy = e.touches[0].clientY - touch.y;
    if (touch.sideways === null && Math.hypot(dx, dy) > 8) touch.sideways = Math.abs(dx) > Math.abs(dy);
    if (!touch.sideways) return;
    viewerImg.getAnimations().forEach((a) => a.cancel());
    viewerImg.style.translate = `${touch.from + dx}px 0`;
  }, { passive: true });
  const letGo = (e) => {
    if (!touch) return;
    const dx = e.changedTouches[0].clientX - touch.x;
    const quick = Math.abs(dx) / (performance.now() - touch.at) > 0.35; // px per ms
    const sideways = touch.sideways;
    touch = null;
    if (!sideways) return;
    if (e.type === 'touchend' && (Math.abs(dx) > viewer.clientWidth / 4 || (quick && Math.abs(dx) > 24))) step(dx < 0 ? 1 : -1);
    else settle();
  };
  viewer.addEventListener('touchend', letGo);
  viewer.addEventListener('touchcancel', letGo);

  // A trackpad swipe or a turn of the wheel steps one frame. A trackpad keeps sending scroll after the fingers lift,
  // so after a step it waits for the scrolling to stop before it takes another.
  let wheelSum = 0, wheelQuiet, wheelSpent = false;
  viewer.addEventListener('wheel', (e) => {
    if (state.mode !== 'home') return;
    e.preventDefault();
    clearTimeout(wheelQuiet);
    wheelQuiet = setTimeout(() => { wheelSum = 0; wheelSpent = false; }, 180);
    if (wheelSpent) return;
    wheelSum += Math.abs(e.deltaX) > Math.abs(e.deltaY) ? e.deltaX : e.deltaY;
    if (Math.abs(wheelSum) > 40) { step(wheelSum > 0 ? 1 : -1); wheelSpent = true; }
  }, { passive: false });

  // The photos can't be dragged out, or saved from the right-click or long-press menu.
  // This only slows people down: nothing in a browser can stop a screenshot.
  document.addEventListener('contextmenu', (e) => { if (e.target.closest('img, .shot, .viewer-photo, .cell, .fr')) e.preventDefault(); });
  document.addEventListener('dragstart', (e) => { if (e.target.closest('img')) e.preventDefault(); });
}

// ---- About and Book --------------------------------------------------------
// About turns over the photo nearest the middle of the screen, wherever you are on the wall. Book raises a strip at the foot of the screen (on touch screens it drops from under the header, clear of the keyboard).

const about = $('#about'); // the back of the photo
const book = $('#book');
let turned = []; // the photos that are turned over: one on phones, two side by side on wider screens
let card = null; // the back showing on them: About or Book
let bookRef = null; // the frame on the Book card: "something like this"

// The photos to turn over: nearest the middle of the screen and big enough to hold the words.
// On phones that is one photo; wider, two neighbours in a row, so the card has room for the photo and the words side by side.
// Not a whole row of two big photos, though: the card would stretch the width of the screen.
function nearestTiles(must) {
  const middle = innerHeight / 2;
  const far = (set) => {
    const a = set[0].getBoundingClientRect(), b = set[set.length - 1].getBoundingClientRect();
    return Math.abs(a.top + a.height / 2 - middle) + Math.abs((a.left + b.right) / 2 - innerWidth / 2) / 2;
  };
  const wide = !matchMedia('(max-width: 640px)').matches;
  const sets = [];
  [...document.querySelectorAll('#gallery .row')].forEach((row) => {
    const inRow = [...row.children].filter((t) => t.classList.contains('tile'));
    if (wide) for (let i = 0; i + 1 < inRow.length; i++) sets.push([inRow[i], inRow[i + 1]]);
    inRow.forEach((t) => sets.push([t])); // one alone, where no two neighbours make a good shape
  });
  const fits = (set) => {
    const w = set[set.length - 1].offsetLeft + set[set.length - 1].offsetWidth - set[0].offsetLeft, h = set[0].offsetHeight;
    return set.length > 1 ? h >= 330 && w / h >= 1.15 && w / h <= 2.4 : w >= 300 && h >= 330;
  };
  const ok = sets.filter(fits).filter((set) => !must || set.includes(tiles[must - 1])); // must: a frame that has to be one of them
  const pairs = ok.filter((set) => set.length > 1);
  return (pairs.length ? pairs : ok).reduce((best, set) => (!best || far(set) < far(best) ? set : best), null) || [];
}

// Turn photos over and lay a back (About or Book) exactly over them, in their own row.
function turnOver(back, set, smooth = !calm) {
  if (!set.length) return;
  turned = set;
  card = back;
  const first = set[0], last = set[set.length - 1];
  first.parentNode.append(back);
  back.style.left = `${first.offsetLeft}px`;
  back.style.width = `${last.offsetLeft + last.offsetWidth - first.offsetLeft}px`;
  back.classList.toggle('wide', set.length > 1);
  back.hidden = false;
  void back.offsetWidth; // let the closed state paint so the turn animates
  set.forEach((t) => t.classList.add('flipped'));
  back.classList.add('on');
  back.focus({ preventScroll: true });
  first.scrollIntoView({ block: 'nearest', behavior: smooth ? 'smooth' : 'auto' }); // only moves if part of it is off the screen
}

function turnBack() {
  if (!turned.length) return;
  if (document.activeElement === card) card.blur();
  turned.forEach((t) => t.classList.remove('flipped'));
  card.classList.remove('on');
  turned = [];
  card = null;
}

function setMode(mode) {
  if (mode !== 'about' && mode !== 'book') mode = 'home';
  if (mode !== 'home') closeCloseup(); // the mark on the film strip opens About from the closeup
  state.mode = mode;
  if (mode !== 'home') root.classList.remove('quiet'); // About and Book show where you are in the header

  // About and Book each turn over a photo (or two) and show their back. Switching from one to the other swaps the back.
  turnBack();
  if (mode === 'about') turnOver(about, nearestTiles());
  if (mode === 'book') openBook();
  root.classList.toggle('booking-on', mode === 'book');
  tiles.forEach((t, i) => t.setAttribute('aria-label', `${mode === 'book' ? 'Book a shoot like' : 'Open'} frame ${code(i + 1)}: ${FRAMES[i].alt}`));

  // The header shows where you are: the section in black, and Book's arrow turns to a × while it is open.
  $('#nav-frames').classList.toggle('on', mode === 'home');
  document.querySelectorAll('.nav [data-mode]').forEach((a) => a.classList.toggle('on', a.dataset.mode === mode));
  const bar = $('.nav .bar');
  bar.querySelector('b').textContent = mode === 'book' ? 'Close' : 'Book now';
  bar.querySelector('span').textContent = mode === 'book' ? '×' : '→';

  syncLock();
  syncHash();
  pinToScreen.now?.();
}

// iPhone Safari can leave the page offset from the screen after a zoom, so fixed things like the header hang partway down.
// Not zoomed, the screen and the page must line up: a scroll to where we are re-seats them.
function pinToScreen() {
  const vv = window.visualViewport;
  if (!vv) return;
  const pin = () => { if (Math.abs(vv.scale - 1) < 0.01 && vv.offsetTop > 1) scrollTo(scrollX, scrollY); };
  vv.addEventListener('resize', pin);
  vv.addEventListener('scroll', pin);
  pinToScreen.now = pin;
}

function wireModes() {
  // About and Book in the header (and anything else marked data-mode). Pressing the open one again closes it.
  document.querySelectorAll('[data-mode]').forEach((el) => {
    el.addEventListener('click', (e) => {
      e.preventDefault();
      if (el.dataset.mode === 'book') bookRef = null; // from the header: the card picks up the photo it turns over
      setMode(el.dataset.mode === state.mode ? 'home' : el.dataset.mode);
    });
  });

  // The turned photo turns back with a tap. Scrolled out of sight, it turns back by itself.
  about.addEventListener('click', (e) => { if (!e.target.closest('a, button')) setMode('home'); });
  about.addEventListener('keydown', (e) => { if (e.key === 'Enter' && e.target === about) setMode('home'); });
  if ('IntersectionObserver' in window) new IntersectionObserver(([e]) => { if (!e.isIntersecting && state.mode === 'about') setMode('home'); }).observe(about);
  // The Book card the same way; a tap on its buttons sends instead.
  book.addEventListener('click', (e) => { if (!e.target.closest('a, button, .print')) setMode('home'); });
  if ('IntersectionObserver' in window) new IntersectionObserver(([e]) => { if (!e.isIntersecting && state.mode === 'book') setMode('home'); }).observe(book);

  // Frames in the header, and the name, go back to the top of the wall.
  const toTop = (e) => { e.preventDefault(); closeCloseup(); setMode('home'); scrollTo({ top: 0, behavior: calm ? 'auto' : 'smooth' }); };
  $('#nav-frames').addEventListener('click', toTop);
  $('#home').addEventListener('click', toTop);

  addEventListener('hashchange', readHash);
  readHash();
}

// ---- Darkroom ----------------------------------------------------------

function wireDarkroom() {
  const btn = $('.dark[aria-pressed]');
  const show = () => {
    const on = root.classList.contains('safe');
    btn.setAttribute('aria-pressed', on);
    btn.textContent = on ? 'On' : 'Off';
  };
  btn.addEventListener('click', () => {
    const on = root.classList.toggle('safe');
    try { localStorage.setItem('axd-darkroom', on ? '1' : '0'); } catch (e) { /* private mode */ }
    show();
  });
  show();
}

// ---- Booking: circle photos, then Instagram, a text or email. No server needed ----

// A red pencil ring, drawn freehand round the photo the way a contact sheet gets marked: once round and a little past
// where it started, a touch wobbly, tightening as it closes. Each photo gets its own (seeded by its number), the same every time.
function scribble(id, ar) {
  let r = id * 7919;
  const rand = () => ((r = (r * 9301 + 49297) % 233280) / 233280);
  const w = 100 * ar, h = 100; // the ring is drawn in the photo's own shape, so the pencil line is the same thickness all round
  const start = -Math.PI * (0.62 + rand() * 0.2); // just left of the top
  const turn = Math.PI * 2 * (1.1 + rand() * 0.08);
  const tilt = (rand() - 0.5) * 0.08, p1 = rand() * 6, p2 = rand() * 6;
  const pts = [];
  for (let i = 0; i <= 72; i++) {
    const t = i / 72, a = start + turn * t;
    const k = 1 + 0.03 * Math.sin(2 * a + p1) + 0.02 * Math.sin(3 * a + p2) - 0.07 * t;
    const x = Math.cos(a) * (w / 2 - 9) * k, y = Math.sin(a) * (h / 2 - 9) * k;
    pts.push(`${(w / 2 + x - y * tilt).toFixed(1)} ${(h / 2 + y + x * tilt).toFixed(1)}`);
  }
  return { box: `0 0 ${w.toFixed(1)} ${h}`, d: `M${pts.join('L')}` };
}

// Book: turn over the photo it is about (from a closeup), or else the one nearest the middle of the screen, and put it on the card.
function openBook() {
  let set = bookRef ? nearestTiles(bookRef) : [];
  if (!set.length) set = nearestTiles();
  if (!bookRef) { // from the header: the bigger of the photos turned over
    const big = set.reduce((a, t) => (t.offsetWidth * t.offsetHeight > a.offsetWidth * a.offsetHeight ? t : a), set[0]);
    bookRef = big ? tiles.indexOf(big) + 1 : ORDER[0];
  }
  turnOver(book, set, false); // straight into view: the page holds still while Book is open
  book.querySelector('.print').style.setProperty('--ring-delay', calm ? '0s' : '.45s'); // once the card has turned
  showRef();
}

// A tap on another photo while Book is open: it takes the print's place, and the ring is drawn round it again.
function swapRef(id) {
  if (id === bookRef) return;
  bookRef = id;
  book.querySelector('.print').style.setProperty('--ring-delay', '0s');
  showRef();
  $('#book-said').textContent = `${code(id)} is on the card.`;
}

// Put the frame on the card as a print, and circle it once it has loaded and has a size.
function showRef() {
  const img = book.querySelector('.print img');
  $('#book-code').innerHTML = codeHTML(code(bookRef));
  book.setAttribute('aria-label', `Book a shoot like frame ${code(bookRef)}`);
  $('#book-said').textContent = '';
  book.querySelector('.print').classList.remove('drawn');
  img.classList.remove('in');
  img.alt = FRAMES[bookRef - 1].alt;
  const land = () => { img.classList.add('in'); circle(); };
  img.onload = land;
  img.src = src('mid', bookRef);
  if (img.complete) requestAnimationFrame(land);
}

// The red pencil ring round the print: a little bigger than the photo, in its shape, drawn in each time a photo lands on the card.
function circle() {
  const print = book.querySelector('.print');
  const img = print.querySelector('img');
  if (!img.offsetWidth || !img.complete) return;
  const w = img.offsetWidth * 1.42, h = img.offsetHeight * 1.42;
  const { box, d } = scribble(bookRef, w / h);
  let svg = print.querySelector('.ring');
  if (!svg) {
    svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
    svg.classList.add('ring');
    svg.innerHTML = '<path pathLength="1"/>';
    print.append(svg);
  }
  Object.assign(svg.style, { width: `${w}px`, height: `${h}px` });
  svg.setAttribute('viewBox', box);
  svg.firstChild.setAttribute('d', d);
  print.classList.remove('drawn');
  void print.offsetWidth; // start the line from nothing again
  print.classList.add('drawn');
}

function wireBooking() {
  const form = book;
  const said = $('#book-said');

  // The message: a hello, and the frame on the card with its link.
  const request = () => [
    'Hi Ade and David, I\'d like to book a shoot.',
    bookRef && `Something like this one:\n${code(bookRef)}: ${location.origin}${location.pathname}#${code(bookRef)}`,
  ].filter(Boolean).join('\n\n');

  // Send: Instagram cannot be handed a message, so copy it and open the chat ready to paste.
  form.addEventListener('submit', (e) => {
    e.preventDefault();
    const text = request();
    const copied = navigator.clipboard ? navigator.clipboard.writeText(text).then(() => true, () => false) : Promise.resolve(false);
    window.open(`https://ig.me/m/${INSTAGRAM}`, '_blank', 'noopener');
    copied.then((ok) => { said.textContent = ok ? 'Copied. Paste it into the chat.' : `Message @${INSTAGRAM} on Instagram.`; });
  });

  // Text: Messages opens with the request already written, to both numbers at once. Only offered where a text can go out:
  // phones and tablets, and Macs (Messages sends from there too). Not on Windows or Linux computers.
  const apple = /iPhone|iPad|iPod|Mac/.test(navigator.userAgent);
  if (apple || matchMedia('(pointer: coarse)').matches) root.classList.add('can-text');
  $('#send-text').addEventListener('click', () => {
    const body = encodeURIComponent(request());
    location.href = apple ? `sms://open?addresses=${TEXT_TO.join(',')}&body=${body}` : `sms:${TEXT_TO.join(',')}?body=${body}`;
    said.textContent = '';
  });

  $('#send-email').addEventListener('click', () => {
    location.href = `mailto:${EMAIL}?subject=${encodeURIComponent('Shoot request')}&body=${encodeURIComponent(request())}`;
    said.textContent = `Nothing opened? ${EMAIL}`;
  });

  // The arrows beside the print, and a swipe across it on touch screens, step through the frames in the wall's order.
  book.querySelectorAll('.flick').forEach((b) => b.addEventListener('click', () => swapRef(next(bookRef, +b.dataset.step))));
  const print = book.querySelector('.print');
  let startX = null;
  print.addEventListener('touchstart', (e) => { startX = e.touches[0].clientX; }, { passive: true });
  print.addEventListener('touchend', (e) => {
    const dx = startX === null ? 0 : e.changedTouches[0].clientX - startX;
    startX = null;
    if (Math.abs(dx) > 40) swapRef(next(bookRef, dx < 0 ? 1 : -1));
  });

  // Book now in the closeup: back to the wall, where that very photo turns over to the booking card.
  $('#book-this').addEventListener('click', () => {
    const id = state.sel;
    closeCloseup();
    tiles[id - 1].scrollIntoView({ block: 'center', behavior: 'auto' });
    bookRef = id;
    setMode('book');
  });
}

pinToScreen();
buildGallery();
buildStrip();
warmWall();
quietHeader();
wireViewer();
wireModes();
wireDarkroom();
wireBooking();
wireTag();

// After a mouse click, nothing keeps focus, so the red keyboard ring never turns up later when the keys are used to scroll.
document.addEventListener('click', (e) => {
  const el = e.target.closest('a, button');
  if (e.detail && el === document.activeElement) el.blur();
});

// ---- Start screen and film leader ---------------------------------------
// Tap to roll: a strip of film runs up the screen, slows, and stops on one photo.
// That photo then flies into the closeup, which opens around it; closing the closeup shows the wall.

const reel = new Audio(); // the recorded projector; fetched by loadReel while the start screen waits
const loadReel = () => { if (!reel.src) { reel.preload = 'auto'; reel.src = 'audio/reel.mp3'; } };
let rolling = false;
const takeStop = () => LEADER[Math.floor(Math.random() * LEADER.length)]; // where the film stops: one of the strongest, at random
// The frames on the strip, in order, ending on the one it stops on.
const leaderRun = (last) => LEADER.filter((id) => id !== last).concat(last);
const place = (el, r) => Object.assign(el.style, { left: `${r.left}px`, top: `${r.top}px`, width: `${r.width}px`, height: `${r.height}px` });
const FLY_MS = 750; // the stopped frame's flight from the film to the closeup

// The flying photo is laid out once, at its landing place and size, and only transform and clip-path move it,
// which phones can animate smoothly. This works out where it starts: shrunk and cropped to exactly what the stopped frame shows.
function takeOff(land, cell, at) {
  const [px, py] = (at || '50% 30%').split(' ').map((v) => parseFloat(v) / 100); // the frame's crop, as on the film
  const s = Math.max(cell.width / land.width, cell.height / land.height);
  const ox = (land.width * s - cell.width) * px; // where the crop begins, in the shrunk photo
  const oy = (land.height * s - cell.height) * py;
  return {
    transform: `translate(${cell.left - land.left - ox}px, ${cell.top - land.top - oy}px) scale(${s})`,
    clipPath: `inset(${oy / s}px ${land.width - (ox + cell.width) / s}px ${land.height - (oy + cell.height) / s}px ${ox / s}px)`,
  };
}

// Where a photo sits in the open closeup: as big as fits in the photo area, centred.
function landing(id) {
  const box = viewer.getBoundingClientRect();
  const f = FRAMES[id - 1];
  const scale = Math.min(box.width / f.w, box.height / f.h);
  const width = f.w * scale;
  const height = f.h * scale;
  const down = parseFloat(getComputedStyle(viewerImg).objectPosition.split(' ')[1]) / 100; // centred, or at the foot on phones
  return { left: box.left + (box.width - width) / 2, top: box.top + (box.height - height) * (Number.isNaN(down) ? 0.5 : down), width, height };
}

function rollLeader(last, withSound) {
  if (rolling) return;
  rolling = true;
  const loader = $('#loader');
  const film = $('#film');
  const big = $('#leader-img'); // the stopped frame, which flies to the closeup
  const run = leaderRun(last);
  new Image().src = src('full', last); // sharp by the time the film stops

  // The strip: the run of frames, then two more so the film carries on below the stop.
  film.replaceChildren(...run.concat(run.slice(0, 2)).map((id) => {
    const cell = document.createElement('div');
    cell.className = 'cell';
    cell.innerHTML = `<img src="${src('mid', id)}" alt="">`;
    if (FRAMES[id - 1].at) cell.firstChild.style.objectPosition = FRAMES[id - 1].at;
    return cell;
  }));
  film.style.transition = 'none';
  film.style.transform = '';
  big.hidden = true;
  root.classList.add('loading');
  loader.classList.remove('wait', 'settle');

  // Behind the leader: back to the top of the wall with nothing open, so the closeup opens cleanly.
  closeCloseup();
  setMode('home');
  scrollTo(0, 0);

  // Run the film up until the last frame is in the middle: quick away, long slow stop.
  const stopCell = film.children[run.length - 1];
  void film.offsetWidth;
  film.style.transition = `transform ${ROLL_MS}ms cubic-bezier(.25, 1, .5, 1), opacity .5s`;
  film.style.transform = `translateY(${-stopCell.offsetTop + film.children[0].offsetTop}px)`;
  // The sound must never stop the film: Safari on iPhone can refuse to rewind or play a sound it hasn't loaded yet.
  if (withSound) { try { reel.currentTime = 0; } catch (e) { /* not loaded yet: it plays from the start anyway */ } reel.play()?.catch?.(() => {}); }

  // The film has stopped: the stopped frame lifts off the film at once and flies to its place in the closeup, opening underneath,
  // while the film drops away and the dark lifts. Nothing waits, and the film is gone before the closeup shows through.
  const settle = () => {
    loader.onclick = null;
    const cell = stopCell.getBoundingClientRect();
    root.classList.add('landing'); // hides the closeup's own photo until the flying one lands
    openCloseup(last);
    const land = landing(last);
    // The middle size is already loaded (it was on the film), so it flies at once; the full size takes over when it arrives.
    big.src = src('mid', last);
    const sharp = new Image();
    sharp.onload = () => { if (!big.hidden) big.src = sharp.src; };
    sharp.src = src('full', last);
    place(big, land);
    Object.assign(big.style, { transition: 'none', ...takeOff(land, cell, FRAMES[last - 1].at) });
    big.hidden = false;
    film.style.transition = 'opacity .18s ease-out';
    loader.classList.add('lift'); // the film drops away behind the frame
    void big.offsetWidth; // let the start paint so the flight animates
    requestAnimationFrame(() => {
      loader.classList.add('settle'); // the dark lifts
      Object.assign(big.style, { transition: '', transform: 'none', clipPath: 'inset(0)' });
    });
    // Landed: hand over to the closeup's own photo, but only once it is ready, so the swap can't flash.
    const gaveUp = Date.now() + FLY_MS + 4000; // a photo that never loads mustn't hold the screen forever
    const handOver = () => {
      const ready = viewerImg.complete && viewerImg.naturalWidth && viewerImg.src.endsWith(src('full', last));
      if (!ready && Date.now() < gaveUp) { setTimeout(handOver, 50); return; }
      root.classList.remove('loading', 'landing');
      loader.classList.remove('settle', 'lift');
      film.replaceChildren();
      big.hidden = true;
      big.removeAttribute('style');
      rolling = false;
    };
    setTimeout(handOver, calm ? 0 : FLY_MS);
    try { sessionStorage.setItem('axd-seen', '1'); } catch (e) { /* private mode */ }
  };

  const timer = setTimeout(settle, ROLL_MS);
  // A tap while it rolls skips to the stop.
  loader.onclick = () => {
    clearTimeout(timer);
    reel.pause();
    film.style.transition = 'opacity .5s';
    settle();
  };
}

// Start screen, with a mouse: moving it leaves a trail of photos that pop up under the pointer and fade.
const FIRST = LEADER[0]; // the first photo on the touch screen grid: index.html preloads its thumbnail
const TRAIL_GAP = 80; // how far the pointer travels before the next photo drops
function imageTrail(box) {
  if (calm || !mouse) return () => {};
  const layer = document.createElement('div');
  layer.className = 'trail';
  layer.setAttribute('aria-hidden', 'true');
  box.prepend(layer);
  let k = 0;
  let last = null;
  const drop = (e) => {
    if (e.pointerType !== 'mouse') return;
    if (last && Math.hypot(e.clientX - last.x, e.clientY - last.y) < TRAIL_GAP) return;
    last = { x: e.clientX, y: e.clientY };
    const f = FRAMES[LEADER[k] - 1];
    const img = new Image();
    img.className = 'ph';
    img.alt = '';
    img.src = src('mid', LEADER[k]);
    img.style.cssText = `left:${e.clientX}px;top:${e.clientY}px;width:${f.w >= f.h ? 240 : 160}px;aspect-ratio:${f.w} / ${f.h}`;
    img.addEventListener('animationend', () => img.remove());
    layer.append(img);
    k = (k + 1) % LEADER.length;
  };
  box.addEventListener('pointermove', drop);
  return () => { box.removeEventListener('pointermove', drop); layer.remove(); };
}

// Start screen, on touch screens: no pointer to leave a trail, so the white hides a grid of blank cards instead (no lines drawn).
// Now and then one turns over to show a photo, holds it, and turns back: only a few at a time, at random, in blocks of different sizes.
// That is the hint. Once a finger touches the grid, the random turning stops and only the finger lights photos, until it has been still for a few seconds.
function flipGrid(box) {
  if (mouse) return () => {};
  const layer = document.createElement('div');
  layer.className = 'flips';
  layer.setAttribute('aria-hidden', 'true');
  box.prepend(layer);
  let timer;
  let deck = []; // frames still to be shown, shuffled, so the same photo doesn't come up twice in a row
  let cards = [];
  let touchedAt = -Infinity; // the last time a finger was on the grid
  const QUIET_MS = 4000; // while someone draws, and this long after, only their finger lights photos

  // Turn a card over to a photo, hold it, and turn it back.
  const flash = (card, hold, pick) => {
    if (card.busy) return;
    card.busy = true;
    if (!deck.length) deck = FRAMES.map((f, i) => i + 1).sort(() => Math.random() - 0.5);
    const id = pick || deck.pop();
    if (pick) deck = deck.filter((d) => d !== pick);
    const img = card.querySelector('img');
    img.style.objectPosition = FRAMES[id - 1].at || '';
    // The smallest file that is still sharp at this card's size on this screen. The card crops to a square, so the photo's short edge
    // is what counts: thumbs are at least 400px on the long edge, mids 1280px.
    const f = FRAMES[id - 1];
    const ratio = Math.min(f.w, f.h) / Math.max(f.w, f.h);
    const need = card.side * (window.devicePixelRatio || 1);
    img.src = src(need <= 400 * ratio ? 'thumb' : need <= 1280 * ratio ? 'mid' : 'full', id);
    img.decode().then(() => card.classList.add('on'), () => {}).then(() => setTimeout(() => {
      card.classList.remove('on');
      card.busy = false;
      card.last = Date.now();
    }, hold));
  };

  const build = () => {
    clearTimeout(timer);
    const cols = innerWidth < 500 ? 6 : innerWidth < 900 ? 9 : 12; // small squares, lots of them
    const cell = innerWidth / cols;
    const rows = Math.ceil(innerHeight / cell);
    layer.style.setProperty('--cols', cols);
    layer.style.setProperty('--cell', `${cell}px`);
    // Lay the cards: mostly single squares, with some wide, tall and big ones scattered through.
    const taken = new Set();
    const keepClear = [...box.querySelectorAll('.wm, button')].map((el) => el.getBoundingClientRect());
    cards = [];
    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        if (taken.has(r * cols + c)) continue;
        const pick = Math.random();
        let [w, h] = pick < 0.03 ? [3, 3] : pick < 0.1 ? [2, 2] : pick < 0.2 ? [2, 1] : pick < 0.3 ? [1, 2] : [1, 1];
        const free = () => { for (let y = r; y < r + h; y++) for (let x = c; x < c + w; x++) if (x >= cols || y >= rows || taken.has(y * cols + x)) return false; return true; };
        if (!free()) [w, h] = [1, 1];
        for (let y = r; y < r + h; y++) for (let x = c; x < c + w; x++) taken.add(y * cols + x);
        const card = document.createElement('div');
        card.className = `flip${Math.random() < 0.35 ? ' tip' : ''}`; // most turn sideways, some tip over top to bottom
        card.style.gridArea = `${r + 1} / ${c + 1} / span ${h} / span ${w}`;
        Object.assign(card, { row: r, col: c, w, h, side: Math.max(w, h) * cell - 6 }); // where it sits and how big its photo is, inside the 3px edge
        card.innerHTML = '<span class="card"><span class="face"></span><span class="face pic"><img class="ph" alt=""></span></span>';
        // Photos only where they can be seen: never under the name's label, Tap to roll or No sound.
        const x = c * cell, y = r * cell;
        card.usable = !keepClear.some((k) => x < k.right && x + w * cell > k.left && y < k.bottom && y + h * cell > k.top);
        cards.push(card);
      }
    }
    layer.replaceChildren(...cards);
    const usable = cards.filter((card) => card.usable);
    const most = Math.max(2, Math.round(usable.length * 0.09)); // sparse: about one card in eleven at most, a hint that the grid does something

    if (calm) { usable.sort(() => Math.random() - 0.5).slice(0, most).forEach((card) => flash(card, 1e9)); return; } // reduced motion: a still scatter, no turning

    const tick = () => {
      if (Date.now() - touchedAt < QUIET_MS) { timer = setTimeout(tick, 400); return; } // someone is drawing: leave the grid to them
      const up = usable.filter((card) => card.classList.contains('on') || card.busy);
      if (up.length < most) {
        const down = usable.filter((card) => !card.classList.contains('on') && !card.busy && Date.now() - (card.last || 0) > 4000);
        const card = down[Math.floor(Math.random() * down.length)];
        if (card) flash(card, 1400 + Math.random() * 2600); // each holds its photo for a different time
      }
      timer = setTimeout(tick, 220 + Math.random() * 700); // and they turn at an uneven pace
    };
    if (!opened) {
      // The first photo turns over the moment the screen appears: the strongest frame, which index.html has already started
      // fetching, in a small card near the middle.
      opened = true;
      const mid = (c) => Math.hypot((c.col + 0.5) * cell - innerWidth / 2, (c.row + 0.5) * cell - innerHeight * 0.42);
      const first = usable.filter((c) => c.w === 1 && c.h === 1).sort((a, b) => mid(a) - mid(b))[0];
      if (first) flash(first, 2400, FIRST);
      timer = setTimeout(tick, 900); // the random ones join a moment later
    } else tick();
  };

  let opened = false;
  build();
  let wide = innerWidth;
  const resize = () => { if (innerWidth !== wide) { wide = innerWidth; build(); } }; // turned sideways: lay the grid again
  addEventListener('resize', resize);
  // A finger on the screen lights up the cards it passes over, so drawing a line leaves a trail of photos behind it.
  const touch = (e) => {
    if (e.pointerType === 'mouse' || e.target.closest('button')) return;
    touchedAt = Date.now();
    const r = layer.getBoundingClientRect();
    const cell = parseFloat(layer.style.getPropertyValue('--cell'));
    const col = Math.floor((e.clientX - r.left) / cell);
    const row = Math.floor((e.clientY - r.top) / cell);
    const card = cards.find((c) => c.col <= col && col < c.col + c.w && c.row <= row && row < c.row + c.h);
    if (card?.usable) flash(card, 900 + Math.random() * 700);
  };
  box.addEventListener('pointerdown', touch);
  box.addEventListener('pointermove', touch);
  return () => {
    clearTimeout(timer);
    removeEventListener('resize', resize);
    box.removeEventListener('pointerdown', touch);
    box.removeEventListener('pointermove', touch);
    layer.remove();
  };
}

// The start screen: fetch the strip's frames and the sound while it waits. A link to one frame (#ST12) rolls to that frame.
function startScreen() {
  const first = linkedFrame() || takeStop();
  leaderRun(first).forEach((id) => { new Image().src = src('mid', id); });
  loadReel();
  const stopTrail = imageTrail($('#start')); // with a mouse
  const stopGrid = flipGrid($('#start')); // on touch screens
  const go = (withSound) => { stopTrail(); stopGrid(); rollLeader(first, withSound); };
  $('#roll-mute').addEventListener('click', (e) => { e.stopPropagation(); go(false); });
  // With a mouse, a click anywhere rolls. On touch screens only Tap to roll does: the rest of the screen is for drawing on the grid.
  $('#start').addEventListener('click', (e) => {
    e.stopPropagation(); // or the same tap would reach the film and skip it
    if (mouse || e.target.closest('#roll-go')) go(true);
  });
}

// "Roll" in the header plays the leader again, with sound, and stops on a random frame.
$('#reroll').addEventListener('pointerdown', loadReel, { once: true }); // a finger or a mouse on its way to pressing it
$('#reroll').addEventListener('click', () => {
  const id = takeStop();
  if (calm) { openCloseup(id); return; }
  loadReel();
  rollLeader(id, true);
});

if (root.classList.contains('loading')) startScreen();
