/* data.js — catalogue */

const PALETTES = {
  cosmos:   { glass:'#c9cdd4', glassHi:'#e9ebef', lit:'#ffb469', metal:'#8f939a', speck:['#9d4f47','#48628a','#b9974f','#6b7f6c','#35342f'] },
  cobalt:   { glass:'#b4bdcb', glassHi:'#e0e5ec', lit:'#ffc078', metal:'#8a8175', speck:['#3d567d','#7d92ad','#cfd6df'] },
  amber:    { glass:'#cdb28d', glassHi:'#e9d7ba', lit:'#ffb257', metal:'#9d7c56', speck:['#b58f56','#d6bd95'] },
  opal:     { glass:'#d4cec2', glassHi:'#f0ede6', lit:'#ffd7a1', metal:'#aaa397', speck:['#e7e3da','#cfc8bb'] },
  alabaster:{ glass:'#ded4bf', glassHi:'#f7f1e4', lit:'#ffcf94', metal:'#c2a77c', speck:['#efe7d8','#d8ccb6'] },
  olive:    { glass:'#414a38', glassHi:'#5b664e', lit:'#ffbe74', metal:'#ab8f60', speck:['#2f3524'] },
  onyx:     { glass:'#23252a', glassHi:'#3b3e46', lit:'#ffb35f', metal:'#6f6a62', speck:['#17181c'] },
  ember:    { glass:'#b0503a', glassHi:'#cd7157', lit:'#ff9d4d', metal:'#2b2b2b', speck:['#8f3d29'] },
  verdigris:{ glass:'#778d84', glassHi:'#9fb1a8', lit:'#ffc98a', metal:'#84683f', speck:['#5b6f67','#b3c0b9'] },
  paper:    { glass:'#ddd2b8', glassHi:'#f2ebd9', lit:'#ffd9a6', metal:'#9c9284', speck:['#d6ccb4'] },
  marble:   { glass:'#d6d0c6', glassHi:'#f2efe9', lit:'#ffdcae', metal:'#7d7468', speck:['#c9c2b6','#a9a094'] },
  smoke:    { glass:'#8d8a92', glassHi:'#b8b5bd', lit:'#ffb977', metal:'#55524d', speck:['#6d6a72'] }
};

const PRODUCTS = [
  { id:'p01', name:'Murano Glass Cosmos Chandelier', type:'cosmos',     cat:'Chandeliers',  mat:'Murano Glass', price:8000,  badge:'New', w:'92 cm', h:'54 cm', lamps:'3 × E14', desc:'Hand-blown speckled orbs suspended on a hand-brushed brass armature. Every orb is unique to the furnace day it was made.' },
  { id:'p02', name:'Murano Glass Orb Surface Mount', type:'orbSurface',  cat:'Flush Mounts', mat:'Murano Glass', price:1700,  badge:'New', w:'24 cm', h:'26 cm', lamps:'1 × E27', desc:'A single confetti orb pressed flush to the ceiling. Reads as a jewel by day, a small sun by night.' },
  { id:'p03', name:'Murano Glass Up Down Sconce',    type:'upDown',      cat:'Sconces',      mat:'Murano Glass', price:2750,  badge:'New', w:'14 cm', h:'34 cm', lamps:'2 × G9',  desc:'A speckled cylinder that throws light in both directions, grazing the wall above and below.' },
  { id:'p04', name:'Murano Glass Orb Pendant',       type:'orbPendant',  cat:'Pendants',     mat:'Murano Glass', price:2900,  badge:'New', w:'28 cm', h:'120 cm',lamps:'1 × E27', desc:'A weightless sphere on a slim cord. Hang three in a row over a long table.' },
  { id:'p05', name:'Olive Bud Sconce',               type:'budSconce',   cat:'Sconces',      mat:'Lacquer',      price:1250,  badge:'',    w:'18 cm', h:'26 cm', lamps:'1 × G9',  desc:'A small lacquered bud on a brass stem, angled to wash the wall behind it.' },
  { id:'p06', name:'Halo Linear Pendant',            type:'linear',      cat:'Pendants',     mat:'Anodised Alu', price:3400,  badge:'',    w:'150 cm',h:'110 cm',lamps:'LED 32W', desc:'One continuous line of light, machined from a single extrusion and diffused edge to edge.' },
  { id:'p07', name:'Tulip Cascade Chandelier',       type:'cascade',     cat:'Chandeliers',  mat:'Blown Glass',  price:9600,  badge:'New', w:'110 cm',h:'86 cm', lamps:'7 × G9',  desc:'Seven blown tulips falling from a blackened steel stem, each one tipped with a warm filament.' },
  { id:'p08', name:'Onyx Box Sconce',                type:'boxSconce',   cat:'Sconces',      mat:'Patinated Steel',price:980, badge:'',    w:'12 cm', h:'18 cm', lamps:'LED 8W',  desc:'A quiet rectangle that gives nothing away until it throws a soft blade of light down the wall.' },
  { id:'p09', name:'Aurora Ring Pendant',            type:'ring',        cat:'Pendants',     mat:'Anodised Alu', price:4200,  badge:'',    w:'70 cm', h:'120 cm',lamps:'LED 40W', desc:'A perfect ring of diffused light. No visible source, no glare, just a floating circle.' },
  { id:'p10', name:'Paper Cone Pendant',             type:'cone',        cat:'Pendants',     mat:'Washi Paper',  price:760,   badge:'',    w:'34 cm', h:'100 cm',lamps:'1 × E27', desc:'Hand-folded washi over a wire frame. Warm, cheap to ship, impossible to improve on.' },
  { id:'p11', name:'Marble Column Floor Lamp',       type:'floor',       cat:'Lamps',        mat:'Marble',       price:3600,  badge:'',    w:'26 cm', h:'168 cm',lamps:'LED 24W', desc:'A solid column that turns the ceiling into the light source. Dimmable to candle level.' },
  { id:'p12', name:'Amber Globe Table Lamp',         type:'table',       cat:'Lamps',        mat:'Blown Glass',  price:1450,  badge:'',    w:'30 cm', h:'42 cm', lamps:'1 × E14', desc:'A blown amber globe resting on a turned base. The bedside standard, corrected.' },
  { id:'p13', name:'Alabaster Orb Pendant',          type:'orbPendant',  cat:'Pendants',     mat:'Alabaster',    price:3100,  badge:'',    w:'30 cm', h:'120 cm',lamps:'1 × E27', desc:'Solid alabaster, veined and translucent. It glows from within rather than shining out.' },
  { id:'p14', name:'Opal Flush Mount',               type:'orbSurface',  cat:'Flush Mounts', mat:'Opal Glass',   price:1350,  badge:'',    w:'26 cm', h:'22 cm', lamps:'1 × E27', desc:'Pressed opal glass with a machined collar. The corridor light you stop noticing, in the best way.' },
  { id:'p15', name:'Bronze Up Down Sconce',          type:'upDown',      cat:'Sconces',      mat:'Cast Bronze',  price:2400,  badge:'',    w:'13 cm', h:'32 cm', lamps:'2 × G9',  desc:'Sand-cast bronze that darkens with the years. Two beams, one gesture.' },
  { id:'p16', name:'Constellation Chandelier',       type:'cosmos',      cat:'Chandeliers',  mat:'Murano Glass', price:11500, badge:'New', w:'128 cm',h:'62 cm', lamps:'3 × E14', desc:'The Cosmos, scaled up for a stairwell. Arms are bent by hand, so no two are identical.' },
  { id:'p17', name:'Ribbon Linear Pendant',          type:'linear',      cat:'Pendants',     mat:'Brushed Brass',price:5200,  badge:'',    w:'180 cm',h:'110 cm',lamps:'LED 44W', desc:'Brass on top, light underneath. Made for boardrooms and very long dinners.' },
  { id:'p18', name:'Ember Cascade',                  type:'cascade',     cat:'Chandeliers',  mat:'Blown Glass',  price:8800,  badge:'',    w:'96 cm', h:'78 cm', lamps:'7 × G9',  desc:'The Cascade in oxblood glass. At full output it reads orange; dimmed, it reads red.' },
  { id:'p19', name:'Slate Box Sconce',               type:'boxSconce',   cat:'Sconces',      mat:'Slate',        price:890,   badge:'',    w:'12 cm', h:'18 cm', lamps:'LED 8W',  desc:'Cut from a single slab. Mount it in a stair run and let it do the work.' },
  { id:'p20', name:'Smoke Ring Pendant',             type:'ring',        cat:'Pendants',     mat:'Smoked Acrylic',price:6400, badge:'New', w:'90 cm', h:'130 cm',lamps:'LED 52W', desc:'Smoked diffuser that stays grey until powered, then turns to a warm halo.' },
  { id:'p21', name:'Verdigris Bud Sconce',           type:'budSconce',   cat:'Sconces',      mat:'Patinated Copper',price:1180,badge:'',   w:'18 cm', h:'26 cm', lamps:'1 × G9',  desc:'Copper left outdoors for a season before it is finished by hand.' },
  { id:'p22', name:'Ember Cone Pendant',             type:'cone',        cat:'Pendants',     mat:'Enamelled Steel',price:1150,badge:'',   w:'36 cm', h:'100 cm',lamps:'1 × E27', desc:'Deep enamel outside, white inside, so the beam stays clean and the shell stays red.' },
  { id:'p23', name:'Onyx Column Floor Lamp',         type:'floor',       cat:'Lamps',        mat:'Patinated Steel',price:2200,badge:'',   w:'24 cm', h:'160 cm',lamps:'LED 24W', desc:'The Column in blackened steel. Puts a soft dome of light on the ceiling and nothing in your eyes.' },
  { id:'p24', name:'Opal Globe Table Lamp',          type:'table',       cat:'Lamps',        mat:'Opal Glass',   price:1620,  badge:'',    w:'32 cm', h:'44 cm', lamps:'1 × E14', desc:'Opal over a marble plinth. Even at 5%, it still reads as a light and not a nightlight.' }
];

const PALETTE_BY_ID = {
  p01:'cosmos', p02:'cobalt', p03:'cosmos', p04:'cobalt', p05:'olive',  p06:'onyx',
  p07:'ember',  p08:'onyx',   p09:'smoke',  p10:'paper',  p11:'marble', p12:'amber',
  p13:'alabaster', p14:'opal', p15:'amber', p16:'cosmos', p17:'amber',  p18:'ember',
  p19:'onyx',   p20:'smoke',  p21:'verdigris', p22:'ember', p23:'onyx', p24:'opal'
};

PRODUCTS.forEach(p => { p.palette = PALETTES[PALETTE_BY_ID[p.id]]; p.colorway = PALETTE_BY_ID[p.id]; });

/* electrical + optical data, by fixture type */
const SPECS = {
  cosmos:     { watts:18, lumens:1800, cri:95, beam:'Omni' },
  orbSurface: { watts:9,  lumens:900,  cri:90, beam:'Omni' },
  upDown:     { watts:8,  lumens:700,  cri:92, beam:'Up / down 2 × 60°' },
  orbPendant: { watts:9,  lumens:900,  cri:90, beam:'Omni' },
  budSconce:  { watts:4,  lumens:350,  cri:90, beam:'Wall wash 40°' },
  linear:     { watts:32, lumens:3400, cri:95, beam:'Down 110°' },
  cascade:    { watts:28, lumens:2400, cri:93, beam:'Omni' },
  boxSconce:  { watts:8,  lumens:600,  cri:90, beam:'Down 30°' },
  ring:       { watts:40, lumens:4200, cri:97, beam:'Down 120°' },
  cone:       { watts:9,  lumens:900,  cri:88, beam:'Down 60°' },
  floor:      { watts:24, lumens:2100, cri:95, beam:'Up 90°' },
  table:      { watts:6,  lumens:600,  cri:90, beam:'Omni' }
};

/* alternative colourways offered per fixture family */
const COLOURWAYS = {
  cosmos:     ['cosmos','cobalt','amber','opal'],
  orbSurface: ['cobalt','opal','amber','cosmos'],
  upDown:     ['cosmos','amber','verdigris','onyx'],
  orbPendant: ['cobalt','alabaster','amber','opal'],
  budSconce:  ['olive','verdigris','onyx','amber'],
  linear:     ['onyx','amber','marble','smoke'],
  cascade:    ['ember','amber','olive','smoke'],
  boxSconce:  ['onyx','marble','verdigris','smoke'],
  ring:       ['smoke','opal','amber','onyx'],
  cone:       ['paper','ember','olive','onyx'],
  floor:      ['marble','onyx','verdigris','alabaster'],
  table:      ['amber','opal','alabaster','smoke']
};

PRODUCTS.forEach(p => {
  Object.assign(p, SPECS[p.type]);
  p.colorways = COLOURWAYS[p.type];
  p.dimmable  = true;
  p.search    = (p.name + ' ' + p.cat + ' ' + p.mat + ' ' + p.desc).toLowerCase();
});

