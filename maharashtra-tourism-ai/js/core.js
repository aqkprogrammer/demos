// Shared state and helpers.
import { PLACES, BY_ID, VOICE, THEMES } from './data.js';
import { PHOTOS } from './photos.js';
import { tr } from './i18n.js';

const stored = (k, d) => { try { return JSON.parse(localStorage.getItem('mh.' + k)) ?? d; } catch { return d; } };
export const store = (k, v) => { try { localStorage.setItem('mh.' + k, JSON.stringify(v)); } catch { /* private mode */ } };
export const state = { lang: stored('lang', 'en'), live: false, weather: {}, stamps: stored('stamps', []) };
export const $ = (s, el = document) => el.querySelector(s);
export const $$ = (s, el = document) => [...el.querySelectorAll(s)];
export const t = (k) => tr(k, state.lang);
export const sleep = (ms) => new Promise(r => setTimeout(r, ms));
export const esc = (s) => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
export const nm = (id) => BY_ID[id].name[state.lang];
export const themeName = (k) => THEMES[k][state.lang];
export const monthName = (m, f = 'short') => new Date(2026, m - 1, 1).toLocaleString({ en: 'en-IN', hi: 'hi-IN', mr: 'mr-IN', ja: 'ja-JP' }[state.lang], { month: f });

export function photo(key, size = 'm', cls = '') {
  const p = PHOTOS[key];
  return `<img class="ph ${cls}" src="${p[size]}" alt="${esc(BY_ID[key]?.name.en || key)} (photo: ${esc(p.by)}, ${esc(p.lic)})" loading="lazy" decoding="async" onerror="this.classList.add('ph-x')">`;
}

export const head = (n, key) => `<div class="head reveal"><span class="idx">0${n}</span><div><h2>${t(key + 'T')}</h2><p>${t(key + 'S')}</p></div></div>`;

/* ---- event log feeding the command centre (this browser session only) ---- */
export const LOG = [];
export const COUNT = { plan: 0, ask: 0, view: 0, scan: 0, lens: 0, site: {}, lang: { en: 0, hi: 0, mr: 0, ja: 0 } };
export function track(type, { site, text = '', sim = false, lang = state.lang } = {}) {
  COUNT[type]++; COUNT.lang[lang]++; if (site) COUNT.site[site] = (COUNT.site[site] || 0) + 1;
  LOG.unshift({ at: new Date(), type, site, text, sim, lang }); if (LOG.length > 200) LOG.pop();
  document.dispatchEvent(new Event('mh:event'));
}

/* ---- speech ---- */
export function say(text, onEnd) {
  if (!('speechSynthesis' in window)) return onEnd?.();
  speechSynthesis.cancel();
  const u = new SpeechSynthesisUtterance(text); u.lang = VOICE[state.lang];
  u.onend = u.onerror = () => { document.body.classList.remove('speaking'); onEnd?.(); };
  document.body.classList.add('speaking'); speechSynthesis.speak(u);
}
export const hush = () => { window.speechSynthesis?.cancel(); document.body.classList.remove('speaking'); };

export async function api(path, body) {
  const ctl = new AbortController(), timer = setTimeout(() => ctl.abort(), 60000);
  try {
    const r = await fetch('/api/' + path, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body), signal: ctl.signal });
    const j = await r.json().catch(() => ({}));
    if (!r.ok) throw new Error(j.error || 'Request failed');
    return j;
  } finally { clearTimeout(timer); }
}

/* ---- live weather (Open-Meteo, no key) ---- */
export const WX = (c) => c === 0 ? ['☀️', 'Clear'] : c <= 3 ? ['⛅', 'Partly cloudy'] : c <= 48 ? ['🌫', 'Fog'] : c <= 57 ? ['🌦', 'Drizzle'] : c <= 67 ? ['🌧', 'Rain'] : c <= 77 ? ['❄️', 'Snow'] : c <= 82 ? ['🌧', 'Showers'] : ['⛈', 'Thunderstorm'];
export async function loadWeather() {
  const q = new URLSearchParams({
    latitude: PLACES.map(p => p.lat).join(','), longitude: PLACES.map(p => p.lng).join(','),
    current: 'temperature_2m,relative_humidity_2m,weather_code,wind_speed_10m',
    daily: 'weather_code,temperature_2m_max,precipitation_sum', forecast_days: '7', timezone: 'Asia/Kolkata',
  });
  try {
    const r = await fetch('https://api.open-meteo.com/v1/forecast?' + q); if (!r.ok) throw 0;
    const j = await r.json();
    j.forEach((w, i) => { state.weather[PLACES[i].id] = { temp: Math.round(w.current.temperature_2m), hum: w.current.relative_humidity_2m, wind: Math.round(w.current.wind_speed_10m), code: w.current.weather_code, daily: w.daily }; });
    document.dispatchEvent(new Event('mh:weather'));
  } catch { state.weatherFailed = true; document.dispatchEvent(new Event('mh:weather')); }
}

export const directionsUrl = (ids) => ids.length < 2
  ? `https://www.google.com/maps/search/?api=1&query=${BY_ID[ids[0]].lat},${BY_ID[ids[0]].lng}`
  : `https://www.google.com/maps/dir/?api=1&origin=${BY_ID[ids[0]].lat},${BY_ID[ids[0]].lng}&destination=${BY_ID[ids.at(-1)].lat},${BY_ID[ids.at(-1)].lng}` + (ids.length > 2 ? '&waypoints=' + ids.slice(1, -1).slice(0, 8).map(i => `${BY_ID[i].lat},${BY_ID[i].lng}`).join('%7C') : '');

export const go = (id) => document.getElementById(id).scrollIntoView({ behavior: 'smooth' });

/* ---- find places mentioned in free text ---- */
const ALIAS = { sambhajinagar: ['aurangabad', 'sambhaji', 'औरंगाबाद', 'संभाजीनगर'], ajanta: ['ajanta', 'अजंता', 'अजिंठा'], ellora: ['ellora', 'kailas', 'वेरूळ', 'एलोरा', 'कैलास', 'カイラーサ'], elephanta: ['elephanta', 'gharapuri', 'घारापुरी'], mumbai: ['mumbai', 'bombay', 'csmt', 'मुंबई'], nashik: ['nashik', 'nasik', 'trimbak', 'kumbh', 'कुंभ', 'クンブ', 'नासिक'], sindhudurg: ['sindhudurg', 'tarkarli', 'malvan'], tadoba: ['tadoba', 'tiger', 'बाघ', 'वाघ', 'トラ'], kaas: ['kaas', 'कास'], lonavala: ['lonavala', 'lohagad', 'karla'], shivneri: ['shivneri', 'शिवनेरी'], raigad: ['raigad', 'रायगड', 'रायगढ़'] };
export function placesIn(text) {
  const v = text.toLowerCase();
  return PLACES.filter(p => [...Object.values(p.name), ...(ALIAS[p.id] || []), p.id].some(a => v.includes(a.toLowerCase().replace(/(城塞|石窟群|周辺|クレーター)$/, '').split(/[ &–·(]/).find(w => w !== 'chhatrapati' && w !== 'छत्रपति' && w !== 'छत्रपती')) && a.length > 2)).map(p => p.id);
}
