/* CREMA CLUB // CRYO LAB — static data model */

export const FLAVORS = [
  {
    id: 'pistachio-crunch',
    img: 'assets/flavour-pistachio-crunch.png',
    hue: '#7E9455',
    index: '01',
    name: 'Pistachio Crunch',
    tag: 'Bronte D.O.P. · roasted 14m',
    blurb:
      'Sicilian bronte pistachio, milled at −6°C so the oils never break. Finished with caramelised shard and a whisper of fleur de sel.',
    accent: '#A8CE7C',
    accent2: '#5FE3B4',
    body: '#DDE9BF',
    stats: { sweetness: 46, chill: 82, density: 61, aroma: 74, crunch: 91 },
    temp: -14,
    kcal: 218,
    price: 7.5,
    notes: ['nutty', 'saline', 'toasted butter'],
    allergens: ['nuts', 'dairy'],
    batch: 'BR-4417'
  },
  {
    id: 'dark-matter',
    img: 'assets/flavour-dark-matter.png',
    hue: '#6B4126',
    index: '02',
    name: 'Dark Matter',
    tag: '78% Criollo · cryo-conched',
    blurb:
      'A chocolate so dense it bends the spoon light. Conched for nine hours, then shock-frozen into a mirror glaze that cracks like obsidian.',
    accent: '#C98B5B',
    accent2: '#FF9E5E',
    body: '#4B2A1B',
    stats: { sweetness: 38, chill: 94, density: 88, aroma: 81, crunch: 44 },
    temp: -18,
    kcal: 264,
    price: 8.0,
    notes: ['cacao nib', 'burnt orange', 'espresso'],
    allergens: ['dairy', 'soy'],
    batch: 'DM-0091'
  },
  {
    id: 'aurora-milk',
    img: 'assets/flavour-aurora-milk.png',
    hue: '#9C947F',
    index: '03',
    name: 'Aurora Milk',
    tag: 'Jersey cream · 48h culture',
    blurb:
      'Barely-there sweetness, cultured for two days until it turns faintly luminous. The house control sample — every other flavour is measured against it.',
    accent: '#8FD8F0',
    accent2: '#B8A6FF',
    body: '#EFF6FA',
    stats: { sweetness: 31, chill: 71, density: 42, aroma: 55, crunch: 12 },
    temp: -11,
    kcal: 176,
    price: 6.5,
    notes: ['clean cream', 'lactic', 'hay'],
    allergens: ['dairy'],
    batch: 'AM-1200'
  },
  {
    id: 'blood-orange-ion',
    img: 'assets/flavour-blood-orange-ion.png',
    hue: '#A8481F',
    index: '04',
    name: 'Blood Orange Ion',
    tag: 'Tarocco sorbetto · zero dairy',
    blurb:
      'Tarocco pressed at dawn, charged with a pinch of citric salt. Electric on the tongue, gone in nine seconds, remembered for a week.',
    accent: '#FF6B4A',
    accent2: '#FFB347',
    body: '#FF8A5B',
    stats: { sweetness: 63, chill: 88, density: 34, aroma: 92, crunch: 8 },
    temp: -16,
    kcal: 132,
    price: 7.0,
    notes: ['blood orange', 'citric spark', 'bitter peel'],
    allergens: [],
    batch: 'BO-7731'
  },
  {
    id: 'vanilla-null',
    img: 'assets/flavour-vanilla-null.png',
    hue: '#AE8A47',
    index: '05',
    name: 'Vanilla Null',
    tag: 'Tahitian pod · vacuum-steeped',
    blurb:
      'Two pods per litre, steeped under vacuum so nothing escapes. Named for what we removed, not what we added.',
    accent: '#E7C77B',
    accent2: '#FFE7B0',
    body: '#F6E7C4',
    stats: { sweetness: 54, chill: 68, density: 51, aroma: 88, crunch: 6 },
    temp: -12,
    kcal: 198,
    price: 6.8,
    notes: ['vanilla seed', 'custard', 'candied bark'],
    allergens: ['dairy', 'egg'],
    batch: 'VN-0002'
  },
  {
    id: 'matcha-static',
    img: 'assets/flavour-matcha-static.png',
    hue: '#5F7A55',
    index: '06',
    name: 'Matcha Static',
    tag: 'Uji ceremonial · stone-ground',
    blurb:
      'Ground on granite at 30 rpm to keep the heat out. Bitter, grassy, faintly humming — the only flavour we serve below −20°C.',
    accent: '#7FD1A6',
    accent2: '#C6F27E',
    body: '#9FC98A',
    stats: { sweetness: 29, chill: 97, density: 58, aroma: 79, crunch: 21 },
    temp: -21,
    kcal: 184,
    price: 7.8,
    notes: ['umami', 'green stem', 'white chocolate'],
    allergens: ['dairy'],
    batch: 'MS-3060'
  }
];

export const VESSELS = [
  { id: 'cone', label: 'Waffle Cone', price: 0.0, desc: 'Pressed in-house, 40s at 187°C.', cap: 4 },
  { id: 'cup', label: 'Cryo Cup', price: -0.4, desc: 'Double-walled, holds −18°C for 22 min.', cap: 3 },
  { id: 'tulip', label: 'Tulip Glass', price: 1.2, desc: 'Chilled borosilicate, for tasting flights.', cap: 3 },
  { id: 'slab', label: 'Cold Slab', price: 0.8, desc: 'Folded on granite at −24°C, served flat.', cap: 2 }
];

export const TOPPINGS = [
  { id: 'shard', label: 'Caramel Shard', price: 0.8, w: 'crunch' },
  { id: 'nib', label: 'Cacao Nib', price: 0.6, w: 'density' },
  { id: 'salt', label: 'Fleur de Sel', price: 0.3, w: 'aroma' },
  { id: 'gold', label: 'Edible Gold', price: 2.4, w: 'aroma' },
  { id: 'olive', label: 'Olive Oil Drip', price: 0.9, w: 'density' },
  { id: 'pearl', label: 'Frozen Pearls', price: 1.1, w: 'chill' },
  { id: 'espresso', label: 'Espresso Pull', price: 1.0, w: 'aroma' },
  { id: 'nitro', label: 'Nitro Dust', price: 1.6, w: 'chill' }
];

export const PROCESS = [
  {
    n: '01',
    title: 'Intake',
    kicker: 'Raw / 04:00',
    body: 'Milk arrives from two herds within 40km. Every drum is probed, logged and rejected above 4.1°C.',
    metric: ['Batch temp', '3.6°C']
  },
  {
    n: '02',
    title: 'Cryo-Conch',
    kicker: 'Shear / 06:30',
    body: 'Nine hours of low-shear conching under nitrogen. Ice crystals stay below 12 microns — that is the whole trick.',
    metric: ['Crystal size', '11.4 µm']
  },
  {
    n: '03',
    title: 'Flash Set',
    kicker: 'Shock / 15:00',
    body: 'A ninety-second drop to −34°C locks the structure before the fat has a chance to reorganise.',
    metric: ['Drop rate', '−0.37°C/s']
  },
  {
    n: '04',
    title: 'Service',
    kicker: 'Warm / 17:00',
    body: 'Tempered back to −13°C at the counter. Scooped, weighed to 92g, handed over in under eleven seconds.',
    metric: ['Hand-off', '10.6 s']
  }
];

export const LOCATIONS = [
  { id: 'lab-01', city: 'Lisbon', room: 'Cais do Sodré', x: 22, y: 58, status: 'OPEN', queue: 4, temp: -13.2 },
  { id: 'lab-02', city: 'Milan', room: 'Porta Venezia', x: 47, y: 44, status: 'OPEN', queue: 11, temp: -14.0 },
  { id: 'lab-03', city: 'Copenhagen', room: 'Refshaleøen', x: 53, y: 22, status: 'PREP', queue: 0, temp: -19.6 },
  { id: 'lab-04', city: 'Tokyo', room: 'Nakameguro', x: 84, y: 47, status: 'OPEN', queue: 26, temp: -12.8 },
  { id: 'lab-05', city: 'New York', room: 'Greenpoint', x: 12, y: 38, status: 'CLOSED', queue: 0, temp: -22.4 }
];

export const TICKER = [
  'BATCH BR-4417 SET · 11.4µm',
  'FREEZER 03 HOLDING −18.2°C',
  'PISTACHIO YIELD 96.4%',
  'NIGHT CONCH RUNNING · 6h12m LEFT',
  'CUP STOCK 1,240 UNITS',
  'AURORA MILK CULTURE DAY 2',
  'SLAB TEMP −24.1°C NOMINAL',
  'ORDER QUEUE 11 · AVG 42s'
];

export const NAV = [
  { id: 'hero', label: 'Home', n: '01' },
  { id: 'flavours', label: 'Flavours', n: '02' },
  { id: 'lab', label: 'Cold room', n: '03' },
  { id: 'build', label: 'Build a cone', n: '04' },
  { id: 'process', label: 'How it\'s made', n: '05' },
  { id: 'locations', label: 'Rooms', n: '06' },
  { id: 'visit', label: 'Visit', n: '07' }
];
