// AxDflicks — contact sheet interactions.
// The list of photos lives in js/frames.js. To add photos, see tools/add_photos.py.

const EMAIL = 'AxDflicks@gmail.com';
const pad = (n) => String(n).padStart(2, '0');
const $ = (sel) => document.querySelector(sel);

const state = { sel: 3, filter: 'All', mode: 'frames' };
const viewer = $('#viewer');
const row = $('#row');
const viewerImg = $('#viewer-img');
const frameButtons = [];

// ---- Film strips -------------------------------------------------------

function buildStrips() {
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
    btn.addEventListener('click', () => select(id));
    row.append(btn);
    frameButtons.push(btn);
  });
}

// ---- Viewer ------------------------------------------------------------

const matches = (f) => state.filter === 'All' || f.cat === state.filter;

function select(id) {
  state.sel = id;
  const f = FRAMES[id - 1];
  const src = `images/full/${pad(id)}.jpg`;

  if (!viewerImg.src.endsWith(src)) {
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
  frameButtons.forEach((b, i) => b.classList.toggle('picked', i + 1 === id));
  centre(frameButtons[id - 1]);
  preload(id);
}

// Keep the picked frame in the middle of the strip without moving the page.
function centre(btn) {
  row.scrollTo({ left: btn.offsetLeft - (row.clientWidth - btn.offsetWidth) / 2, behavior: 'smooth' });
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
  select(matches(FRAMES[state.sel - 1]) ? state.sel : FRAMES.findIndex(matches) + 1);
}

function wireViewer() {
  $('#prev').addEventListener('click', () => step(-1));
  $('#next').addEventListener('click', () => step(1));

  // Click the left half of the photo for the previous frame, the right half for the next.
  const isLeft = (e) => e.clientX < viewer.getBoundingClientRect().left + viewer.clientWidth / 2;
  viewerImg.addEventListener('click', (e) => step(isLeft(e) ? -1 : 1));
  viewerImg.addEventListener('mousemove', (e) => viewer.classList.toggle('left', isLeft(e)));

  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') setMode('frames');
    if (state.mode !== 'frames' || e.target.closest('input, select, textarea')) return;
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

// ---- Modes: Sessions, About and Book open on the table ----------------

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
    }
  });
  document.querySelectorAll('.filmnav a[data-mode]').forEach((a) => a.classList.toggle('active', a.dataset.mode === mode));
  $('.chips').classList.toggle('off', mode !== 'frames');

  if (mode === 'about') {
    // Start on the photo you were just looking at, then turn it over.
    $('#print-front').src = `images/full/${pad(state.sel)}.jpg`;
    print.classList.remove('flipped');
    flipTimer = setTimeout(() => print.classList.add('flipped'), 350);
  }

  try { history.replaceState(null, '', mode === 'frames' ? location.pathname + location.search : `#${mode}`); } catch (e) { /* file:// */ }
}

function wireModes() {
  document.querySelectorAll('[data-mode]').forEach((el) => {
    el.addEventListener('click', (e) => {
      e.preventDefault();
      // Tapping the open section again closes it.
      setMode(el.dataset.mode === state.mode ? 'frames' : el.dataset.mode);
    });
  });

  // Clicking the dimmed table behind the print or the slip closes it.
  document.querySelectorAll('.about, .book').forEach((p) => {
    p.addEventListener('click', (e) => { if (e.target === p) setMode('frames'); });
  });

  // Sessions: point at (or tap) a photo and it opens up.
  const items = [...document.querySelectorAll('.session-list li')];
  const activate = (li) => items.forEach((x) => x.classList.toggle('on', x === li));
  items.forEach((li) => {
    li.addEventListener('mouseenter', () => activate(li));
    li.addEventListener('focusin', () => activate(li));
    li.addEventListener('click', () => activate(li));
  });
  document.querySelectorAll('[data-see]').forEach((b) => {
    b.addEventListener('click', () => { setFilter(b.dataset.see); setMode('frames'); });
  });
  document.querySelectorAll('[data-book]').forEach((b) => {
    b.addEventListener('click', () => writeEmail(b.dataset.book, ''));
  });

  // About: flip the print back and forth.
  const flip = () => print.classList.toggle('flipped');
  print.addEventListener('click', (e) => { if (!e.target.closest('a')) flip(); });
  $('#flip').addEventListener('click', flip);

  window.addEventListener('hashchange', () => setMode(location.hash.slice(1)));
  setMode(location.hash.slice(1));
}

// ---- Darkroom ----------------------------------------------------------

function wireDarkroom() {
  const btn = $('#darkroom');
  const root = document.documentElement;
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

buildStrips();

// Show how many frames each filter holds.
document.querySelectorAll('.chip').forEach((c) => {
  const name = c.dataset.filter;
  c.querySelector('sup').textContent = name === 'All' ? FRAMES.length : FRAMES.filter((f) => f.cat === name).length;
});
wireViewer();
wireModes();
wireDarkroom();
wireBooking();
select(state.sel);

// ---- Loader: the mark, once per visit ----------------------------------

(function loader() {
  const root = document.documentElement;
  if (!root.classList.contains('loading')) return;
  const started = performance.now();
  let finished = false;
  const done = () => {
    if (finished) return;
    finished = true;
    const wait = Math.max(0, 1100 - (performance.now() - started)); // long enough to register, never longer than needed
    setTimeout(() => {
      $('#loader').classList.add('done');
      setTimeout(() => root.classList.remove('loading'), 800);
      try { sessionStorage.setItem('axd-seen', '1'); } catch (e) { /* private mode */ }
    }, wait);
  };
  if (viewerImg.complete) done(); else viewerImg.addEventListener('load', done);
  setTimeout(done, 3500); // never trap anyone behind it
  $('#loader').addEventListener('click', done);
})();
