// AxDflicks — gallery, closeup and panels.
// The list of photos lives in js/frames.js. To add photos, see tools/add_photos.py.

const EMAIL = 'AxDflicks@gmail.com';
// The recorded projector sound for the leader. It is cut so its last click lands as the film stops.
const REEL_SOUND = 'audio/reel.mp3';
// The frames on the strip of film that runs past in the leader: the strongest and most varied, in this order.
// Each roll stops on the next of these frames and opens it in the closeup, then the list comes round again.
const LEADER_STOPS = [7, 22, 19, 8];
const LEADER = [17, 1, 19, 4, 22, 3, 12, 23, 26, 6, 21, 14, 27, 30, 2, 33, 16, 39, 10, 25, 38, 8, 24, 5];
const pad = (n) => String(n).padStart(2, '0');
const $ = (sel) => document.querySelector(sel);

// mode: which panel is open ('home' for none). open: a closeup is showing.
const state = { sel: 3, mode: 'home', open: false };
const root = document.documentElement;
const gallery = $('#gallery');
const closeup = $('#viewer');
const viewer = $('.viewer-photo');
const tiles = [];
const row = $('#row');
const viewerImg = $('#viewer-img');
const frameButtons = []; // the film strip under a closeup

// ---- Gallery -----------------------------------------------------------

// The order on the wall, the same every visit: the leader's frames first (the strongest and most varied), then the rest.
const wallOrder = () => [...new Set(LEADER.concat(FRAMES.map((f, i) => i + 1)))].filter((id) => FRAMES[id - 1] && shown(FRAMES[id - 1]));

// Lay the wall out in rows of two or three photos (one or two on a phone), every row as wide as the wall.
// Each photo keeps its shape, so a row's height follows from the shapes in it; this picks the split whose rows come closest to one height.
function layRows() {
  const phone = matchMedia('(max-width: 640px)').matches;
  const sizes = phone ? [1, 2] : [2, 3];
  const width = gallery.clientWidth || innerWidth;
  const target = width / Math.min(phone ? width * .9 : width * .44, innerHeight * .74); // a row's shapes should add up to about this
  const items = [...gallery.querySelectorAll('.tile')].filter((t) => !t.hidden);
  const ar = items.map((t) => parseFloat(getComputedStyle(t).getPropertyValue('--ar')));
  const best = [0];
  const from = [0];
  for (let i = 1; i <= items.length; i++) {
    best[i] = Infinity;
    for (const n of sizes) {
      if (n > i || best[i - n] === Infinity) continue;
      const row = ar.slice(i - n, i);
      const off = row.reduce((a, b) => a + b, 0) - target;
      const cost = best[i - n] + off ** 2 * (off < 0 ? 3 : 1); // a row that comes out too tall is worse than one too short
      if (cost < best[i]) { best[i] = cost; from[i] = n; }
    }
  }
  const rows = [];
  for (let i = items.length; i > 0; i -= from[i] || i) rows.unshift(items.slice(i - (from[i] || i), i));
  gallery.replaceChildren(...rows.map((row) => {
    const el = document.createElement('div');
    el.className = row.length > 1 ? 'row' : 'row solo';
    el.append(...row);
    return el;
  }));
}

function buildGallery() {
  const order = wallOrder();
  FRAMES.forEach((f, i) => {
    const id = i + 1;
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'tile';
    btn.style.setProperty('--ar', (f.w / f.h).toFixed(4)); // the photo's own shape; the grid keeps it
    btn.setAttribute('aria-label', `Open frame ${id}: ${f.alt}`);

    const img = document.createElement('img');
    img.className = 'ph';
    img.alt = '';
    img.decoding = 'async';
    if (order.indexOf(id) > 2) img.loading = 'lazy';
    img.addEventListener('load', () => img.classList.add('in'));
    img.addEventListener('error', () => img.classList.add('in'));
    img.sizes = `${Math.round(Math.min(100, 48 * f.w / f.h))}vw`; // about how wide it shows in its row
    const wide = (edge) => Math.round(f.w >= f.h ? edge : (edge * f.w) / f.h); // width when the long edge is `edge`
    img.srcset = `images/thumb/${pad(id)}.jpg ${Math.round((400 * f.w) / f.h)}w, images/mid/${pad(id)}.jpg ${wide(1280)}w, images/full/${pad(id)}.jpg ${wide(2048)}w`;
    img.src = `images/full/${pad(id)}.jpg`;

    const shot = document.createElement('span');
    shot.className = 'shot';
    shot.append(img);

    btn.append(shot);
    btn.addEventListener('click', () => openCloseup(id));
    tiles.push(btn);
  });
  gallery.append(...order.map((id) => tiles[id - 1]));
  layRows();
  let wide = innerWidth;
  addEventListener('resize', () => { if (innerWidth !== wide) { wide = innerWidth; if (state.mode === 'about') setMode('home'); layRows(); } }); // not for a phone's address bar sliding away
  revealTiles();
}

// Photos rise into place as they scroll into view, a few at a time.
function revealTiles() {
  if (!('IntersectionObserver' in window) || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  root.classList.add('reveal');
  const io = new IntersectionObserver((entries) => {
    entries.filter((e) => e.isIntersecting).forEach((e, k) => {
      const t = e.target;
      t.style.transitionDelay = `${Math.min(k, 5) * 60}ms`;
      t.classList.add('seen');
      t.addEventListener('transitionend', () => { t.style.transitionDelay = ''; }, { once: true }); // so hovering isn't delayed
      io.unobserve(t);
    });
  }, { rootMargin: '0px 0px -40px 0px' });
  gallery.querySelectorAll('.tile').forEach((t) => io.observe(t));
}

// A frame marked `hide: true` stays off the wall and the strip.
function layout() {
  frameButtons.forEach((b, i) => { b.hidden = !shown(FRAMES[i]); });
}

// ---- Film strip (closeup only) -----------------------------------------

function buildStrip(row, buttons, pick) {
  // Film leader: the mark sits at the head of the roll and opens About.
  const leader = document.createElement('button');
  leader.type = 'button';
  leader.className = 'fr leader';
  leader.setAttribute('aria-label', 'About AxDflicks');
  leader.innerHTML = '<span class="gate"><img src="images/mark.png" alt=""></span><span class="code">A<span class="x">×</span>D</span>';
  leader.addEventListener('click', () => setMode('about'));
  row.append(leader);

  FRAMES.forEach((f, i) => {
    const id = i + 1;
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'fr';
    btn.setAttribute('aria-label', `Enlarge frame ${id}: ${f.alt}`);

    // Every frame on the roll is the same size; a portrait is cropped to fit.
    const gate = document.createElement('span');
    gate.className = 'gate';
    const img = document.createElement('img');
    img.className = 'ph';
    img.src = `images/thumb/${pad(id)}.jpg`;
    img.alt = '';
    img.loading = 'lazy';
    if (f.at) img.style.objectPosition = f.at;
    gate.append(img);

    // Its number, under the frame.
    const code = document.createElement('span');
    code.className = 'code';
    code.textContent = `${id}A`;

    btn.append(gate, code);
    btn.addEventListener('click', () => pick(id));
    row.append(btn);
    buttons.push(btn);
  });
}

// ---- Closeup -----------------------------------------------------------

const syncLock = () => root.classList.toggle('lock', state.open || state.mode === 'book');

// Keep the address in step, so a panel or a single frame can be linked to.
function syncHash() {
  const hash = state.mode !== 'home' ? `#${state.mode}` : state.open ? `#frame-${state.sel}` : '';
  try { history.replaceState(null, '', hash || location.pathname + location.search); } catch (e) { /* file:// */ }
}

// Open whatever the address names: a panel or a frame. Anything else is the wall.
function readHash() {
  const id = linkedFrame();
  if (id) { setMode('home'); openCloseup(id); return; }
  closeCloseup();
  setMode(location.hash.slice(1));
}

// The frame a link names (#frame-7), if it is one on the site.
function linkedFrame() {
  const m = /^#frame-(\d+)$/.exec(location.hash);
  return m && FRAMES[m[1] - 1] && shown(FRAMES[m[1] - 1]) ? Number(m[1]) : null;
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

// dir: which way the film moved (1 forward, -1 back, 0 straight to it). The new photo slides in from that side.
function select(id, jump, dir = jump ? 0 : Math.sign(id - state.sel)) {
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
      viewerImg.style.setProperty('--dir', dir);
      viewerImg.classList.remove('swap', 'enter');
      void viewerImg.offsetWidth; // restart the slide-in
      viewerImg.classList.add('enter');
    };
    next.src = src;
  }

  $('#viewer-info').textContent = `${id}A`;
  mark(id);
  centre(frameButtons[id - 1], jump);
  syncHash();
  preload(id);
}

// The frame you are on (or last opened) is marked on the strip and on the wall.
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
    if (shown(FRAMES[id - 1])) break;
  }
  return id;
}

// Step to the next or previous frame.
function step(dir) {
  select(neighbour(state.sel, dir), false, dir);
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

  // The photos can't be dragged out, or saved from the right-click or long-press menu.
  // This only slows people down: nothing in a browser can stop a screenshot.
  document.addEventListener('contextmenu', (e) => { if (e.target.closest('img, .shot, .viewer-photo, .cell, .fr')) e.preventDefault(); });
  document.addEventListener('dragstart', (e) => { if (e.target.closest('img')) e.preventDefault(); });
}

// ---- About and Book --------------------------------------------------------
// About turns over the photo nearest the middle of the screen, wherever you are on the wall. Book raises a strip at the foot of the screen.

const MODES = ['home', 'about', 'book']; // 'home' means neither is open
const bookBar = $('.nav .bar');
const about = $('#about'); // the back of the photo
let turned = null; // the photo that is turned over
let bookTimer;

// The photo to turn over: the one nearest the middle of the screen that is big enough to hold the words.
function nearestTile() {
  const cx = innerWidth / 2;
  const cy = ($('.top').offsetHeight + innerHeight) / 2;
  let best = null;
  let least = Infinity;
  tiles.forEach((t) => {
    const r = t.getBoundingClientRect();
    if (!t.isConnected || r.width < 300 || r.height < 330) return;
    const d = Math.abs(r.top + r.height / 2 - cy) * 2 + Math.abs(r.left + r.width / 2 - cx); // being level with the middle counts for more
    if (d < least) { least = d; best = t; }
  });
  return best;
}

function turnBack() {
  if (!turned) return;
  turned.classList.remove('flipped');
  about.classList.remove('on');
  turned = null;
}

function turnOver() {
  const tile = nearestTile();
  if (!tile) return;
  turnBack();
  turned = tile;
  // Lay the back exactly over the photo, in the photo's own row.
  tile.parentNode.append(about);
  about.style.left = `${tile.offsetLeft}px`;
  about.style.width = `${tile.offsetWidth}px`;
  about.hidden = false;
  void about.offsetWidth; // let the closed state paint so the turn animates
  tile.classList.add('flipped');
  about.classList.add('on');
  about.focus({ preventScroll: true });
  // If part of it is off the screen, scroll just far enough to bring it in.
  const r = tile.getBoundingClientRect();
  const top = $('.top').offsetHeight + 12;
  const by = r.top < top ? r.top - top : r.bottom > innerHeight - 12 ? Math.min(r.bottom - innerHeight + 12, r.top - top) : 0;
  if (by) scrollBy({ top: by, behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });
}

function setMode(mode) {
  if (!MODES.includes(mode)) mode = 'home';
  if (mode !== 'home') closeCloseup(); // the leader frame in the closeup opens About
  state.mode = mode;

  // Book rises from the foot of the screen, and sinks back the same way.
  const book = $('#book');
  clearTimeout(bookTimer);
  if (mode === 'book') {
    book.hidden = false;
    void book.offsetWidth; // let the closed state paint so the opening animates
    book.classList.add('open');
    book.querySelector('input').focus({ preventScroll: true });
  } else if (!book.hidden) {
    book.classList.remove('open');
    bookTimer = setTimeout(() => { book.hidden = true; }, matchMedia('(prefers-reduced-motion: reduce)').matches ? 0 : 500);
  }

  if (mode === 'about') turnOver(); else turnBack();
  if (mode === 'about' && !turned) state.mode = mode = 'home'; // nothing to turn over

  // The header shows where you are: the section in black, and Book's arrow turns to a × while it is open.
  $('#nav-frames').classList.toggle('on', mode === 'home');
  document.querySelectorAll('.nav [data-mode]').forEach((a) => {
    a.classList.toggle('on', a.dataset.mode === mode);
    if (a.dataset.mode === mode) a.setAttribute('aria-current', 'page'); else a.removeAttribute('aria-current');
  });
  bookBar.querySelector('span').textContent = mode === 'book' ? '×' : '→';
  bookBar.setAttribute('aria-label', mode === 'book' ? 'Close Book' : 'Book');

  syncLock();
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

  // The turned photo turns back with a tap. Scrolled out of sight, it turns back by itself.
  about.addEventListener('click', (e) => { if (!e.target.closest('a')) setMode('home'); });
  about.addEventListener('keydown', (e) => { if ((e.key === 'Enter' || e.key === ' ') && e.target === about) { e.preventDefault(); setMode('home'); } });
  if ('IntersectionObserver' in window) new IntersectionObserver(([e]) => { if (!e.isIntersecting && state.mode === 'about') setMode('home'); }).observe(about);

  // A tap on the dimmed wall behind Book closes it.
  $('#book').addEventListener('click', (e) => { if (e.target.id === 'book') setMode('home'); });

  // Frames in the menu goes to the top of the wall. The name in the header does too.
  $('#nav-frames').addEventListener('click', (e) => { e.preventDefault(); closeCloseup(); setMode('home'); scrollTo({ top: 0, behavior: 'smooth' }); });
  $('#home').addEventListener('click', (e) => {
    e.preventDefault();
    closeCloseup();
    setMode('home');
    scrollTo({ top: 0, behavior: 'smooth' });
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

function wireBooking() {
  const form = $('#book-form');
  const said = $('#book-said');

  // The message both bars send: one line, plus the note if there is one.
  const request = () => ['Hi Ade and David, I\'d like to book a shoot.', form.elements.note.value.trim()].filter(Boolean).join('\n\n');

  // Instagram cannot be handed a message, so copy it and open the chat ready to paste.
  $('#send-ig').addEventListener('click', () => {
    const text = request();
    const copied = navigator.clipboard ? navigator.clipboard.writeText(text).then(() => true, () => false) : Promise.resolve(false);
    window.open(`https://ig.me/m/${INSTAGRAM}`, '_blank', 'noopener');
    copied.then((ok) => { said.textContent = ok ? 'Message copied. Paste it into the chat.' : `Message @${INSTAGRAM} on Instagram.`; });
  });

  form.addEventListener('submit', (e) => {
    e.preventDefault();
    location.href = `mailto:${EMAIL}?subject=${encodeURIComponent('Shoot request')}&body=${encodeURIComponent(request())}`;
    said.textContent = `Nothing opened? Email ${EMAIL}`;
  });
}

// With a mouse: the frame's number rides beside the pointer on a small red label. The photo itself stays put.
function wireTag() {
  if (!matchMedia('(hover: hover) and (pointer: fine)').matches) return;
  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const tag = document.createElement('span');
  tag.className = 'tag';
  tag.setAttribute('aria-hidden', 'true');
  document.body.append(tag);
  let x = 0, y = 0, tx = 0, ty = 0, raf = 0, over = null;
  const tick = () => {
    x += (tx - x) * (calm ? 1 : .2); // it trails the pointer a little
    y += (ty - y) * (calm ? 1 : .2);
    tag.style.transform = `translate(${x.toFixed(1)}px, ${y.toFixed(1)}px)`;
    raf = Math.abs(tx - x) + Math.abs(ty - y) > .3 ? requestAnimationFrame(tick) : 0;
  };
  const leave = () => { over = null; tag.classList.remove('on'); };
  gallery.addEventListener('pointermove', (e) => {
    if (e.pointerType !== 'mouse') return;
    const tile = e.target.closest('.tile');
    tx = e.clientX;
    ty = e.clientY;
    if (tile !== over) {
      if (!over) { x = tx; y = ty; } // appear at the pointer, not fly in from where it last was
      over = tile;
      tag.classList.toggle('on', !!tile);
      if (tile) tag.textContent = `${tiles.indexOf(tile) + 1}A`;
    }
    if (!raf) raf = requestAnimationFrame(tick);
  });
  gallery.addEventListener('pointerleave', leave);
  addEventListener('scroll', leave, { passive: true }); // the photo under a still pointer changes as the page scrolls
}

buildGallery();
buildStrip(row, frameButtons, select);

wireViewer();
wireModes();
wireDarkroom();
wireBooking();
wireTag();
layout();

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
// Tap to roll: a strip of film runs up the screen, slows, and stops on one photo.
// That photo then flies into the closeup, which opens around it; closing the closeup shows the wall.

let rolling = false;
let takes = 0; // how many times the leader has run this visit
const takeStop = () => LEADER_STOPS[takes++ % LEADER_STOPS.length];
const ROLL_MS = 4600; // how long the film travels
const leaderSrc = (id) => `images/mid/${pad(id)}.jpg`;
const reduced = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
const px = (r) => ({ left: `${r.left}px`, top: `${r.top}px`, width: `${r.width}px`, height: `${r.height}px` });

// The frames on the strip, in order, ending on the one it stops on.
function leaderRun(last) {
  return LEADER.filter((id) => FRAMES[id - 1] && shown(FRAMES[id - 1]) && id !== last).concat(last);
}

// Where a frame sits in the open closeup: fitted inside the photo area, centred.
function landing(id) {
  const box = viewer.getBoundingClientRect();
  const f = FRAMES[id - 1];
  const s = Math.min(box.width / f.w, box.height / f.h);
  const w = f.w * s;
  const h = f.h * s;
  return { left: box.left + (box.width - w) / 2, top: box.top + (box.height - h) / 2, width: w, height: h };
}

// Wait until the closeup's own photo has loaded (or give up after three seconds), then go on.
const whenShown = (fn, tries = 60) => (viewerImg.classList.contains('swap') && tries ? setTimeout(() => whenShown(fn, tries - 1), 50) : fn());

function rollLeader(last) {
  if (rolling) return;
  rolling = true;
  const el = $('#loader');
  const film = $('#film');
  const big = $('#leader-img');
  const run = leaderRun(last);
  const still = `images/full/${pad(last)}.jpg`;
  new Image().src = still; // sharp by the time the film stops

  film.style.transform = '';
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
  big.style.cssText = '';
  root.classList.add('loading');
  el.classList.remove('wait', 'settle');

  // Behind the leader: back to the top of the wall with nothing open, so the closeup opens cleanly.
  closeCloseup();
  setMode('home');
  scrollTo(0, 0);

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
    film.style.transform = `translate3d(0, ${-y}px, 0)`;
    const passed = Math.round(y / pitch);
    if (passed !== at) { at = passed; if (t < 1 && !cut) tick(); } // one tick per frame through the gate
    if (t < 1) requestAnimationFrame(step); else settle();
  };

  // The film has stopped: the closeup opens underneath, the frame in the gate flies to its place there, and the dark lifts.
  const settle = () => {
    el.onclick = null;
    hush();
    if (!cut) tick(true); else if (skip) cut(); // the recording ends on its own click

    const r = cells[stop].getBoundingClientRect();
    big.src = still;
    big.style.objectPosition = FRAMES[last - 1].at || '';
    Object.assign(big.style, px(r));
    big.hidden = false;
    root.classList.add('landing');
    openCloseup(last);
    opener = tiles[last - 1]; // closing it puts keyboard focus on that photo in the wall
    setTimeout(() => {
      el.classList.add('settle');
      Object.assign(big.style, px(landing(last)));
    }, 350);
    setTimeout(() => whenShown(() => {
      root.classList.remove('loading', 'landing');
      el.classList.remove('settle');
      film.replaceChildren();
      big.hidden = true;
      rolling = false;
    }), 1350);
    try { sessionStorage.setItem('axd-seen', '1'); } catch (e) { /* private mode */ }
  };

  el.onclick = () => { skip = true; }; // a tap while it rolls skips to the stop
  requestAnimationFrame(step);
}

// Start screen, with a mouse: moving it leaves a trail of photos that pop up under the pointer and fade.
const TRAIL_GAP = 80; // how far the pointer travels before the next photo drops
function imageTrail(box) {
  if (reduced() || !matchMedia('(hover: hover) and (pointer: fine)').matches) return () => {};
  const ids = LEADER.filter((id) => FRAMES[id - 1] && shown(FRAMES[id - 1]));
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
    const f = FRAMES[ids[k] - 1];
    const img = new Image();
    img.className = 'ph';
    img.alt = '';
    img.src = leaderSrc(ids[k]);
    img.style.cssText = `left:${e.clientX}px;top:${e.clientY}px;width:${f.w >= f.h ? 240 : 160}px;aspect-ratio:${f.w} / ${f.h}`;
    img.addEventListener('animationend', () => img.remove());
    layer.append(img);
    k = (k + 1) % ids.length;
  };
  box.addEventListener('pointermove', drop);
  return () => { box.removeEventListener('pointermove', drop); layer.remove(); };
}

// The start screen: fetch the strip's frames while it waits, so they are sharp from the first one.
// A link to one frame (#frame-7) rolls to that frame.
function startScreen() {
  const first = linkedFrame() || takeStop();
  leaderRun(first).forEach((id) => { new Image().src = leaderSrc(id); });
  loadReel();
  const stopTrail = imageTrail($('#start'));
  const go = (withSound) => { stopTrail(); setSound(withSound); rollLeader(first); };
  $('#roll-mute').addEventListener('click', (e) => { e.stopPropagation(); go(false); });
  $('#start').addEventListener('click', (e) => { e.stopPropagation(); go(true); });
}

// "Roll" in the footer plays the leader again, with sound, and stops on the next frame in LEADER_STOPS.
$('#reroll').addEventListener('mouseenter', loadReel, { once: true });
$('#reroll').addEventListener('click', () => {
  const id = takeStop();
  if (reduced()) { openCloseup(id); return; }
  loadReel();
  setSound(true);
  rollLeader(id);
});

if (root.classList.contains('loading')) startScreen();
