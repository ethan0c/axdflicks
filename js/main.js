// AxDflicks — gallery, closeup and panels.
// The list of photos lives in js/frames.js. To add photos, see tools/add_photos.py.

const EMAIL = 'AxDflicks@gmail.com';
// The intro slideshow starts on these frames: one for wide screens, one for upright phones.
const HERO_WIDE = 7;
const HERO_TALL = 1;
const SLIDE_MS = 5000; // how long each intro photo stays
// The frames that flash past in the film leader: the strongest and most varied, in this order.
const LEADER = [17, 1, 19, 4, 22, 3, 12, 23, 26, 6, 21, 14, 27, 30, 2, 33, 16, 39, 10, 25, 38, 8, 24, 5];
const pad = (n) => String(n).padStart(2, '0');
const $ = (sel) => document.querySelector(sel);

const state = { sel: 3, filter: 'All', mode: 'frames', open: false };
const root = document.documentElement;
const gallery = $('#gallery');
const closeup = $('#viewer');
const viewer = $('.viewer-photo');
const tiles = [];
const row = $('#row');
const viewerImg = $('#viewer-img');
const frameButtons = []; // the strip under a closeup
const rollButtons = [];  // the same roll, under the opening photo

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

// ---- Intro: a slow slideshow, with the roll underneath following it ------

// Wide screens show the landscape frames, upright phones the portrait ones, so nothing is badly cropped.
function slideList() {
  const tall = matchMedia('(orientation: portrait)').matches;
  const ids = FRAMES.map((f, i) => ({ id: i + 1, r: f.w / f.h }))
    .filter((x) => (tall ? x.r < 0.85 : x.r > 1.25 && x.r < 2.2))
    .map((x) => x.id);
  const first = tall ? HERO_TALL : HERO_WIDE;
  const at = Math.max(0, ids.indexOf(first));
  return ids.slice(at).concat(ids.slice(0, at));
}

let heroStart = () => {};
let heroFirst = () => 1; // the frame the intro opens on

function buildHero() {
  const layers = [...document.querySelectorAll('.slide')];
  const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
  let ids = slideList();
  let n = 0;
  let top = 0; // which of the two stacked images is showing

  const label = (id) => {
    $('#hero').setAttribute('aria-label', `Open frame ${id}: ${FRAMES[id - 1].alt}`);
    $('#hero-code').textContent = `${id}A`;
    state.sel = id;
    mark(id);
    centre(rollButtons[id - 1]);
  };
  const show = (id) => {
    const next = layers[1 - top];
    next.onload = next.onerror = () => {
      next.classList.remove('on');
      void next.offsetWidth; // restart the slow zoom
      next.classList.add('on');
      layers[top].classList.remove('on');
      top = 1 - top;
      tick();
      label(id);
    };
    next.src = `images/full/${pad(id)}.jpg`;
  };
  const tick = () => {
    // Hold still while something is open, the tab is hidden, or the intro is scrolled away.
    if (state.open || state.mode !== 'frames' || document.hidden || !root.classList.contains('intro')) return;
    n = (n + 1) % ids.length;
    show(ids[n]);
  };

  layers[0].src = `images/full/${pad(ids[0])}.jpg`;
  heroStart = () => label(ids[0]); // once the roll exists
  heroFirst = () => ids[0];
  if (!still && ids.length > 1) setInterval(tick, SLIDE_MS);
  matchMedia('(orientation: portrait)').addEventListener('change', () => { ids = slideList(); n = 0; show(ids[0]); });

  $('#hero').addEventListener('click', () => openCloseup(ids[n]));
  $('#hero-count').textContent = FRAMES.length;
  $('#hero-more').addEventListener('click', toWall);

  // The header sits clear over the intro and turns solid once you scroll past it.
  new IntersectionObserver(([e]) => root.classList.toggle('intro', e.isIntersecting), { rootMargin: '-56px 0px 0px 0px' }).observe($('#intro'));
}

const toWall = (smooth) => $('#wall').scrollIntoView({ behavior: smooth === false ? 'auto' : 'smooth' });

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
  leader.innerHTML = '<img src="images/logo-line.png" alt=""><span class="code">AxD</span>';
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

const syncLock = () => root.classList.toggle('lock', state.open || state.mode !== 'frames');

// Keep the address in step, so a panel or a single frame can be linked to.
function syncHash() {
  const hash = state.mode !== 'frames' ? `#${state.mode}` : state.open ? `#frame-${state.sel}` : '';
  try { history.replaceState(null, '', hash || location.pathname + location.search); } catch (e) { /* file:// */ }
}

// Open whatever the address names: a panel, a frame, or the plain wall.
function readHash() {
  const hash = location.hash.slice(1);
  const frame = /^frame-(\d+)$/.exec(hash);
  if (frame && FRAMES[frame[1] - 1]) { setMode('frames'); openCloseup(Number(frame[1])); } else setMode(hash);
  if (hash === 'wall') toWall(false); // straight to the gallery, past the opening photo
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
  centre(rollButtons[state.sel - 1]);
  const tile = opener && opener.isConnected ? opener : tiles[state.sel - 1];
  if (tile.isConnected) tile.focus({ preventScroll: true });
  syncHash();
}

const matches = (f) => state.filter === 'All' || f.cat === state.filter;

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

  $('#viewer-info').textContent = `${id} / ${FRAMES.length} · ${f.cat}`;
  mark(id);
  centre(frameButtons[id - 1], jump);
  syncHash();
  preload(id);
}

// The grease-pencil circle: one frame is marked everywhere it appears, on both strips and on the wall.
function mark(id) {
  [frameButtons, rollButtons, tiles].forEach((list) => list.forEach((b, i) => b.classList.toggle('picked', i + 1 === id)));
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
    if (e.key === 'Escape') { if (state.mode !== 'frames') setMode('frames'); else closeCloseup(); }
    if (!state.open || state.mode !== 'frames' || e.target.closest('input, select, textarea')) return;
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

// ---- Modes: Sessions, About and Book open over the wall ---------------

const MODES = ['frames', 'sessions', 'about', 'book'];
const print = $('#print');
let flipTimer;

function setMode(mode) {
  if (!MODES.includes(mode)) mode = 'frames';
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
    // Start on the photo you were just looking at, then turn it over.
    $('#print-front').src = `images/full/${pad(state.sel)}.jpg`;
    $('#print-code').textContent = `${state.sel}A`;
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
      setMode(el.dataset.mode === state.mode ? 'frames' : el.dataset.mode);
    });
  });

  // Clicking the veil behind the print or the slip closes it.
  document.querySelectorAll('.panel').forEach((p) => {
    p.addEventListener('click', (e) => { if (e.target === p || e.target.matches('.session-list')) setMode('frames'); });
  });

  document.querySelectorAll('[data-see]').forEach((b) => {
    b.addEventListener('click', () => { closeCloseup(); setFilter(b.dataset.see); setMode('frames'); toWall(false); });
  });
  document.querySelectorAll('[data-book]').forEach((b) => {
    b.addEventListener('click', () => setMode('book')); // same booking card as everywhere else
  });

  // About: flip the print back and forth.
  const flip = () => print.classList.toggle('flipped');
  print.addEventListener('click', (e) => { if (!e.target.closest('a')) flip(); });
  $('#flip').addEventListener('click', flip);

  // The name in the header: back to the full wall.
  $('#home').addEventListener('click', (e) => {
    e.preventDefault();
    closeCloseup();
    setMode('frames');
    setFilter('All');
    scrollTo({ top: 0, behavior: 'smooth' });
  });

  window.addEventListener('hashchange', readHash);
  readHash();
}

// ---- Darkroom ----------------------------------------------------------

function wireDarkroom() {
  const btn = $('#darkroom');
  const sync = () => {
    const on = root.classList.contains('safe');
    btn.setAttribute('aria-pressed', on);
    btn.querySelector('.label').textContent = on ? 'Lights on' : 'Darkroom';
  };
  btn.addEventListener('click', () => {
    const on = root.classList.toggle('safe');
    try { localStorage.setItem('axd-darkroom', on ? '1' : '0'); } catch (e) { /* private mode */ }
    sync();
  });
  sync();
}

// ---- Booking: compose an email, no server needed -----------------------

// One tap: each shoot type is its own send button.
function writeEmail(type, note) {
  const what = type === 'Something else' ? 'a shoot' : `${type === 'Events' ? 'an' : 'a'} ${type.toLowerCase()} shoot`;
  const body = ['Hi Ade and David,', '', `I'd like to book ${what}.`, note ? `\n${note}` : null, ''].filter((l) => l !== null);
  location.href = `mailto:${EMAIL}?subject=${encodeURIComponent(`Shoot request: ${type}`)}&body=${encodeURIComponent(body.join('\n'))}`;
}

function wireBooking() {
  $('#book-form').addEventListener('submit', (e) => {
    e.preventDefault();
    const type = e.submitter && e.submitter.value ? e.submitter.value : 'Something else';
    writeEmail(type, e.target.elements.note.value.trim());
  });
}

buildHero();
buildGallery();
buildStrip(row, frameButtons, select);
buildStrip($('#roll'), rollButtons, openCloseup);
heroStart();

// Show how many frames each filter holds.
document.querySelectorAll('.chip').forEach((c) => {
  const name = c.dataset.filter;
  c.querySelector('sup').textContent = name === 'All' ? FRAMES.length : FRAMES.filter((f) => f.cat === name).length;
});
wireViewer();
wireModes();
wireDarkroom();
wireBooking();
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

// A sharp click for each frame; a lower, heavier one when the film stops.
function tick(stop) {
  if (!audible()) return;
  const src = sound.ctx.createBufferSource();
  const band = sound.ctx.createBiquadFilter();
  const gain = sound.ctx.createGain();
  src.buffer = sound.noise;
  band.type = 'bandpass';
  band.frequency.value = stop ? 420 : 1900;
  band.Q.value = 0.9;
  gain.gain.value = stop ? 1 : 0.5;
  src.connect(band).connect(gain).connect(sound.ctx.destination);
  src.start();
}

function setSound(on) {
  sound.on = on;
  try { localStorage.setItem('axd-sound', on ? '1' : '0'); } catch (e) { /* private mode */ }
  if (on) wakeSound();
  const btn = $('#sound');
  btn.setAttribute('aria-pressed', on);
  btn.textContent = on ? 'Sound on' : 'Sound off';
}

// ---- Start screen and film leader ---------------------------------------
// Tap to roll: the roll runs through the projector, slows to a stop, and becomes the intro.

let rolling = false;
const leaderSrc = (id) => `images/mid/${pad(id)}.jpg`;

// The frames, in order: the picked set at speed, then a few that suit this screen's shape
// slowing to a stop on the photo the intro opens with.
function leaderRun() {
  const last = heroFirst();
  const fits = slideList().filter((id) => id !== last);
  const slow = fits.slice(-4).concat(last);
  const fast = LEADER.filter((id) => FRAMES[id - 1] && !slow.includes(id));
  const run = fast.concat(slow);
  const gaps = run.map((id, k) => (k < fast.length ? 80 : Math.round(80 * Math.pow(1.45, k - fast.length + 1))));
  return { run, gaps };
}

function rollLeader() {
  if (rolling) return;
  rolling = true;
  const el = $('#loader');
  const img = $('#leader-img');
  const code = $('#leader-code');
  const { run, gaps } = leaderRun();
  let k = 0;
  let timer;

  root.classList.add('loading');
  el.classList.remove('done', 'wait');
  el.classList.add('rolling');

  const frame = () => {
    const end = k === run.length - 1;
    img.src = end ? `images/full/${pad(run[k])}.jpg` : leaderSrc(run[k]);
    img.style.transform = end ? 'none' : `translateY(${(Math.random() * 10 - 5).toFixed(1)}px)`; // gate weave
    code.textContent = `${run[k]}A`;
    el.style.setProperty('--run', `${gaps[k] * 3}ms`); // the sprocket holes slow with the film
    tick(end);
    timer = setTimeout(end ? finish : frame, end ? 500 : gaps[k++]);
  };

  // The film stops, the edges pull away, and the leader dissolves into the same photo in the intro.
  const finish = () => {
    el.onclick = null;
    el.classList.remove('rolling');
    el.classList.add('settle');
    setTimeout(() => {
      el.classList.add('done');
      setTimeout(() => {
        root.classList.remove('loading');
        el.classList.remove('settle');
        rolling = false;
      }, 600);
      try { sessionStorage.setItem('axd-seen', '1'); } catch (e) { /* private mode */ }
    }, 450);
  };

  // A tap while it rolls skips to the end.
  el.onclick = () => { clearTimeout(timer); k = run.length - 1; frame(); };
  timer = setTimeout(frame, 350); // a beat of dark before the first frame
}

// The start screen: fetch the leader's frames while it waits, so they are sharp from the first one.
function startScreen() {
  leaderRun().run.forEach((id) => { new Image().src = leaderSrc(id); });
  const go = (withSound) => { setSound(withSound); rollLeader(); };
  $('#roll-mute').addEventListener('click', (e) => { e.stopPropagation(); go(false); });
  $('#start').addEventListener('click', (e) => { e.stopPropagation(); go(true); });
  $('#roll-go').focus({ preventScroll: true });
}

// The sound switch replays the leader, so you hear what you turned on.
$('#sound').addEventListener('click', () => {
  setSound(!sound.on);
  if (sound.on && !matchMedia('(prefers-reduced-motion: reduce)').matches) rollLeader();
});
// Show the saved choice. If sound was left on, the first tap anywhere wakes it (browsers require one).
$('#sound').setAttribute('aria-pressed', sound.on);
$('#sound').textContent = sound.on ? 'Sound on' : 'Sound off';
addEventListener('pointerdown', () => { if (sound.on) wakeSound(); }, { once: true });

if (root.classList.contains('loading')) startScreen();
