// AI Trip Studio: Claude when configured, otherwise a real on-device route optimiser.
import { PLACES, BY_ID, THEMES, LANG_NAMES, km, IDS } from './data.js';
import { state, $, $$, t, esc, nm, themeName, photo, head, track, api, sleep, monthName, directionsUrl, go } from './core.js';
import { showRoute } from './atlas.js';
import { words } from './demo.js';

const STARTS = ['mumbai', 'pune', 'sambhajinagar', 'nashik', 'nagpur', 'kolhapur'];
const opt = { text: '', days: 4, month: new Date().getMonth() + 1, start: 'mumbai', pace: 1, style: 1, love: ['heritage', 'forts'] };
// Illustrative per-person daily planning ranges (₹): stay, food, local transport. Not quotes.
const RATE = [[2000, 3500], [4500, 8000], [11000, 20000]];
let plan = null, busy = false;

export function renderPlanner() {
  const el = $('#planner');
  el.innerHTML = head(2, 'planner') + `<div class="studio">
  <div class="glass panel controls reveal">
    <textarea id="req" rows="3" placeholder="${esc(t('ph'))}" aria-label="${esc(t('ph'))}">${esc(opt.text)}</textarea>
    <div class="ex">${t('ex').map(x => `<button class="chip sm">${esc(x)}</button>`).join('')}</div>
    <label class="fld"><span>${t('days')} <b id="dv">${opt.days}</b></span><input type="range" id="days" min="1" max="10" value="${opt.days}"></label>
    <div class="two-f"><label class="fld"><span>${t('month')}</span><select id="month">${Array.from({ length: 12 }, (_, i) => `<option value="${i + 1}" ${opt.month === i + 1 ? 'selected' : ''}>${monthName(i + 1, 'long')}</option>`).join('')}</select></label>
    <label class="fld"><span>${t('start')}</span><select id="start">${STARTS.map(s => `<option value="${s}" ${opt.start === s ? 'selected' : ''}>${esc(nm(s))}</option>`).join('')}</select></label></div>
    <div class="fld"><span>${t('pace')}</span><div class="seg" data-k="pace">${t('paces').map((x, i) => `<button class="${opt.pace === i ? 'on' : ''}" data-v="${i}">${x}</button>`).join('')}</div></div>
    <div class="fld"><span>${t('style')}</span><div class="seg" data-k="style">${t('styles').map((x, i) => `<button class="${opt.style === i ? 'on' : ''}" data-v="${i}">${x}</button>`).join('')}</div></div>
    <div class="fld"><span>${t('love')}</span><div class="loves">${Object.entries(THEMES).map(([k, v]) => `<button class="chip sm ${opt.love.includes(k) ? 'on' : ''}" data-l="${k}" style="--c:${v.color}">${v.icon} ${themeName(k)}</button>`).join('')}</div></div>
    <button class="btn wide" id="planBtn">✦ ${t('plan')}</button>
    <p class="note">${state.live ? 'Claude plans over the curated Maharashtra knowledge base.' : 'Demo mode: your request is read and routed in the browser from curated data.'}</p>
  </div>
  <div id="result" class="result"></div></div>`;
  $('#req').oninput = e => opt.text = e.target.value;
  $$('.ex .chip', el).forEach(b => b.onclick = () => { opt.text = $('#req').value = b.textContent; applyText(b.textContent); renderPlanner(); runPlan(); });
  $('#days').oninput = e => { opt.days = +e.target.value; $('#dv').textContent = opt.days; };
  $('#month').onchange = e => opt.month = +e.target.value;
  $('#start').onchange = e => opt.start = e.target.value;
  $$('.seg', el).forEach(s => $$('button', s).forEach(b => b.onclick = () => { opt[s.dataset.k] = +b.dataset.v; $$('button', s).forEach(x => x.classList.toggle('on', x === b)); }));
  $$('[data-l]', el).forEach(b => b.onclick = () => { const k = b.dataset.l; opt.love = opt.love.includes(k) ? opt.love.filter(x => x !== k) : [...opt.love, k]; b.classList.toggle('on'); });
  $('#planBtn').onclick = () => { applyText(opt.text); renderPlanner(); runPlan(); };
  plan ? paint(plan, false) : empty();
}

const empty = () => $('#result').innerHTML = `<div class="glass panel empty"><div class="radar"><i></i><i></i><i></i></div><h3>Your route appears here</h3><p class="note">Day cards, distances, season checks, indicative budget, calendar export and a 3D route.</p></div>`;

// Read constraints out of free text so the controls reflect the request.
function applyText(v) {
  if (!v) return;
  const w = { one: 1, two: 2, three: 3, four: 4, five: 5, six: 6, seven: 7, eight: 8, nine: 9, ten: 10 };
  const m = v.match(/([0-9०-९]+)\s*-?\s*(?:days?\b|दिन|दिवस|日)/i) || v.match(/\b(one|two|three|four|five|six|seven|eight|nine|ten)[\s-]+days?\b/i);
  if (m) { const n = w[m[1].toLowerCase()] || Number(m[1].replace(/[०-९]/g, c => c.charCodeAt(0) - 2406)); if (n) opt.days = Math.min(10, Math.max(1, n)); }
  const months = ['jan', 'feb', 'mar', 'apr', 'may', 'jun', 'jul', 'aug', 'sep', 'oct', 'nov', 'dec'];
  const mm = v.toLowerCase().match(/\b(january|february|march|april|june|july|august|september|october|november|december|jan|feb|mar|apr|jun|jul|aug|sept?|oct|nov|dec|(?<=in )may)\b/);
  if (mm) opt.month = months.indexOf(mm[1].slice(0, 3)) + 1; else if (/monsoon|मानसून|पावसाळ|雨季/i.test(v)) opt.month = /flower|फूल|फुल|花/i.test(v) ? 9 : 8;
  const rx = { heritage: /cave|heritage|histor|गुफा|लेणी|इतिहास|石窟|歴史/i, forts: /fort|trek|किल|गड|城/i, spiritual: /temple|pilgrim|spiritual|darshan|मंदिर|तीर्थ|寺|巡礼/i, nature: /hill|waterfall|flower|nature|monsoon|झरन|धबधब|फूल|滝|花|山/i, beaches: /beach|sea\b|coast|konkan|तट|समुद्र|किनार|कोकण|海/i, wildlife: /tiger|safari|wildlife|बाघ|वाघ|トラ/i, city: /city|shopping|museum|culture|शहर|都市/i, food: /food|seafood|eat|भोजन|खाद्य|料理|海鮮/i };
  const found = Object.keys(rx).filter(k => rx[k].test(v)); if (found.length) opt.love = found;
  if (/elderly|parents|grand[mpf]|senior|wheelchair|can.?t climb|mobility|kids?\b|child|दादी|बुज़ुर्ग|माता-पिता|आई-बाबा|ज्येष्ठ|मुल|बच्च|祖|両親|子連れ|苦手/i.test(v)) opt.pace = 0;
  else if (/trek|hik|ट्रेक|登山/i.test(v)) opt.pace = 2;
  if (/budget|cheap|saver|सस्ता|किफ़ायती|स्वस्त|節約/i.test(v)) opt.style = 0; else if (/luxur|premium|लक्ज़री|上質/i.test(v)) opt.style = 2;
  const s = STARTS.find(x => new RegExp(`(?:from|start(?:ing)?(?: in| at)?)\\s+${x === 'sambhajinagar' ? '(?:aurangabad|(?:chhatrapati )?sambhaji)' : x}`, 'i').test(v)); if (s) opt.start = s;
}

/* ---- on-device planner: score → pick within travel limits → order by nearest neighbour + 2-opt ---- */
export function localPlan(o) {
  const text = o.text || '';
  const score = p => {
    let s = p.themes.reduce((a, th, i) => a + (o.love.includes(th) ? (i === 0 ? 5 : 3) : 0), 0);
    s += p.best.includes(o.month) ? 3 : -5;
    if (p.unesco) s += 1.2;
    if (/konkan|coast|कोकण|कोंकण|コンカン/i.test(text) && p.region === 'Konkan') s += p.themes.includes('beaches') ? 12 : 3;
    if (/vidarbha|विदर्भ/i.test(text) && p.region === 'Vidarbha') s += 10;
    s -= km(o.start, p.id) / 110;
    return s;
  };
  const allowed = PLACES.filter(p => o.pace === 2 || p.effort <= (o.pace === 0 ? 1 : 2) || (o.pace === 0 && p.id === 'ajanta' && o.love.includes('heritage') && !/can.?t climb|wheelchair/i.test(text)));
  const chosen = []; let used = 0;
  const pool = allowed.map(p => ({ p, s: score(p) }));
  while (used < o.days && pool.length) {
    // prefer places close to what is already chosen
    pool.forEach(c => { c.v = c.s - Math.min(...[o.start, ...chosen].map(x => km(x, c.p.id))) / 55; });
    pool.sort((a, b) => b.v - a.v);
    const { p } = pool.shift();
    const need = Math.max(1, Math.round(p.days));
    if (used + need > o.days && pool.some(c => Math.round(c.p.days) <= 1)) continue;
    chosen.push(p.id); used += Math.min(need, o.days - used);
  }
  const order = optimise(o.start, chosen);
  const days = [];
  order.forEach(id => { const p = BY_ID[id]; const n = Math.max(1, Math.round(p.days)); for (let i = 0; i < n && days.length < o.days; i++) days.push({ id, part: i }); });
  while (days.length < o.days) days.push({ id: order.at(-1), part: 1 });
  const veg = /vegetarian|\bveg\b|शाकाहारी|菜食/i.test(text);
  const off = order.filter(id => !BY_ID[id].best.includes(o.month));
  const total = order.reduce((a, id, i) => a + (i ? km(order[i - 1], id) : km(o.start, id)), 0);
  return {
    engine: 'device',
    summary: words.summary(o.days, o.start, monthName(o.month, 'long'), order),
    understood: [words.days(o.days), monthName(o.month, 'long'), ...o.love.map(themeName), t('paces')[o.pace], t('styles')[o.style], ...(veg ? [words.veg()] : [])],
    reasoning: words.reasons({ allowed: allowed.length, all: PLACES.length, start: o.start, pace: o.pace, total, off: off.length }),
    days: days.map(({ id, part }) => { const p = BY_ID[id]; return { site: id, title: words.title(p, part), why: words.why(p), morning: words.morning(p, part), afternoon: words.afternoon(p, part, o.pace === 0), evening: words.evening(p, veg) }; }),
    tips: [...off.slice(0, 2).map(i => words.offSeason(BY_ID[i])), ...(state.lang === 'en' ? [BY_ID[order[0]].tip] : []), words.confirm()].slice(0, 3),
  };
}

function optimise(start, ids) {
  const left = [...ids], out = []; let cur = start;
  while (left.length) { left.sort((a, b) => km(cur, a) - km(cur, b)); cur = left.shift(); out.push(cur); }
  const len = r => r.reduce((a, id, i) => a + km(i ? r[i - 1] : start, id), 0);
  for (let pass = 0; pass < 3; pass++) for (let i = 0; i < out.length - 1; i++) for (let j = i + 1; j < out.length; j++) {
    const c = [...out.slice(0, i), ...out.slice(i, j + 1).reverse(), ...out.slice(j + 1)];
    if (len(c) < len(out)) out.splice(0, out.length, ...c);
  }
  return out;
}

async function runPlan() {
  if (busy) return; busy = true;
  const btn = $('#planBtn'); btn.disabled = true;
  const stages = ['Parsing your intent', 'Matching curated knowledge', 'Checking season & effort', 'Optimising the route', 'Composing the itinerary'];
  $('#result').innerHTML = `<div class="glass panel work"><div class="mono">◉ SAHYADRI AT WORK · ${state.live ? 'CLAUDE' : 'DEMO MODE'}</div><ul class="stages">${stages.map(s => `<li><i></i><span>${s}</span><small></small></li>`).join('')}</ul><div class="tags" id="found"></div><div class="console-log" id="plog"></div><div class="progress det"><i></i></div></div>`;
  if (innerWidth < 900) $('#result').scrollIntoView({ behavior: 'smooth' });
  const li = $$('#result .stages li');
  const at = i => { li.forEach((e, j) => e.className = j < i ? 'done' : j === i ? 'act' : ''); const bar = $('#result .progress i'); if (bar) bar.style.width = Math.min(100, (i + .5) / li.length * 100) + '%'; };
  const note = (i, text) => { const e = li[i]?.querySelector('small'); if (e) e.textContent = text; };
  const log = text => { const box = $('#plog'); if (!box) return; const d = document.createElement('div'); d.textContent = '› ' + text; box.appendChild(d); box.scrollTop = 1e9; };
  let res = null, failed = '';
  const brief = `${opt.text || 'Plan a trip.'}\nDays: ${opt.days}. Month: ${monthName(opt.month, 'long')}. Starting from: ${BY_ID[opt.start].name.en}. Mobility: ${['easy walking only', 'moderate', 'trek ready'][opt.pace]}. Budget: ${['saver', 'comfort', 'premium'][opt.style]}. Interests: ${opt.love.join(', ') || 'open'}. Reply language: ${LANG_NAMES[state.lang]}.`;
  if (state.live) {
    let k = 0; at(0);
    const timer = setInterval(() => { if (k < li.length - 2) at(++k); }, 1600);
    try { res = await api('plan', { request: brief, lang: state.lang }); res.engine = 'claude'; } catch (e) { failed = e.message; }
    clearInterval(timer);
  }
  if (!res) {
    // The real computation is instant; replay its actual steps so the reasoning is visible.
    res = localPlan(opt); if (failed) res.notice = `Live service unavailable (${failed}). Showing the demo-mode plan.`;
    at(0); log(opt.text ? `request: “${opt.text.slice(0, 80)}”` : 'request: built from the controls');
    for (const x of res.understood) { const s = document.createElement('span'); s.textContent = x; $('#found')?.appendChild(s); await sleep(130); }
    note(0, `${res.understood.length} constraints`); await sleep(250);
    at(1); const stops = [...new Set(res.days.map(d => d.site))];
    for (const p of PLACES.filter(p => p.themes.some(x => opt.love.includes(x))).slice(0, 7)) { log(`candidate: ${p.name.en}${p.best.includes(opt.month) ? ' · in season' : ' · off season'}`); await sleep(110); }
    note(1, `${PLACES.length} places scanned`);
    at(2); log(res.reasoning[0]); await sleep(480); log(res.reasoning[1]); note(2, 'passed'); await sleep(380);
    at(3); let from = opt.start; for (const id of stops) { log(`leg: ${BY_ID[from].name.en} → ${BY_ID[id].name.en} ≈ ${from === id ? 0 : km(from, id)} km`); from = id; await sleep(260); }
    note(3, `${stops.length} stops`); await sleep(250);
    at(4); for (let i = 0; i < res.days.length; i++) { note(4, `day ${i + 1}/${res.days.length}`); log(`writing day ${i + 1}: ${BY_ID[res.days[i].site].name.en}`); await sleep(190); }
  }
  at(li.length); await sleep(350);
  res.days = res.days.filter(d => IDS.includes(d.site));
  res.opt = { ...opt };
  plan = res; busy = false; btn.isConnected && (btn.disabled = false);
  track('plan', { site: res.days[0]?.site, text: (opt.text || res.summary).slice(0, 80) });
  paint(res, true);
}

function paint(r, animate) {
  const o = r.opt, ids = r.days.map(d => d.site).filter((s, i, a) => s !== a[i - 1]);
  const dist = ids.reduce((a, id, i) => a + (i ? km(ids[i - 1], id) : km(o.start, id)), 0);
  const [lo, hi] = RATE[o.style], fmt = n => '₹' + n.toLocaleString('en-IN');
  const fit = Math.round(100 * r.days.filter(d => BY_ID[d.site].best.includes(o.month)).length / r.days.length);
  const uni = new Set(ids.filter(i => BY_ID[i].unesco)).size;
  const delay = i => animate ? `style="animation-delay:${.3 + i * .35}s"` : 'style="animation:none"';
  $('#result').innerHTML = `${r.notice ? `<p class="warn">${esc(r.notice)}</p>` : ''}
  <div class="glass panel"><div class="mono">${r.engine === 'claude' ? '✦ GENERATED BY CLAUDE' : '⌁ DEMO MODE · CURATED DATA'}</div><h3>${esc(r.summary)}</h3>
  <div class="tags">${(r.understood || []).slice(0, 8).map(x => `<span>${esc(x)}</span>`).join('')}</div>
  <div class="kpis"><div><b>${dist}</b><small>≈ road km from start</small></div><div><b>${fit}%</b><small>in-season days</small></div><div><b>${uni}</b><small>UNESCO stops</small></div><div><b>${fmt(lo * o.days)}–${fmt(hi * o.days)}</b><small>per person, illustrative</small></div></div>
  <details><summary>How the plan was reasoned</summary><ol>${(r.reasoning || []).map(x => `<li>${esc(x)}</li>`).join('')}</ol></details>
  <div class="row"><button class="btn sm" id="onMap">🗺 ${t('onMap')}</button><a class="btn sm ghost" target="_blank" rel="noopener" href="${directionsUrl([o.start, ...ids.filter((x, i) => i || x !== o.start)])}">↗ Google Maps</a><button class="btn sm ghost" id="ics">🗓 Calendar</button><button class="btn sm ghost" id="share">🔗 Share</button><button class="btn sm ghost" id="print">⎙ Print</button></div></div>
  <ol class="timeline">${r.days.map((d, i) => { const prev = i ? r.days[i - 1].site : o.start, leg = prev !== d.site ? km(prev, d.site) : 0, w = state.weather[d.site];
    return `<li class="dcard glass" ${delay(i)}><div class="dart">${photo(d.site, 's')}<span>${state.lang === 'ja' ? `${i + 1}${t('day')}` : `${t('day')} ${i + 1}`}</span></div><div class="dbody"><div class="mono">${esc(nm(d.site))}${leg ? ` · ≈${leg} km` : ''}${w ? ` · now ${w.temp}°` : ''}${leg > 300 ? ' · long transfer, consider rail/air' : ''}</div><h4>${esc(d.title)}</h4><p class="why">${esc(d.why)}</p>
    ${['morning', 'afternoon', 'evening'].map(k => `<p><b>${t(k)}</b>${esc(d[k])}</p>`).join('')}</div></li>`; }).join('')}</ol>
  <div class="glass panel tips"><b>Good to know</b><ul>${(r.tips || []).map(x => `<li>${esc(x)}</li>`).join('')}</ul><p class="note">Distances are estimates from coordinates; budget ranges are planning assumptions, not quotes.</p></div>`;
  $('#onMap').onclick = () => showRoute(ids);
  $('#print').onclick = () => { document.body.classList.add('print-plan'); print(); document.body.classList.remove('print-plan'); };
  $('#share').onclick = async e => {
    const url = `${location.origin}${location.pathname}?trip=${r.days.map(d => d.site).join('.')}&m=${o.month}&lang=${state.lang}`;
    const btn = e.currentTarget;
    try { await navigator.clipboard.writeText(url); btn.textContent = '✓ Link copied'; } catch { prompt('Copy this link', url); }
  };
  $('#ics').onclick = () => downloadIcs(r);
  drawLater(ids);
}
let drawn = '';
async function drawLater(ids) { if (drawn === ids.join()) return; drawn = ids.join(); (await import('./atlas.js')).drawRoute(ids); }

function downloadIcs(r) {
  const base = new Date(); let y = base.getFullYear(); if (r.opt.month < base.getMonth() + 1) y++;
  const first = r.opt.month === base.getMonth() + 1 ? base.getDate() + 1 : 1;
  const day = i => { const d = new Date(Date.UTC(y, r.opt.month - 1, first + i)); return d.toISOString().slice(0, 10).replace(/-/g, ''); };
  const clean = s => String(s).replace(/[\\;,]/g, m => '\\' + m).replace(/\n/g, '\\n');
  const stamp = new Date().toISOString().replace(/[-:]|\.\d+/g, '');
  const ics = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Maharashtra Tourism AI pilot//EN', ...r.days.flatMap((d, i) => ['BEGIN:VEVENT', `UID:mh-${stamp}-${i}@pilot`, `DTSTAMP:${stamp}`, `DTSTART;VALUE=DATE:${day(i)}`, `DTEND;VALUE=DATE:${day(i + 1)}`, `SUMMARY:${clean(d.title)}`, `LOCATION:${clean(BY_ID[d.site].name.en + ', Maharashtra')}`, `DESCRIPTION:${clean(`${d.morning}\n${d.afternoon}\n${d.evening}`)}`, 'END:VEVENT']), 'END:VCALENDAR'].join('\r\n');
  const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([ics], { type: 'text/calendar' })); a.download = 'maharashtra-trip.ics'; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 2000);
}

export function openRequest(text) { opt.text = text; applyText(text); renderPlanner(); go('planner'); runPlan(); }
export function planAround(id) {
  const p = BY_ID[id];
  const near = STARTS.slice().sort((a, b) => km(a, id) - km(b, id))[0];
  opt.start = near; opt.love = [...p.themes]; opt.text = `A trip built around ${p.name.en}`; if (!p.best.includes(opt.month)) opt.month = p.best[0];
  if (p.effort > opt.pace + 1) opt.pace = p.effort - 1;
  renderPlanner(); go('planner'); runPlan().then(() => {
    if (plan && !plan.days.some(d => d.site === id)) { plan.days[plan.days.length - 1] = { site: id, title: `${p.name.en}: ${p.tagline}`, why: p.blurb.en, morning: `Visit ${p.hl[0]}.`, afternoon: `${p.hl[1]}.`, evening: `Taste ${p.food}.` }; paint(plan, false); }
  });
}
export function loadShared(trip, month) {
  const ids = trip.split('.').filter(i => IDS.includes(i)).slice(0, 10); if (!ids.length) return false;
  const m = Math.min(12, Math.max(1, +month || opt.month));
  Object.assign(opt, { days: ids.length, month: m });
  plan = { engine: 'device', opt: { ...opt, days: ids.length, month: m, start: ids[0] }, summary: `Shared itinerary: ${[...new Set(ids)].map(i => BY_ID[i].name.en).join(' → ')}`, understood: [`${ids.length} days`, monthName(m, 'long')], reasoning: ['Opened from a shared link.'],
    days: ids.map(id => { const p = BY_ID[id]; return { site: id, title: `${p.name.en}: ${p.tagline}`, why: p.blurb.en, morning: `Visit ${p.hl[0]}.`, afternoon: `${p.hl[1]}.`, evening: `Taste ${p.food}.` }; }), tips: [BY_ID[ids[0]].tip] };
  renderPlanner(); return true;
}
