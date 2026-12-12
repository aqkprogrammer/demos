/* fixtures.js — every fixture is drawn procedurally as SVG so it can genuinely emit light.
   Each builder returns { room, body, light }:
     room  → architecture behind the fixture (ceiling lines, table tops)
     body  → the object itself, as seen with the lights off
     light → everything that only exists when it is switched on (screen-blended) */

const SPECK = {};

function rng(seed) {
  let s = (seed * 9301 + 49297) >>> 0;
  return () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; };
}

function seedOf(id) {
  let n = 7;
  for (let i = 0; i < id.length; i++) n = (n * 31 + id.charCodeAt(i)) >>> 0;
  return n;
}

/* --- shared gradient library, one set per scene ------------------------- */
function sceneDefs(u, p) {
  const metal = (p && p.metal) || '#9a938a';
  return `<defs>
    <linearGradient id="wallsh-${u}" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0" stop-color="#000" stop-opacity=".07"/>
      <stop offset=".42" stop-color="#000" stop-opacity="0"/>
      <stop offset="1" stop-color="#000" stop-opacity=".17"/>
    </linearGradient>
    <radialGradient id="wallkey-${u}" cx="44%" cy="24%" r="80%">
      <stop offset="0" stop-color="#fff" stop-opacity=".17"/>
      <stop offset=".5" stop-color="#fff" stop-opacity=".04"/>
      <stop offset="1" stop-color="#fff" stop-opacity="0"/>
    </radialGradient>
    <radialGradient id="cast-${u}" cx="50%" cy="50%" r="50%">
      <stop offset="0" stop-color="#3a2f24" stop-opacity=".30"/>
      <stop offset=".55" stop-color="#3a2f24" stop-opacity=".12"/>
      <stop offset="1" stop-color="#3a2f24" stop-opacity="0"/>
    </radialGradient>
    <linearGradient id="metal-${u}" x1="0" y1="0" x2="1" y2="0">
      <stop offset="0"   stop-color="${metal}" stop-opacity="1"/>
      <stop offset=".26" stop-color="#ffffff" stop-opacity=".34"/>
      <stop offset=".54" stop-color="${metal}" stop-opacity="1"/>
      <stop offset="1"   stop-color="#000000" stop-opacity=".22"/>
    </linearGradient>
    <radialGradient id="glow-${u}">
      <stop offset="0"    style="stop-color:#fff8ec;stop-opacity:.92"/>
      <stop offset=".16"  style="stop-color:var(--k);stop-opacity:.60"/>
      <stop offset=".42"  style="stop-color:var(--k);stop-opacity:.22"/>
      <stop offset=".72"  style="stop-color:var(--k);stop-opacity:.06"/>
      <stop offset="1"    style="stop-color:var(--k);stop-opacity:0"/>
    </radialGradient>
    <radialGradient id="spill-${u}">
      <stop offset="0"   style="stop-color:var(--k);stop-opacity:.62"/>
      <stop offset=".30" style="stop-color:var(--k);stop-opacity:.24"/>
      <stop offset=".62" style="stop-color:var(--k);stop-opacity:.06"/>
      <stop offset="1"   style="stop-color:var(--k);stop-opacity:0"/>
    </radialGradient>
    <linearGradient id="down-${u}" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0"   style="stop-color:var(--k);stop-opacity:.40"/>
      <stop offset=".55" style="stop-color:var(--k);stop-opacity:.13"/>
      <stop offset="1"   style="stop-color:var(--k);stop-opacity:0"/>
    </linearGradient>
    <linearGradient id="up-${u}" x1="0" y1="1" x2="0" y2="0">
      <stop offset="0"   style="stop-color:var(--k);stop-opacity:.40"/>
      <stop offset=".55" style="stop-color:var(--k);stop-opacity:.13"/>
      <stop offset="1"   style="stop-color:var(--k);stop-opacity:0"/>
    </linearGradient>
    <linearGradient id="hfade-${u}" x1="0" y1="0" x2="1" y2="0">
      <stop offset="0" stop-color="#000"/><stop offset=".26" stop-color="#bbb"/>
      <stop offset=".5" stop-color="#fff"/>
      <stop offset=".74" stop-color="#bbb"/><stop offset="1" stop-color="#000"/>
    </linearGradient>
    <mask id="soft-${u}" maskUnits="objectBoundingBox" maskContentUnits="objectBoundingBox">
      <rect width="1" height="1" fill="url(#hfade-${u})"/>
    </mask>
    <radialGradient id="shade-${u}">
      <stop offset="0" stop-color="#000" stop-opacity=".22"/>
      <stop offset="1" stop-color="#000" stop-opacity="0"/>
    </radialGradient>
  </defs>`;
}

/* --- a blown-glass sphere ---------------------------------------------- */
function orbBody(u, n, cx, cy, r, p, speckCount) {
  const id = `${u}-${n}`;
  const rnd = rng(seedOf(id));
  let sp = '';
  const count = speckCount === undefined ? Math.round(r * 1.7) : speckCount;
  for (let i = 0; i < count; i++) {
    const a = rnd() * Math.PI * 2, d = Math.sqrt(rnd()) * r * 0.94;
    const rr = (r * 0.030) + rnd() * (r * 0.072);
    sp += `<circle cx="${(cx + Math.cos(a) * d).toFixed(1)}" cy="${(cy + Math.sin(a) * d).toFixed(1)}" r="${rr.toFixed(1)}" fill="${p.speck[i % p.speck.length]}" opacity="${(0.40 + rnd() * 0.48).toFixed(2)}"/>`;
  }
  SPECK[id] = sp;
  return `<defs>
      <clipPath id="cp-${id}"><circle cx="${cx}" cy="${cy}" r="${r}"/></clipPath>
      <radialGradient id="off-${id}" cx="36%" cy="30%" r="78%">
        <stop offset="0" stop-color="${p.glassHi}"/><stop offset="1" stop-color="${p.glass}"/>
      </radialGradient>
      <radialGradient id="on-${id}" cx="46%" cy="46%" r="62%">
        <stop offset="0"   style="stop-color:#fffdf8;stop-opacity:1"/>
        <stop offset=".30" style="stop-color:var(--k);stop-opacity:.95"/>
        <stop offset="1"   style="stop-color:${p.lit};stop-opacity:.80"/>
      </radialGradient>
    </defs>
    <circle cx="${cx}" cy="${cy}" r="${r}" fill="url(#off-${id})"/>
    <g clip-path="url(#cp-${id})" class="speck">${sp}</g>
    <g clip-path="url(#cp-${id})">
      <ellipse cx="${(cx + r * 0.10).toFixed(1)}" cy="${(cy + r * 0.80).toFixed(1)}"
               rx="${(r * 0.86).toFixed(1)}" ry="${(r * 0.34).toFixed(1)}" fill="#2a2116" opacity=".13"/>
      <ellipse cx="${(cx - r * 0.34).toFixed(1)}" cy="${(cy - r * 0.40).toFixed(1)}"
               rx="${(r * 0.30).toFixed(1)}" ry="${(r * 0.20).toFixed(1)}"
               transform="rotate(-28 ${(cx - r * 0.34).toFixed(1)} ${(cy - r * 0.40).toFixed(1)})"
               fill="#ffffff" opacity=".52"/>
      <ellipse cx="${(cx - r * 0.16).toFixed(1)}" cy="${(cy - r * 0.58).toFixed(1)}"
               rx="${(r * 0.11).toFixed(1)}" ry="${(r * 0.07).toFixed(1)}" fill="#ffffff" opacity=".62"/>
    </g>
    <circle cx="${cx}" cy="${cy}" r="${r}" fill="none" stroke="#00000020" stroke-width=".9"/>`;
}

/* the glass, lit from inside: glow first, then the confetti back on top of it,
   so a Murano orb still reads as speckled glass when it is switched on */
function orbGlow(u, n, cx, cy, r) {
  const id = `${u}-${n}`;
  return `<circle class="lit-fill" cx="${cx}" cy="${cy}" r="${r}" fill="url(#on-${id})"/>
    <circle class="halo" cx="${cx}" cy="${cy}" r="${(r * 2.7).toFixed(0)}" fill="url(#glow-${u})"/>`;
}

/* the confetti goes back on last, over the glow, so lit Murano still
   reads as speckled glass instead of a plain bulb */
function orbNight(u, n, cx, cy, r) {
  const id = `${u}-${n}`;
  return `<g clip-path="url(#cp-${id})" class="speck-lit">${SPECK[id] || ''}</g>`;
}

/* --- fixture builders --------------------------------------------------- */
const FIXTURES = {

  cosmos: (u, p) => {
    const j = rng(seedOf(u + 'bend'));
    const w = (n) => (j() - 0.5) * n;          /* the bench is not a machine */
    const L = { x: 118 + w(7), y: 218 + w(6), r: 22 + w(2) };
    const M = { x: 200 + w(3), y: 199 + w(5), r: 24 + w(2) };
    const R = { x: 284 + w(7), y: 222 + w(6), r: 22 + w(2) };
    return {
    room: '',
    body: `
      <line x1="200" y1="0" x2="200" y2="150" stroke="${p.metal}" stroke-width="4"/>
      <line x1="198.9" y1="0" x2="198.9" y2="150" stroke="#fff" stroke-opacity=".3" stroke-width="1"/>
      <g fill="none" stroke-linecap="round">
        <path d="M200 152 C 152 152 ${(L.x + 2).toFixed(1)} 168 ${L.x.toFixed(1)} ${(L.y - L.r).toFixed(1)}" stroke="#000" stroke-opacity=".2" stroke-width="8.6"/>
        <path d="M200 152 C 248 152 ${(R.x - 2).toFixed(1)} 172 ${R.x.toFixed(1)} ${(R.y - R.r).toFixed(1)}" stroke="#000" stroke-opacity=".2" stroke-width="8.6"/>
        <path d="M200 152 L${M.x.toFixed(1)} ${(M.y - M.r).toFixed(1)}" stroke="#000" stroke-opacity=".2" stroke-width="8.6"/>
        <path d="M200 152 C 152 152 ${(L.x + 2).toFixed(1)} 168 ${L.x.toFixed(1)} ${(L.y - L.r).toFixed(1)}" stroke="${p.metal}" stroke-width="7"/>
        <path d="M200 152 C 248 152 ${(R.x - 2).toFixed(1)} 172 ${R.x.toFixed(1)} ${(R.y - R.r).toFixed(1)}" stroke="${p.metal}" stroke-width="7"/>
        <path d="M200 152 L${M.x.toFixed(1)} ${(M.y - M.r).toFixed(1)}" stroke="${p.metal}" stroke-width="7"/>
        <path d="M200 150 C 152 150 ${(L.x + 2).toFixed(1)} 166 ${L.x.toFixed(1)} ${(L.y - L.r - 2).toFixed(1)}" stroke="#fff" stroke-opacity=".22" stroke-width="1.6"/>
        <path d="M200 150 C 248 150 ${(R.x - 2).toFixed(1)} 170 ${R.x.toFixed(1)} ${(R.y - R.r - 2).toFixed(1)}" stroke="#fff" stroke-opacity=".22" stroke-width="1.6"/>
      </g>
      <circle cx="200" cy="150" r="10" fill="${p.metal}"/>
      <circle cx="197.5" cy="147" r="3.4" fill="#fff" opacity=".3"/>
      ${orbBody(u,1,L.x,L.y,L.r,p)}
      ${orbBody(u,2,M.x,M.y,M.r,p)}
      ${orbBody(u,3,R.x,R.y,R.r,p)}`,
    light: `
      <ellipse class="spill" cx="200" cy="214" rx="132" ry="112" fill="url(#spill-${u})"/>
      ${orbGlow(u,1,L.x,L.y,L.r)}
      ${orbGlow(u,2,M.x,M.y,M.r)}
      ${orbGlow(u,3,R.x,R.y,R.r)}`,
    night: `${orbNight(u,1,L.x,L.y,L.r)}${orbNight(u,2,M.x,M.y,M.r)}${orbNight(u,3,R.x,R.y,R.r)}`
  };},

  orbSurface: (u, p) => ({
    room: `<rect x="0" y="0" width="400" height="116" fill="#00000012"/>
           <rect x="0" y="114" width="400" height="2" fill="#00000020"/>`,
    body: `<rect x="180" y="108" width="40" height="16" rx="5" fill="${p.metal}"/>
           ${orbBody(u,1,200,170,44,p)}`,
    light: `<ellipse class="spill" cx="200" cy="112" rx="150" ry="62" fill="url(#spill-${u})"/>
            <ellipse class="spill" cx="200" cy="252" rx="112" ry="96" fill="url(#spill-${u})"/>
            ${orbGlow(u,1,200,170,44)}`,
    night: orbNight(u,1,200,170,44)
  }),

  upDown: (u, p) => {
    const rnd = rng(seedOf(u));
    let sp = '';
    for (let i = 0; i < 52; i++) {
      sp += `<circle cx="${(184 + rnd() * 32).toFixed(1)}" cy="${(146 + rnd() * 108).toFixed(1)}" r="${(1.1 + rnd() * 2.3).toFixed(1)}" fill="${p.speck[i % p.speck.length]}" opacity="${(0.4 + rnd() * 0.45).toFixed(2)}"/>`;
    }
    return {
      room: '',
      body: `<defs>
          <clipPath id="cp-${u}-t"><rect x="183" y="146" width="34" height="108" rx="6"/></clipPath>
          <linearGradient id="off-${u}-t" x1="0" y1="0" x2="1" y2="0">
            <stop offset="0" stop-color="${p.glass}"/><stop offset=".4" stop-color="${p.glassHi}"/><stop offset="1" stop-color="${p.glass}"/>
          </linearGradient>
          <linearGradient id="on-${u}-t" x1="0" y1="0" x2="1" y2="0">
            <stop offset="0"   style="stop-color:${p.lit};stop-opacity:.75"/>
            <stop offset=".45" style="stop-color:#fffaf1;stop-opacity:.98"/>
            <stop offset="1"   style="stop-color:${p.lit};stop-opacity:.75"/>
          </linearGradient>
        </defs>
        <circle cx="200" cy="200" r="31" fill="${p.metal}"/>
        <circle cx="200" cy="200" r="31" fill="#00000026"/>
        <rect x="183" y="146" width="34" height="108" rx="6" fill="url(#off-${u}-t)"/>
        <rect x="209" y="150" width="6" height="100" rx="3" fill="#000" opacity=".13"/>
        <g clip-path="url(#cp-${u}-t)" class="speck">${sp}</g>
        <rect x="178" y="139" width="44" height="10" rx="4" fill="${p.metal}"/>
        <rect x="178" y="251" width="44" height="10" rx="4" fill="${p.metal}"/>`,
      light: `<polygon class="beam" mask="url(#soft-${u})" points="184,139 216,139 296,0 104,0" fill="url(#up-${u})"/>
        <polygon class="beam" mask="url(#soft-${u})" points="184,261 216,261 300,400 100,400" fill="url(#down-${u})"/>
        <rect class="lit-fill" x="183" y="146" width="34" height="108" rx="6" fill="url(#on-${u}-t)"/>
        <ellipse class="halo" cx="200" cy="200" rx="96" ry="142" fill="url(#glow-${u})"/>`
    };
  },

  orbPendant: (u, p) => ({
    room: '',
    body: `<line x1="200" y1="0" x2="200" y2="186" stroke="${p.metal}" stroke-width="3"/>
           <line x1="199.2" y1="0" x2="199.2" y2="186" stroke="#fff" stroke-opacity=".26" stroke-width=".9"/>
           <rect x="192" y="182" width="16" height="12" rx="3" fill="${p.metal}"/>
           ${orbBody(u,1,200,238,46,p)}`,
    light: `<ellipse class="spill" cx="200" cy="250" rx="124" ry="116" fill="url(#spill-${u})"/>
            ${orbGlow(u,1,200,238,46)}`,
    night: orbNight(u,1,200,238,46)
  }),

  budSconce: (u, p) => ({
    room: '',
    body: `<defs>
        <linearGradient id="on-${u}-b" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" style="stop-color:#fffaf0;stop-opacity:.95"/>
          <stop offset="1" style="stop-color:var(--k);stop-opacity:.55"/>
        </linearGradient>
      </defs>
      <rect x="186" y="196" width="28" height="76" rx="14" fill="${p.glass}"/>
      <rect x="186" y="196" width="12" height="76" rx="6" fill="${p.glassHi}" opacity=".28"/>
      <rect x="196" y="150" width="8" height="54" rx="4" fill="${p.metal}"/>
      <path d="M176 150 L224 150 L216 122 L184 122 Z" fill="${p.metal}"/>
      <ellipse cx="200" cy="150" rx="24" ry="5" fill="#00000030"/>`,
    light: `<polygon class="beam" mask="url(#soft-${u})" points="184,122 216,122 268,0 132,0" fill="url(#up-${u})"/>
      <polygon class="beam" mask="url(#soft-${u})" points="180,152 220,152 258,400 142,400" fill="url(#down-${u})"/>
      <ellipse class="lit-fill" cx="200" cy="150" rx="23" ry="6" fill="url(#on-${u}-b)"/>
      <ellipse class="halo" cx="200" cy="150" rx="88" ry="86" fill="url(#glow-${u})"/>`
  }),

  linear: (u, p) => ({
    room: '',
    body: `<defs>
        <linearGradient id="on-${u}-l" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0"  style="stop-color:#fffdf7;stop-opacity:1"/>
          <stop offset="1"  style="stop-color:var(--k);stop-opacity:.70"/>
        </linearGradient>
      </defs>
      <line x1="146" y1="0" x2="146" y2="204" stroke="${p.metal}" stroke-width="2.5"/>
      <line x1="254" y1="0" x2="254" y2="204" stroke="${p.metal}" stroke-width="2.5"/>
      <rect x="76" y="200" width="248" height="12" rx="4" fill="${p.metal}"/>
      <rect x="76" y="200" width="248" height="3" rx="1.5" fill="#fff" opacity=".22"/>
      <rect x="76" y="210" width="248" height="10" rx="4" fill="${p.glass}"/>`,
    light: `<polygon class="beam" mask="url(#soft-${u})" points="80,222 320,222 386,400 14,400" fill="url(#down-${u})"/>
      <rect class="lit-fill" x="76" y="209" width="248" height="11" rx="4" fill="url(#on-${u}-l)"/>
      <ellipse class="halo" cx="200" cy="216" rx="168" ry="84" fill="url(#glow-${u})"/>`
  }),

  cascade: (u, p) => {
    const j = rng(seedOf(u + 'bend'));
    const w = (n) => (j() - 0.5) * n;
    const arms = [
      { x: 96,  y: 236, c: '120 176' }, { x: 130, y: 262, c: '150 196' },
      { x: 168, y: 276, c: '180 206' }, { x: 232, y: 276, c: '220 206' },
      { x: 270, y: 262, c: '250 196' }, { x: 304, y: 236, c: '280 176' },
      { x: 200, y: 288, c: '200 210' }
    ];
    let body = `<line x1="200" y1="0" x2="200" y2="148" stroke="${p.metal}" stroke-width="4"/>
                <line x1="198.9" y1="0" x2="198.9" y2="148" stroke="#fff" stroke-opacity=".26" stroke-width="1"/>
                <circle cx="200" cy="150" r="9" fill="${p.metal}"/>`;
    let light = `<ellipse class="spill" cx="200" cy="250" rx="142" ry="124" fill="url(#spill-${u})"/>`;
    arms.forEach((a, i) => {
      a = { x: a.x + w(6), y: a.y + w(5), c: a.c };
      body += `<path d="M200 152 Q ${a.c} ${a.x} ${a.y}" fill="none" stroke="#000" stroke-opacity=".2" stroke-width="5" stroke-linecap="round"/>
        <path d="M200 152 Q ${a.c} ${a.x} ${a.y}" fill="none" stroke="${p.metal}" stroke-width="3.5" stroke-linecap="round"/>
        <path d="M${a.x - 19} ${a.y} Q ${a.x} ${a.y + 40} ${a.x + 19} ${a.y} Z" fill="${p.glass}"/>
        <path d="M${a.x - 19} ${a.y} Q ${a.x - 10} ${a.y + 26} ${a.x - 4} ${a.y + 5} Z" fill="${p.glassHi}" opacity=".45"/>`;
      light += `<path class="lit-fill" d="M${a.x - 19} ${a.y} Q ${a.x} ${a.y + 40} ${a.x + 19} ${a.y} Z" fill="${p.lit}" opacity=".9"/>
        <circle class="lit-fill" cx="${a.x}" cy="${a.y + 19}" r="6" fill="#fff6e6"/>
        <circle class="halo" cx="${a.x}" cy="${a.y + 12}" r="46" fill="url(#glow-${u})"/>`;
    });
    return { room: '', body, light };
  },

  boxSconce: (u, p) => ({
    room: '',
    body: `<rect x="168" y="168" width="64" height="76" rx="7" fill="${p.glass}"/>
      <rect x="168" y="168" width="64" height="76" rx="7" fill="url(#wallsh-${u})"/>
      <rect x="172" y="238" width="56" height="6" rx="3" fill="#00000040"/>
      <ellipse cx="200" cy="252" rx="52" ry="10" fill="url(#shade-${u})"/>`,
    light: `<polygon class="beam" mask="url(#soft-${u})" points="172,244 228,244 268,400 132,400" fill="url(#down-${u})"/>
      <rect class="lit-fill" x="172" y="236" width="56" height="7" rx="3" fill="#fff3e0"/>
      <ellipse class="halo" cx="200" cy="252" rx="86" ry="88" fill="url(#glow-${u})"/>`
  }),

  ring: (u, p) => ({
    room: '',
    body: `<line x1="200" y1="0" x2="200" y2="128" stroke="${p.metal}" stroke-width="2.5"/>
      <line x1="199.3" y1="0" x2="199.3" y2="128" stroke="#fff" stroke-opacity=".26" stroke-width=".8"/>
      <line x1="140" y1="128" x2="260" y2="128" stroke="${p.metal}" stroke-width="2"/>
      <line x1="142" y1="128" x2="142" y2="214" stroke="${p.metal}" stroke-width="1.6"/>
      <line x1="258" y1="128" x2="258" y2="214" stroke="${p.metal}" stroke-width="1.6"/>
      <circle cx="200" cy="234" r="62" fill="none" stroke="${p.glass}" stroke-width="15"/>
      <circle cx="200" cy="234" r="69" fill="none" stroke="#00000015" stroke-width="1.5"/>`,
    light: `<ellipse class="spill" cx="200" cy="250" rx="136" ry="122" fill="url(#spill-${u})"/>
      <circle class="lit-fill" cx="200" cy="234" r="62" fill="none" stroke="#fff6e8" stroke-width="13"/>
      <circle class="lit-fill" cx="200" cy="234" r="62" fill="none" stroke="var(--k)" stroke-width="15" opacity=".55"/>
      <circle class="halo" cx="200" cy="234" r="128" fill="url(#glow-${u})"/>`
  }),

  cone: (u, p) => ({
    room: '',
    body: `<line x1="200" y1="0" x2="200" y2="152" stroke="${p.metal}" stroke-width="2.5"/>
      <line x1="199.3" y1="0" x2="199.3" y2="152" stroke="#fff" stroke-opacity=".26" stroke-width=".8"/>
      <path d="M184 154 L216 154 L262 240 L138 240 Z" fill="${p.glass}"/>
      <path d="M184 154 L200 154 L200 240 L138 240 Z" fill="${p.glassHi}" opacity=".22"/>
      <ellipse cx="200" cy="240" rx="62" ry="9" fill="#00000035"/>`,
    light: `<polygon class="beam" mask="url(#soft-${u})" points="140,242 260,242 350,400 50,400" fill="url(#down-${u})"/>
      <ellipse class="lit-fill" cx="200" cy="239" rx="60" ry="8" fill="#fff4e2"/>
      <ellipse class="lit-fill" cx="200" cy="234" rx="56" ry="7" fill="var(--k)" opacity=".8"/>
      <ellipse class="halo" cx="200" cy="243" rx="116" ry="100" fill="url(#glow-${u})"/>`
  }),

  floor: (u, p) => ({
    room: `<rect x="0" y="332" width="400" height="68" fill="#00000014"/>
           <rect x="0" y="331" width="400" height="1.5" fill="#00000022"/>`,
    body: `<ellipse cx="200" cy="344" rx="62" ry="12" fill="url(#shade-${u})"/>
      <path d="M172 344 L228 344 L220 322 L180 322 Z" fill="${p.metal}"/>
      <rect x="190" y="140" width="20" height="184" fill="${p.glass}"/>
      <rect x="190" y="140" width="7" height="184" fill="${p.glassHi}" opacity=".42"/>
      <rect x="205" y="140" width="5" height="184" fill="#000" opacity=".16"/>
      <path d="M176 140 L224 140 L216 116 L184 116 Z" fill="${p.metal}"/>
      <ellipse cx="200" cy="116" rx="16" ry="4" fill="#00000030"/>`,
    light: `<polygon class="beam" mask="url(#soft-${u})" points="184,116 216,116 320,0 80,0" fill="url(#up-${u})"/>
      <ellipse class="spill" cx="200" cy="30" rx="132" ry="70" fill="url(#spill-${u})"/>
      <ellipse class="lit-fill" cx="200" cy="116" rx="15" ry="4.5" fill="#fff6e8"/>
      <ellipse class="halo" cx="200" cy="112" rx="84" ry="80" fill="url(#glow-${u})"/>`
  }),

  table: (u, p) => ({
    room: `<rect x="0" y="318" width="400" height="82" fill="#00000016"/>
           <rect x="0" y="317" width="400" height="1.5" fill="#00000024"/>`,
    body: `<ellipse cx="200" cy="318" rx="72" ry="12" fill="url(#shade-${u})"/>
      <path d="M174 318 L226 318 L218 288 L182 288 Z" fill="${p.metal}"/>
      <rect x="190" y="256" width="20" height="34" fill="${p.metal}"/>
      ${orbBody(u,1,200,224,44,p)}`,
    light: `<ellipse class="spill" cx="200" cy="312" rx="126" ry="56" fill="url(#spill-${u})"/>
      ${orbGlow(u,1,200,224,44)}`,
    night: orbNight(u,1,200,224,44)
  })
};

/* where each family sits against the wall, so its shadow lands in the right place */
const CAST = {
  cosmos:[214,216,152,88], orbSurface:[213,182,88,76], upDown:[213,206,66,98],
  orbPendant:[213,246,72,68], budSconce:[211,168,62,64], linear:[207,224,152,46],
  cascade:[213,242,152,86], boxSconce:[213,216,60,64], ring:[213,244,86,82],
  cone:[211,208,76,72], floor:[215,244,54,152], table:[215,232,64,62]
};

/* --- scene assembly ----------------------------------------------------- */
function buildScene(p, opts) {
  const o = opts || {};
  const u = o.uid || p.id;
  const pal = o.palette || p.palette;
  const f = FIXTURES[p.type](u, pal);
  const c = CAST[p.type] || [212,220,110,90];
  return `<svg class="scene-svg" viewBox="0 0 400 400" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
    ${sceneDefs(u, pal)}
    <rect x="0" y="0" width="400" height="400" fill="var(--wall)"/>
    ${f.room}
    <rect x="0" y="0" width="400" height="400" fill="url(#wallkey-${u})"/>
    <rect x="0" y="0" width="400" height="400" fill="url(#wallsh-${u})"/>
    <ellipse class="cast" cx="${c[0]}" cy="${c[1]}" rx="${c[2]}" ry="${c[3]}" fill="url(#cast-${u})"/>
    <rect class="veil" x="0" y="0" width="400" height="400" fill="var(--veil)"/>
    <g class="fixture">${f.body}</g>
    <g class="lights"><rect class="warm" x="0" y="0" width="400" height="400" fill="var(--k)"/>${f.light}</g>
    <g class="night">${f.night || ''}</g>
  </svg>`;
}


/* ---------------------------------------------------------------
   Room designer — the same fixture builders, dropped into one
   shared room so their light adds up instead of living in a box.
----------------------------------------------------------------*/
const ROOM_SLOTS = [
  { id:'ceiling', label:'Ceiling',    hint:'Pendants, chandeliers, flush mounts',
    accepts:['cosmos','orbSurface','orbPendant','linear','cascade','ring','cone'],
    t:'translate(370 0) scale(1.15)' },
  { id:'wallL',   label:'Wall, left', hint:'Sconces',
    accepts:['upDown','budSconce','boxSconce'], t:'translate(20 118) scale(0.7)' },
  { id:'wallR',   label:'Wall, right',hint:'Sconces',
    accepts:['upDown','budSconce','boxSconce'], t:'translate(890 118) scale(0.7)' },
  { id:'floor',   label:'Floor',      hint:'Floor lamps',
    accepts:['floor'],  t:'translate(-6 143) scale(0.95)' },
  { id:'table',   label:'Sideboard',  hint:'Table lamps',
    accepts:['table'],  t:'translate(830 266) scale(0.8)' }
];

function roomWalls() {
  return `
    <rect x="0" y="0" width="1200" height="675" fill="var(--wall)"/>
    <rect x="0" y="0" width="1200" height="675" fill="url(#roomKey)"/>
    <rect x="0" y="0" width="1200" height="675" fill="url(#roomShade)"/>
    <rect x="0" y="470" width="1200" height="205" fill="#00000016"/>
    <rect x="0" y="466" width="1200" height="5" fill="#00000024"/>`;
}

/* furniture is drawn twice: as shadow on the daylit wall, and again as a
   faint warm silhouette once night falls, so the lamps have something to hit */
function roomFurniture(fill, o) {
  return `
    <ellipse cx="600" cy="596" rx="330" ry="58" fill="${fill}" opacity="${o * 0.5}"/>
    <rect x="820" y="520" width="340" height="86" rx="3" fill="${fill}" opacity="${o}"/>
    <rect x="820" y="520" width="340" height="9"  rx="3" fill="${fill}" opacity="${o * 1.4}"/>
    <rect x="838" y="606" width="10" height="26" fill="${fill}" opacity="${o * 1.1}"/>
    <rect x="1132" y="606" width="10" height="26" fill="${fill}" opacity="${o * 1.1}"/>
    <rect x="430" y="500" width="340" height="12" rx="4" fill="${fill}" opacity="${o * 1.2}"/>
    <rect x="452" y="512" width="9" height="74" fill="${fill}" opacity="${o * 0.9}"/>
    <rect x="739" y="512" width="9" height="74" fill="${fill}" opacity="${o * 0.9}"/>
    <rect x="352" y="486" width="9" height="104" rx="4" fill="${fill}" opacity="${o * 0.8}"/>
    <rect x="352" y="486" width="52" height="9" rx="4" fill="${fill}" opacity="${o * 0.8}"/>`;
}

/* slots: [{ slot, product, palette, level }] — level is written as --lit on the group */
function buildRoom(slots) {
  let defs = `<defs>
    <radialGradient id="roomKey" cx="50%" cy="18%" r="76%">
      <stop offset="0" stop-color="#fff" stop-opacity=".26"/>
      <stop offset=".6" stop-color="#fff" stop-opacity=".05"/>
      <stop offset="1" stop-color="#fff" stop-opacity="0"/>
    </radialGradient>
    <linearGradient id="roomShade" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0" stop-color="#000" stop-opacity=".10"/>
      <stop offset=".42" stop-color="#000" stop-opacity="0"/>
      <stop offset="1" stop-color="#000" stop-opacity=".14"/>
    </linearGradient>
  </defs>`;

  let art = '';
  slots.forEach(s => {
    if (!s.product) return;
    const u = s.slot.id + '-' + s.product.id;
    const f = FIXTURES[s.product.type](u, s.palette || s.product.palette);
    art += `<g class="room-slot" data-slot="${s.slot.id}" style="--lit:${(s.level || 0).toFixed(3)}" transform="${s.slot.t}">
        ${sceneDefs(u, s.palette || s.product.palette)}
        <g class="fixture">${f.body}</g>
        <g class="lights">${f.light}</g>
        <g class="night">${f.night || ''}</g>
      </g>`;
  });

  return `<svg class="room-svg" viewBox="0 0 1200 675" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
    ${defs}
    ${roomWalls()}
    ${roomFurniture('#000', 0.13)}
    <rect class="veil" x="0" y="0" width="1200" height="675" fill="var(--veil)"/>
    <g class="room-night">${roomFurniture('#7d6144', 0.62)}</g>
    ${art}
  </svg>`;
}
