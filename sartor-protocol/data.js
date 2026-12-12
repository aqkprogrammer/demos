/* SARTOR — content model.
 *
 * Photography is credited in one place (PHOTOS) and referenced by key, so the
 * footer credit list and the in-page captions can never drift apart. */

export const PHOTOS = {
  hero: {
    src: 'https://upload.wikimedia.org/wikipedia/commons/thumb/8/8f/Ma%C3%9Fanzug_vom_Ma%C3%9Fschneider_in_der_Entstehung.jpg/1920px-Ma%C3%9Fanzug_vom_Ma%C3%9Fschneider_in_der_Entstehung.jpg',
    small: 'https://upload.wikimedia.org/wikipedia/commons/thumb/8/8f/Ma%C3%9Fanzug_vom_Ma%C3%9Fschneider_in_der_Entstehung.jpg/960px-Ma%C3%9Fanzug_vom_Ma%C3%9Fschneider_in_der_Entstehung.jpg',
    w: 1920, h: 1281,
    alt: 'A half-finished navy jacket on a dress form, its lapels still held by white basting stitches.',
    caption: 'A forepart at second baste — canvas set, lapels not yet pressed.',
    by: 'Sebastian Hoofs', license: 'CC BY-SA 4.0',
    href: 'https://commons.wikimedia.org/wiki/File:Ma%C3%9Fanzug_vom_Ma%C3%9Fschneider_in_der_Entstehung.jpg',
  },
  fitting: {
    src: 'https://upload.wikimedia.org/wikipedia/commons/thumb/d/d7/Bespoke_Tailor_is_taking_measurement.jpg/1280px-Bespoke_Tailor_is_taking_measurement.jpg',
    small: 'https://upload.wikimedia.org/wikipedia/commons/thumb/d/d7/Bespoke_Tailor_is_taking_measurement.jpg/960px-Bespoke_Tailor_is_taking_measurement.jpg',
    w: 1280, h: 854,
    alt: 'A tailor taking a chest measurement over a striped shirt with a yellow tape.',
    caption: 'Chest, taken over the shirt. The tape is never pulled tight.',
    by: 'Sebastian Hoofs', license: 'CC BY-SA 4.0',
    href: 'https://commons.wikimedia.org/wiki/File:Bespoke_Tailor_is_taking_measurement.jpg',
  },
  bench: {
    src: 'https://upload.wikimedia.org/wikipedia/commons/thumb/7/71/Dresden_-_Tailor_at_work_-_2606.jpg/1280px-Dresden_-_Tailor_at_work_-_2606.jpg',
    small: 'https://upload.wikimedia.org/wikipedia/commons/thumb/7/71/Dresden_-_Tailor_at_work_-_2606.jpg/960px-Dresden_-_Tailor_at_work_-_2606.jpg',
    w: 1280, h: 854,
    alt: 'A tailor sitting at a long workbench, hand-sewing a dark garment in a daylit workroom.',
    caption: 'Bench 07, mid-morning. Shears, chalk, and a pot of cold coffee.',
    by: 'Jorge Royan', license: 'CC BY-SA 3.0',
    href: 'https://commons.wikimedia.org/wiki/File:Dresden_-_Tailor_at_work_-_2606.jpg',
  },
  houndstooth: {
    src: 'https://cdn.stocksnap.io/img-thumbs/960w/FJKO0JXTHV.jpg', w: 960, h: 640,
    alt: 'Close-up of brown and black houndstooth wool with a folded sleeve edge.',
    by: 'Seacoast Sage', license: 'CC0', href: 'https://stocksnap.io/photo/FJKO0JXTHV',
  },
  tweedButtons: {
    src: 'https://cdn.stocksnap.io/img-thumbs/960w/IAEXJXGTXE.jpg', w: 960, h: 640,
    alt: 'Four horn buttons stitched close together on the cuff of a flecked tweed jacket.',
    by: 'Seacoast Sage', license: 'CC0', href: 'https://stocksnap.io/photo/IAEXJXGTXE',
  },
  swatches: {
    src: 'https://cdn.stocksnap.io/img-thumbs/960w/NGJT5MY0VE.jpg', w: 960, h: 640,
    alt: 'A stack of wool swatches — houndstooth, pink flannel, tartan and check.',
    caption: 'This season’s bunch. Forty-one cloths, eleven of them ours.',
    by: 'Seacoast Sage', license: 'CC0', href: 'https://stocksnap.io/photo/NGJT5MY0VE',
  },
  paleCloth: {
    src: 'https://cdn.stocksnap.io/img-thumbs/960w/GAIMVKKE48.jpg', w: 960, h: 640,
    alt: 'Pale ice-blue cloth with a raised, curved quilted pattern.',
    by: 'Kristin Hardwick', license: 'CC0', href: 'https://stocksnap.io/photo/GAIMVKKE48',
  },
  harris: {
    src: 'https://upload.wikimedia.org/wikipedia/commons/thumb/b/ba/Harris_Tweed_Macro_photography.jpg/960px-Harris_Tweed_Macro_photography.jpg',
    w: 960, h: 838,
    alt: 'Extreme close-up of Harris tweed, showing flecks of yellow, red and blue in grey wool.',
    by: 'Harris Tweed macro, Wikimedia Commons', license: 'CC0',
    href: 'https://commons.wikimedia.org/wiki/File:Harris_Tweed_Macro_photography.jpg',
  },
};

export const PARTS = [
  { id: 'lining',    code: 'LN-00', name: 'Bemberg Lining',   dx:    0, dy:    0, dz: -140, rot:  0, spec: 'CUPRO / 42 GSM',      note: 'Breathable cupro shell. Laser-bonded seams, zero pucker.' },
  { id: 'back',      code: 'BK-01', name: 'Back Panel',       dx:    0, dy:   18, dz: -100, rot:  0, spec: 'PANEL / SINGLE VENT', note: 'One-piece back, drafted from a 12-point posture scan.' },
  { id: 'front-l',   code: 'FL-02', name: 'Forepart · Left',  dx:  -92, dy:    0, dz:   40, rot: -5, spec: 'CANVAS / FLOATING',   note: 'Floating horsehair canvas. Never fused, never fails.' },
  { id: 'front-r',   code: 'FR-03', name: 'Forepart · Right', dx:   92, dy:    0, dz:   40, rot:  5, spec: 'CANVAS / FLOATING',   note: 'Mirrored forepart, pad-stitched by hand at 9 spi.' },
  { id: 'lapel-l',   code: 'LP-04', name: 'Lapel · Left',     dx: -156, dy:  -52, dz:  110, rot:-14, spec: 'NOTCH / 88 MM',       note: 'Belly-curved notch, rolled to the top button.' },
  { id: 'lapel-r',   code: 'LP-05', name: 'Lapel · Right',    dx:  156, dy:  -52, dz:  110, rot: 14, spec: 'NOTCH / 88 MM',       note: 'Buttonhole cut open, silk gimp, milanese finish.' },
  { id: 'collar',    code: 'CL-06', name: 'Collar Stand',     dx:    0, dy: -104, dz:  150, rot:  0, spec: 'MELTON / 3 MM',       note: 'Felted melton undercollar, hand-set to the neck line.' },
  { id: 'sleeve-l',  code: 'SL-07', name: 'Sleeve · Left',    dx: -206, dy:   16, dz:   10, rot:-10, spec: 'TWO-PIECE / 640 MM',  note: 'Two-piece sleeve with forward pitch for the drawing arm.' },
  { id: 'sleeve-r',  code: 'SR-08', name: 'Sleeve · Right',   dx:  206, dy:   16, dz:   10, rot: 10, spec: 'TWO-PIECE / 638 MM',  note: 'Set by hand — 4 mm of ease eased into the crown.' },
  { id: 'cuff-l',    code: 'CF-09', name: 'Cuff · Left',      dx: -232, dy:   76, dz:  120, rot:-18, spec: '4 BUTTON / SURGEON',  note: 'Working surgeon cuff. Four horn buttons, kissing.' },
  { id: 'cuff-r',    code: 'CF-10', name: 'Cuff · Right',     dx:  232, dy:   76, dz:  120, rot: 18, spec: '4 BUTTON / SURGEON',  note: 'Mitred vent, hand-felled lining, 1.5 mm turnback.' },
  { id: 'pocket-l',  code: 'PK-11', name: 'Hip Pocket · L',   dx: -112, dy:   96, dz:  160, rot: -8, spec: 'JETTED / FLAP',       note: 'Jetted pocket with slanted flap, cut on the grain.' },
  { id: 'pocket-r',  code: 'PK-12', name: 'Hip Pocket · R',   dx:  112, dy:   96, dz:  160, rot:  8, spec: 'JETTED / FLAP',       note: 'Bar-tacked corners. Rated 40 000 open cycles.' },
  { id: 'chest',     code: 'CH-13', name: 'Barchetta Welt',   dx:  -70, dy:  -20, dz:  190, rot: -6, spec: 'BOAT / 108 MM',       note: 'Barchetta welt — the curve is drawn, not stamped.' },
  { id: 'buttons',   code: 'BT-14', name: 'Button Stance',    dx:   44, dy:   60, dz:  210, rot:  0, spec: 'HORN / 22 L',         note: 'Corozo-horn composite, indexed to the natural waist.' },
];

/* Cloth colours are dyed-wool tones, not screen colours: the weave render and
 * the technical plate both read from these. */
export const CLOTHS = [
  { id: 'nebula',   name: 'Midnight Nebula', mill: 'Vitale Barberis',  weave: 'twill',       hex: '#232c42', warp: '#38445f', weft: '#161d2c', weight: 310, luster: 62, drape: 78, structure: 71, thermal: 44, price: 6400 },
  { id: 'graphite', name: 'Graphite Ash',    mill: 'Loro Piana',       weave: 'herringbone', hex: '#33353a', warp: '#4a4d54', weft: '#202226', weight: 280, luster: 48, drape: 84, structure: 63, thermal: 38, price: 7250 },
  { id: 'oxide',    name: 'Oxide Gold',      mill: 'Dormeuil',         weave: 'birdseye',    hex: '#6d5628', warp: '#97783c', weft: '#463719', weight: 340, luster: 88, drape: 61, structure: 82, thermal: 57, price: 9100 },
  { id: 'ion',      name: 'Ion White',       mill: 'Holland & Sherry', weave: 'plain',       hex: '#cfd2d6', warp: '#eceef1', weft: '#a9adb4', weight: 250, luster: 74, drape: 88, structure: 49, thermal: 22, price: 8300 },
  { id: 'vanta',    name: 'Vanta 04',        mill: 'Scabal Nocturne',  weave: 'hopsack',     hex: '#16181c', warp: '#282c33', weft: '#0b0c0f', weight: 365, luster: 31, drape: 55, structure: 94, thermal: 68, price: 11800 },
];

export const LAPELS = [
  { id: 'notch', name: 'Notch',  width: 88,  delta:    0, structure:  0, luster:  0 },
  { id: 'peak',  name: 'Peak',   width: 104, delta:  850, structure:  8, luster:  6 },
  { id: 'shawl', name: 'Shawl',  width: 96,  delta: 1200, structure: -6, luster: 14 },
];

export const VENTS = [
  { id: 'single', name: 'Single', delta: 0 },
  { id: 'double', name: 'Double', delta: 420 },
  { id: 'none',   name: 'None',   delta: -180 },
];

/* Lining silks, in the dye names the mill uses. */
export const ACCENTS = [
  { id: 'brass',   name: 'Brass',   hex: '#7d5f33', tint: '#f0e7d8' },
  { id: 'oxblood', name: 'Oxblood', hex: '#7c3b34', tint: '#f3e2df' },
  { id: 'indigo',  name: 'Indigo',  hex: '#2f4157', tint: '#dfe6ef' },
  { id: 'moss',    name: 'Moss',    hex: '#4a5a3c', tint: '#e4e9dd' },
];

export const COLLECTION = [
  { id: 'C-01', name: 'The Meridian',  line: 'Double / DB 6×2',  cloth: 'Midnight Nebula', hours: 84, units: '12 / 12', tag: 'Archive', photo: 'houndstooth', swatch: 'From the bunch — brown houndstooth', note: 'The house block. Straight shoulder, closed quarters, nothing to prove.' },
  { id: 'C-02', name: 'The Nocturne',  line: 'Dinner / Shawl',   cloth: 'Vanta 04',        hours: 96, units: '04 / 08', tag: 'In work', photo: 'harris',      swatch: 'From the bunch — Harris tweed, flecked', note: 'Cut for candlelight. Grosgrain facing, no vent, one button.' },
  { id: 'C-03', name: 'The Cartogram', line: 'Sport / 3 Roll 2', cloth: 'Graphite Ash',    hours: 72, units: '09 / 20', tag: 'In work', photo: 'tweedButtons', swatch: 'From the bunch — flecked tweed, horn buttons', note: 'Soft shoulder, patch pockets, the jacket you actually wear.' },
  { id: 'C-04', name: 'The Halcyon',   line: 'Summer / Unlined', cloth: 'Ion White',       hours: 58, units: '02 / 06', tag: 'Low',     photo: 'paleCloth',   swatch: 'From the bunch — pale summer cloth', note: 'Unlined and quarter-canvassed, finished at 240 grams.' },
];

export const METRICS = [
  { id: 'chest',  name: 'Chest',    unit: 'cm', min: 84,  max: 132, value: 102 },
  { id: 'waist',  name: 'Waist',    unit: 'cm', min: 68,  max: 128, value: 88  },
  { id: 'sleeve', name: 'Sleeve',   unit: 'cm', min: 54,  max: 74,  value: 64  },
  { id: 'height', name: 'Stature',  unit: 'cm', min: 152, max: 205, value: 181 },
  { id: 'drop',   name: 'Shoulder', unit: 'cm', min: 38,  max: 56,  value: 47  },
];

/* Replaces the old scrolling ticker: four facts, stated once. */
export const FACTS = [
  { k: 'Founded',        v: '1992',       note: 'Nocturne District, since the first bench' },
  { k: 'Hours a jacket', v: '84',         note: 'Cut, basted, fitted, finished by hand' },
  { k: 'Fittings',       v: 'Three',      note: 'Baste, forward, finish — included' },
  { k: 'Stitch rate',    v: '9 per inch', note: 'Pad-stitched lapels and canvas' },
];
