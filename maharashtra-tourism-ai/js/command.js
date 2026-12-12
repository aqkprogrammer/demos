// Authority command centre and pilot plan.
import { PLACES, BY_ID, KUMBH, LANGS } from './data.js';
import { state, $, $$, t, esc, head, track, LOG, COUNT } from './core.js';

let watch = 'ajanta', streaming = true, onScreen = false;
const dayLabel = d => new Date(d + 'T12:00').toLocaleDateString('en-IN', { weekday: 'short', day: 'numeric' });

// Illustrative crowd index (0-100): weekday, season fit and forecast rain. Not measured footfall.
function crowd(p, date, rain) {
  const d = new Date(date + 'T12:00'), wd = d.getDay();
  let v = 34 + (wd === 0 ? 34 : wd === 6 ? 27 : wd === 5 ? 10 : 0) + (p.best.includes(d.getMonth() + 1) ? 18 : -10) + (p.unesco ? 8 : 0) - Math.min(28, rain * .8);
  if ((p.id === 'ajanta' && wd === 1) || (p.id === 'elephanta' && wd === 1) || (p.id === 'ellora' && wd === 2)) v = 3;
  return Math.max(3, Math.min(100, Math.round(v)));
}

function advisories() {
  const out = [];
  for (const p of PLACES) {
    const w = state.weather[p.id]; if (!w) continue;
    const rain = w.daily.precipitation_sum.slice(0, 3), mx = Math.max(...rain), hot = Math.max(...w.daily.temperature_2m_max.slice(0, 3));
    if (mx >= 64.5) out.push({ l: 'red', p, m: `Very heavy rain forecast (${Math.round(mx)} mm/day). Review trek, boat and ropeway access.` });
    else if (mx >= 15.5) out.push({ l: 'amber', p, m: `Rain forecast (${Math.round(mx)} mm/day). Slippery steps likely.` });
    else if (hot >= 40) out.push({ l: 'red', p, m: `Extreme heat (${Math.round(hot)}°C). Push shade, water and early-slot messaging.` });
    else if (hot >= 36) out.push({ l: 'amber', p, m: `High temperature (${Math.round(hot)}°C). Advise morning visits.` });
  }
  return out.sort((a, b) => (a.l === 'red' ? 0 : 1) - (b.l === 'red' ? 0 : 1));
}

export function renderCommand() {
  $('#command').innerHTML = head(8, 'command') + `<div class="console reveal">
  <div class="streambar"><span class="tag sim pulse" id="streamTag">● simulated real-time stream</span><time id="clock"></time></div><div class="kpi-row" id="kpis"></div>
  <div class="cgrid">
    <div class="glass panel"><div class="ph-h"><b>⚠ Weather advisories · next 3 days</b><span class="tag live">live forecast</span></div><div class="adv" id="adv"></div></div>
    <div class="glass panel"><div class="ph-h"><b>📈 Crowd outlook · 7 days</b><span class="tag sim">illustrative model</span></div><select id="watch" aria-label="Destination">${PLACES.map(p => `<option value="${p.id}" ${p.id === watch ? 'selected' : ''}>${esc(p.name.en)}</option>`).join('')}</select><div id="crowd"></div></div>
    <div class="glass panel kumbh"><div class="ph-h"><b>🪔 Nashik–Trimbakeshwar Simhastha</b><span class="tag">readiness</span></div><div id="kumbh"></div></div>
    <div class="glass panel"><div class="ph-h"><b>🔥 Visitor demand</b><span class="tag">this session</span></div><div id="demand"></div></div>
    <div class="glass panel"><div class="ph-h"><b>🗣 Languages</b><span class="tag">this session</span></div><div id="langs"></div></div>
    <div class="glass panel"><div class="ph-h"><b>⌁ Activity feed</b><span class="row"><button class="btn sm ghost" id="stream"></button><button class="btn sm" id="sim">Simulate a busy day</button></span></div><div class="feed" id="feed"></div></div>
  </div><p class="note">Interaction counts come from what you do in this browser, plus clearly marked simulated events. They are not real visitor statistics. The crowd index is a demonstration heuristic; a pilot would use ticketing and sensor data.</p></div>`;
  $('#watch').onchange = e => { watch = e.target.value; paintCrowd(); };
  $('#sim').onclick = () => simulate(90);
  const label = () => { $('#stream').textContent = streaming ? '❚❚ Pause stream' : '▶ Demo stream'; $('#streamTag').classList.toggle('hide', !streaming); };
  $('#stream').onclick = () => { streaming = !streaming; label(); };
  label();
  new IntersectionObserver(([e]) => onScreen = e.isIntersecting).observe($('#command .console'));
  paintStats(); paintLive(); paintKumbh();
}

function paintStats() {
  if (!$('#kpis')) return;
  $('#kpis').innerHTML = [['plan', 'AI trip plans'], ['ask', 'Guide questions'], ['view', 'Atlas explorations'], ['lens', 'Lens lookups'], ['scan', 'Story opens']].map(([k, l]) => `<div class="glass"><b>${COUNT[k]}</b><span>${l}</span></div>`).join('');
  const bar = (label, v, mx) => `<div class="hb"><em>${esc(label)}</em><div><i style="width:${v / mx * 100}%"></i></div><span>${v}</span></div>`;
  const sites = Object.entries(COUNT.site).sort((a, b) => b[1] - a[1]).slice(0, 7);
  $('#demand').innerHTML = sites.length ? sites.map(([k, v]) => bar(BY_ID[k].name.en, v, sites[0][1])).join('') : '<p class="note">Use the app or simulate a day to see demand.</p>';
  const lm = Math.max(1, ...Object.values(COUNT.lang));
  $('#langs').innerHTML = Object.entries(LANGS).map(([k, v]) => bar(v, COUNT.lang[k], lm)).join('');
  const ico = { plan: '🗺', ask: '💬', view: '🛰', lens: '📷', scan: '▣' };
  $('#feed').innerHTML = LOG.length ? LOG.slice(0, 30).map(e => `<div><time>${e.at.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' })}</time><span>${ico[e.type]} ${esc(e.text)}</span><em>${e.lang}${e.sim ? ' · sim' : ''}</em></div>`).join('') : '<p class="note">No activity yet.</p>';
}

function paintLive() {
  if (!$('#adv')) return;
  const a = advisories(), has = Object.keys(state.weather).length;
  $('#adv').innerHTML = !has ? `<p class="note">${state.weatherFailed ? 'Forecast service unavailable.' : 'Loading forecast…'}</p>` : a.length ? a.slice(0, 8).map(x => `<div class="al ${x.l}"><b>${esc(x.p.name.en)}</b><span>${x.m}</span></div>`).join('') : '<div class="al ok"><b>All clear</b><span>No rain or heat thresholds crossed at the 25 destinations in the next three days.</span></div>';
  paintCrowd();
}

function paintCrowd() {
  if (!$('#crowd')) return;
  const p = BY_ID[watch], w = state.weather[watch];
  const dates = w ? w.daily.time : Array.from({ length: 7 }, (_, i) => new Date(Date.now() + i * 864e5).toISOString().slice(0, 10));
  const vals = dates.map((d, i) => crowd(p, d, w ? w.daily.precipitation_sum[i] : 0));
  const peak = vals.indexOf(Math.max(...vals));
  $('#crowd').innerHTML = `<div class="bars">${vals.map((v, i) => `<div title="${v}/100"><span>${v}</span><i style="height:${v}%" class="${v > 75 ? 'hi' : v > 50 ? 'mid' : ''}"></i><small>${dayLabel(dates[i])}</small></div>`).join('')}</div>
  <p class="ai-rec">✦ Suggested action: ${vals[peak] > 75 ? `prepare for a peak on ${dayLabel(dates[peak])}: timed entry, extra shuttles, and nudge visitors to nearby ${esc(alt(p).name.en)}.` : 'normal staffing; promote this site in trip plans this week.'}</p>`;
}
const alt = p => PLACES.filter(q => q.id !== p.id).sort((a, b) => Math.hypot(a.lat - p.lat, a.lng - p.lng) - Math.hypot(b.lat - p.lat, b.lng - p.lng))[0];

function paintKumbh() {
  const now = new Date(), next = KUMBH.find(k => new Date(k.date + 'T00:00:00+05:30') > now);
  const left = next ? Math.ceil((new Date(next.date + 'T00:00:00+05:30') - now) / 864e5) : 0;
  $('#kumbh').innerHTML = `${next ? `<div class="count"><b>${left}</b><span>days to ${esc(next.label)}</span></div>` : ''}
  <ol>${KUMBH.map(k => `<li class="${new Date(k.date + 'T23:59:59+05:30') < now ? 'past' : k === next ? 'next' : ''}"><time>${new Date(k.date + 'T12:00').toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })}</time>${esc(k.label)}</li>`).join('')}</ol>
  <div class="tags"><span>Multilingual crowd advisories</span><span>Ghat-wise guidance</span><span>Lost & found assist</span><span>Dispersal to nearby circuits</span></div>
  <p class="note">Dates per published reports; confirm with the official Kumbh Mela authority. Modules shown are proposed.</p>`;
}

function simulate(count) {
  const ids = PLACES.map(p => p.id), hot = ['ajanta', 'ellora', 'raigad', 'nashik', 'mumbai', 'tadoba', 'sindhudurg'], types = ['ask', 'ask', 'view', 'view', 'plan', 'scan', 'lens'], ls = ['en', 'en', 'mr', 'mr', 'hi', 'ja'];
  const pick = a => a[Math.floor(Math.random() * a.length)];
  for (let i = 0; i < count; i++) {
    const id = Math.random() < .65 ? hot[Math.floor(Math.random() ** 1.5 * hot.length)] : pick(ids), k = pick(types), n = BY_ID[id].name.en;
    track(k, { site: id, sim: true, lang: pick(ls), text: { ask: pick(['Asked about timings at ', 'Asked how to reach ', 'Asked about food near ']), view: 'Explored ', plan: 'Planned trip including ', scan: 'QR story at ', lens: 'Lens lookup at ' }[k] + n });
  }
}

// Demo stream: only ticks while the command centre is on screen.
function tick() {
  if (streaming && onScreen && !document.hidden) simulate(Math.random() < .25 ? 2 : 1);
  setTimeout(tick, 900 + Math.random() * 1500);
}
tick();
setInterval(() => { const c = $('#clock'); if (c) c.textContent = new Date().toLocaleTimeString('en-IN', { timeZone: 'Asia/Kolkata' }) + ' IST'; }, 1000);

export function renderPilot() {
  const phases = [['Weeks 1–3', 'Verified knowledge base', 'Expert review with Directorate of Tourism / MTDC / ASI; language and accessibility scope.'], ['Weeks 4–8', 'Guide + Trip Studio', 'Web and WhatsApp assistant in Marathi, Hindi, English and Japanese; official data feeds.'], ['Weeks 9–10', 'On-site layer', 'QR narration and AI Lens at pilot monuments; offline-friendly pages.'], ['Weeks 11–13', 'Command centre pilot', 'Advisories, demand analytics, field testing, feedback and handover report.']];
  $('#pilot').innerHTML = head(9, 'pilot') + `<div class="road">${phases.map(([w, h, d], i) => `<div class="step glass reveal" style="--d:${i * .08}s"><span class="mono">${w}</span><h4>${h}</h4><p>${d}</p></div>`).join('')}</div>
  <p class="lead reveal">Proposed pilot circuit: <b>Chhatrapati Sambhajinagar · Ajanta · Ellora</b> and <b>Raigad</b>, with a Simhastha visitor-information track for <b>Nashik–Trimbakeshwar</b>.</p>
  <div class="price">${[['1 · MVP', '₹8–15 lakh', ['Multilingual AI guide', 'Curated destination data', 'AI Trip Studio']], ['2 · Smart tourism', '₹20–40 lakh', ['Voice and WhatsApp', 'QR stories and AI Lens', 'Analytics and advisories']], ['3 · Integrated', '₹50 lakh–1 crore+', ['State-wide destinations', 'Booking integrations', 'Command centre and administration']]].map(([n, c, l], i) => `<div class="pc glass reveal ${i === 1 ? 'feat' : ''}" style="--d:${i * .08}s"><span class="mono">${n}</span><b>${c}</b><ul>${l.map(x => `<li>${x}</li>`).join('')}</ul></div>`).join('')}</div>
  <p class="note reveal">Preliminary planning estimates, not a quotation. Subject to scope, content licensing, data access, infrastructure and procurement route.</p>
  <div class="trust reveal">${[['Verified only', 'Heritage content is expert-reviewed before release.'], ['Human escalation', 'Safety and complaints route to authorised officers.'], ['Privacy first', 'No account needed; photos are not stored by this prototype.'], ['Honest AI', 'Estimates and simulations are labelled as such.']].map(([a, b]) => `<div><b>${a}</b><span>${b}</span></div>`).join('')}</div>
  <div class="row center reveal"><a class="btn" href="/demos/maharashtra-tourism-ai/deck.html">▶ Open the pitch deck</a></div>`;
}

document.addEventListener('mh:event', paintStats);
document.addEventListener('mh:weather', paintLive);
