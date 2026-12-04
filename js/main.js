// AxDflicks — gallery, closeup and panels.
// The list of photos lives in js/frames.js. To add photos, see tools/add_photos.py.

const EMAIL = 'AxDflicks@gmail.com';
// The frame that opens the page, full width: one for wide screens, one for upright phones.
const HERO_WIDE = 7;
const HERO_TALL = 1;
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
    img.sizes = '(max-width: 640px) 50vw, (max-width: 1700px) 34vw, 25vw';
    img.srcset = `images/thumb/${pad(id)}.jpg ${Math.round((400 * f.w) / f.h)}w, images/full/${pad(id)}.jpg ${f.w}w`;
    img.src = `images/full/${pad(id)}.jpg`;

    const shot = document.createElement('span');
    shot.className = 'shot';
    shot.style.aspectRatio = `${f.w} / ${f.h}`;
    shot.append(img);

    const cap = document.createElement('span');
    cap.className = 'cap';
    cap.setAttribute('aria-hidden', 'true');
    cap.innerHTML = `<span>${id}A</span><span>${f.cat}</span>`;

    btn.append(shot, cap);
    btn.addEventListener('click', () => openCloseup(id));
    tiles.push(btn);
  });
}

function buildHero() {
  const upright = matchMedia('(orientation: portrait)');
  let id;
  const show = () => {
    id = upright.matches ? HERO_TALL : HERO_WIDE;
    const f = FRAMES[id - 1];
    $('#hero-img').src = `images/full/${pad(id)}.jpg`;
    $('#hero').setAttribute('aria-label', `Open frame ${id}: ${f.alt}`);
    $('#hero-code').textContent = `${id}A · ${f.cat}`;
  };
  show();
  state.sel = id;
  upright.addEventListener('change', show);
  $('#hero').addEventListener('click', () => openCloseup(id));
  $('#hero-count').textContent = FRAMES.length;
  $('#hero-more').addEventListener('click', toWall);
}

const toWall = (smooth) => $('#wall').scrollIntoView({ behavior: smooth === false ? 'auto' : 'smooth' });

const columnCount = () => (innerWidth <= 640 ? 2 : innerWidth <= 1700 ? 3 : 4);
let columns = 0;

// Deal the frames that pass the filter into columns, always onto the shortest one,
// so the wall keeps roughly the order of the roll.
function layout() {
  columns = columnCount();
  const cols = Array.from({ length: columns }, () => {
    const c = document.createElement('div');
    c.className = 'col';
    return c;
  });
  const heights = new Array(columns).fill(0);
  tiles.forEach((t, i) => {
    const f = FRAMES[i];
    if (!matches(f)) return;
    const k = heights.indexOf(Math.min(...heights));
    cols[k].append(t);
    heights[k] += f.h / f.w;
  });
  gallery.replaceChildren(...cols);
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

  // Filter chips, and a new deal when the column count changes.
  addEventListener('resize', () => { if (columnCount() !== columns) layout(); });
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
mark(state.sel);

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

// ---- Loader: A × D, once per visit --------------------------------------

(function loader() {
  if (!root.classList.contains('loading')) return;
  const started = performance.now();
  let finished = false;
  const done = () => {
    if (finished) return;
    finished = true;
    const wait = Math.max(0, 1000 - (performance.now() - started)); // long enough to register, never longer than needed
    setTimeout(() => {
      $('#loader').classList.add('done');
      setTimeout(() => root.classList.remove('loading'), 800);
      try { sessionStorage.setItem('axd-seen', '1'); } catch (e) { /* private mode */ }
    }, wait);
  };
  const first = $('#hero-img');
  if (first.complete) done(); else first.addEventListener('load', done);
  setTimeout(done, 3000); // never trap anyone behind it
  $('#loader').addEventListener('click', done);
})();
