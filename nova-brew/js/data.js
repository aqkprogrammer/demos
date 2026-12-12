/* NOVA BREW — catalogue of synthesis materials.
   Flavour vectors are 6-axis: [acidity, body, sweet, bitter, aroma, fruit] 0..100 */

export const AXES = ['ACIDITY', 'BODY', 'SWEET', 'BITTER', 'AROMA', 'FRUIT'];

export const BEANS = [
  {
    id: 'orion',
    code: 'OR-114',
    name: 'ORION HIGHLAND',
    origin: 'Terrace 9 · Orion Belt',
    roast: 'LIGHT',
    altitude: 2140,
    density: 0.74,
    caffeine: 78,
    price: 4.2,
    hue: 28,
    color: '#c98a3f',
    notes: ['JASMINE', 'BERGAMOT', 'WHITE PEACH'],
    flavour: [88, 34, 62, 22, 90, 84],
    blurb: 'Cultivated under filtered starlight. Volatile, floral, aggressively bright.'
  },
  {
    id: 'ceres',
    code: 'CE-207',
    name: 'CERES DEEP',
    origin: 'Hydro Vault 4 · Ceres',
    roast: 'MEDIUM',
    altitude: 1620,
    density: 0.81,
    caffeine: 92,
    price: 3.6,
    hue: 22,
    color: '#a9663a',
    notes: ['CARAMEL', 'ROASTED PECAN', 'MILK COCOA'],
    flavour: [48, 72, 80, 44, 60, 34],
    blurb: 'The dependable workhorse. Sugars caramelise into a thick, syrupy core.'
  },
  {
    id: 'vulcan',
    code: 'VU-901',
    name: 'VULCAN RIFT',
    origin: 'Magma Shelf · Vulcan II',
    roast: 'DARK',
    altitude: 980,
    density: 0.93,
    caffeine: 104,
    price: 4.8,
    hue: 14,
    color: '#6f3a22',
    notes: ['BLACK CEDAR', 'TOBACCO ASH', 'BITTER ORANGE'],
    flavour: [26, 96, 38, 88, 54, 18],
    blurb: 'Geothermally cured. Enormous body, low acid, unapologetically dark.'
  },
  {
    id: 'helios',
    code: 'HE-330',
    name: 'HELIOS PRIME',
    origin: 'Solar Ridge · Helios',
    roast: 'LIGHT-MED',
    altitude: 2380,
    density: 0.70,
    caffeine: 86,
    price: 5.4,
    hue: 34,
    color: '#e0a24a',
    notes: ['BLACKCURRANT', 'GRAPEFRUIT', 'CANE SUGAR'],
    flavour: [95, 42, 74, 18, 82, 96],
    blurb: 'Competition lot. Electric fruit intensity — treat the extraction gently.'
  },
  {
    id: 'titan',
    code: 'TI-050',
    name: 'TITAN FROST',
    origin: 'Cryo Dome 12 · Titan',
    roast: 'MEDIUM',
    altitude: 1310,
    density: 0.86,
    caffeine: 8,
    price: 3.9,
    hue: 18,
    color: '#8a5a3c',
    notes: ['DARK COCOA', 'MALT', 'HAZEL SKIN'],
    flavour: [38, 68, 70, 50, 46, 26],
    blurb: 'Cryo-decaffeinated at 4 Kelvin. Structure preserved, stimulant stripped.'
  }
];

export const MILKS = [
  { id: 'none',   name: 'NONE / BLACK', short: 'BLK', price: 0,    kcal100: 0,  fat: 0,   foam: 0.0, color: '#00000000', sweet: 0,  body: 0 },
  { id: 'whole',  name: 'WHOLE BOVINE', short: 'WHL', price: 0.4,  kcal100: 64, fat: 3.6, foam: 0.92, color: '#f6ead6', sweet: 14, body: 26 },
  { id: 'oat',    name: 'OAT / BARISTA', short: 'OAT', price: 0.7, kcal100: 59, fat: 3.0, foam: 0.88, color: '#f0e2cb', sweet: 20, body: 22 },
  { id: 'almond', name: 'ALMOND FILTRATE', short: 'ALM', price: 0.7, kcal100: 24, fat: 1.1, foam: 0.55, color: '#f3e8da', sweet: 8,  body: 10 },
  { id: 'soy',    name: 'SOY ISOLATE', short: 'SOY', price: 0.6,  kcal100: 43, fat: 1.8, foam: 0.72, color: '#f2e6d2', sweet: 12, body: 16 },
  { id: 'breve',  name: 'BREVE / HALF-CREAM', short: 'BRV', price: 1.1, kcal100: 130, fat: 11.5, foam: 0.80, color: '#fbf1e2', sweet: 16, body: 40 },
  { id: 'cryo',   name: 'CRYO-LACTIC v3', short: 'CRY', price: 1.6, kcal100: 38, fat: 2.2, foam: 1.00, color: '#e7f3ff', sweet: 10, body: 20 }
];

export const SYRUPS = [
  { id: 'vanilla',  name: 'VANILLA NEBULA',  price: 0.5, kcal: 22, color: '#ffd9a0', delta: [0, 4, 26, -4, 18, 2] },
  { id: 'hazel',    name: 'HAZELNUT ORBIT',  price: 0.5, kcal: 24, color: '#d9a066', delta: [-2, 10, 22, 2, 20, 0] },
  { id: 'caramel',  name: 'CARAMEL FLUX',    price: 0.6, kcal: 28, color: '#e39a3c', delta: [-4, 12, 34, 4, 12, 0] },
  { id: 'cocoa',    name: 'DARK MATTER COCOA', price: 0.7, kcal: 30, color: '#7b4a2e', delta: [-6, 20, 18, 22, 10, -4] },
  { id: 'lavender', name: 'LAVENDER ION',    price: 0.8, kcal: 18, color: '#b79aff', delta: [8, -4, 16, 0, 30, 10] },
  { id: 'saline',   name: 'SALTED PLASMA',   price: 0.4, kcal: 4,  color: '#8fd8e6', delta: [10, 6, 8, -14, 6, 6] }
];

export const VESSELS = [
  { id: 'demi',  name: 'DEMI CORE',  cap: 110, price: 0,   w: 0.62, h: 0.60, taper: 0.74 },
  { id: 'core',  name: 'STANDARD CORE', cap: 260, price: 0.4, w: 0.78, h: 0.80, taper: 0.80 },
  { id: 'void',  name: 'VOID CLASS', cap: 380, price: 0.8, w: 0.88, h: 0.94, taper: 0.86 },
  { id: 'titan', name: 'TITAN HOLD', cap: 500, price: 1.3, w: 1.00, h: 1.00, taper: 0.90 }
];

export const ART = [
  { id: 'none',    name: 'NONE' },
  { id: 'rosetta', name: 'ROSETTA' },
  { id: 'heart',   name: 'HEART' },
  { id: 'tulip',   name: 'TULIP' },
  { id: 'fractal', name: 'FRACTAL SIGIL' }
];

export const PRESETS = [
  {
    id: 'purist', name: 'ESPRESSO PURIST', hint: 'Two shots. Nothing else. No apologies.',
    patch: { bean: 'vulcan', shots: 2, grind: 22, pressure: 9.0, temp: 93, time: 27, ratio: 2.0,
             milk: 'none', milkVol: 0, foam: 0, steamTemp: 62, ice: 0, vessel: 'demi',
             art: 'none', bias: { x: 0.42, y: 0.72 }, syrups: {} }
  },
  {
    id: 'nova', name: 'NOVA LATTE', hint: 'Silk microfoam over a caramel-forward core.',
    patch: { bean: 'ceres', shots: 2, grind: 30, pressure: 9.0, temp: 92, time: 28, ratio: 2.2,
             milk: 'oat', milkVol: 180, foam: 34, steamTemp: 65, ice: 0, vessel: 'core',
             art: 'rosetta', bias: { x: 0.5, y: 0.58 }, syrups: { vanilla: 1 } }
  },
  {
    id: 'cryo', name: 'CRYO SHAKE', hint: 'Sub-zero. Fruit-forward. Built for orbit.',
    patch: { bean: 'helios', shots: 3, grind: 44, pressure: 8.2, temp: 89, time: 24, ratio: 2.6,
             milk: 'cryo', milkVol: 150, foam: 18, steamTemp: 56, ice: 6, vessel: 'void',
             art: 'none', bias: { x: 0.74, y: 0.34 }, syrups: { saline: 1, vanilla: 1 } }
  },
  {
    id: 'flare', name: 'SOLAR FLARE', hint: 'Maximum aromatics, floral top-end, long finish.',
    patch: { bean: 'orion', shots: 2, grind: 18, pressure: 10.4, temp: 95, time: 32, ratio: 1.8,
             milk: 'almond', milkVol: 90, foam: 46, steamTemp: 68, ice: 0, vessel: 'core',
             art: 'tulip', bias: { x: 0.80, y: 0.44 }, syrups: { lavender: 2 } }
  },
  {
    id: 'midnight', name: 'MIDNIGHT PROTOCOL', hint: 'Decaf, dense, cocoa-heavy. Sleep intact.',
    patch: { bean: 'titan', shots: 3, grind: 26, pressure: 9.6, temp: 91, time: 30, ratio: 2.1,
             milk: 'breve', milkVol: 210, foam: 58, steamTemp: 70, ice: 0, vessel: 'titan',
             art: 'fractal', bias: { x: 0.34, y: 0.80 }, syrups: { cocoa: 2, caramel: 1 } }
  }
];

export const BOOT_LINES = [
  'nova://core — handshake ok',
  'thermal loop ................ nominal',
  'group head pressure ......... armed',
  'bean silo integrity ......... 5/5 sealed',
  'cryo-lactic line ............ purged',
  'holo-stage calibration ...... 0.02mm drift',
  'operator profile ............ GUEST-0x7F',
  'SYNTHESIS DECK READY'
];

export const byId = (list, id) => list.find(x => x.id === id) || list[0];
