/* ===============================================================
   Orbit Cards — card data, formatters and shared SVG assets.
   Every value here is fictional demo data.
   =============================================================== */

const CARDS = [
  {
    id: 'obsidian', name: 'Obsidian', tier: 'Platinum', issuer: 'Orbit Financial', network: 'Nova',
    art: 'circuit', c1: '#454b5c', c2: '#07080d', fg: '#ffffff',
    holder: 'A. Q. Khan', number: '4218 8830 5512 9047', exp: '09/29', cvv: '441',
    balance: 2841.55, limit: 25000, points: 148210, apr: '17.9%',
    perks: ['4x dining', 'Airport lounge', '24/7 concierge'],
    spend: [62, 48, 71, 55, 83, 44, 96, 61, 78, 52, 88, 74],
    categories: [['Dining', 38], ['Travel', 27], ['Shopping', 21], ['Other', 14]],
    tx: [
      { m: 'Nocturne Bar',   c: 'Dining',    a: -84.20,  d: 'Today' },
      { m: 'Vantage Air',    c: 'Travel',    a: -612.00, d: 'Yesterday' },
      { m: 'Payment received', c: 'Transfer', a: 1200.00, d: '3 Aug' },
      { m: 'Helio Fuel',     c: 'Transport', a: -71.35,  d: '2 Aug' },
      { m: 'Kilo Studio',    c: 'Services',  a: -128.00, d: '1 Aug' },
    ],
  },
  {
    id: 'aurora', name: 'Aurora', tier: 'Signature', issuer: 'Orbit Financial', network: 'Nova',
    art: 'aurora', c1: '#9d7dff', c2: '#281a70', fg: '#ffffff',
    holder: 'M. Lindqvist', number: '4931 2204 7718 7702', exp: '04/28', cvv: '207',
    balance: 1190.08, limit: 15000, points: 62480, apr: '19.4%',
    perks: ['3x travel', 'No FX fees', 'Trip cover'],
    spend: [40, 58, 36, 64, 49, 72, 38, 55, 67, 41, 59, 46],
    categories: [['Travel', 44], ['Dining', 22], ['Shopping', 19], ['Other', 15]],
    tx: [
      { m: 'Meridian Hotel', c: 'Travel',   a: -318.90, d: 'Today' },
      { m: 'Kite Coffee',    c: 'Dining',   a: -6.40,   d: 'Today' },
      { m: 'Lumen Books',    c: 'Shopping', a: -42.00,  d: '4 Aug' },
      { m: 'Refund · Halo',  c: 'Shopping', a: 89.99,   d: '1 Aug' },
      { m: 'Transit Pass',   c: 'Transport', a: -60.00, d: '31 Jul' },
    ],
  },
  {
    id: 'ember', name: 'Ember', tier: 'Rewards', issuer: 'Orbit Financial', network: 'Nova',
    art: 'waves', c1: '#ff9160', c2: '#a51e5c', fg: '#ffffff',
    holder: 'D. Okonkwo', number: '5312 6640 9028 1155', exp: '11/27', cvv: '918',
    balance: 620.44, limit: 8000, points: 28940, apr: '21.2%',
    perks: ['5% groceries', 'Cash back', 'Extended warranty'],
    spend: [28, 34, 22, 45, 31, 39, 27, 52, 33, 44, 29, 37],
    categories: [['Groceries', 41], ['Dining', 24], ['Health', 18], ['Other', 17]],
    tx: [
      { m: 'Grove Market',  c: 'Groceries', a: -112.75, d: 'Today' },
      { m: 'Pulse Fitness', c: 'Health',    a: -39.00,  d: '5 Aug' },
      { m: 'Cinder Pizza',  c: 'Dining',    a: -27.60,  d: '5 Aug' },
      { m: 'Payment received', c: 'Transfer', a: 400.00, d: '2 Aug' },
      { m: 'Bloom Florist', c: 'Shopping',  a: -54.00,  d: '30 Jul' },
    ],
  },
  {
    id: 'verdant', name: 'Verdant', tier: 'Everyday', issuer: 'Orbit Financial', network: 'Nova',
    art: 'mesh', c1: '#5ef2c2', c2: '#07605c', fg: '#032b28',
    holder: 'S. Alvarez', number: '4477 1092 6634 3390', exp: '02/30', cvv: '336',
    balance: 318.20, limit: 6000, points: 12060, apr: '16.5%',
    perks: ['2% everything', 'No annual fee', 'Round-ups'],
    spend: [18, 26, 21, 30, 24, 19, 33, 27, 22, 35, 25, 29],
    categories: [['Groceries', 34], ['Transport', 26], ['Services', 22], ['Other', 18]],
    tx: [
      { m: 'Tidal Transit', c: 'Transport', a: -3.20,  d: 'Today' },
      { m: 'Fern & Co.',    c: 'Groceries', a: -58.10, d: 'Yesterday' },
      { m: 'Orbit Savings', c: 'Transfer',  a: -50.00, d: '4 Aug' },
      { m: 'Quill Print',   c: 'Services',  a: -14.99, d: '3 Aug' },
      { m: 'Nine Yards',    c: 'Shopping',  a: -22.40, d: '2 Aug' },
    ],
  },
  {
    id: 'glacier', name: 'Glacier', tier: 'Reserve', issuer: 'Orbit Private', network: 'Nova',
    art: 'mesh', c1: '#f7faff', c2: '#a9b6d3', fg: '#101423',
    holder: 'R. Tanaka', number: '4008 5521 7340 8846', exp: '07/29', cvv: '672',
    balance: 9420.00, limit: 50000, points: 301500, apr: '15.9%',
    perks: ['Unlimited lounge', 'Private banking', 'Global concierge'],
    spend: [88, 102, 76, 94, 121, 83, 110, 97, 132, 86, 105, 118],
    categories: [['Shopping', 36], ['Travel', 31], ['Dining', 20], ['Other', 13]],
    tx: [
      { m: 'Atlas Gallery',  c: 'Shopping', a: -2450.00, d: 'Today' },
      { m: 'Solstice Wines', c: 'Dining',   a: -388.00,  d: '6 Aug' },
      { m: 'Payment received', c: 'Transfer', a: 5000.00, d: '4 Aug' },
      { m: 'Vantage Air',    c: 'Travel',   a: -1740.00, d: '30 Jul' },
      { m: 'Sable Tailors',  c: 'Shopping', a: -960.00,  d: '28 Jul' },
    ],
  },
  {
    id: 'midnight', name: 'Midnight', tier: 'Travel', issuer: 'Orbit Financial', network: 'Nova',
    art: 'circuit', c1: '#4a6cff', c2: '#040b2c', fg: '#ffffff',
    holder: 'J. Moreau', number: '4590 3317 8802 2074', exp: '05/28', cvv: '514',
    balance: 2065.90, limit: 18000, points: 88300, apr: '18.2%',
    perks: ['3x flights', 'Free checked bag', 'Priority boarding'],
    spend: [55, 41, 68, 39, 74, 58, 46, 81, 52, 63, 49, 70],
    categories: [['Travel', 52], ['Transport', 21], ['Dining', 16], ['Other', 11]],
    tx: [
      { m: 'Vantage Air',   c: 'Travel',    a: -845.00, d: 'Yesterday' },
      { m: 'Terminal Nine', c: 'Dining',    a: -22.40,  d: 'Yesterday' },
      { m: 'Rail Union',    c: 'Transport', a: -96.00,  d: '3 Aug' },
      { m: 'Payment received', c: 'Transfer', a: 900.00, d: '1 Aug' },
      { m: 'Harbor Stay',   c: 'Travel',    a: -410.00, d: '29 Jul' },
    ],
  },
  {
    id: 'rosewood', name: 'Rosewood', tier: 'Private', issuer: 'Orbit Private', network: 'Nova',
    art: 'aurora', c1: '#ffc2d1', c2: '#96375e', fg: '#3a0f20',
    holder: 'E. Bianchi', number: '5199 4470 2286 6621', exp: '12/29', cvv: '803',
    balance: 4180.75, limit: 30000, points: 176400, apr: '17.1%',
    perks: ['Fine dining', 'Event access', 'Personal shopper'],
    spend: [72, 66, 91, 58, 77, 84, 63, 99, 70, 88, 61, 93],
    categories: [['Dining', 33], ['Shopping', 30], ['Leisure', 22], ['Other', 15]],
    tx: [
      { m: 'Maison Vert',  c: 'Dining',   a: -276.00, d: 'Today' },
      { m: 'Aria Theatre', c: 'Leisure',  a: -180.00, d: '5 Aug' },
      { m: 'Silk & Stone', c: 'Shopping', a: -640.00, d: '4 Aug' },
      { m: 'Payment received', c: 'Transfer', a: 2000.00, d: '2 Aug' },
      { m: 'Verre Atelier', c: 'Shopping', a: -318.00, d: '31 Jul' },
    ],
  },
  {
    id: 'copper', name: 'Copper', tier: 'Business', issuer: 'Orbit Business', network: 'Nova',
    art: 'waves', c1: '#f6c389', c2: '#763a12', fg: '#2b1509',
    holder: 'N. Haddad', number: '4726 8815 3390 9508', exp: '08/31', cvv: '129',
    balance: 7310.30, limit: 40000, points: 94750, apr: '20.0%',
    perks: ['2x supplies', 'Expense export', 'Team cards'],
    spend: [96, 78, 112, 88, 104, 71, 127, 93, 86, 119, 82, 108],
    categories: [['Services', 45], ['Shopping', 24], ['Travel', 18], ['Other', 13]],
    tx: [
      { m: 'Cloud Compute', c: 'Services', a: -1290.00, d: 'Today' },
      { m: 'Depot Supply',  c: 'Shopping', a: -412.55,  d: 'Yesterday' },
      { m: 'Payroll',       c: 'Transfer', a: -3800.00, d: '1 Aug' },
      { m: 'Client · Vale', c: 'Transfer', a: 6500.00,  d: '1 Aug' },
      { m: 'Foundry Legal', c: 'Services', a: -740.00,  d: '28 Jul' },
    ],
  },
];

/* category -> hue, used by the activity list and the donut */
const CATEGORY_HUE = {
  Dining: 18, Travel: 214, Shopping: 288, Transfer: 152, Transport: 190,
  Groceries: 96, Health: 340, Leisure: 268, Services: 44, Other: 232,
};

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

const ASSETS = {
  chip: '<svg class="chip" viewBox="0 0 40 32" aria-hidden="true">' +
    '<defs><linearGradient id="chipG" x1="0" y1="0" x2="1" y2="1">' +
    '<stop offset="0" stop-color="#f9ecc0"/><stop offset=".45" stop-color="#d4ab5e"/>' +
    '<stop offset=".7" stop-color="#fff8dd"/><stop offset="1" stop-color="#b1832f"/>' +
    '</linearGradient></defs>' +
    '<rect width="40" height="32" rx="5" fill="url(#chipG)"/>' +
    '<g stroke="rgba(88,60,18,.55)" stroke-width="1.3" fill="none">' +
    '<path d="M0 11h11M29 11h11M0 21h11M29 21h11M14.5 0v4M25.5 0v4M14.5 28v4M25.5 28v4"/>' +
    '<rect x="11" y="8" width="18" height="16" rx="3"/><path d="M20 8v16"/></g></svg>',

  wave: '<svg class="wave" viewBox="0 0 20 24" fill="none" stroke="currentColor" stroke-width="2" ' +
    'stroke-linecap="round" aria-hidden="true">' +
    '<path d="M3 7a10 10 0 0 1 0 10M9 4.5a15 15 0 0 1 0 15M15 2a20 20 0 0 1 0 20"/></svg>',
};

/** '4218 8830 5512 9047' -> '•••• •••• •••• 9047', or fully masked. */
function maskNumber(number, full) {
  const groups = number.split(' ');
  return groups.map((g, i) => (!full && i === groups.length - 1 ? g : '••••')).join(' ');
}

const money = (n, dp = 2) =>
  (n < 0 ? '-' : '') + '$' + Math.abs(n).toLocaleString('en-US', { minimumFractionDigits: dp, maximumFractionDigits: dp });

const compact = (n) => n.toLocaleString('en-US');
