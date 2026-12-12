/* NOVA BREW — reactive recipe state + derived synthesis telemetry. */
import { BEANS, MILKS, SYRUPS, VESSELS, byId } from './data.js';

const KEY = 'nova-brew.recipe.v1';

const DEFAULT = {
  bean: 'ceres',
  shots: 2,
  grind: 30,        // 0 fine .. 100 coarse
  pressure: 9.0,    // bar
  temp: 92,         // °C water
  time: 28,         // s extraction
  ratio: 2.2,       // 1:N brew ratio
  milk: 'oat',
  milkVol: 170,     // ml
  foam: 34,         // % of milk turned to foam
  steamTemp: 65,    // °C
  ice: 0,           // cubes
  vessel: 'core',
  art: 'rosetta',
  bias: { x: 0.5, y: 0.55 }, // XY pad: x = brightness, y = density
  syrups: { vanilla: 1 },    // id -> pumps 1..3
  label: 'GUEST-0x7F'
};

const listeners = new Set();
export const state = structuredClone(DEFAULT);

let frame = null;
export function emit(reason = 'set') {
  if (frame) return;
  frame = requestAnimationFrame(() => {
    frame = null;
    const d = derive();
    listeners.forEach(fn => fn(state, d, reason));
  });
}

export function subscribe(fn) { listeners.add(fn); return () => listeners.delete(fn); }

export function set(path, value, reason = 'set') {
  const parts = path.split('.');
  let node = state;
  while (parts.length > 1) node = node[parts.shift()];
  const k = parts[0];
  if (node[k] === value) return false;
  node[k] = value;
  emit(reason);
  return true;
}

export function patch(obj, reason = 'patch') {
  Object.assign(state, structuredClone(obj));
  emit(reason);
}

export function reset() { patch(DEFAULT, 'reset'); }

export function toggleSyrup(id, dose) {
  if (dose <= 0) delete state.syrups[id];
  else state.syrups[id] = Math.min(3, dose);
  emit('syrup');
}

/* ---------- derived telemetry ---------- */

const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const lerp = (a, b, t) => a + (b - a) * t;

export function derive() {
  const bean = byId(BEANS, state.bean);
  const milk = byId(MILKS, state.milk);
  const vessel = byId(VESSELS, state.vessel);
  const syrups = Object.entries(state.syrups).map(([id, dose]) => ({ ...byId(SYRUPS, id), dose }));

  // --- extraction physics (playful, not scientific) ---
  const dose = state.shots * 9;                       // g of ground bean
  const liquid = dose * state.ratio;                  // ml of espresso
  const iceVol = state.ice * 12;
  const foamRatio = state.foam / 100;
  const milkLiquid = state.milkVol * (1 - foamRatio * 0.55);
  const foamVol = state.milkVol * foamRatio * 1.9;    // foam expands
  const totalVol = liquid + state.milkVol * (1 + foamRatio * 0.5) + iceVol;
  const fill = totalVol / vessel.cap;
  const overflow = Math.max(0, fill - 1);

  // grind fineness raises resistance; ideal window shifts with pressure
  const fineness = 1 - state.grind / 100;
  const idealTime = lerp(20, 36, fineness) * (9 / state.pressure);
  const timeErr = (state.time - idealTime) / idealTime;
  const extractionYield = clamp(22 - Math.abs(timeErr) * 26 + fineness * 3.6, 12, 24.5);
  const channelRisk = clamp(Math.abs(timeErr) * 120 + Math.max(0, state.pressure - 10.5) * 22, 0, 100);

  let quality = 100
    - Math.abs(extractionYield - 20.5) * 12
    - channelRisk * 0.35
    - Math.abs(state.temp - 93) * 3.2
    - overflow * 120;
  if (milk.id !== 'none') quality -= Math.abs(state.steamTemp - 65) * 1.4;
  if (milk.id !== 'none' && state.foam > 75) quality -= (state.foam - 75) * 0.8;
  quality = clamp(quality, 0, 100);

  const strength = clamp((dose / Math.max(60, totalVol)) * 100 * 3.1 + (extractionYield - 18) * 2, 0, 100);
  const caffeine = Math.round(bean.caffeine * state.shots * clamp(extractionYield / 20, 0.6, 1.25));

  // --- flavour vector ---
  const f = bean.flavour.slice();
  const bx = (state.bias.x - 0.5) * 2;   // −1 dark ↔ +1 bright
  const by = (state.bias.y - 0.5) * 2;   // −1 light ↔ +1 dense
  f[0] += bx * 26 + (state.temp - 92) * 1.2 - (extractionYield - 20) * 1.4;
  f[1] += by * 28 + (state.pressure - 9) * 4 + milk.body * 0.5;
  f[2] += milk.sweet * 0.7 + (extractionYield - 18) * 1.6;
  f[3] += (extractionYield - 20) * 4.2 + (state.temp - 92) * 1.6 - milk.body * 0.4;
  f[4] += (state.temp - 88) * 1.4 - state.ice * 2.4 + (state.foam * 0.12);
  f[5] += bx * 18 - state.ice * 1.2;
  syrups.forEach(s => s.delta.forEach((d, i) => { f[i] += d * s.dose * 0.7; }));
  const flavour = f.map(v => clamp(Math.round(v), 0, 100));

  // --- economics & nutrition ---
  let price = 2.4 + bean.price * (state.shots * 0.55)
    + milk.price * (state.milkVol / 180)
    + vessel.price
    + syrups.reduce((a, s) => a + s.price * s.dose, 0)
    + state.ice * 0.05;
  price = Math.round(price * 100) / 100;

  const kcal = Math.round(
    (state.milkVol / 100) * milk.kcal100
    + syrups.reduce((a, s) => a + s.kcal * s.dose, 0)
    + state.shots * 2
  );

  const servedTemp = milk.id === 'none'
    ? state.temp - 12 - state.ice * 5
    : Math.round(lerp(state.steamTemp, state.temp, 0.28) - state.ice * 5.5);

  const brewSeconds = 4 + state.time + (milk.id === 'none' ? 0 : 14) + (state.ice ? 6 : 0);

  return {
    bean, milk, vessel, syrups,
    dose, liquid, iceVol, milkLiquid, foamVol, totalVol, fill, overflow,
    idealTime, extractionYield, channelRisk, quality, strength, caffeine,
    flavour, price, kcal, servedTemp, brewSeconds,
    crema: clamp((extractionYield - 15) * 9 + state.pressure * 3, 0, 100)
  };
}

/* ---------- persistence & share codes ---------- */

export function save() {
  try { localStorage.setItem(KEY, JSON.stringify(state)); return true; } catch { return false; }
}
export function load() {
  try {
    const raw = localStorage.getItem(KEY);
    if (!raw) return false;
    patch({ ...DEFAULT, ...JSON.parse(raw) }, 'load');
    return true;
  } catch { return false; }
}
export function encode() {
  return btoa(unescape(encodeURIComponent(JSON.stringify(state)))).replace(/=+$/, '');
}
export function decode(code) {
  try {
    const json = decodeURIComponent(escape(atob(code)));
    patch({ ...DEFAULT, ...JSON.parse(json) }, 'decode');
    return true;
  } catch { return false; }
}

export function randomize() {
  const pick = a => a[Math.floor(Math.random() * a.length)];
  const r = (a, b, s = 1) => Math.round((a + Math.random() * (b - a)) / s) * s;
  const syr = {};
  SYRUPS.filter(() => Math.random() < 0.3).slice(0, 2).forEach(s => { syr[s.id] = 1 + Math.floor(Math.random() * 2); });
  const milk = pick(MILKS);
  patch({
    ...state,
    bean: pick(BEANS).id,
    shots: r(1, 4),
    grind: r(10, 70),
    pressure: r(75, 110) / 10,
    temp: r(88, 96),
    time: r(20, 36),
    ratio: r(16, 30) / 10,
    milk: milk.id,
    milkVol: milk.id === 'none' ? 0 : r(60, 260, 10),
    foam: r(0, 70),
    steamTemp: r(56, 72),
    ice: Math.random() < 0.3 ? r(2, 7) : 0,
    vessel: pick(VESSELS).id,
    art: pick(['none', 'rosetta', 'heart', 'tulip', 'fractal']),
    bias: { x: Math.random(), y: Math.random() },
    syrups: syr
  }, 'random');
}
