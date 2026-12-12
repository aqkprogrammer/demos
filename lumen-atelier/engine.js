/* engine.js — light + time of day
   ------------------------------------------------------------------
   Two independent things drive every scene on the page:

     --dark   how dark the room is, a function of the clock
     --lit    how much light a given fixture is putting out

   The switch is a shortcut for "make it evening"; the timeline gives
   you the hour directly; Auto runs the clock and lets the fixtures
   decide for themselves when to come on.
------------------------------------------------------------------ */

const state = {
  on:false, dim:80, kelvin:2700, autoK:false,
  hour:13, manualTime:false, auto:false, speed:1.4,
  view:'M', cat:'All', mats:new Set(), sort:'featured', q:'', maxPrice:12000,
  tab:'catalogue'
};

/* --- colour helpers ---------------------------------------------------- */
const hex = h => [parseInt(h.slice(1,3),16), parseInt(h.slice(3,5),16), parseInt(h.slice(5,7),16)];
const mix = (a, b, t) => a.map((v, i) => Math.round(v + (b[i] - v) * t));
const rgb = c => `rgb(${c[0]} ${c[1]} ${c[2]})`;
const smooth = t => { t = Math.max(0, Math.min(1, t)); return t * t * (3 - 2 * t); };

function kelvinToRGB(k){
  const t = k / 100;
  let r, g, b;
  if (t <= 66){
    r = 255;
    g = 99.47 * Math.log(t) - 161.12;
    b = t <= 19 ? 0 : 138.52 * Math.log(t - 10) - 305.04;
  } else {
    r = 329.7 * Math.pow(t - 60, -0.1332);
    g = 288.12 * Math.pow(t - 60, -0.0755);
    b = 255;
  }
  const c = v => Math.max(0, Math.min(255, Math.round(v || 0)));
  return [c(r), c(g), c(b)];
}

/* --- the sky ----------------------------------------------------------- */
const DAY_WALL  = hex('#ded6c8');
const WARM_WALL = hex('#dcc4a1');
const COOL_WALL = hex('#d4dae4');
const VEIL = [
  [0, '#04070e'], [5, '#05070d'], [8, '#0a0805'], [17, '#0b0704'],
  [21, '#0a0603'], [24, '#04070e']
];

const SKY = [
  [0,    '#0b1220'], [4.5,  '#132038'], [6,    '#6f8fb8'], [7.5,  '#b9cbdd'],
  [12,   '#d8e0e8'], [16.5, '#e3d2b6'], [18.6, '#e08b4a'], [20,   '#8c4a3c'],
  [21.5, '#25203a'], [24,   '#0b1220']
];

function daylightAt(h){
  if (h >= 7 && h <= 17.5) return 1;
  if (h >= 21.5 || h < 5)  return 0;
  if (h < 7)   return smooth((h - 5) / 2);
  return smooth((21.5 - h) / 4);
}

function keyColour(keys, h){
  for (let i = 0; i < keys.length - 1; i++){
    const [h0, c0] = keys[i], [h1, c1] = keys[i + 1];
    if (h >= h0 && h <= h1) return mix(hex(c0), hex(c1), (h - h0) / (h1 - h0));
  }
  return hex(keys[0][1]);
}
const skyAt  = h => keyColour(SKY, h);
const veilAt = h => keyColour(VEIL, h);

const clock = h => {
  const m = Math.round((h % 24) * 60);
  return String(Math.floor(m / 60) % 24).padStart(2, '0') + ':' + String(m % 60).padStart(2, '0');
};

/* --- the engine -------------------------------------------------------- */
const lampOf = new WeakMap();
const onScreen = new IntersectionObserver(entries => {
  let wake = false;
  for (const e of entries){
    const l = lampOf.get(e.target);
    if (!l) continue;
    l.vis = e.isIntersecting;
    if (l.vis && l.written !== null){ l.written = null; wake = true; }
  }
  if (wake) engine.start();
}, { rootMargin:'220px' });

const engine = {
  lamps:[], master:0, raf:0, last:0,
  hourNow:13, hourTarget:13,
  listeners:[],

  on(fn){ this.listeners.push(fn); },
  emit(){ this.listeners.forEach(f => f()); },

  /* opts: { index, power (null = follow the master switch), gain } */
  register(el, opts){
    const o = opts || {};
    const lamp = {
      el, index: o.index || 0, gain: o.gain === undefined ? 1 : o.gain,
      power: o.power === undefined ? null : o.power,
      level:0, startAt:0, ignite:0, vis:true, written:null
    };
    this.lamps.push(lamp);
    onScreen.observe(el);
    lampOf.set(el, lamp);
    if (lamp.power === null ? state.on : lamp.power) this.schedule(lamp, true);
    this.start();
    return lamp;
  },

  unregister(el){
    onScreen.unobserve(el); lampOf.delete(el);
    this.lamps = this.lamps.filter(l => l.el !== el);
  },

  clearGroup(pred){
    this.lamps.filter(pred).forEach(l => { onScreen.unobserve(l.el); lampOf.delete(l.el); });
    this.lamps = this.lamps.filter(l => !pred(l));
  },

  schedule(lamp, on){
    const now = performance.now();
    const n = this.lamps.length || 1;
    const order = on ? lamp.index : (n - 1 - lamp.index);
    lamp.startAt = now + order * (on ? 42 : 20);
    if (on) lamp.ignite = lamp.startAt + 260;
  },

  setLight(on){
    state.on = on;
    document.body.classList.toggle('lit', on);
    document.querySelectorAll('[data-role="light-switch"]')
      .forEach(b => b.setAttribute('aria-checked', String(on)));
    this.lamps.forEach(l => { if (l.power === null) this.schedule(l, on); });
    if (!state.manualTime && !state.auto) this.hourTarget = on ? 20.8 : 13;
    this.start(); this.emit();
  },

  setHour(h, manual){
    this.hourTarget = h;
    if (manual){ state.manualTime = true; this.hourNow = h; }
    this.start(); this.emit();
  },

  setPower(lamp, on){ lamp.power = on; this.schedule(lamp, on); this.start(); },

  start(){ if (!this.raf) this.raf = requestAnimationFrame(t => this.tick(t)); },

  /* everything the clock decides, in one place */
  applyTime(){
    const h = this.hourNow;
    state.hour = h;
    const day = daylightAt(h);
    const dark = (1 - day) * 0.95;

    document.body.style.setProperty('--dark', dark.toFixed(3));
    document.body.classList.toggle('night', dark > 0.45);

    const evening = h >= 12;
    const w = (1 - day) * 0.62;
    const wall = mix(DAY_WALL, evening ? WARM_WALL : COOL_WALL, w);
    const veil = veilAt(h);

    const root = document.documentElement.style;
    root.setProperty('--wall', rgb(wall));
    root.setProperty('--veil', rgb(veil));
    root.setProperty('--sky', rgb(skyAt(h)));
    root.setProperty('--daylight', day.toFixed(3));
    return { day, dark };
  },

  tick(now){
    const dt   = Math.min(64, now - (this.last || now - 16));
    this.last  = now;
    const ease = tau => 1 - Math.exp(-dt / tau);
    let busy = false;

    /* clock */
    if (state.auto){
      this.hourNow = (this.hourNow + (dt / 1000) * state.speed) % 24;
      this.hourTarget = this.hourNow;
      busy = true;
    } else if (Math.abs(this.hourTarget - this.hourNow) > 0.004){
      this.hourNow += (this.hourTarget - this.hourNow) * ease(700);
      busy = true;
    } else {
      this.hourNow = this.hourTarget;
    }
    const { day, dark } = this.applyTime();

    /* circadian: the house decides */
    if (state.auto){
      const wantOn = dark > 0.30;
      if (wantOn !== state.on){
        state.on = wantOn;
        document.body.classList.toggle('lit', wantOn);
        document.querySelectorAll('[data-role="light-switch"]')
          .forEach(b => b.setAttribute('aria-checked', String(wantOn)));
        this.lamps.forEach(l => { if (l.power === null) this.schedule(l, wantOn); });
      }
      state.dim = Math.round(24 + 66 * dark);
    }
    if (state.auto || state.autoK){
      state.kelvin = Math.round(1900 + 2600 * day);
      document.documentElement.style.setProperty('--k', rgb(kelvinToRGB(state.kelvin)));
    }

    /* lamps */
    const dim  = state.dim / 100;
    const goal = state.on ? 1 : 0;
    const k    = ease(state.on ? 190 : 120);

    for (const l of this.lamps){
      const own = l.power === null ? goal : (l.power ? 1 : 0);
      const t = now >= l.startAt ? own : l.level;
      l.level += (t - l.level) * k;
      if (Math.abs(t - l.level) > 0.003) busy = true; else l.level = t;

      let out = l.level * dim * l.gain;
      if (now < l.ignite && l.level > 0.02){
        out *= 0.55 + Math.random() * 0.55;
        busy = true;
      }
      out = +out.toFixed(3);
      if (l.vis !== false && out !== l.written){
        l.el.style.setProperty('--lit', out);
        l.written = out;
      }
    }

    /* the master value only drives page chrome now */
    this.master += (goal - this.master) * ease(220);

    if (state.auto || Math.abs((this.lastEmit || -9) - this.hourNow) > 0.004){
      this.lastEmit = this.hourNow; this.emit();
    }
    this.raf = busy ? requestAnimationFrame(t2 => this.tick(t2)) : 0;
  }
};

document.addEventListener('visibilitychange', () => { if (!document.hidden) engine.start(); });
