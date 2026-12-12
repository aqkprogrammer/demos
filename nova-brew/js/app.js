/* ═══════════ NOVA BREW — deck wiring ═══════════ */
import { BEANS, MILKS, SYRUPS, VESSELS, ART, PRESETS, BOOT_LINES, AXES, byId } from './data.js';
import * as S from './state.js';
import { Knob, Slider, XYPad, Segmented, Stepper, setChangeHook } from './controls.js';
import { CupStage } from './cup.js';
import { Radar, Scope, Gauge, Starfield } from './charts.js';
import * as Audio from './audio.js';
import { initReveal, initRail, initProgress, initParallax, typeBoot, initMagnetics } from './scroll.js';

const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));

setChangeHook(v => Audio.tick(v));

/* ─────────── background & chrome ─────────── */
new Starfield($('#stars'));
initProgress($('#progressBar'));
initParallax();
initMagnetics();
typeBoot($('#bootLog'), BOOT_LINES);

const glow = $('#cursorGlow');
addEventListener('pointermove', e => {
  glow.style.transform = `translate(${e.clientX}px, ${e.clientY}px)`;
}, { passive: true });

setInterval(() => {
  const d = new Date();
  $('#footClock').textContent = d.toTimeString().slice(0, 8) + ' UTC' + (d.getTimezoneOffset() > 0 ? '−' : '+') + Math.abs(d.getTimezoneOffset() / 60);
}, 1000);

/* ─────────── toasts ─────────── */
function toast(msg, kind = '') {
  const t = document.createElement('div');
  t.className = 'toast ' + kind;
  t.textContent = msg;
  $('#toasts').appendChild(t);
  setTimeout(() => { t.classList.add('out'); setTimeout(() => t.remove(), 320); }, 2600);
}

/* ─────────── stages ─────────── */
const cup = new CupStage($('#cup'));
const heroCup = new CupStage($('#heroCup'));
const brewCup = new CupStage($('#brewCup'));
const radar = new Radar($('#radar'), AXES);
const scope = new Scope($('#scope'));
const scope2 = new Scope($('#scope2'));
const gauges = {
  quality: new Gauge($('[data-gauge="quality"]'), { label: 'QUALITY' }),
  yield: new Gauge($('[data-gauge="yield"]'), { label: 'YIELD %' }),
  risk: new Gauge($('[data-gauge="risk"]'), { label: 'CHANNEL', danger: true })
};
const gauges2 = {
  quality: new Gauge($('[data-gauge2="quality"]'), { label: 'QUALITY' }),
  yield: new Gauge($('[data-gauge2="yield"]'), { label: 'YIELD %' }),
  risk: new Gauge($('[data-gauge2="risk"]'), { label: 'CHANNEL', danger: true })
};

/* ═══════════ 01 · BEAN CORE ═══════════ */
const beanGrid = $('#beanGrid');
BEANS.forEach(b => {
  const el = document.createElement('button');
  el.type = 'button'; el.className = 'bean'; el.dataset.id = b.id;
  el.innerHTML = `
    <div class="b-top"><span>${b.code} · ${b.roast}</span><span class="b-swatch" style="background:${b.color}"></span></div>
    <div class="b-name">${b.name}</div>
    <div class="b-origin">${b.origin}</div>
    <div class="b-notes">${b.notes.map(n => `<span>${n}</span>`).join('')}</div>
    <div class="b-metrics"><span>CAF <b>${b.caffeine}mg</b></span><span>ALT <b>${b.altitude}m</b></span></div>
    <div class="b-spark">${b.flavour.map(v => `<i style="height:${Math.max(8, v)}%"></i>`).join('')}</div>`;
  el.addEventListener('pointermove', e => {
    const r = el.getBoundingClientRect();
    el.style.setProperty('--mx', (e.clientX - r.left) + 'px');
    el.style.setProperty('--my', (e.clientY - r.top) + 'px');
  });
  el.addEventListener('click', () => { S.set('bean', b.id); Audio.blip(720, .06); });
  beanGrid.appendChild(el);
});

/* ═══════════ 02 · EXTRACTION ═══════════ */
const knobs = {};
const knobSpecs = [
  { key: 'shots', label: 'SHOTS', unit: '×', min: 1, max: 4, step: 1, hint: 'ristretto → quad' },
  { key: 'grind', label: 'GRIND', unit: '', min: 0, max: 100, step: 1, hint: 'fine ← → coarse' },
  { key: 'pressure', label: 'PRESSURE', unit: 'bar', min: 6, max: 12, step: 0.1, hint: 'group head' },
  { key: 'temp', label: 'WATER', unit: '°C', min: 85, max: 97, step: 1, hint: 'boiler set-point' },
  { key: 'time', label: 'SHOT TIME', unit: 's', min: 16, max: 40, step: 1, hint: 'first drop → cut' },
  { key: 'ratio', label: 'RATIO 1:', unit: '', min: 1.4, max: 3.2, step: 0.1, hint: 'dose → yield' }
];
const bank = $('#knobBank');
knobSpecs.forEach(spec => {
  const k = Knob({ ...spec, value: S.state[spec.key], size: 92, onInput: v => S.set(spec.key, v) });
  knobs[spec.key] = k;
  bank.appendChild(k.el);
});

const xy = XYPad({
  xLabel: 'BRIGHT', yLabel: 'DENSE', value: S.state.bias,
  corners: ['DELICATE', 'ELECTRIC', 'MUDDY', 'SYRUPY'],
  onInput: v => S.set('bias', v)
});
$('#xyMount').appendChild(xy.el);

const shotSeg = Segmented({
  label: 'BASKET PROFILE',
  options: [
    { id: 'ristretto', name: 'RISTRETTO', sub: '1:1.5 · thick' },
    { id: 'normale', name: 'NORMALE', sub: '1:2.2 · balanced' },
    { id: 'lungo', name: 'LUNGO', sub: '1:3.0 · long' }
  ],
  value: 'normale',
  onInput: id => {
    const map = { ristretto: [1.5, 24], normale: [2.2, 28], lungo: [3.0, 34] };
    const [r, t] = map[id];
    S.patch({ ...S.state, ratio: r, time: t });
  }
});
$('#shotMount').appendChild(shotSeg.el);

/* ═══════════ 03 · MILK MATRIX ═══════════ */
const milkSeg = Segmented({
  label: '', compact: true,
  options: MILKS.map(m => ({ id: m.id, name: m.short, sub: m.name.split(' ')[0] })),
  value: S.state.milk,
  onInput: id => {
    const patch = { ...S.state, milk: id };
    if (id === 'none') patch.milkVol = 0;
    else if (S.state.milkVol === 0) patch.milkVol = 160;
    S.patch(patch);
  }
});
$('#milkMount').appendChild(milkSeg.el);

const milkSliders = {};
[
  { key: 'milkVol', label: 'MEDIUM VOLUME', unit: 'ml', min: 0, max: 320, step: 10 },
  { key: 'foam', label: 'FOAM / TEXTURE', unit: '%', min: 0, max: 90, step: 1 },
  { key: 'steamTemp', label: 'STEAM TEMPERATURE', unit: '°C', min: 50, max: 75, step: 1 },
  { key: 'ice', label: 'ICE CHARGE', unit: 'cubes', min: 0, max: 8, step: 1 }
].forEach(spec => {
  const s = Slider({ ...spec, value: S.state[spec.key], onInput: v => S.set(spec.key, v) });
  milkSliders[spec.key] = s;
  $('#milkSliders').appendChild(s.el);
});

/* ═══════════ 04 · INJECTORS ═══════════ */
const steppers = {};
SYRUPS.forEach(sy => {
  const st = Stepper({
    label: sy.name, sub: `LINE ${sy.id.toUpperCase().slice(0, 3)} · ${sy.kcal} kcal/pump`,
    color: sy.color, value: S.state.syrups[sy.id] || 0, price: sy.price,
    onInput: v => S.toggleSyrup(sy.id, v)
  });
  steppers[sy.id] = st;
  $('#syrupBank').appendChild(st.el);
});
$('#btnPurge').addEventListener('click', () => {
  S.patch({ ...S.state, syrups: {} });
  Audio.blip(300, .12, 'sawtooth');
  toast('ALL INJECTION LINES PURGED');
});

/* ═══════════ 05 · VESSEL ═══════════ */
const vGrid = $('#vesselGrid');
VESSELS.forEach(v => {
  const el = document.createElement('button');
  el.type = 'button'; el.className = 'vsl'; el.dataset.id = v.id;
  const w = 30 * v.w, h = 44 * v.h, tw = w * v.taper;
  el.innerHTML = `
    <svg width="56" height="56" viewBox="0 0 56 56">
      <path d="M${28 - w / 2} ${50 - h} L${28 - tw / 2} 50 L${28 + tw / 2} 50 L${28 + w / 2} ${50 - h} Z"/>
      <ellipse cx="28" cy="${50 - h}" rx="${w / 2}" ry="${w / 7}"/>
    </svg>
    <b>${v.name}</b><i>${v.cap} ml${v.price ? ` · +$${v.price.toFixed(2)}` : ''}</i>`;
  el.addEventListener('click', () => { S.set('vessel', v.id); Audio.blip(560, .06); });
  vGrid.appendChild(el);
});

const artSeg = Segmented({
  label: '', options: ART.map(a => ({ id: a.id, name: a.name })),
  value: S.state.art, onInput: id => S.set('art', id)
});
$('#artMount').appendChild(artSeg.el);

const engrave = $('#engrave');
engrave.addEventListener('input', () => {
  S.set('label', engrave.value.toUpperCase() || 'GUEST');
});

/* ═══════════ HOLO TABS ═══════════ */
$$('.htab').forEach(tab => tab.addEventListener('click', () => {
  $$('.htab').forEach(t => { t.classList.toggle('on', t === tab); t.setAttribute('aria-selected', t === tab); });
  $$('.hpane').forEach(p => p.classList.toggle('on', p.dataset.pane === tab.dataset.tab));
  Audio.blip(900, .03);
}));

/* ═══════════ RENDER LOOP (state → DOM) ═══════════ */
const hudEls = {};
$$('.metric').forEach(m => {
  hudEls[m.dataset.k] = { root: m, val: $('span', m), bar: $('.bar u', m) };
});

function setMetric(k, value, pct) {
  const e = hudEls[k]; if (!e) return;
  if (e.val.textContent !== String(value)) {
    e.val.textContent = value;
    e.root.classList.remove('flash'); void e.root.offsetWidth; e.root.classList.add('flash');
  }
  if (e.bar) e.bar.style.width = clamp(pct, 0, 100) + '%';
}

function render(st, d, reason) {
  /* holo stages */
  cup.update(st, d); heroCup.update(st, d); brewCup.update(st, d);

  /* HUD */
  setMetric('strength', Math.round(d.strength), d.strength);
  setMetric('caffeine', d.caffeine, d.caffeine / 4);
  setMetric('kcal', d.kcal, d.kcal / 4);
  setMetric('temp', Math.round(d.servedTemp), d.servedTemp);
  setMetric('price', d.price.toFixed(2), 100);

  /* bean cards + detail */
  $$('.bean').forEach(el => el.classList.toggle('on', el.dataset.id === st.bean));
  $('#beanDetail').innerHTML = `
    <div class="bd-blurb"><b>${d.bean.code} · ${d.bean.name}</b>${d.bean.blurb}</div>
    <div class="bd-stats">
      <div class="bd-stat"><b>${d.bean.altitude}</b><i>METRES</i></div>
      <div class="bd-stat"><b>${d.bean.density.toFixed(2)}</b><i>DENSITY</i></div>
      <div class="bd-stat"><b>${d.bean.caffeine}</b><i>MG / SHOT</i></div>
      <div class="bd-stat"><b>$${d.bean.price.toFixed(2)}</b><i>PER 9G</i></div>
    </div>`;

  /* extraction */
  scope.set({ pressure: st.pressure, time: st.time, ideal: d.idealTime });
  scope2.set({ pressure: st.pressure, time: st.time, ideal: d.idealTime });
  gauges.quality.set(d.quality); gauges2.quality.set(d.quality);
  gauges.yield.set((d.extractionYield / 25) * 100); gauges2.yield.set((d.extractionYield / 25) * 100);
  gauges.risk.set(d.channelRisk); gauges2.risk.set(d.channelRisk);
  $('#extStatus').textContent = `${d.extractionYield.toFixed(1)}% YIELD`;
  $('#scopeNote').textContent = `peak ${st.pressure.toFixed(1)} bar · ideal ${d.idealTime.toFixed(0)}s`;
  $('#doseNote').textContent = `${d.dose}g → ${Math.round(d.liquid)}ml`;

  const dt = st.time - d.idealTime;
  const verdict = d.quality > 78
    ? ['good', 'BALANCED', 'Extraction sits inside the sweet spot — sugars forward, no astringency.']
    : d.quality > 52
      ? ['mid', dt > 2 ? 'OVER-EXTRACTED' : dt < -2 ? 'UNDER-EXTRACTED' : 'DRIFTING',
         dt > 2 ? 'Cut the shot sooner or coarsen the grind.' : dt < -2 ? 'Grind finer or extend the shot.' : 'Thermal or pressure drift is costing clarity.']
      : ['bad', d.overflow > 0 ? 'VESSEL OVERFLOW' : 'OUT OF SPEC',
         d.overflow > 0 ? `Volume exceeds the ${d.vessel.cap}ml hold by ${Math.round(d.overflow * d.vessel.cap)}ml.` : 'Re-seat the parameters — the solver is unhappy.'];
  $('#verdict').innerHTML = `<span class="vd-chip ${verdict[0]}">${verdict[1]}</span><span>${verdict[2]}</span>`;

  $('#extReadout').innerHTML = [
    ['DOSE', `${d.dose} g`],
    ['LIQUID YIELD', `${Math.round(d.liquid)} ml`],
    ['IDEAL SHOT TIME', `${d.idealTime.toFixed(1)} s`],
    ['DEVIATION', `${dt > 0 ? '+' : ''}${dt.toFixed(1)} s`],
    ['CREMA INDEX', `${Math.round(d.crema)} %`],
    ['CHANNELLING RISK', `${Math.round(d.channelRisk)} %`]
  ].map(([k, v]) => `<li><span>${k}</span><b>${v}</b></li>`).join('');

  /* milk */
  $('#milkStatus').textContent = d.milk.name;
  $('#milkStats').innerHTML = [
    ['FAT', `${d.milk.fat.toFixed(1)}g`], ['FOAM FACTOR', `${(d.milk.foam * 100).toFixed(0)}%`],
    ['MEDIUM', `${st.milkVol}ml`], ['FOAM VOL', `${Math.round(d.foamVol)}ml`], ['ICE', `${d.iceVol}ml`]
  ].map(([i, b]) => `<div class="ms"><i>${i}</i><b>${b}</b></div>`).join('');

  const tot = Math.max(1, d.totalVol);
  const fv = $('#foamVis');
  $('.fv-liquid', fv).style.width = ((d.liquid + d.milkLiquid) / tot * 100) + '%';
  $('.fv-foam', fv).style.width = (d.foamVol / tot * 100) + '%';
  $('.fv-ice', fv).style.width = (d.iceVol / tot * 100) + '%';
  $('.fv-legend', fv).innerHTML = `
    <span><u style="background:#7a4322"></u>LIQUID ${Math.round(d.liquid + d.milkLiquid)}ml</span>
    <span><u style="background:#fff6e8"></u>FOAM ${Math.round(d.foamVol)}ml</span>
    <span><u style="background:rgba(220,248,255,.75)"></u>ICE ${d.iceVol}ml</span>
    <span style="margin-left:auto;color:${d.overflow > 0 ? 'var(--bad)' : 'var(--faint)'}">
      ${Math.round(d.totalVol)} / ${d.vessel.cap} ml</span>`;

  /* injectors */
  const n = Object.keys(st.syrups).length;
  $('#syrupStatus').textContent = `${n} LINE${n === 1 ? '' : 'S'} ACTIVE`;

  /* vessel */
  $$('.vsl').forEach(el => el.classList.toggle('on', el.dataset.id === st.vessel));
  $('#vesselStatus').textContent = `${d.vessel.cap} ml · ${Math.round(d.fill * 100)}% FULL`;
  $('#artNote').textContent = st.milk === 'none'
    ? 'Sigil etching requires a lactic medium — currently black.'
    : d.foamVol < 12 ? 'Insufficient foam depth to hold an etch. Raise texture above ~10%.'
      : `Etched into ${Math.round(d.foamVol)}ml of microfoam.`;
  const sp = $('#sleevePreview');
  $('b', sp).textContent = st.label || 'GUEST';
  $('i', sp).textContent = `ST-07 · ${d.vessel.name} · ${d.bean.code}`;

  /* radar */
  radar.set(d.flavour, d.bean.flavour);

  /* holo */
  $('#holoReadout').innerHTML = [
    ['BEAN', d.bean.code], ['ROAST', d.bean.roast], ['SHOTS', `${st.shots}×`],
    ['PRESSURE', `${st.pressure.toFixed(1)} bar`], ['WATER', `${st.temp} °C`],
    ['SHOT TIME', `${st.time} s`], ['RATIO', `1:${st.ratio.toFixed(1)}`],
    ['MEDIUM', `${d.milk.short} ${st.milkVol}ml`], ['FOAM', `${st.foam}%`],
    ['ICE', `${st.ice}`], ['VESSEL', `${d.vessel.name}`], ['FILL', `${Math.round(d.fill * 100)}%`],
    ['SERVE TEMP', `${Math.round(d.servedTemp)} °C`], ['CAFFEINE', `${d.caffeine} mg`],
    ['ENERGY', `${d.kcal} kcal`], ['BUILD TIME', `${d.brewSeconds} s`]
  ].map(([k, v]) => `<li><span>${k}</span><b>${v}</b></li>`).join('');

  const badges = [];
  if (d.overflow > 0) badges.push(['warn', 'OVERFLOW']);
  if (d.quality > 82) badges.push(['good', 'IN SPEC']);
  if (st.ice > 0) badges.push(['', 'CHILLED']);
  if (d.caffeine > 250) badges.push(['warn', `${d.caffeine}mg CAF`]);
  if (st.milk === 'none') badges.push(['', 'BLACK']);
  if (d.channelRisk > 55) badges.push(['warn', 'CHANNELLING']);
  $('#holoBadges').innerHTML = badges.map(([c, t]) => `<span class="${c}">${t}</span>`).join('');

  /* manifest */
  renderManifest(st, d);

  /* sync controls when state changed externally */
  if (reason !== 'set') syncControls(st);
}

function syncControls(st) {
  Object.entries(knobs).forEach(([k, ctl]) => ctl.set(st[k]));
  Object.entries(milkSliders).forEach(([k, ctl]) => ctl.set(st[k]));
  xy.set(st.bias);
  milkSeg.set(st.milk);
  artSeg.set(st.art);
  SYRUPS.forEach(sy => steppers[sy.id].set(st.syrups[sy.id] || 0));
  if (engrave.value !== st.label) engrave.value = st.label;
}

/* ═══════════ MANIFEST ═══════════ */
function hashCode(s) { let h = 0; for (let i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) | 0; return Math.abs(h); }

function renderManifest(st, d) {
  const lines = [];
  lines.push([`${d.vessel.name}`, `${d.vessel.cap}ml containment`, d.vessel.price]);
  lines.push([`${d.bean.name} × ${st.shots}`, `${d.dose}g · ${d.bean.roast} · ${st.pressure.toFixed(1)}bar / ${st.time}s`, d.bean.price * st.shots * 0.55]);
  if (st.milk !== 'none') lines.push([d.milk.name, `${st.milkVol}ml · ${st.foam}% foam · ${st.steamTemp}°C`, d.milk.price * (st.milkVol / 180)]);
  d.syrups.forEach(sy => lines.push([sy.name, `${sy.dose} pump${sy.dose > 1 ? 's' : ''}`, sy.price * sy.dose]));
  if (st.ice) lines.push(['ICE CHARGE', `${st.ice} cubes · ${d.iceVol}ml`, st.ice * 0.05]);
  if (st.art !== 'none' && st.milk !== 'none') lines.push([`SIGIL: ${byId(ART, st.art).name}`, 'foam etch', 0]);
  lines.push(['SLEEVE ENGRAVING', st.label || 'GUEST', 0]);
  lines.push(['DECK SERVICE', 'station 7 · orbital ring', 2.4]);

  $('#rcLines').innerHTML = lines.map(([n, sub, p]) =>
    `<li class="${p ? '' : 'free'}"><span>${n}<em>${sub}</em></span><b>${p ? '$' + p.toFixed(2) : 'INCL'}</b></li>`).join('');
  $('#rcTotal').textContent = '$' + d.price.toFixed(2);

  const code = 'NB-' + hashCode(S.encode()).toString(36).toUpperCase().padStart(6, '0').slice(0, 6);
  $('#rcCode').textContent = code;

  $('#rcMeta').innerHTML = [
    ['CAFFEINE', `${d.caffeine}mg`], ['ENERGY', `${d.kcal}kcal`],
    ['SERVE', `${Math.round(d.servedTemp)}°C`], ['VOLUME', `${Math.round(d.totalVol)}ml`],
    ['BUILD', `${d.brewSeconds}s`]
  ].map(([i, b]) => `<div><i>${i}</i><b>${b}</b></div>`).join('');

  const h = hashCode(code);
  $('#rcBarcode').innerHTML = Array.from({ length: 58 }, (_, i) =>
    `<i style="height:${40 + ((h >> (i % 24)) % 3) * 20}%;width:${(h >> (i % 11)) % 3 + 1}px"></i>`).join('');

  $('#commitStats').innerHTML = [
    ['SOLVER SCORE', Math.round(d.quality) + '%', d.quality > 78 ? 'hl' : d.quality < 50 ? 'warn' : ''],
    ['FILL', Math.round(d.fill * 100) + '%', d.overflow > 0 ? 'warn' : ''],
    ['STRENGTH', Math.round(d.strength) + '%', ''],
    ['EST. BUILD', d.brewSeconds + 's', '']
  ].map(([i, b, c]) => `<div class="cs ${c}"><i>${i}</i><b>${b}</b></div>`).join('');
  $('#lcSub').textContent = `est. ${d.brewSeconds}s · $${d.price.toFixed(2)}`;
  $('#commitStatus').textContent = d.overflow > 0 ? 'BLOCKED · OVERFLOW' : 'READY';
}

/* ═══════════ PRESETS & DRAWERS ═══════════ */
const presetList = $('#presetList');
PRESETS.forEach(p => {
  const b = document.createElement('button');
  b.type = 'button'; b.className = 'preset';
  b.innerHTML = `<b>${p.name}</b><i>${p.hint}</i><u>LOAD PATCH</u>`;
  b.addEventListener('click', () => {
    S.patch({ ...S.state, ...p.patch, label: S.state.label });
    Audio.chord([440, 660, 880], .3);
    closeDrawers();
    toast(`PATCH LOADED · ${p.name}`, 'ok');
  });
  presetList.appendChild(b);
});

function openDrawer(el) { el.hidden = false; document.body.style.overflow = 'hidden'; }
function closeDrawers() {
  $('#presetDrawer').hidden = true; $('#helpDrawer').hidden = true;
  document.body.style.overflow = '';
}
$('#btnPresets').addEventListener('click', () => openDrawer($('#presetDrawer')));
$('#btnHelp').addEventListener('click', () => openDrawer($('#helpDrawer')));
$$('[data-close]').forEach(b => b.addEventListener('click', closeDrawers));
$$('.drawer').forEach(d => d.addEventListener('click', e => { if (e.target === d) closeDrawers(); }));

$('#btnLoadCode').addEventListener('click', () => {
  const v = $('#codeInput').value.trim();
  if (S.decode(v)) { toast('PATCH DECODED', 'ok'); closeDrawers(); }
  else { toast('INVALID CODE', 'warn'); Audio.alarm(); }
});

/* ═══════════ ACTIONS ═══════════ */
$('#btnRandom').addEventListener('click', () => { S.randomize(); Audio.chord([320, 520, 780], .2); toast('RANDOM PATCH GENERATED'); });
$('#btnSurprise').addEventListener('click', () => {
  S.randomize(); Audio.chord([320, 520, 780], .2);
  $('#beans').scrollIntoView({ behavior: 'smooth' });
});
$('#btnBegin').addEventListener('click', () => $('#beans').scrollIntoView({ behavior: 'smooth' }));
$('#btnSave').addEventListener('click', () => {
  const ok = S.save();
  toast(ok ? 'RECIPE SAVED TO LOCAL VAULT' : 'VAULT UNAVAILABLE', ok ? 'ok' : 'warn');
});
$('#btnReset').addEventListener('click', () => { S.reset(); toast('DECK RESET'); });
$('#btnShare').addEventListener('click', async () => {
  const code = S.encode();
  try { await navigator.clipboard.writeText(code); toast('SHARE CODE COPIED', 'ok'); }
  catch { $('#codeInput').value = code; openDrawer($('#presetDrawer')); toast('SHARE CODE READY'); }
});
$('#btnAudio').addEventListener('click', () => {
  const on = !Audio.isEnabled();
  Audio.setEnabled(on);
  $('#btnAudio').setAttribute('aria-pressed', String(on));
  toast(on ? 'AUDIO INTERFACE ONLINE' : 'AUDIO MUTED');
});

/* ═══════════ LAUNCH SEQUENCE ═══════════ */
const BREW_STEPS = [
  ['GRINDING', 'burr set → 000'],
  ['TAMPING', '18kg · level'],
  ['PRE-INFUSION', '3.0 bar soak'],
  ['EXTRACTION', 'full pressure'],
  ['TEXTURING', 'steam wand 2'],
  ['ASSEMBLY', 'pour → etch'],
  ['SEALING', 'sleeve engraved']
];

$('#btnLaunch').addEventListener('click', () => {
  const d = S.derive();
  if (d.overflow > 0) { Audio.alarm(); toast('COMMIT BLOCKED — VESSEL OVERFLOW', 'warn'); return; }
  runBrew(d);
});

function runBrew(d) {
  const ov = $('#brewing');
  ov.hidden = false;
  document.body.style.overflow = 'hidden';
  $('#bwDone').hidden = true;
  $('#bwSteps').innerHTML = BREW_STEPS.map(([n, s]) => `<li><span>${n}</span><span>${s}</span></li>`).join('');
  const items = $$('#bwSteps li');
  let i = 0;
  const total = BREW_STEPS.length;
  Audio.blip(220, .2, 'sawtooth');
  const step = () => {
    if (i > 0) items[i - 1].classList.replace('on', 'done');
    if (i >= total) return finish();
    items[i].classList.add('on');
    $('#bwTitle').textContent = BREW_STEPS[i][0];
    $('#bwBar').style.width = ((i + 1) / total * 100) + '%';
    if (BREW_STEPS[i][0] === 'EXTRACTION' || BREW_STEPS[i][0] === 'ASSEMBLY') brewCup.splash();
    Audio.blip(420 + i * 90, .05);
    i++;
    setTimeout(step, 620);
  };
  step();

  function finish() {
    $('#bwTitle').textContent = 'COMPLETE';
    Audio.chord([523, 659, 784, 1046], .4);
    $('#bwdLine').textContent = `${d.bean.name} · ${d.vessel.name} · ${Math.round(d.totalVol)}ml — collect at window 3.`;
    $('#bwDone').hidden = false;
  }
}
$('#btnBrewClose').addEventListener('click', () => {
  $('#brewing').hidden = true;
  document.body.style.overflow = '';
});

/* ═══════════ KEYBOARD ═══════════ */
addEventListener('keydown', e => {
  if (e.target.tagName === 'INPUT') { if (e.key === 'Escape') e.target.blur(); return; }
  if (e.metaKey || e.ctrlKey || e.altKey) return;
  const k = e.key.toLowerCase();
  if (k === 'escape') { closeDrawers(); if (!$('#brewing').hidden) $('#btnBrewClose').click(); }
  else if (k === 'r') { S.randomize(); toast('RANDOM PATCH'); }
  else if (k === 'p') { openDrawer($('#presetDrawer')); }
  else if (k === 's') { S.save(); toast('RECIPE SAVED', 'ok'); }
  else if (k === 'm') { $('#btnAudio').click(); }
  else if (k === '?' || k === '/') { openDrawer($('#helpDrawer')); }
  else if ('12345'.includes(k)) {
    const ids = ['beans', 'extraction', 'thermal', 'injectors', 'vessel'];
    $('#' + ids[Number(k) - 1])?.scrollIntoView({ behavior: 'smooth' });
  }
});

/* ═══════════ SCROLL ORCHESTRATION ═══════════ */
initReveal();
initRail($('#rail'), sec => {
  $('#holoStage').textContent = sec.dataset.title;
  document.body.dataset.stage = sec.id;
});

/* ═══════════ BOOT ═══════════ */
S.subscribe(render);
const url = new URL(location.href);
const shared = url.searchParams.get('r');
if (shared && S.decode(shared)) toast('SHARED PATCH LOADED', 'ok');
else if (S.load()) toast('VAULT RECIPE RESTORED');
syncControls(S.state);
S.emit('boot');
