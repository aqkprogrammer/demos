/* SARTOR — page wiring.
 *
 * Photography, section chrome, the collection, quick navigation and the
 * scroll driver. The three interactive pieces (plate, cloth, block) live in
 * their own modules. */

import { COLLECTION, FACTS, PARTS, ACCENTS, PHOTOS } from './data.js';
import { initAnatomy } from './anatomy.js';
import { initForge } from './forge.js';
import { initFitting } from './fitting.js';

const $ = s => document.querySelector(s);
const $$ = s => [...document.querySelectorAll(s)];
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const FLAGS = new URLSearchParams(location.search);

/* ── toast ───────────────────────────────────────────────────────── */
const toastEl = $('#toast');
let toastT;
function toast(msg) {
  toastEl.textContent = msg;
  toastEl.classList.add('on');
  clearTimeout(toastT);
  toastT = setTimeout(() => toastEl.classList.remove('on'), 2600);
}
const ui = { toast };

/* ── photography ─────────────────────────────────────────────────── */
function setPhoto(imgSel, key, captionSel) {
  const img = $(imgSel);
  const p = PHOTOS[key];
  if (!img || !p) return;
  img.alt = p.alt;
  if (p.small) img.srcset = `${p.small} 960w, ${p.src} ${p.w}w`;
  img.sizes = img.closest('.hero-figure') ? '(max-width:900px) 92vw, 46vw' : '(max-width:900px) 92vw, 40vw';
  img.src = p.src;
  img.style.opacity = '0';
  img.style.transition = 'opacity .6s cubic-bezier(.32,.72,.28,1)';
  const show = () => (img.style.opacity = '1');
  img.complete ? show() : img.addEventListener('load', show, { once: true });
  if (captionSel && p.caption) $(captionSel).textContent = p.caption;
}

function buildCredits() {
  // one line per photographer, not one per photograph
  const seen = new Map();
  for (const p of Object.values(PHOTOS)) {
    const key = `${p.by}|${p.license}`;
    if (!seen.has(key)) seen.set(key, p);
  }
  $('#credits').innerHTML = [...seen.values()]
    .map(p => `<li><a href="${p.href}" target="_blank" rel="noopener">${p.by}</a> — ${p.license}</li>`)
    .join('');
}

/* ── facts ───────────────────────────────────────────────────────── */
function buildFacts() {
  $('#facts').innerHTML = FACTS
    .map(f => `<div><dt>${f.k}</dt><dd>${f.v}</dd><p>${f.note}</p></div>`)
    .join('');
}

/* ── collection ──────────────────────────────────────────────────── */
function buildCollection() {
  const host = $('#cards');
  COLLECTION.forEach((c, i) => {
    const photo = PHOTOS[c.photo];
    const el = document.createElement('article');
    el.className = 'card';
    el.dataset.reveal = '';
    el.style.transitionDelay = `${i * 60}ms`;
    el.innerHTML = `
      <div class="shot"><img src="${photo.src}" alt="${photo.alt}" loading="lazy" decoding="async" /></div>
      <p class="card-cap">${c.swatch}</p>
      <div class="card-top">
        <span class="card-id">${c.id}</span>
        <span class="card-tag" data-t="${c.tag}">${c.tag}</span>
      </div>
      <h3>${c.name}</h3>
      <p class="card-note">${c.note}</p>
      <div class="card-meta">
        <div><span>Cut</span><b>${c.line}</b></div>
        <div><span>Cut in</span><b>${c.cloth}</b></div>
        <div><span>Bench hours</span><b>${c.hours}</b></div>
        <div><span>Edition</span><b>${c.units}</b></div>
      </div>`;
    el.addEventListener('click', () => toast(`${c.name} — ${c.units.split('/')[0].trim()} of ${c.units.split('/')[1].trim()} still uncut`));
    host.appendChild(el);
  });
}

/* ── chrome: nav, progress, reveal, clock ────────────────────────── */
const SECTIONS = ['top', 'anatomy', 'forge', 'collection', 'house', 'fitting'];

function buildChrome() {
  $$('.sec-head, .panel, .band, .house-figure, .house-copy, .hero-figure').forEach(el => el.setAttribute('data-reveal', ''));
  const io = new IntersectionObserver(entries => entries.forEach(e => {
    if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); }
  }), { threshold: .1, rootMargin: '0px 0px -6% 0px' });
  $$('[data-reveal]').forEach(el => io.observe(el));

  const clock = () => {
    $('#footClock').textContent = new Date().toLocaleTimeString('en-GB', { hour12: false });
  };
  clock();
  setInterval(clock, 1000);
}

let lastY = 0;
function onScroll() {
  const y = window.scrollY;
  const max = document.body.scrollHeight - innerHeight;
  $('#railFill').style.width = `${clamp(y / Math.max(1, max), 0, 1) * 100}%`;

  const head = $('#hudTop');
  head.classList.toggle('hidden', y > lastY && y > 320 && $('#palette').hidden);
  lastY = y;

  let current = SECTIONS[0];
  for (const id of SECTIONS) {
    const el = document.getElementById(id);
    if (el && el.getBoundingClientRect().top <= innerHeight * 0.4) current = id;
  }
  $$('#nav a').forEach(a => a.classList.toggle('active', a.getAttribute('href') === '#' + current));
}

/* ── quick navigation (⌘K) ───────────────────────────────────────── */
function initPalette(anatomy, forge, fitting) {
  const pal = $('#palette'), input = $('#paletteInput'), list = $('#paletteList');
  const jump = sel => $(sel)?.scrollIntoView({ behavior: 'smooth', block: 'start' });

  const CMDS = [
    { t: 'Anatomy', k: 'Section', run: () => jump('#anatomy') },
    { t: 'Cloth', k: 'Section', run: () => jump('#forge') },
    { t: 'Collection', k: 'Section', run: () => jump('#collection') },
    { t: 'The house', k: 'Section', run: () => jump('#house') },
    { t: 'Book a fitting', k: 'Section', run: () => jump('#fitting') },
    { t: 'Take the jacket apart', k: 'Plate', run: () => anatomy.setExplode(1) },
    { t: 'Put the jacket back together', k: 'Plate', run: () => anatomy.setExplode(0) },
    { t: 'Rotate the plate', k: 'Plate', run: () => { const on = anatomy.toggleSpin(); $('[data-toggle="spin"]').classList.toggle('on', on); } },
    { t: 'Show pattern lines', k: 'Plate', run: () => toggle('wire') },
    { t: 'Show component labels', k: 'Plate', run: () => toggle('labels') },
    { t: 'Surprise me with a spec', k: 'Cloth', run: () => { jump('#forge'); forge.randomise(); } },
    { t: 'Draft the block', k: 'Fitting', run: () => { jump('#fitting'); setTimeout(fitting.runScan, 650); } },
    ...ACCENTS.map(a => ({ t: `Lining silk — ${a.name}`, k: 'Cloth', run: () => setAccent(a) })),
    ...PARTS.map(p => ({ t: p.name, k: p.code, run: () => { jump('#anatomy'); setTimeout(() => anatomy.focus(p.id), 480); } })),
  ];

  let items = CMDS, sel = 0;
  const render = () => {
    list.innerHTML = items.map((c, n) =>
      `<li class="${n === sel ? 'on' : ''}" data-n="${n}">${c.t}<em>${c.k}</em></li>`).join('');
    list.querySelector('.on')?.scrollIntoView({ block: 'nearest' });
  };
  const open = () => { pal.hidden = false; input.value = ''; items = CMDS; sel = 0; render(); input.focus(); };
  const close = () => { pal.hidden = true; };
  const runSel = () => { const c = items[sel]; close(); c?.run(); };

  input.addEventListener('input', () => {
    const q = input.value.toLowerCase().trim();
    items = q ? CMDS.filter(c => (c.t + ' ' + c.k).toLowerCase().includes(q)) : CMDS;
    sel = 0; render();
  });
  list.addEventListener('click', e => {
    const li = e.target.closest('li');
    if (li) { sel = Number(li.dataset.n); runSel(); }
  });
  pal.addEventListener('click', e => { if (e.target === pal) close(); });
  $('#paletteBtn').addEventListener('click', open);

  addEventListener('keydown', e => {
    if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') { e.preventDefault(); pal.hidden ? open() : close(); return; }
    if (pal.hidden) {
      if (e.target.matches('input, textarea')) return;
      if (e.key === 'w') toggle('wire');
      if (e.key === 'l') toggle('labels');
      if (e.key === 'r') forge.randomise();
      return;
    }
    if (e.key === 'Escape') close();
    if (e.key === 'ArrowDown') { e.preventDefault(); sel = (sel + 1) % items.length; render(); }
    if (e.key === 'ArrowUp') { e.preventDefault(); sel = (sel - 1 + items.length) % items.length; render(); }
    if (e.key === 'Enter') { e.preventDefault(); runSel(); }
  });
}

function setAccent(a) {
  document.documentElement.dataset.accent = a.id;
  forge.sync();
  toast(`Lining silk — ${a.name}`);
}

function toggle(name) {
  const on = document.body.classList.toggle(`${name}-on`);
  $(`[data-toggle="${name}"]`)?.classList.toggle('on', on);
  return on;
}

/* ── go ──────────────────────────────────────────────────────────── */
setPhoto('#heroPhoto', 'hero', '#heroCaption');
setPhoto('#swatchPhoto', 'swatches', '#swatchCaption');
setPhoto('#benchPhoto', 'bench', '#benchCaption');
setPhoto('#fitPhoto', 'fitting', '#fitCaption');
buildCredits();
buildFacts();
buildCollection();
buildChrome();

const anatomy = initAnatomy(ui);
const forge = initForge(ui);
const fitting = initFitting(ui);
initPalette(anatomy, forge, fitting);

document.body.classList.add('labels-on');
$('[data-toggle="labels"]').classList.add('on');
$$('[data-toggle]').forEach(b => b.addEventListener('click', () => {
  if (b.dataset.toggle === 'spin') {
    b.classList.toggle('on', anatomy.toggleSpin());
  } else toggle(b.dataset.toggle);
}));

addEventListener('scroll', onScroll, { passive: true });
onScroll();

/* deep link: ?y=2400 restores a scroll position (used for screenshots) */
if (FLAGS.has('y')) {
  const y = Number(FLAGS.get('y')) || 0;
  document.documentElement.style.scrollBehavior = 'auto';
  addEventListener('load', () => {
    window.scrollTo(0, y);
    requestAnimationFrame(() => (document.documentElement.style.scrollBehavior = ''));
  });
}
