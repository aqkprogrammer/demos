// Heritage showcase + time machine, season intelligence, QR stories.
import { PLACES, BY_ID, THEMES, UNESCO, TIMELINE, FESTIVALS, LANGS } from './data.js';
import { state, store, $, $$, t, esc, nm, photo, head, track, say, hush, monthName } from './core.js';
import { select } from './atlas.js';

/* ================= HERITAGE ================= */
let era = TIMELINE.length - 1;
export function renderHeritage() {
  $('#heritage').innerHTML = head(5, 'heritage') + `<div class="unesco-grid">${UNESCO.map((u, i) => `<button class="ucard reveal" data-p="${u.place}" style="--d:${i * .06}s">${photo(u.photo || u.place, 'm')}<span><em>${u.y}</em><b>${esc(u.name)}</b></span></button>`).join('')}</div>
  <div class="time glass panel reveal"><div class="mono">⌛ TIME MACHINE</div><div class="tm" id="tm"></div>
  <input type="range" id="era" min="0" max="${TIMELINE.length - 1}" value="${era}" aria-label="Move through history">
  <div class="ticks">${TIMELINE.map((x, i) => `<button data-e="${i}">${x.year}</button>`).join('')}</div></div>`;
  $$('.ucard').forEach(b => b.onclick = () => select(b.dataset.p, { scroll: true }));
  const draw = () => {
    const e = TIMELINE[era];
    $('#tm').innerHTML = `<div class="tm-img">${photo(e.place, 'm')}</div><div><div class="year">${e.year}</div><h3>${esc(e.title)}</h3><p>${esc(e.text)}</p><button class="btn sm ghost" id="tmgo">${esc(nm(e.place))} →</button></div>`;
    $('#tmgo').onclick = () => select(e.place, { scroll: true });
    $$('.ticks button').forEach((b, i) => b.classList.toggle('on', i === era));
    $('#era').value = era;
  };
  $('#era').oninput = e => { era = +e.target.value; draw(); };
  $$('.ticks button').forEach(b => b.onclick = () => { era = +b.dataset.e; draw(); });
  draw();
}

/* ================= SEASONS ================= */
let month = new Date().getMonth() + 1;
const SEASON = (m) => m >= 6 && m <= 9 ? ['Monsoon', '🌧', 'Waterfalls and green forts. Trails get slippery and sea activities pause.'] : m >= 10 || m <= 2 ? ['Winter', '🌤', 'The most comfortable window for caves, forts, coast and safaris.'] : ['Summer', '☀️', 'Hot inland: favour hill stations, early starts and wildlife sightings.'];
export function renderSeasons() {
  $('#seasons').innerHTML = head(6, 'seasons') + `<div class="season"><div class="glass panel dialbox reveal"><div class="dial" id="dial">${Array.from({ length: 12 }, (_, i) => `<button style="--i:${i}" data-m="${i + 1}">${monthName(i + 1)}</button>`).join('')}<div class="core" id="core"></div></div></div>
  <div class="reveal"><div class="rank" id="rank"></div><div class="fests" id="fests"></div></div></div>`;
  $$('#dial button').forEach(b => b.onclick = () => { month = +b.dataset.m; drawSeason(); });
  drawSeason();
}
function drawSeason() {
  const [name, ico, note] = SEASON(month);
  $$('#dial button').forEach(b => b.classList.toggle('on', +b.dataset.m === month));
  $('#core').innerHTML = `<span>${ico}</span><b>${monthName(month, 'long')}</b><small>${name}</small>`;
  const ranked = PLACES.filter(p => p.best.includes(month)).map(p => ({ p, s: 100 - p.best.length * 4 + (p.unesco ? 8 : 0) })).sort((a, b) => b.s - a.s).slice(0, 6);
  $('#rank').innerHTML = `<p class="note">${note}</p>` + ranked.map(({ p }, i) => `<button class="rk glass" data-p="${p.id}"><i>${i + 1}</i>${photo(p.id, 's')}<span><b>${esc(nm(p.id))}</b><small>${esc(p.tagline)}</small></span><em>${THEMES[p.themes[0]].icon}</em></button>`).join('');
  const f = FESTIVALS.filter(x => x.months.includes(month));
  $('#fests').innerHTML = f.length ? f.map(x => `<button class="chip" data-p="${x.place}">🎉 ${esc(x.name)} <small>· ${esc(x.where)}</small></button>`).join('') + '<p class="note">Festival dates follow lunar calendars; confirm each year.</p>' : '';
  $$('#seasons [data-p]').forEach(b => b.onclick = () => select(b.dataset.p, { scroll: true }));
}

/* ================= QR STORIES ================= */
const STORY = ['raigad', 'ajanta', 'ellora', 'elephanta', 'sindhudurg', 'mumbai', 'shivneri', 'nashik'];
let QR = null;
const storyUrl = id => `${location.origin}/demos/maharashtra-tourism-ai/?story=${id}&lang=${state.lang}`;

export function renderStories() {
  $('#stories').innerHTML = head(7, 'stories') + `<div class="passport glass panel reveal" id="passport"></div><div class="qr-grid">${STORY.map(id => `<article class="qcard glass reveal">${photo(id, 's')}<div class="qr" data-qr="${id}"><span class="note">QR</span></div><b>${esc(nm(id))}</b><button class="btn sm ghost" data-o="${id}">▶ Open story</button></article>`).join('')}</div>`;
  $$('[data-o]').forEach(b => b.onclick = () => openStory(b.dataset.o));
  paintPassport(); paintQr();
}
async function paintQr() {
  try { QR ||= (await import('https://cdn.jsdelivr.net/npm/qrcode-generator@1.4.4/+esm')).default; }
  catch { return $$('[data-qr]').forEach(d => d.innerHTML = '<span class="note">QR unavailable offline</span>'); }
  $$('[data-qr]').forEach(d => { const q = QR(0, 'M'); q.addData(storyUrl(d.dataset.qr)); q.make(); d.innerHTML = q.createSvgTag({ scalable: true, margin: 2 }); d.firstChild.setAttribute('aria-label', 'QR code opening the story'); });
}
function paintPassport() {
  const n = STORY.filter(s => state.stamps.includes(s)).length;
  $('#passport').innerHTML = `<div><div class="mono">DIGITAL HERITAGE PASSPORT</div><h3>${n} / ${STORY.length} stamps</h3><p class="note">Saved on this device only.${n === STORY.length ? ' 🏆 Circuit complete!' : ''}</p></div><div class="stamps">${STORY.map(s => `<span class="${state.stamps.includes(s) ? 'got' : ''}" title="${esc(nm(s))}">${esc(nm(s).slice(0, 2))}</span>`).join('')}</div>`;
}

export function openStory(id) {
  const p = BY_ID[id]; if (!p) return; hush();
  const text = state.lang === 'en' ? `${p.blurb.en} ${p.history} Look for: ${p.hl.join(', ')}. ${p.tip}` : p.blurb[state.lang];
  const parts = text.split(/(?<=[.。।!?])\s+|(?<=。)/).filter(x => x.trim());
  const m = $('#modal'); m.classList.remove('hide'); document.body.style.overflow = 'hidden';
  m.innerHTML = `<div class="story glass"><button class="x" aria-label="Close">✕</button><div class="story-img">${photo(id, 'm', 'kb')}<h3>${esc(p.name[state.lang])}</h3></div>
  <div class="story-body"><div class="mono">NARRATED STORY · ${LANGS[state.lang]}</div><div class="progress det"><i id="pb"></i></div><div class="lines">${parts.map(x => `<p>${esc(x)}</p>`).join('')}</div>
  <div class="row"><button class="btn sm" id="play">▶ ${t('listen')}</button><button class="btn sm ghost" id="stamp">◈ Collect stamp</button></div></div></div>`;
  let run = 0;
  const close = () => { run++; hush(); m.classList.add('hide'); document.body.style.overflow = ''; m.innerHTML = ''; removeEventListener('keydown', onKey); };
  const onKey = e => e.key === 'Escape' && close(); addEventListener('keydown', onKey);
  $('.x', m).onclick = close; m.onclick = e => e.target === m && close(); $('.x', m).focus();
  const collect = () => { if (!state.stamps.includes(id)) { state.stamps.push(id); store('stamps', state.stamps); paintPassport(); } $('#stamp').textContent = '✓ Stamp collected'; };
  $('#stamp').onclick = collect;
  $('#play').onclick = () => {
    const my = ++run; let i = 0;
    const next = () => {
      if (my !== run) return; const ps = $$('.lines p', m);
      if (i >= parts.length) { $('#pb').style.width = '100%'; return collect(); }
      ps.forEach((e, j) => e.classList.toggle('on', j === i)); ps[i].scrollIntoView({ block: 'nearest', behavior: 'smooth' }); $('#pb').style.width = (i + 1) / parts.length * 100 + '%';
      const line = parts[i++]; let done = false; const adv = () => { if (!done) { done = true; setTimeout(next, 200); } };
      say(line, adv); setTimeout(adv, Math.max(4000, line.length * 120));
    }; next();
  };
  track('scan', { site: id, text: 'Story opened: ' + p.name.en });
}
