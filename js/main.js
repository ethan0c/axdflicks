// AxDflicks — gallery, closeup and panels.
// The list of photos lives in js/frames.js. To add photos, see tools/add_photos.py.

const EMAIL = 'AxDflicks@gmail.com';
// The intro slideshow starts on these frames: one for wide screens, one for upright phones.
const SLIDE_MS = 8000; // how long each home photo stays
// Short, silent, looping footage on home: one clip for upright screens, three side by side for wide ones.
// Set both to '' to show the photos instead.
const HOME_VIDEO = 'video/home.mp4';
const HOME_VIDEO_WIDE = 'video/home-wide.mp4';
// The recorded projector sound for the leader. It is cut so its last click lands as the film stops.
const REEL_SOUND = 'audio/reel.mp3';
// The frames on the strip of film that runs past in the leader: the strongest and most varied, in this order.
// When home is footage, each roll stops on the next of these frames and starts the footage `at` that many seconds in,
// then the list comes round again. On upright screens 0, 4 and 8 are the clip's three shots.
const LEADER_TAKES = [
  { stop: 7, at: 0 }, // the blue hoodie; the clip opens by the pillar
  { stop: 22, at: 4 }, // the graduate on the grass, then the footage of that shoot
  { stop: 19, at: 8 }, // four friends at dusk; the clip walks across the lawn
];
const LEADER = [17, 1, 19, 4, 22, 3, 12, 23, 26, 6, 21, 14, 27, 30, 2, 33, 16, 39, 10, 25, 38, 8, 24, 5];
const pad = (n) => String(n).padStart(2, '0');
const $ = (sel) => document.querySelector(sel);

// mode: which panel is open ('home' for none). wall: the Frames screen is showing. open: a closeup is showing.
const state = { sel: 3, filter: 'All', mode: 'home', wall: false, open: false };
const root = document.documentElement;
const gallery = $('#gallery');
const closeup = $('#viewer');
const viewer = $('.viewer-photo');
const tiles = [];
const row = $('#row');
const viewerImg = $('#viewer-img');
const frameButtons = []; // the film strip under a closeup

// ---- Gallery -----------------------------------------------------------

function buildGallery() {
  FRAMES.forEach((f, i) => {
    const id = i + 1;
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'tile';
    btn.setAttribute('aria-label', `Open frame ${id}: ${f.alt}`);

    const img = document.createElement('img');
    img.className = 'ph';
    img.alt = '';
    img.decoding = 'async';
    if (i > 5) img.loading = 'lazy';
    if (f.at) img.style.objectPosition = f.at; // where the square crop should centre
    img.addEventListener('load', () => img.classList.add('in'));
    img.addEventListener('error', () => img.classList.add('in'));
    img.sizes = '(max-width: 640px) 46vw, (max-width: 1700px) 30vw, 22vw';
    const wide = (edge) => Math.round(f.w >= f.h ? edge : (edge * f.w) / f.h); // width when the long edge is `edge`
    img.srcset = `images/thumb/${pad(id)}.jpg ${Math.round((400 * f.w) / f.h)}w, images/mid/${pad(id)}.jpg ${wide(1280)}w, images/full/${pad(id)}.jpg ${wide(2048)}w`;
    img.src = `images/full/${pad(id)}.jpg`;

    const shot = document.createElement('span');
    shot.className = 'shot';
    shot.append(img);

    const cap = document.createElement('span');
    cap.className = 'cap';
    cap.setAttribute('aria-hidden', 'true');
    cap.innerHTML = `<span>${id}A</span>`;

    btn.append(shot, cap);
    gallery.append(btn);
    btn.addEventListener('click', () => openCloseup(id));
    tiles.push(btn);
  });
}

// ---- Home: one full-screen photo at a time, slowly changing ---------------

// Wide screens show the landscape frames, upright phones the portrait ones, so nothing is badly cropped.
function slideList() {
  const tall = matchMedia('(orientation: portrait)').matches;
  const ids = FRAMES.map((f, i) => ({ id: i + 1, r: f.w / f.h }))
    .filter((x) => shown(FRAMES[x.id - 1]) && (tall ? x.r < 0.85 : x.r > 1.25 && x.r < 2.2))
    .map((x) => x.id);
  const at = Math.floor(Math.random() * ids.length); // a different opening photo each visit
  return ids.slice(at).concat(ids.slice(0, at));
}

let heroStart = () => {};
let heroFirst = () => 1; // the frame home is showing

let filming = () => false; // is the home footage showing
let restartFootage = () => {}; // play the home footage from its first frame

function buildHero() {
  const layers = [...document.querySelectorAll('.slide')];
  const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
  let ids = slideList();
  let n = 0;
  let top = 0; // which of the two stacked images is showing

  const label = (id) => {
    if (!filming()) $('#hero').setAttribute('aria-label', `Open frame ${id}: ${FRAMES[id - 1].alt}`);
    $('#hero-code').textContent = `${id}A`;
    state.sel = id;
    mark(id);
  };
  // The new photo fades in on top of the old one, so the screen never dips to black between them.
  const show = (id) => {
    const next = layers[1 - top];
    const prev = layers[top];
    next.onload = next.onerror = () => {
      next.style.zIndex = 1;
      prev.style.zIndex = 0;
      next.classList.add('on');
      top = 1 - top;
      setTimeout(() => { if (layers[top] === next) prev.classList.remove('on'); }, 2200);
      label(id);
    };
    next.src = `images/full/${pad(id)}.jpg`;
  };
  const advance = () => {
    // Hold still while anything else is on screen or the tab is hidden.
    if (state.open || state.wall || state.mode !== 'home' || document.hidden || root.classList.contains('loading') || filming()) return;
    n = (n + 1) % ids.length;
    show(ids[n]);
  };

  layers[0].src = `images/full/${pad(ids[0])}.jpg`;
  heroStart = () => label(ids[0]); // once the strips and tiles exist
  heroFirst = () => ids[n];
  if (!still && ids.length > 1) setInterval(advance, SLIDE_MS);

  // Footage on home. The photo underneath shows until the clip can play.
  const upright = matchMedia('(orientation: portrait)');
  let clip = null;
  const footage = () => {
    const src = upright.matches ? HOME_VIDEO : HOME_VIDEO_WIDE;
    const want = Boolean(src) && !still;
    if (want && !clip) {
      clip = document.createElement('video');
      Object.assign(clip, { muted: true, loop: true, playsInline: true, preload: 'auto' });
      clip.setAttribute('muted', '');
      clip.setAttribute('playsinline', '');
      clip.className = 'slide clip';
      clip.addEventListener('playing', () => clip.classList.add('on'));
      $('#hero').append(clip);
    }
    if (want && clip.getAttribute('src') !== src) { clip.classList.remove('on'); clip.src = src; }
    if (clip) {
      clip.hidden = !want;
      if (want) clip.play().catch(() => {}); else clip.pause();
    }
    root.classList.toggle('footage', want);
    if (want) $('#hero').setAttribute('aria-label', 'Behind the scenes. Open the frames');
  };
  filming = () => Boolean(clip) && !clip.hidden;
  restartFootage = (at = 0) => { if (filming()) { clip.currentTime = at; clip.play().catch(() => {}); } };
  footage();
  upright.addEventListener('change', () => { ids = slideList(); n = 0; show(ids[0]); footage(); });

  // Home says nothing. The name is the way in: it goes straight to the frames, where the header is.
  $('#hero-name').addEventListener('click', () => setWall(true, true));

  // With footage playing there is no single photo to open, so a tap goes to the frames.
  $('#hero').addEventListener('click', () => (filming() ? setWall(true, true) : openCloseup(ids[n])));
  $('#hero-count').textContent = FRAMES.filter(shown).length;
  $('#hero-more').addEventListener('click', () => setWall(true, true));
}

// ---- Frames: the polaroid wall, its own screen ----------------------------

function setWall(on, toTop) {
  state.wall = on;
  $('#frames').hidden = !on;
  root.classList.toggle('intro', !on); // the header is clear over home, solid over the wall
  $('#nav-frames').classList.toggle('on', on);
  if (on && toTop) $('#frames').scrollTop = 0;
  syncLock();
  syncHash();
}

// Show only the frames that pass the filter.
function layout() {
  tiles.forEach((t, i) => { t.hidden = !matches(FRAMES[i]); });
}

// ---- Film strip (closeup only) -----------------------------------------

function buildStrip(row, buttons, pick) {
  // Film leader: the mark sits at the head of the roll and opens About.
  const leader = document.createElement('button');
  leader.type = 'button';
  leader.className = 'fr leader';
  leader.setAttribute('aria-label', 'About AxDflicks');
  leader.innerHTML = '<img src="images/mark.png" alt=""><span class="code">A<span class="x">×</span>D</span>';
  leader.addEventListener('click', () => setMode('about'));
  row.append(leader);

  FRAMES.forEach((f, i) => {
    const id = i + 1;
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'fr';
    btn.setAttribute('aria-label', `Enlarge frame ${id}: ${f.alt}`);

    const img = document.createElement('img');
    img.className = 'ph';
    img.src = `images/thumb/${pad(id)}.jpg`;
    img.alt = '';
    img.loading = 'lazy';
    img.width = Math.round((400 * f.w) / f.h);
    img.height = 400;

    const ring = document.createElement('span');
    ring.className = 'ring';
    const code = document.createElement('span');
    code.className = 'code';
    code.textContent = `${id}A`;

    btn.append(img, ring, code);
    btn.addEventListener('click', () => pick(id));
    row.append(btn);
    buttons.push(btn);
  });
}

// ---- Closeup -----------------------------------------------------------

const syncLock = () => root.classList.toggle('lock', state.open || state.wall || state.mode !== 'home');

// Keep the address in step, so a panel or a single frame can be linked to.
function syncHash() {
  const hash = state.mode !== 'home' ? `#${state.mode}` : state.open ? `#frame-${state.sel}` : state.wall ? '#frames' : '';
  try { history.replaceState(null, '', hash || location.pathname + location.search); } catch (e) { /* file:// */ }
}

// Open whatever the address names: a panel, a frame, the wall, or home.
function readHash() {
  const hash = location.hash.slice(1);
  const frame = /^frame-(\d+)$/.exec(hash);
  if (frame && FRAMES[frame[1] - 1]) { setMode('home'); openCloseup(Number(frame[1])); return; }
  if (hash === 'frames') { setMode('home'); setWall(true); return; }
  if (!hash) setWall(false);
  setMode(hash);
}

let opener; // what had focus when the closeup opened

function openCloseup(id) {
  if (!state.open) opener = document.activeElement;
  state.open = true;
  closeup.hidden = false;
  void closeup.offsetWidth; // let the closed state paint so the opening animates
  closeup.classList.add('open');
  syncLock();
  select(id, true);
  $('#viewer-close').focus({ preventScroll: true });
}

function closeCloseup() {
  if (!state.open) return;
  state.open = false;
  closeup.classList.remove('open');
  closeup.hidden = true;
  syncLock();
  const tile = opener && opener.isConnected ? opener : tiles[state.sel - 1];
  if (tile.isConnected) tile.focus({ preventScroll: true });
  syncHash();
}

// A frame marked `hide: true` in js/frames.js stays off the site everywhere.
const shown = (f) => !f.hide;
const matches = (f) => shown(f) && (state.filter === 'All' || f.cat === state.filter);

function select(id, jump) {
  state.sel = id;
  const f = FRAMES[id - 1];
  const src = `images/full/${pad(id)}.jpg`;

  if (!viewerImg.getAttribute('src') || !viewerImg.src.endsWith(src)) {
    viewerImg.classList.add('swap');
    const next = new Image();
    next.onload = next.onerror = () => {
      if (state.sel !== id) return; // a newer pick won
      viewerImg.src = src;
      viewerImg.alt = f.alt;
      viewerImg.width = f.w;
      viewerImg.height = f.h;
      viewerImg.classList.remove('swap');
    };
    next.src = src;
  }

  $('#viewer-info').textContent = `${id}A · ${f.cat}`;
  mark(id);
  centre(frameButtons[id - 1], jump);
  syncHash();
  preload(id);
}

// The grease-pencil circle: one frame is marked everywhere it appears, on both strips and on the wall.
function mark(id) {
  [frameButtons, tiles].forEach((list) => list.forEach((b, i) => b.classList.toggle('picked', i + 1 === id)));
}

// Keep the picked frame in the middle of the strip without moving the page.
function centre(btn, jump) {
  const row = btn.parentElement;
  row.scrollTo({ left: btn.offsetLeft - (row.clientWidth - btn.offsetWidth) / 2, behavior: jump ? 'auto' : 'smooth' });
}

// Warm the cache for the neighbours so stepping feels instant.
function preload(id) {
  [neighbour(id, 1), neighbour(id, -1)].forEach((n) => { new Image().src = `images/full/${pad(n)}.jpg`; });
}

function neighbour(from, dir) {
  const n = FRAMES.length;
  let id = from;
  for (let k = 0; k < n; k++) {
    id = ((id - 1 + dir + n) % n) + 1;
    if (matches(FRAMES[id - 1])) break;
  }
  return id;
}

// Step to the next or previous frame that passes the current filter.
function step(dir) {
  select(neighbour(state.sel, dir));
}

function setFilter(name) {
  state.filter = name;
  document.querySelectorAll('.chip').forEach((c) => {
    const on = c.dataset.filter === name;
    c.classList.toggle('on', on);
    c.setAttribute('aria-pressed', on);
  });
  frameButtons.forEach((b, i) => { b.hidden = !matches(FRAMES[i]); });
  layout();
  if (state.open && !matches(FRAMES[state.sel - 1])) select(FRAMES.findIndex(matches) + 1, true);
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
    if (e.key === 'Escape') { if (state.mode !== 'home') setMode('home'); else if (state.open) closeCloseup(); else setWall(false); }
    if (!state.open || state.mode !== 'home' || e.target.closest('input, select, textarea')) return;
    if (e.key === 'ArrowLeft') step(-1);
    if (e.key === 'ArrowRight') step(1);
  });

  // Swipe on touch screens.
  let startX = null;
  viewer.addEventListener('touchstart', (e) => { startX = e.touches[0].clientX; }, { passive: true });
  viewer.addEventListener('touchend', (e) => {
    if (startX === null) return;
    const dx = e.changedTouches[0].clientX - startX;
    if (Math.abs(dx) > 50) step(dx < 0 ? 1 : -1);
    startX = null;
  });

  // Filter chips.
  document.querySelectorAll('[data-filter]').forEach((el) => {
    el.addEventListener('click', () => setFilter(el.dataset.filter));
  });
}

// ---- Panels: About and Book open over whatever is showing ----------------

const MODES = ['home', 'about', 'book']; // 'home' means no panel is open
const print = $('#print');
let flipTimer;

// The polaroid on the About card: a different photo every time it is dealt.
let dealt = 0;
function dealPrint() {
  const pool = FRAMES.map((f, i) => i + 1).filter((id) => shown(FRAMES[id - 1]) && id !== dealt);
  dealt = pool[Math.floor(Math.random() * pool.length)];
  const f = FRAMES[dealt - 1];
  const img = $('#print-front');
  img.src = `images/mid/${pad(dealt)}.jpg`;
  img.style.objectPosition = f.at || '';
  $('#print-code').textContent = `${dealt}A`;
}

function setMode(mode) {
  if (!MODES.includes(mode)) mode = 'home';
  state.mode = mode;
  clearTimeout(flipTimer);

  document.querySelectorAll('.panel').forEach((p) => {
    const show = p.id === mode;
    p.classList.remove('open');
    p.hidden = !show;
    if (show) {
      void p.offsetWidth; // let the closed state paint so the opening animates
      p.classList.add('open');
      p.querySelector('.close').focus({ preventScroll: true });
    }
  });
  syncLock();

  if (mode === 'about') {
    // Start on a photo, then turn it over.
    dealPrint();
    print.classList.remove('flipped');
    flipTimer = setTimeout(() => print.classList.add('flipped'), 350);
  }

  syncHash();
}

function wireModes() {
  document.querySelectorAll('[data-mode]').forEach((el) => {
    el.addEventListener('click', (e) => {
      e.preventDefault();
      // Tapping the open section again closes it.
      setMode(el.dataset.mode === state.mode ? 'home' : el.dataset.mode);
    });
  });

  // Clicking the veil behind the print or the slip closes it.
  document.querySelectorAll('.panel').forEach((p) => {
    p.addEventListener('click', (e) => { if (e.target === p) setMode('home'); });
  });

  // About: flip the print back and forth.
  // Turning it back to the words deals a new photo for the next turn.
  const flip = () => {
    if (print.classList.toggle('flipped')) setTimeout(dealPrint, 450);
  };
  print.addEventListener('click', (e) => { if (!e.target.closest('a')) flip(); });
  $('#flip').addEventListener('click', flip);

  // Frames in the menu opens the wall. The name in the header goes home.
  $('#nav-frames').addEventListener('click', (e) => { e.preventDefault(); closeCloseup(); setMode('home'); setWall(true); });
  $('#home').addEventListener('click', (e) => {
    e.preventDefault();
    closeCloseup();
    setMode('home');
    setFilter('All');
    setWall(false);
  });

  window.addEventListener('hashchange', readHash);
  readHash();
}

// ---- Darkroom ----------------------------------------------------------

function wireDarkroom() {
  const btns = [...document.querySelectorAll('.dark[aria-pressed]')]; // one in each footer
  const sync = () => {
    const on = root.classList.contains('safe');
    btns.forEach((btn) => {
      btn.setAttribute('aria-pressed', on);
      btn.querySelector('.label').textContent = on ? 'Lights on' : 'Darkroom';
    });
  };
  btns.forEach((btn) => btn.addEventListener('click', () => {
    const on = root.classList.toggle('safe');
    try { localStorage.setItem('axd-darkroom', on ? '1' : '0'); } catch (e) { /* private mode */ }
    sync();
  }));
  sync();
}

// ---- Booking: Instagram or email, no server needed ----------------------

const INSTAGRAM = 'axdflicks';

// About's contact sheet: stills from one shoot, a couple crossed out, and the frame that made it circled.
const SHEET = { stills: 11, keep: 22, after: 11, crossed: [2, 9] }; // keep = the frame from that shoot; it sits after still number `after`
function buildSheet() {
  const box = $('#sheet');
  if (!box) return;
  const items = [];
  for (let k = 1; k <= SHEET.stills; k++) items.push({ src: `images/bts/${pad(k)}.jpg`, crossed: SHEET.crossed.includes(k) });
  items.splice(SHEET.after, 0, { src: `images/mid/${pad(SHEET.keep)}.jpg`, keep: true, at: FRAMES[SHEET.keep - 1].at });
  for (let r = 0; r < items.length; r += 4) {
    const strip = document.createElement('div');
    strip.className = 'sheet-strip';
    items.slice(r, r + 4).forEach((it, k) => {
      const n = r + k + 1;
      const cell = document.createElement(it.keep ? 'button' : 'span');
      cell.className = 'sheet-fr' + (it.keep ? ' keep' : '') + (it.crossed ? ' crossed' : '');
      if (it.keep) {
        cell.type = 'button';
        cell.setAttribute('aria-label', `The frame that made it: ${SHEET.keep}A. Open it`);
        cell.addEventListener('click', () => { setMode('home'); openCloseup(SHEET.keep); });
      }
      cell.innerHTML = `<img src="${it.src}" alt="" loading="lazy"${it.at ? ` style="object-position:${it.at}"` : ''}><span class="sheet-no">${n}${it.keep ? ' ▸' : ''}</span>${it.keep ? '<span class="sheet-note" aria-hidden="true">↑ this one</span>' : ''}`;
      strip.append(cell);
    });
    box.append(strip);
  }
}

function wireBooking() {
  const form = $('#book-form');
  const picks = [...form.querySelectorAll('.pick')];
  const said = $('#book-said');
  $('#order-no').textContent = String(FRAMES.filter(shown).length + 1).padStart(3, '0'); // the next frame on the roll is theirs
  picks.forEach((b) => b.addEventListener('click', () => {
    picks.forEach((x) => { x.classList.toggle('on', x === b); x.setAttribute('aria-checked', x === b); });
  }));

  // The message both buttons send: the kind of shoot, plus the note if there is one.
  const request = () => {
    const type = picks.find((b) => b.classList.contains('on')).textContent;
    const note = form.elements.note.value.trim();
    const what = type === 'Something else' ? 'a shoot' : `${type === 'Events' ? 'an' : 'a'} ${type.toLowerCase()} shoot`;
    return { type, text: [`Hi Ade and David, I'd like to book ${what}.`, note].filter(Boolean).join('\n\n') };
  };

  // Instagram cannot be handed a message, so copy it and open the chat ready to paste.
  $('#send-ig').addEventListener('click', () => {
    const { text } = request();
    const copied = navigator.clipboard ? navigator.clipboard.writeText(text).then(() => true, () => false) : Promise.resolve(false);
    window.open(`https://ig.me/m/${INSTAGRAM}`, '_blank', 'noopener');
    copied.then((ok) => { said.textContent = ok ? 'Message copied. Paste it into the chat.' : `Message @${INSTAGRAM} on Instagram.`; });
  });

  form.addEventListener('submit', (e) => {
    e.preventDefault();
    const { type, text } = request();
    location.href = `mailto:${EMAIL}?subject=${encodeURIComponent(`Shoot request: ${type}`)}&body=${encodeURIComponent(text)}`;
    said.textContent = `Nothing opened? Email ${EMAIL}`;
  });
}

buildHero();
buildGallery();
buildSheet();
buildStrip(row, frameButtons, select);
heroStart();

// Show how many frames each filter holds.
document.querySelectorAll('.chip').forEach((c) => {
  const name = c.dataset.filter;
  c.querySelector('sup').textContent = FRAMES.filter((f) => shown(f) && (name === 'All' || f.cat === name)).length;
});
wireViewer();
wireModes();
wireDarkroom();
wireBooking();
setFilter('All'); // also takes hidden frames off the wall and the strip

// ---- Sound: a projector tick, only once the visitor asks for it ---------

const sound = { on: false, ctx: null, noise: null };
try { sound.on = localStorage.getItem('axd-sound') === '1'; } catch (e) { /* private mode */ }

// Browsers only let a page make sound after a tap or key press, so this is called from one.
function wakeSound() {
  const Ctx = window.AudioContext || window.webkitAudioContext;
  if (!Ctx) return;
  if (!sound.ctx) {
    sound.ctx = new Ctx();
    const len = Math.floor(sound.ctx.sampleRate * 0.03);
    sound.noise = sound.ctx.createBuffer(1, len, sound.ctx.sampleRate);
    const data = sound.noise.getChannelData(0);
    for (let k = 0; k < len; k++) data[k] = (Math.random() * 2 - 1) * Math.pow(1 - k / len, 6); // a short, sharp click
  }
  sound.ctx.resume();
}

const audible = () => sound.on && sound.ctx && sound.ctx.state === 'running';

// One frame through the gate: a sharp click over a short low knock. The stop is a heavier clunk.
function tick(stop) {
  if (!audible()) return;
  const ctx = sound.ctx;
  const now = ctx.currentTime;
  const out = ctx.createGain();
  out.gain.value = stop ? 0.9 : 0.45;
  out.connect(ctx.destination);

  const click = ctx.createBufferSource();
  const band = ctx.createBiquadFilter();
  click.buffer = sound.noise;
  band.type = 'bandpass';
  band.frequency.value = stop ? 900 : 2600;
  band.Q.value = 1.2;
  click.connect(band).connect(out);
  click.start(now);

  const knock = ctx.createOscillator();
  const env = ctx.createGain();
  knock.type = 'triangle';
  knock.frequency.setValueAtTime(stop ? 120 : 190, now);
  knock.frequency.exponentialRampToValueAtTime(stop ? 50 : 90, now + 0.05);
  env.gain.setValueAtTime(stop ? 0.9 : 0.35, now);
  env.gain.exponentialRampToValueAtTime(0.001, now + (stop ? 0.16 : 0.05));
  knock.connect(env).connect(out);
  knock.start(now);
  knock.stop(now + 0.2);
}

// The projector's motor: a low whirr under the ticks while the film runs. Returns how to stop it.
function whirr() {
  if (!audible()) return () => {};
  const ctx = sound.ctx;
  const len = ctx.sampleRate * 2;
  const buf = ctx.createBuffer(1, len, ctx.sampleRate);
  const data = buf.getChannelData(0);
  let last = 0;
  for (let k = 0; k < len; k++) { last = (last + 0.02 * (Math.random() * 2 - 1)) / 1.02; data[k] = last * 3.5; } // soft, low noise
  const src = ctx.createBufferSource();
  const low = ctx.createBiquadFilter();
  const gain = ctx.createGain();
  src.buffer = buf;
  src.loop = true;
  low.type = 'lowpass';
  low.frequency.value = 420;
  gain.gain.setValueAtTime(0.0001, ctx.currentTime);
  gain.gain.exponentialRampToValueAtTime(0.5, ctx.currentTime + 0.25);
  src.connect(low).connect(gain).connect(ctx.destination);
  src.start();
  return () => {
    gain.gain.cancelScheduledValues(ctx.currentTime);
    gain.gain.setValueAtTime(gain.gain.value, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + 0.5);
    src.stop(ctx.currentTime + 0.6);
  };
}

// The recorded projector, fetched while the start screen waits. Until it is ready the leader uses the made-up ticks above.
const reel = { el: null, ready: false };
function loadReel() {
  if (reel.el || !REEL_SOUND) return;
  reel.el = new Audio();
  reel.el.preload = 'auto';
  reel.el.addEventListener('canplaythrough', () => { reel.ready = true; }, { once: true });
  reel.el.src = REEL_SOUND;
}
// Plays it from the top. Returns how to cut it short, or null if the recording cannot be used.
function playReel() {
  if (!sound.on || !reel.ready) return null;
  const a = reel.el;
  a.currentTime = 0;
  a.volume = 1;
  a.play().catch(() => {});
  return () => {
    const fade = setInterval(() => {
      a.volume = Math.max(0, a.volume - 0.2);
      if (a.volume === 0) { clearInterval(fade); a.pause(); }
    }, 40);
  };
}

function setSound(on) {
  sound.on = on;
  try { localStorage.setItem('axd-sound', on ? '1' : '0'); } catch (e) { /* private mode */ }
  if (on) wakeSound();
}

// ---- Start screen and film leader ---------------------------------------
// Tap to roll: a strip of film runs up the screen, fast and blurred, slows, and stops on one photo.
// That photo then grows to fill the screen and becomes home.

let rolling = false;
let takes = 0; // how many times the leader has run this visit
const nextTake = () => LEADER_TAKES[takes % LEADER_TAKES.length];
const ROLL_MS = 4600; // how long the film travels
const leaderSrc = (id) => `images/mid/${pad(id)}.jpg`;

// The frames on the strip, in order, ending on the photo home is showing.
function leaderRun() {
  const last = filming() ? nextTake().stop : heroFirst();
  return LEADER.filter((id) => FRAMES[id - 1] && shown(FRAMES[id - 1]) && id !== last).concat(last);
}

function rollLeader() {
  if (rolling) return;
  rolling = true;
  const el = $('#loader');
  const film = $('#film');
  const big = $('#leader-img');
  const run = leaderRun();
  const take = nextTake();
  takes++;
  new Image().src = `images/full/${pad(run[run.length - 1])}.jpg`; // the frame it stops on, sharp by the time it grows

  film.style.transform = film.style.filter = '';
  const stop = run.length - 1; // the frame it stops on
  const tail = run.slice(0, 2); // the film carries on below it
  film.replaceChildren(...run.concat(tail).map((id) => {
    const cell = document.createElement('div');
    cell.className = 'cell';
    const img = new Image();
    img.alt = '';
    img.src = leaderSrc(id);
    if (FRAMES[id - 1].at) img.style.objectPosition = FRAMES[id - 1].at;
    cell.append(img);
    return cell;
  }));
  big.hidden = true;
  root.classList.add('loading');
  el.classList.remove('done', 'wait', 'settle', 'burn');

  const cells = [...film.children];
  const pitch = cells[1].offsetTop - cells[0].offsetTop; // one frame plus the gap
  const dist = pitch * stop;
  const ease = (t) => 1 - Math.pow(1 - t, 4); // quick away, long slow stop
  let t0;
  let at = 0;
  let skip = false;
  const cut = playReel(); // the recording, if it is loaded
  const hush = cut ? () => {} : whirr();

  const step = (now) => {
    if (t0 === undefined) t0 = now;
    const t = skip ? 1 : Math.min(1, (now - t0) / ROLL_MS);
    const y = dist * ease(t);
    const speed = (4 * Math.pow(1 - t, 3) * dist) / ROLL_MS; // px per ms
    film.style.transform = `translate3d(0, ${-y}px, 0)`;
    film.style.filter = speed > 0.7 ? `blur(${Math.min(4, speed * 0.9).toFixed(1)}px)` : 'none'; // motion blur while it is moving fast
    const passed = Math.round(y / pitch);
    if (passed !== at) { at = passed; if (t < 1 && !cut) tick(); } // one tick per frame through the gate
    if (t < 1) requestAnimationFrame(step); else settle();
  };

  // The film has stopped: the frame in the gate grows to fill the screen, then the leader dissolves.
  const settle = () => {
    el.onclick = null;
    hush();
    if (!cut) tick(true); else if (skip) cut(); // the recording ends on its own click

    const r = cells[stop].getBoundingClientRect();
    big.src = `images/full/${pad(run[stop])}.jpg`;
    big.style.objectPosition = FRAMES[run[stop] - 1].at || '';
    Object.assign(big.style, { left: `${r.left}px`, top: `${r.top}px`, width: `${r.width}px`, height: `${r.height}px` });
    big.hidden = false;
    setTimeout(() => {
      el.classList.add('settle');
      Object.assign(big.style, { left: '0px', top: '0px', width: '100%', height: '100%' });
    }, 350);
    // With footage on home, the still burns through like a projector lamp catching, and the footage starts underneath from this take's shot.
    const burns = filming();
    if (burns) {
      setTimeout(() => { restartFootage(take.at); el.classList.add('burn'); }, 1450);
    } else {
      setTimeout(() => el.classList.add('done'), 1300);
    }
    setTimeout(() => {
      root.classList.remove('loading');
      el.classList.remove('burn');
      film.replaceChildren();
      rolling = false;
    }, burns ? 2750 : 1900);
    try { sessionStorage.setItem('axd-seen', '1'); } catch (e) { /* private mode */ }
  };

  el.onclick = () => { skip = true; }; // a tap while it rolls skips to the stop
  requestAnimationFrame(step);
}

// The start screen: fetch the strip's frames while it waits, so they are sharp from the first one.
function startScreen() {
  leaderRun().forEach((id) => { new Image().src = leaderSrc(id); });
  loadReel();
  const go = (withSound) => { setSound(withSound); rollLeader(); };
  $('#roll-mute').addEventListener('click', (e) => { e.stopPropagation(); go(false); });
  $('#start').addEventListener('click', (e) => { e.stopPropagation(); go(true); });
  $('#roll-go').focus({ preventScroll: true });
}

// "Roll" on home plays the leader again, with sound.
$('#reroll').addEventListener('mouseenter', loadReel, { once: true });
$('#reroll').addEventListener('click', () => {
  loadReel();
  setSound(true);
  scrollTo(0, 0); // the button sits in the footer; the roll ends on the top of home
  if (!matchMedia('(prefers-reduced-motion: reduce)').matches) rollLeader();
});

if (root.classList.contains('loading')) startScreen();
