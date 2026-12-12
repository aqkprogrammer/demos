/* app.js — catalogue, compare, project, command palette, controls */

const $  = (s, r) => (r || document).querySelector(s);
const $$ = (s, r) => [...(r || document).querySelectorAll(s)];
const money = n => '$' + Math.round(n).toLocaleString('en-US');
const num   = n => n.toLocaleString('en-US');

const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
let transitioning = false;
function withTransition(fn){
  if (reduced || transitioning || document.hidden || !document.startViewTransition) return fn();
  transitioning = true;
  let t;
  try { t = document.startViewTransition(fn); }
  catch (e){ transitioning = false; return fn(); }
  const done = () => { transitioning = false; };
  t.finished.then(done, done);
  t.ready.catch(() => {});
  t.updateCallbackDone.catch(() => {});
}

function toast(msg, action){
  const el = document.createElement('div');
  el.className = 'toast';
  el.innerHTML = `<span>${msg}</span>`;
  if (action){
    const b = document.createElement('button');
    b.textContent = action.label;
    b.addEventListener('click', () => { action.fn(); el.remove(); });
    el.appendChild(b);
  }
  $('#toasts').appendChild(el);
  setTimeout(() => { el.classList.add('out'); setTimeout(() => el.remove(), 320); }, 2800);
}

const store = {
  get(k, fallback){ try { const v = JSON.parse(localStorage.getItem(k)); return v === null ? fallback : v; } catch (e) { return fallback; } },
  set(k, v){ try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} }
};

/* ---------------------------------------------------------------
   Project (the shopping / spec list)
----------------------------------------------------------------*/
const project = {
  items: store.get('lumen.project', {}),
  energy: store.get('lumen.energy', { hours:4, rate:0.28 }),

  save(){ store.set('lumen.project', this.items); this.paint(); },
  count(){ return Object.values(this.items).reduce((a, b) => a + b, 0); },

  add(id, qty){
    this.items[id] = (this.items[id] || 0) + (qty || 1);
    this.save();
    const p = byId(id);
    toast(`${p.name} added`, { label:'Undo', fn:() => this.remove(id, 1) });
  },
  remove(id, qty){
    if (!this.items[id]) return;
    this.items[id] -= (qty || 1);
    if (this.items[id] <= 0) delete this.items[id];
    this.save();
  },
  clear(){ this.items = {}; this.save(); toast('Project cleared'); },

  totals(){
    let price = 0, watts = 0, lumens = 0, units = 0;
    Object.entries(this.items).forEach(([id, q]) => {
      const p = byId(id); if (!p) return;
      price += p.price * q; watts += p.watts * q; lumens += p.lumens * q; units += q;
    });
    const kwh  = watts * this.energy.hours * 365 / 1000;
    return { price, watts, lumens, units, kwh, cost: kwh * this.energy.rate };
  },

  paint(){
    const n = this.count();
    const badge = $('#projBadge');
    badge.textContent = n;
    badge.classList.toggle('is-live', n > 0);
    $$('[data-act="add"]').forEach(b => {
      const has = !!this.items[b.dataset.id];
      b.classList.toggle('is-on', has);
      b.textContent = has ? 'Saved' : 'Save';
    });
    if (state.tab === 'project') renderProject();
  }
};

const byId = id => PRODUCTS.find(p => p.id === id);

/* ---------------------------------------------------------------
   Grid — built once, then filtered by showing and re-ordering
----------------------------------------------------------------*/
const cards = new Map();
const grid = $('#grid');

const reveal = new IntersectionObserver(es => {
  es.forEach(e => { if (e.isIntersecting){ e.target.classList.add('in'); reveal.unobserve(e.target); } });
}, { rootMargin:'90px' });

function buildGrid(){
  PRODUCTS.forEach((p, i) => {
    const el = document.createElement('article');
    el.className = 'card';
    el.dataset.id = p.id;
    el.innerHTML = `
      <div class="card-media">
        <button class="card-open" aria-label="Open ${p.name}">
          <span class="scene"></span>
        </button>
        <div class="card-actions">
          <button class="mini" data-act="add" data-id="${p.id}" aria-label="Add ${p.name} to project">Save</button>
          <button class="mini" data-act="cmp" data-id="${p.id}" aria-label="Compare ${p.name}">Compare</button>
        </div>
        ${p.badge ? `<span class="plate-tag">${p.badge}</span>` : ''}
      </div>
      <div class="cap">
        <span class="cap-no">${String(i + 1).padStart(2, '0')}</span>
        <h3 class="cap-name">${p.name}</h3>
        <p class="cap-meta">${p.mat} · ${num(p.lumens)} lm</p>
        <p class="cap-price">From ${money(p.price)}</p>
      </div>`;
    const scene = $('.scene', el);
    scene.innerHTML = buildScene(p);
    $('.card-open', el).addEventListener('click', () => openSheet(p));
    $('[data-act="add"]', el).addEventListener('click', () => project.add(p.id));
    $('[data-act="cmp"]', el).addEventListener('click', () => compare.toggle(p.id));
    grid.appendChild(el);
    reveal.observe(el);
    const lamp = engine.register(scene, { index:i });
    cards.set(p.id, { el, scene, lamp, product:p });
  });
}

function repaintCard(p){
  const c = cards.get(p.id);
  if (!c) return;
  c.scene.innerHTML = buildScene(p);
  c.lamp.written = null;
  engine.start();
}

function visible(){
  const q = state.q.trim().toLowerCase();
  let list = PRODUCTS.filter(p =>
    (state.cat === 'All' || p.cat === state.cat) &&
    (state.mats.size === 0 || state.mats.has(p.mat)) &&
    p.price <= state.maxPrice &&
    (!q || p.search.includes(q)));
  const by = {
    low:  (a, b) => a.price - b.price,
    high: (a, b) => b.price - a.price,
    az:   (a, b) => a.name.localeCompare(b.name),
    bright:(a, b) => b.lumens - a.lumens,
    thrifty:(a, b) => a.watts - b.watts
  }[state.sort];
  if (by) list = [...list].sort(by);
  return list;
}

function applyFilters(animate){
  const list = visible();
  const shown = new Set(list.map(p => p.id));
  const run = () => {
    list.forEach((p, i) => { cards.get(p.id).el.style.order = i; });
    cards.forEach((c, id) => c.el.classList.toggle('is-hidden', !shown.has(id)));
    $('#count').textContent = list.length;
    $('#emptyState').hidden = list.length > 0;
  };
  animate ? withTransition(run) : run();
  syncURL();
}

/* ---------------------------------------------------------------
   Detail sheet
----------------------------------------------------------------*/
const sheet = $('#modal');
let sheetProduct = null, sheetLamp = null;

function openSheet(p){
  sheetProduct = p;
  $('#mCat').textContent  = p.cat;
  $('#mName').textContent = p.name;
  $('#mPrice').textContent = 'From ' + money(p.price);
  $('#mDesc').textContent = p.desc;
  $('#mSpecs').innerHTML = `
    <dt>Material</dt><dd>${p.mat}</dd>
    <dt>Size</dt><dd>${p.w} × ${p.h}</dd>
    <dt>Lamping</dt><dd>${p.lamps}</dd>
    <dt>Output</dt><dd>${num(p.lumens)} lm · ${p.watts} W · CRI ${p.cri}</dd>
    <dt>Distribution</dt><dd>${p.beam}</dd>
    <dt>Lead time</dt><dd>${6 + (p.price % 7)} – ${10 + (p.price % 7)} weeks</dd>`;
  $('#mWays').innerHTML = p.colorways.map(w => `
    <button class="way${w === p.colorway ? ' is-on' : ''}" data-way="${w}" title="${w}"
      style="--a:${PALETTES[w].glassHi};--b:${PALETTES[w].glass};--c:${PALETTES[w].metal}"><span></span></button>`).join('');
  $$('#mWays .way').forEach(b => b.addEventListener('click', () => setColourway(p, b.dataset.way)));

  const scene = $('#mScene');
  scene.innerHTML = buildScene(p, { uid:'sheet-' + p.id });
  sheet.hidden = false;
  document.body.classList.add('locked');
  sheetLamp = engine.register(scene, { index:0 });
  $('#closeModal').focus();
  syncURL();
}

function setColourway(p, way){
  p.colorway = way;
  p.palette = PALETTES[way];
  repaintCard(p);
  const scene = $('#mScene');
  scene.innerHTML = buildScene(p, { uid:'sheet-' + p.id });
  if (sheetLamp) sheetLamp.written = null;
  engine.start();
  $$('#mWays .way').forEach(b => b.classList.toggle('is-on', b.dataset.way === way));
  if (Object.values(room.slots).some(s => s.productId === p.id)) room.render();
}

function closeSheet(){
  if (sheet.hidden) return;
  engine.unregister($('#mScene'));
  sheetLamp = null; sheetProduct = null;
  sheet.hidden = true;
  document.body.classList.remove('locked');
}

$('#closeModal').addEventListener('click', closeSheet);
$('#modal .modal-back').addEventListener('click', closeSheet);
$('#mAdd').addEventListener('click', () => sheetProduct && project.add(sheetProduct.id));
$('#mCompare').addEventListener('click', () => sheetProduct && compare.toggle(sheetProduct.id));
$('#mToggle').addEventListener('click', () => engine.setLight(!state.on));

/* ---------------------------------------------------------------
   Compare — up to three, side by side, lit together
----------------------------------------------------------------*/
const compare = {
  ids: [],
  toggle(id){
    const i = this.ids.indexOf(id);
    if (i > -1) this.ids.splice(i, 1);
    else if (this.ids.length === 3) return toast('Compare holds three at a time');
    else this.ids.push(id);
    this.paint();
  },
  clear(){ this.ids = []; this.paint(); },
  paint(){
    const bar = $('#compareBar');
    bar.hidden = this.ids.length === 0;
    $('#cmpCount').textContent = this.ids.length;
    $('#cmpChips').innerHTML = this.ids.map(id => {
      const p = byId(id);
      return `<button class="cmp-chip" data-id="${id}" title="Remove">${p.name}<em>✕</em></button>`;
    }).join('');
    $$('#cmpChips .cmp-chip').forEach(b => b.addEventListener('click', () => this.toggle(b.dataset.id)));
    $$('[data-act="cmp"]').forEach(b => b.classList.toggle('is-on', this.ids.includes(b.dataset.id)));
  },
  open(){
    if (this.ids.length < 2) return toast('Pick at least two fixtures');
    const rows = [
      ['Price',        p => money(p.price)],
      ['Category',     p => p.cat],
      ['Material',     p => p.mat],
      ['Size',         p => `${p.w} × ${p.h}`],
      ['Output',       p => `${num(p.lumens)} lm`],
      ['Load',         p => `${p.watts} W`],
      ['Efficacy',     p => `${Math.round(p.lumens / p.watts)} lm/W`],
      ['CRI',          p => String(p.cri)],
      ['Distribution', p => p.beam],
      ['Lamping',      p => p.lamps],
      ['Lead time',    p => `${6 + (p.price % 7)} – ${10 + (p.price % 7)} weeks`]
    ];
    const list = this.ids.map(byId);

    const head = `<tr class="cmp-head"><td></td>${list.map(p => `
      <td>
        <div class="scene" data-cmp="${p.id}"></div>
        <h4>${p.name}</h4>
        <p class="cmp-price">${money(p.price)}</p>
        <button class="ghost sm" data-add="${p.id}">Add to project</button>
      </td>`).join('')}</tr>`;

    const body = rows.map(([label, fn]) => {
      const vals = list.map(fn);
      const same = vals.every(v => v === vals[0]);
      return `<tr><th class="rowkey">${label}</th>${vals.map(v =>
        `<td class="${same ? '' : 'diff'}">${v}</td>`).join('')}</tr>`;
    }).join('');

    $('#cmpTable').innerHTML = `<tbody>${head}${body}</tbody>`;
    $('#compareModal').hidden = false;
    document.body.classList.add('locked');

    list.forEach((p, i) => {
      const el = $(`[data-cmp="${p.id}"]`);
      el.innerHTML = buildScene(p, { uid:'cmp-' + p.id });
      const lamp = engine.register(el, { index:i });
      lamp.isCompare = true;
    });
    $$('#cmpTable [data-add]').forEach(b => b.addEventListener('click', () => project.add(b.dataset.add)));
  },

  close(){
    engine.clearGroup(l => l.isCompare);
    $('#compareModal').hidden = true;
    document.body.classList.remove('locked');
  }
};

$('#cmpOpen').addEventListener('click', () => compare.open());
$('#cmpClear').addEventListener('click', () => compare.clear());
$('#cmpClose').addEventListener('click', () => compare.close());
$('#compareModal .modal-back').addEventListener('click', () => compare.close());

/* ---------------------------------------------------------------
   Project view
----------------------------------------------------------------*/
function renderProject(){
  const body = $('#projList');
  const entries = Object.entries(project.items);
  $('#projEmpty').hidden = entries.length > 0;
  $('#projTable').hidden = entries.length === 0;

  body.innerHTML = entries.map(([id, q]) => {
    const p = byId(id);
    return `<tr data-id="${id}">
      <td class="pcell">
        <span class="thumb" data-thumb="${id}"></span>
        <span><b>${p.name}</b><br><span class="muted">${p.mat} · ${p.lamps}</span></span>
      </td>
      <td class="num">${money(p.price)}</td>
      <td class="qty">
        <button data-q="-1" aria-label="One fewer">−</button><span>${q}</span><button data-q="1" aria-label="One more">+</button>
      </td>
      <td class="num">${p.watts * q} W</td>
      <td class="num">${num(p.lumens * q)} lm</td>
      <td class="num">${money(p.price * q)}</td>
      <td><button class="link" data-del="${id}">Remove</button></td>
    </tr>`;
  }).join('');

  entries.forEach(([id]) => {
    const el = $(`[data-thumb="${id}"]`);
    if (el && !el.dataset.built){
      el.innerHTML = buildScene(byId(id), { uid:'thumb-' + id });
      el.dataset.built = '1';
      const lamp = engine.register(el, { index:0 });
      lamp.isThumb = true;
    }
  });
  $$('#projList [data-q]').forEach(b => b.addEventListener('click', () => {
    const id = b.closest('tr').dataset.id;
    +b.dataset.q === 1 ? project.add(id) : project.remove(id);
  }));
  $$('#projList [data-del]').forEach(b => b.addEventListener('click', () => {
    const id = b.dataset.del;
    project.remove(id, project.items[id]);
  }));

  const t = project.totals();
  $('#projTotals').innerHTML = `
    <div class="stat"><span class="stat-k">Fixtures</span><span class="stat-v">${t.units}</span></div>
    <div class="stat"><span class="stat-k">Connected load</span><span class="stat-v">${t.watts} W</span></div>
    <div class="stat"><span class="stat-k">Total output</span><span class="stat-v">${num(t.lumens)} lm</span></div>
    <div class="stat"><span class="stat-k">Subtotal</span><span class="stat-v">${money(t.price)}</span></div>`;
  $('#energyOut').innerHTML = `
    <div class="stat"><span class="stat-k">Per year</span><span class="stat-v">${t.kwh.toFixed(0)} kWh</span></div>
    <div class="stat"><span class="stat-k">Running cost</span><span class="stat-v">${money(t.cost)}/yr</span></div>
    <div class="stat"><span class="stat-k">Efficacy</span><span class="stat-v">${t.watts ? Math.round(t.lumens / t.watts) : 0} lm/W</span></div>`;
}

$('#projHours').addEventListener('input', e => {
  project.energy.hours = +e.target.value;
  $('#projHoursOut').textContent = e.target.value + ' h/day';
  store.set('lumen.energy', project.energy); renderProject();
});
$('#projRate').addEventListener('input', e => {
  project.energy.rate = +e.target.value / 100;
  $('#projRateOut').textContent = e.target.value + '¢/kWh';
  store.set('lumen.energy', project.energy); renderProject();
});
$('#projClear').addEventListener('click', () => project.clear());
$('#projCopy').addEventListener('click', async () => {
  const t = project.totals();
  const lines = Object.entries(project.items).map(([id, q]) => {
    const p = byId(id);
    return `${q} × ${p.name} — ${p.mat}, ${p.lamps}, ${p.watts} W, ${num(p.lumens)} lm — ${money(p.price * q)}`;
  });
  const text = ['LUMEN ATELIER — specification', ''].concat(lines,
    ['', `Fixtures: ${t.units}`, `Load: ${t.watts} W`, `Output: ${num(t.lumens)} lm`,
     `Subtotal: ${money(t.price)}`, `Energy: ${t.kwh.toFixed(0)} kWh/yr — ${money(t.cost)}/yr`]).join('\n');
  try { await navigator.clipboard.writeText(text); toast('Specification copied'); }
  catch (e) { toast('Clipboard unavailable'); }
});

/* ---------------------------------------------------------------
   Command palette
----------------------------------------------------------------*/
const palette = { open:false, index:0, rows:[] };

const COMMANDS = [
  { label:'Toggle the lights',      hint:'L',  run:() => engine.setLight(!state.on) },
  { label:'Auto — run the day',     hint:'A',  run:() => setAuto(!state.auto) },
  { label:'Go to dawn',             hint:'06:00', run:() => jumpTo(6) },
  { label:'Go to midday',           hint:'13:00', run:() => jumpTo(13) },
  { label:'Go to dusk',             hint:'19:30', run:() => jumpTo(19.5) },
  { label:'Go to midnight',         hint:'23:30', run:() => jumpTo(23.5) },
  { label:'Open the room designer', hint:'2',  run:() => setTab('room') },
  { label:'Open the project',       hint:'3',  run:() => setTab('project') },
  { label:'Open the catalogue',     hint:'1',  run:() => setTab('catalogue') },
  { label:'Compare selection',      hint:'',   run:() => compare.open() },
  { label:'Reset filters',          hint:'',   run:() => resetFilters() },
  { label:'Copy a link to this view', hint:'', run:() => copyLink() },
  { label:'Clear the project',      hint:'',   run:() => project.clear() }
];

function paletteRows(q){
  q = q.trim().toLowerCase();
  const cmds = COMMANDS.filter(c => !q || c.label.toLowerCase().includes(q))
    .map(c => ({ kind:'Action', label:c.label, hint:c.hint, run:c.run }));
  const prods = PRODUCTS.filter(p => q && p.search.includes(q)).slice(0, 8)
    .map(p => ({ kind:p.cat, label:p.name, hint:money(p.price), run:() => { closePalette(); openSheet(p); } }));
  return q ? prods.concat(cmds).slice(0, 12) : cmds.slice(0, 12);
}

function paintPalette(){
  const list = $('#palList');
  list.innerHTML = palette.rows.map((r, i) => `
    <li class="${i === palette.index ? 'is-on' : ''}" data-i="${i}">
      <span class="pal-kind">${r.kind}</span><span class="pal-label">${r.label}</span>
      <span class="pal-hint">${r.hint || ''}</span></li>`).join('');
  $$('#palList li').forEach(li => {
    li.addEventListener('mousemove', () => { palette.index = +li.dataset.i; paintPalette(); });
    li.addEventListener('click', () => runPalette());
  });
}

function openPalette(){
  palette.open = true; palette.index = 0;
  $('#palette').hidden = false;
  $('#palInput').value = '';
  palette.rows = paletteRows('');
  paintPalette();
  $('#palInput').focus();
}
function closePalette(){ palette.open = false; $('#palette').hidden = true; }
function runPalette(){
  const r = palette.rows[palette.index];
  if (!r) return;
  closePalette();
  r.run();
}

$('#palInput').addEventListener('input', e => {
  palette.rows = paletteRows(e.target.value); palette.index = 0; paintPalette();
});
$('#palInput').addEventListener('keydown', e => {
  if (e.key === 'ArrowDown'){ e.preventDefault(); palette.index = Math.min(palette.rows.length - 1, palette.index + 1); paintPalette(); }
  else if (e.key === 'ArrowUp'){ e.preventDefault(); palette.index = Math.max(0, palette.index - 1); paintPalette(); }
  else if (e.key === 'Enter'){ e.preventDefault(); runPalette(); }
  else if (e.key === 'Escape'){ closePalette(); }
});
$('#palette .modal-back').addEventListener('click', closePalette);
$('#paletteBtn').addEventListener('click', openPalette);

/* ---------------------------------------------------------------
   Controls
----------------------------------------------------------------*/
function applyDim(v, quiet){
  state.dim = Math.round(+v);
  $('#dimmer').value = state.dim;
  $('#dimOut').textContent = state.dim + '%';
  if (!quiet) clearPreset();
  engine.lamps.forEach(l => { l.written = null; });
  engine.start(); syncURL();
}
function applyKelvin(v, quiet){
  state.kelvin = Math.round(+v);
  $('#kelvin').value = state.kelvin;
  $('#kOut').textContent = state.kelvin + 'K';
  document.documentElement.style.setProperty('--k', rgb(kelvinToRGB(state.kelvin)));
  if (!quiet) clearPreset();
  syncURL();
}
function clearPreset(){ $$('#presets button').forEach(b => b.classList.remove('is-on')); }

function paintClock(){
  $('#clockOut').textContent = clock(state.hour);
  $('#timeline').value = state.hour.toFixed(2);
  const day = daylightAt(state.hour);
  $('#phase').textContent = day > 0.92 ? 'Daylight' : day > 0.35 ? 'Golden hour'
    : day > 0.05 ? 'Twilight' : 'Night';
  if (state.auto){
    $('#dimmer').value = state.dim; $('#dimOut').textContent = state.dim + '%';
    $('#kelvin').value = state.kelvin; $('#kOut').textContent = state.kelvin + 'K';
  }
}
function jumpTo(h){
  state.manualTime = true;
  setAuto(false);
  engine.setHour(h, false);
  toast('Time set to ' + clock(h));
}
function setAuto(on){
  state.auto = on;
  $('#autoBtn').classList.toggle('is-on', on);
  $('#autoBtn').setAttribute('aria-pressed', String(on));
  document.body.classList.toggle('auto', on);
  if (on) state.manualTime = true;
  engine.start(); syncURL();
}

$$('[data-role="light-switch"]').forEach(b => b.addEventListener('click', () => engine.setLight(!state.on)));
$('#timeline').addEventListener('input', e => { setAuto(false); engine.setHour(+e.target.value, true); paintClock(); syncURL(); });
$('#autoBtn').addEventListener('click', () => setAuto(!state.auto));
$('#syncBtn').addEventListener('click', () => {
  state.manualTime = false; setAuto(false);
  engine.setHour(state.on ? 20.8 : 13, false);
  toast('Time follows the switch again');
});
$$('#timeChips button').forEach(b => b.addEventListener('click', () => jumpTo(+b.dataset.h)));
$('#dimmer').addEventListener('input', e => { setAuto(false); applyDim(e.target.value); });
$('#kelvin').addEventListener('input', e => { state.autoK = false; $('#autoK').classList.remove('is-on'); applyKelvin(e.target.value); });
$('#autoK').addEventListener('click', () => {
  state.autoK = !state.autoK;
  $('#autoK').classList.toggle('is-on', state.autoK);
  $('#autoK').setAttribute('aria-pressed', String(state.autoK));
  engine.start();
});
$$('#presets button').forEach(b => b.addEventListener('click', () => {
  setAuto(false); clearPreset(); b.classList.add('is-on');
  applyDim(b.dataset.dim, true); applyKelvin(b.dataset.k, true);
}));
$('#dockToggle').addEventListener('click', () => {
  const d = $('#dock');
  d.classList.toggle('is-min');
  $('#dockToggle').setAttribute('aria-expanded', String(!d.classList.contains('is-min')));
});

/* view size + sort + search */
$$('.view-btn').forEach(b => b.addEventListener('click', () => {
  $$('.view-btn').forEach(x => x.classList.remove('is-on'));
  b.classList.add('is-on');
  state.view = b.dataset.view;
  withTransition(() => { grid.dataset.view = state.view; });
  syncURL();
}));
$('#sort').addEventListener('change', e => { state.sort = e.target.value; applyFilters(true); });

let searchTimer = 0;
$('#search').addEventListener('input', e => {
  clearTimeout(searchTimer);
  const v = e.target.value;
  searchTimer = setTimeout(() => { state.q = v; applyFilters(false); }, 90);
});
$('#searchClear').addEventListener('click', () => { $('#search').value = ''; state.q = ''; applyFilters(true); });

$('#price').addEventListener('input', e => {
  state.maxPrice = +e.target.value;
  $('#priceOut').textContent = state.maxPrice >= 12000 ? 'Any' : 'Up to ' + money(state.maxPrice);
  applyFilters(false);
});

/* filters */
function buildChips(){
  const cats = ['All', ...new Set(PRODUCTS.map(p => p.cat))];
  $('#catChips').innerHTML = cats.map(c =>
    `<button class="chip${c === 'All' ? ' is-on' : ''}" data-cat="${c}">${c}</button>`).join('');
  $$('#catChips .chip').forEach(b => b.addEventListener('click', () => {
    $$('#catChips .chip').forEach(x => x.classList.remove('is-on'));
    b.classList.add('is-on'); state.cat = b.dataset.cat; applyFilters(true);
  }));
  const mats = [...new Set(PRODUCTS.map(p => p.mat))].sort();
  $('#matChips').innerHTML = mats.map(m => `<button class="chip" data-mat="${m}">${m}</button>`).join('');
  $$('#matChips .chip').forEach(b => b.addEventListener('click', () => {
    const m = b.dataset.mat;
    b.classList.toggle('is-on');
    state.mats.has(m) ? state.mats.delete(m) : state.mats.add(m);
    applyFilters(true);
  }));
}
function resetFilters(){
  state.cat = 'All'; state.mats.clear(); state.sort = 'featured'; state.q = ''; state.maxPrice = 12000;
  $('#sort').value = 'featured'; $('#search').value = '';
  $('#price').value = 12000; $('#priceOut').textContent = 'Any';
  $$('#catChips .chip').forEach((x, i) => x.classList.toggle('is-on', i === 0));
  $$('#matChips .chip').forEach(x => x.classList.remove('is-on'));
  applyFilters(true);
}
$('#resetFilters').addEventListener('click', resetFilters);

const filterBtn = $('#filterBtn'), filterPanel = $('#filterPanel');
filterBtn.addEventListener('click', () => {
  const open = filterPanel.hidden;
  filterPanel.hidden = !open;
  filterBtn.setAttribute('aria-expanded', String(open));
  filterBtn.textContent = open ? '− Filter' : '+ Filter';
});

/* ---------------------------------------------------------------
   Tabs
----------------------------------------------------------------*/
let roomReady = false;
function setTab(name){
  state.tab = name;
  withTransition(() => {
    $$('.view').forEach(v => { v.hidden = v.dataset.view !== name; });
    $$('.tab').forEach(t => {
      const on = t.dataset.tab === name;
      t.classList.toggle('is-on', on);
      t.setAttribute('aria-selected', String(on));
    });
  });
  if (name === 'room' && !roomReady){ room.init(); roomReady = true; }
  if (name === 'room') room.readout();
  if (name === 'project') renderProject();
  scrollTo({ top:0, behavior: reduced ? 'auto' : 'smooth' });
  syncURL();
}
$$('.tab').forEach(t => t.addEventListener('click', () => setTab(t.dataset.tab)));
$$('#roomPresets button').forEach(b => b.addEventListener('click', () => room.apply(b.dataset.preset)));

/* ---------------------------------------------------------------
   URL state
----------------------------------------------------------------*/
let urlTimer = 0;
function syncURL(){
  clearTimeout(urlTimer);
  urlTimer = setTimeout(() => {
    const q = new URLSearchParams();
    if (state.tab !== 'catalogue') q.set('tab', state.tab);
    if (state.cat !== 'All') q.set('cat', state.cat);
    if (state.mats.size) q.set('mat', [...state.mats].join('|'));
    if (state.sort !== 'featured') q.set('sort', state.sort);
    if (state.view !== 'M') q.set('view', state.view);
    if (state.q) q.set('q', state.q);
    if (state.on) q.set('light', '1');
    if (state.auto) q.set('auto', '1');
    q.set('dim', state.dim); q.set('k', state.kelvin); q.set('h', state.hour.toFixed(1));
    history.replaceState(null, '', location.pathname + '?' + q.toString());
  }, 160);
}
function readURL(){
  const q = new URLSearchParams(location.search);
  if (q.get('cat')) state.cat = q.get('cat');
  if (q.get('mat')) q.get('mat').split('|').forEach(m => state.mats.add(m));
  if (q.get('sort')) state.sort = q.get('sort');
  if (q.get('view')) state.view = q.get('view');
  if (q.get('q')) state.q = q.get('q');
  if (q.get('dim')) state.dim = +q.get('dim');
  if (q.get('k')) state.kelvin = +q.get('k');
  if (q.get('h')){ state.hour = +q.get('h'); state.manualTime = true; engine.hourNow = engine.hourTarget = state.hour; }
  return { light: q.get('light') === '1', auto: q.get('auto') === '1', tab: q.get('tab') };
}
async function copyLink(){
  try { await navigator.clipboard.writeText(location.href); toast('Link copied'); }
  catch (e) { toast('Clipboard unavailable'); }
}
$('#shareBtn').addEventListener('click', copyLink);

/* ---------------------------------------------------------------
   Keyboard
----------------------------------------------------------------*/
addEventListener('keydown', e => {
  if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k'){ e.preventDefault(); palette.open ? closePalette() : openPalette(); return; }
  const el = e.target;
  const typing = el instanceof Element && el.matches('input,select,textarea');
  if (e.key === 'Escape'){
    if (palette.open) return closePalette();
    if (!$('#compareModal').hidden) return compare.close();
    if (!$('#help').hidden) return ($('#help').hidden = true, document.body.classList.remove('locked'));
    if (!sheet.hidden) return closeSheet();
    if (typing){ el.blur(); }
    return;
  }
  if (typing || palette.open) return;
  const k = e.key.toLowerCase();
  if (k === 'l') engine.setLight(!state.on);
  else if (k === 'a') setAuto(!state.auto);
  else if (k === 'f') filterBtn.click();
  else if (k === 'c') compare.open();
  else if (k === '/'){ e.preventDefault(); $('#search').focus(); }
  else if (k === '?' || (e.shiftKey && k === '/')) toggleHelp();
  else if (k === '1') setTab('catalogue');
  else if (k === '2') setTab('room');
  else if (k === '3') setTab('project');
  else if (e.key === 'ArrowUp'){ e.preventDefault(); setAuto(false); applyDim(Math.min(100, state.dim + 6)); }
  else if (e.key === 'ArrowDown'){ e.preventDefault(); setAuto(false); applyDim(Math.max(2, state.dim - 6)); }
  else if (e.key === 'ArrowRight'){ e.preventDefault(); jumpTo((state.hour + 0.5) % 24); }
  else if (e.key === 'ArrowLeft'){ e.preventDefault(); jumpTo((state.hour + 23.5) % 24); }
});

function toggleHelp(){
  const h = $('#help');
  h.hidden = !h.hidden;
  document.body.classList.toggle('locked', !h.hidden);
}
$('#helpBtn').addEventListener('click', toggleHelp);
$('#helpClose').addEventListener('click', toggleHelp);
$('#help .modal-back').addEventListener('click', toggleHelp);

/* condensed header on scroll */
addEventListener('scroll', () => {
  document.body.classList.toggle('scrolled', scrollY > 30);
}, { passive:true });

/* ---------------------------------------------------------------
   Boot
----------------------------------------------------------------*/
const boot = readURL();
buildChips();
buildGrid();

$('#search').value = state.q;
$('#sort').value = state.sort;
$('#price').value = state.maxPrice;
grid.dataset.view = state.view;
$$('.view-btn').forEach(b => b.classList.toggle('is-on', b.dataset.view === state.view));
$$('#catChips .chip').forEach(b => b.classList.toggle('is-on', b.dataset.cat === state.cat));
$$('#matChips .chip').forEach(b => b.classList.toggle('is-on', state.mats.has(b.dataset.mat)));

applyKelvin(state.kelvin, true);
applyDim(state.dim, true);
$('#projHours').value = project.energy.hours;
$('#projHoursOut').textContent = project.energy.hours + ' h/day';
$('#projRate').value = Math.round(project.energy.rate * 100);
$('#projRateOut').textContent = Math.round(project.energy.rate * 100) + '¢/kWh';

if (innerWidth < 620) $('#dock').classList.add('is-min');
engine.on(paintClock);
engine.applyTime();
paintClock();
applyFilters(false);
project.paint();
compare.paint();

if (boot.light) engine.setLight(true);
if (boot.auto) setAuto(true);
if (boot.tab) setTab(boot.tab);
engine.start();
