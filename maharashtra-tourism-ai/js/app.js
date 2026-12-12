import { PLACES, LANGS } from './data.js';
import { PHOTOS } from './photos.js';
import { state, store, $, $$, t, esc, nm, go, hush, loadWeather, WX } from './core.js';
import { renderAtlas, select } from './atlas.js';
import { renderPlanner, openRequest, planAround, loadShared } from './planner.js';
import { renderGuide, renderLens, askAbout } from './ai.js';
import { renderHeritage, renderSeasons, renderStories, openStory } from './explore.js';
import { renderCommand, renderPilot } from './command.js';

const SECTIONS = ['atlas', 'planner', 'guide', 'lens', 'heritage', 'seasons', 'stories', 'command', 'pilot'];
const HERO = ['ajanta', 'raigad', 'ellora', 'kaas', 'sindhudurg', 'mumbai', 'tadoba'];
const params = new URLSearchParams(location.search);
if (LANGS[params.get('lang')]) state.lang = params.get('lang');
if (!LANGS[state.lang]) state.lang = 'en';
if (params.has('embed')) document.body.classList.add('embed');

const theme = () => document.documentElement.dataset.theme;
function setTheme(next) {
  document.documentElement.dataset.theme = next;
  $('meta[name=theme-color]').content = next === 'light' ? '#f5f6fc' : '#05060f';
  renderNav(); document.dispatchEvent(new Event('mh:theme'));
}
// follow the system until the visitor picks a theme
matchMedia('(prefers-color-scheme: light)').addEventListener('change', e => { let s; try { s = localStorage.getItem('mh.theme'); } catch { /* ignore */ } if (!s) setTheme(e.matches ? 'light' : 'dark'); });

function renderNav() {
  $('#nav').innerHTML = `<a class="logo" href="#hero"><svg viewBox="0 0 32 32"><path d="M2 26l9-15 5 7 5-11 9 19z"/></svg><span>SAHYADRI<small>Maharashtra Tourism AI</small></span></a>
  <div class="links">${t('nav').map((x, i) => `<a href="#${SECTIONS[i]}" data-s="${SECTIONS[i]}">${x}</a>`).join('')}</div>
  <div class="right"><span class="status ${state.live ? 'on' : ''}" title="${state.live ? 'Claude is connected' : 'Demo mode: responses come from curated static data'}"><i></i><span>${t(state.live ? 'live' : 'offline')}</span></span>
  <button class="theme-btn" id="theme" aria-label="Switch to ${theme() === 'light' ? 'dark' : 'light'} mode" title="Light / dark">${theme() === 'light' ? '🌙' : '☀️'}</button>
  <select id="lang" aria-label="Language">${Object.entries(LANGS).map(([k, v]) => `<option value="${k}" ${k === state.lang ? 'selected' : ''}>${v}</option>`).join('')}</select></div>`;
  $('#theme').onclick = () => { const next = theme() === 'light' ? 'dark' : 'light'; try { localStorage.setItem('mh.theme', next); } catch { /* private mode */ } setTheme(next); };
  $('#lang').onchange = e => { hush(); state.lang = e.target.value; store('lang', state.lang); renderAll(); };
  spy();
}

function renderHero() {
  $('#heroIn').innerHTML = `<span class="badge">${t('badge')}</span>
  <h1>${t('h1a')} <span>${t('h1b')}</span></h1><p>${t('sub')}</p>
  <form class="command" id="cmdForm"><b>✦</b><input id="cmdIn" autocomplete="off" placeholder="${esc(t('cmd'))}" aria-label="${esc(t('cmd'))}" maxlength="300"><button class="btn">${t('go')}</button></form>
  <div class="quick">${t('ex').map(x => `<button class="chip sm">${esc(x)}</button>`).join('')}</div>
  <div class="counters">${[[7, 'UNESCO listings'], [11, 'Maratha forts on the UNESCO list'], [6, 'tiger reserves'], [720, 'km Konkan coast (approx.)'], [PLACES.length, 'curated destinations']].map(([n, l]) => `<div><b data-n="${n}">0</b><span>${l}</span></div>`).join('')}</div>`;
  $('#cmdForm').onsubmit = e => { e.preventDefault(); const v = $('#cmdIn').value.trim() || t('ex')[0]; openRequest(v); };
  $$('#heroIn .quick button').forEach(b => b.onclick = () => openRequest(b.textContent));
  $$('#heroIn [data-n]').forEach(el => { const n = +el.dataset.n, t0 = performance.now(); const f = now => { const k = Math.max(0, Math.min(1, (now - t0) / 1400)); el.textContent = Math.round(n * (1 - (1 - k) ** 3)) + (n === 720 ? '+' : ''); if (k < 1) requestAnimationFrame(f); }; requestAnimationFrame(f); setTimeout(() => el.textContent = n + (n === 720 ? '+' : ''), 1600); });
}

let slide = 0;
function slides() {
  $('#slides').innerHTML = HERO.map((id, i) => `<div class="slide ${i ? '' : 'on'}" ${i ? '' : `style="background-image:url('${PHOTOS[id].l}')"`}></div>`).join('') + '<div class="slide-cap" id="cap"></div>';
  const show = () => {
    const els = $$('#slides .slide'), id = HERO[slide];
    els[slide].style.backgroundImage = `url('${PHOTOS[id].l}')`;
    els.forEach((e, i) => e.classList.toggle('on', i === slide));
    $('#cap').innerHTML = `<button>◎ ${esc(nm(id))}</button><small>${esc(PHOTOS[id].by)} · ${esc(PHOTOS[id].lic)}</small>`;
    $('#cap button').onclick = () => select(id, { scroll: true });
  };
  show(); setInterval(() => { if (!document.hidden) { slide = (slide + 1) % HERO.length; show(); } }, 7000);
}

// Wireframe "Sahyadri" ridge flowing under the hero.
function terrain() {
  const c = $('#terrain'), x = c.getContext('2d'), still = matchMedia('(prefers-reduced-motion: reduce)').matches;
  let w, h, mx = 0, on = true;
  const size = () => { const d = Math.min(2, devicePixelRatio || 1); w = c.clientWidth; h = c.clientHeight; c.width = w * d; c.height = h * d; x.setTransform(d, 0, 0, d, 0, 0); };
  const noise = (a, b) => Math.sin(a * .55 + b * .31) * .5 + Math.sin(a * 1.3 - b * .7) * .25 + Math.sin(a * .21 + b * 1.1) * .35;
  const draw = (ms) => {
    if (on || still) {
      x.clearRect(0, 0, w, h); const tm = still ? 0 : ms / 1400, rows = 26, cols = w < 700 ? 34 : 70;
      for (let r = 0; r < rows; r++) {
        const z = r / rows, y0 = h * .55 + z * z * h * .5, spread = .7 + z * 1.4;
        x.beginPath();
        for (let i = 0; i <= cols; i++) {
          const u = i / cols - .5, px = w / 2 + u * w * spread + mx * z * 40, ridge = Math.max(0, noise(u * 16, r * .55 - tm)) * (30 + z * 90) * (1 - Math.min(1, Math.abs(u) * .6));
          const py = y0 - ridge; i ? x.lineTo(px, py) : x.moveTo(px, py);
        }
        x.strokeStyle = `hsla(${22 + (1 - z) * 190},95%,${theme() === 'light' ? 45 : 62}%,${.08 + z * .5})`; x.lineWidth = .6 + z; x.stroke();
      }
    }
    if (!still) requestAnimationFrame(draw);
  };
  size(); addEventListener('resize', () => { size(); if (still) draw(0); });
  if (still) document.addEventListener('mh:theme', () => draw(0));
  addEventListener('pointermove', e => mx = e.clientX / innerWidth - .5, { passive: true });
  new IntersectionObserver(([e]) => on = e.isIntersecting).observe(c);
  requestAnimationFrame(draw);
}

function ticker() {
  const items = PLACES.map(p => { const w = state.weather[p.id]; return w ? `<span><b>${esc(nm(p.id))}</b> ${WX(w.code)[0]} ${w.temp}°C</span>` : ''; }).join('');
  $('#ticker').innerHTML = items ? `<em>● LIVE WEATHER</em><div><div class="run">${items}${items}</div></div>` : '';
}

function renderFooter() {
  $('#foot').innerHTML = `<p><b>Maharashtra Tourism AI · Sahyadri</b> is a pilot prototype by Innovaith Solutions. It is not an official website of the Government of Maharashtra, Maharashtra Tourism or MTDC. Content needs expert validation; confirm timings, tickets, permits and safety advice with official sources. Emergency: <b>112</b>.</p>
  <p class="note">Map © <a href="https://openfreemap.org" target="_blank" rel="noopener">OpenFreeMap</a> · © OpenMapTiles · data © OpenStreetMap contributors · Weather by <a href="https://open-meteo.com" target="_blank" rel="noopener">Open-Meteo</a></p>
  <details><summary>Photo credits (Wikimedia Commons)</summary><p class="note">${Object.entries(PHOTOS).map(([k, p]) => `<a href="${p.page}" target="_blank" rel="noopener">${esc(k)}</a>: ${esc(p.by)} (${esc(p.lic)})`).join(' · ')}</p></details>`;
}

let io;
function reveal() {
  io ||= new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); } }), { rootMargin: '0px 0px -40px' });
  $$('.reveal:not(.in)').forEach(e => io.observe(e));
}
function spy() {
  const cur = [...SECTIONS].reverse().find(s => document.getElementById(s).getBoundingClientRect().top < innerHeight * .4);
  $$('#nav .links a').forEach(a => a.classList.toggle('on', a.dataset.s === cur));
  $('#nav').classList.toggle('solid', scrollY > 40);
  $('#orb').classList.toggle('show', scrollY > innerHeight * .6 && cur !== 'guide');
}

function renderAll() {
  document.documentElement.lang = state.lang;
  renderNav(); renderHero(); renderAtlas(); renderPlanner(); renderGuide(); renderLens(); renderHeritage(); renderSeasons(); renderStories(); renderCommand(); renderPilot(); renderFooter(); ticker(); reveal();
}

document.addEventListener('mh:ask', e => askAbout(e.detail));
document.addEventListener('mh:plan', e => planAround(e.detail));
document.addEventListener('mh:weather', ticker);
addEventListener('scroll', spy, { passive: true });
addEventListener('pointermove', e => { const g = e.target.closest?.('.glass'); if (g) { const r = g.getBoundingClientRect(); g.style.setProperty('--mx', e.clientX - r.left + 'px'); g.style.setProperty('--my', e.clientY - r.top + 'px'); } }, { passive: true });
$('#orb').onclick = () => { go('guide'); setTimeout(() => $('#q')?.focus({ preventScroll: true }), 700); };

slides(); terrain(); renderAll(); loadWeather(); setInterval(loadWeather, 15 * 60000);
fetch('/api/status').then(r => r.json()).then(j => { if (j.live) { state.live = true; renderNav(); renderPlanner(); renderGuide(); renderLens(); reveal(); } }).catch(() => {});
if (params.get('story')) openStory(params.get('story'));
else if (params.get('trip') && loadShared(params.get('trip'), params.get('m'))) { reveal(); setTimeout(() => $('#result').scrollIntoView(), 600); }
