/* room.js — drop fixtures into one shared room and let their light add up */

const ROOM_KEY = 'lumen.room';
const ROOM_AREA = 22;   /* m², used for the lux estimate */

const ROOM_PRESETS = {
  Dinner:  { ceiling:[true,88], wallL:[true,34], wallR:[true,34], floor:[false,0],  table:[true,42] },
  Reading: { ceiling:[true,22], wallL:[true,18], wallR:[true,18], floor:[true,100], table:[true,72] },
  Party:   { ceiling:[true,100],wallL:[true,80], wallR:[true,80], floor:[true,62],  table:[true,100] },
  Away:    { ceiling:[false,0], wallL:[false,0], wallR:[false,0], floor:[false,0],  table:[true,16] }
};

const room = {
  slots:{},
  lamps:{},
  preset:'Dinner',

  defaults(){
    return {
      ceiling:{ productId:'p01', colorway:null, on:true,  dim:88 },
      wallL:  { productId:'p03', colorway:null, on:true,  dim:34 },
      wallR:  { productId:'p03', colorway:null, on:true,  dim:34 },
      floor:  { productId:'p11', colorway:null, on:false, dim:0  },
      table:  { productId:'p12', colorway:null, on:true,  dim:42 }
    };
  },

  init(){
    let saved = null;
    try { saved = JSON.parse(localStorage.getItem(ROOM_KEY)); } catch (e) { saved = null; }
    this.slots = saved && saved.ceiling ? saved : this.defaults();
    this.renderRail();
    this.render();
  },

  save(){ try { localStorage.setItem(ROOM_KEY, JSON.stringify(this.slots)); } catch (e) {} },

  productOf(id){ return PRODUCTS.find(p => p.id === id) || null; },

  paletteFor(s){
    const p = this.productOf(s.productId);
    if (!p) return null;
    return s.colorway ? PALETTES[s.colorway] : p.palette;
  },

  /* rebuild the SVG — only needed when a fixture is swapped */
  render(){
    const host = document.getElementById('roomCanvas');
    if (!host) return;
    const list = ROOM_SLOTS.map(slot => {
      const s = this.slots[slot.id] || {};
      const product = this.productOf(s.productId);
      return { slot, product, palette: this.paletteFor(s), level: 0 };
    });
    host.innerHTML = buildRoom(list);

    engine.clearGroup(l => l.isRoom);
    this.lamps = {};
    ROOM_SLOTS.forEach((slot, i) => {
      const g = host.querySelector(`[data-slot="${slot.id}"]`);
      if (!g) return;
      const s = this.slots[slot.id];
      const lamp = engine.register(g, { index:i, power: !!s.on, gain: (s.dim || 0) / 100 });
      lamp.isRoom = true;
      this.lamps[slot.id] = lamp;
    });
    this.readout();
  },

  renderRail(){
    const rail = document.getElementById('slotRail');
    if (!rail) return;
    rail.innerHTML = ROOM_SLOTS.map(slot => {
      const s = this.slots[slot.id];
      const opts = PRODUCTS.filter(p => slot.accepts.includes(p.type))
        .map(p => `<option value="${p.id}"${p.id === s.productId ? ' selected' : ''}>${p.name}</option>`).join('');
      return `<div class="slot" data-slot="${slot.id}">
        <div class="slot-top">
          <span class="slot-label">${slot.label}</span>
          <button class="slot-power" data-act="power" aria-pressed="${!!s.on}">${s.on ? 'On' : 'Off'}</button>
        </div>
        <select class="slot-pick" data-act="pick" aria-label="${slot.label} fixture">
          <option value="">— empty —</option>${opts}
        </select>
        <div class="slot-dim">
          <input class="slider" type="range" min="0" max="100" value="${s.dim}" data-act="dim" aria-label="${slot.label} dimmer">
          <output>${s.dim}%</output>
        </div>
        <div class="slot-meta" data-meta></div>
      </div>`;
    }).join('');

    rail.querySelectorAll('.slot').forEach(el => {
      const id = el.dataset.slot;
      el.querySelector('[data-act="power"]').addEventListener('click', () => this.power(id));
      el.querySelector('[data-act="pick"]').addEventListener('change', e => this.pick(id, e.target.value));
      el.querySelector('[data-act="dim"]').addEventListener('input', e => this.dim(id, +e.target.value));
    });
    this.syncRail();
  },

  syncRail(){
    ROOM_SLOTS.forEach(slot => {
      const el = document.querySelector(`.slot[data-slot="${slot.id}"]`);
      if (!el) return;
      const s = this.slots[slot.id], p = this.productOf(s.productId);
      el.querySelector('[data-act="power"]').setAttribute('aria-pressed', String(!!s.on));
      el.querySelector('[data-act="power"]').textContent = s.on ? 'On' : 'Off';
      el.querySelector('[data-act="pick"]').value = s.productId || '';
      el.querySelector('[data-act="dim"]').value = s.dim;
      el.querySelector('output').textContent = s.dim + '%';
      el.querySelector('[data-meta]').textContent = p
        ? `${p.watts} W · ${p.lumens.toLocaleString()} lm · ${p.mat}` : 'Nothing mounted';
      el.classList.toggle('is-off', !s.on || !p);
    });
  },

  power(id){
    const s = this.slots[id];
    s.on = !s.on;
    if (s.on && s.dim === 0) s.dim = 70;
    if (this.lamps[id]){
      this.lamps[id].gain = s.dim / 100;
      engine.setPower(this.lamps[id], s.on);
    }
    this.after();
  },

  dim(id, v){
    const s = this.slots[id];
    s.dim = v;
    if (v > 0 && !s.on){ s.on = true; if (this.lamps[id]) engine.setPower(this.lamps[id], true); }
    if (v === 0 && s.on){ s.on = false; if (this.lamps[id]) engine.setPower(this.lamps[id], false); }
    if (this.lamps[id]){ this.lamps[id].gain = v / 100; this.lamps[id].written = null; }
    engine.start();
    this.after();
  },

  pick(id, productId){
    this.slots[id].productId = productId || null;
    this.setPreset(null);
    this.save();
    this.render();
    this.syncRail();
  },

  apply(name){
    const preset = ROOM_PRESETS[name];
    if (!preset) return;
    Object.entries(preset).forEach(([id, [on, dim]]) => {
      const s = this.slots[id];
      if (!s) return;
      s.on = on; s.dim = dim;
      if (this.lamps[id]){
        this.lamps[id].gain = dim / 100;
        this.lamps[id].written = null;
        engine.setPower(this.lamps[id], on);
      }
    });
    this.setPreset(name);
    this.after();
  },

  setPreset(name){
    this.preset = name;
    document.querySelectorAll('.room-presets button')
      .forEach(b => b.classList.toggle('is-on', b.dataset.preset === name));
  },

  after(){ this.save(); this.syncRail(); this.readout(); },

  /* what the room is actually doing, in numbers */
  readout(){
    const out = document.getElementById('roomReadout');
    if (!out) return;
    let watts = 0, lumens = 0, live = 0;
    ROOM_SLOTS.forEach(slot => {
      const s = this.slots[slot.id], p = this.productOf(s.productId);
      if (!p || !s.on) return;
      const f = s.dim / 100;
      live++;
      watts  += p.watts * f;
      lumens += p.lumens * f;
    });
    const lux = lumens / ROOM_AREA;
    const verdict = lux < 30 ? 'Candlelit' : lux < 80 ? 'Intimate' : lux < 160 ? 'Comfortable' : lux < 300 ? 'Bright' : 'Task level';
    out.innerHTML = `
      <div class="stat"><span class="stat-k">Fixtures lit</span><span class="stat-v">${live} / ${ROOM_SLOTS.length}</span></div>
      <div class="stat"><span class="stat-k">Load</span><span class="stat-v">${watts.toFixed(0)} W</span></div>
      <div class="stat"><span class="stat-k">Output</span><span class="stat-v">${Math.round(lumens).toLocaleString()} lm</span></div>
      <div class="stat"><span class="stat-k">≈ ${ROOM_AREA} m²</span><span class="stat-v">${Math.round(lux)} lx</span></div>
      <div class="stat wide">
        <span class="stat-k">Level</span>
        <span class="meter"><i style="width:${Math.min(100, lux / 4).toFixed(1)}%"></i></span>
        <span class="stat-v">${verdict}</span>
      </div>`;
  }
};
