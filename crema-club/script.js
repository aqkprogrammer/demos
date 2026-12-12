/* ═════════════════════════════════════════════════════════════
   CREMA CLUB — behaviour
   Quiet by default: no autoplay, no sound, no parallax tricks.
   Every interaction below exists because something on the page
   needs to change when you use it.
   ═════════════════════════════════════════════════════════════ */
import { FLAVORS, VESSELS, TOPPINGS, PROCESS, LOCATIONS, NAV } from './data.js';

const $  = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const lerp = (a, b, t) => a + (b - a) * t;
const rnd = (a, b) => a + Math.random() * (b - a);
const money = n => '€' + n.toFixed(2);
const pad = (n, l = 2) => String(n).padStart(l, '0');
const put = (sel, text) => { const el = $(sel); if (el) el.textContent = text; };
const deg = t => `${t.toFixed(1)} °C`.replace('-', '−');

const state = {
  flavour: 0,
  reduced: matchMedia('(prefers-reduced-motion: reduce)').matches,
  build: {
    scoops: [0, 1, 4], vessel: 'cone', temp: -14, air: 28,
    toppings: new Set(['shard']), sel: 0, spin: true, xray: false
  }
};
const F = () => FLAVORS[state.flavour];

/* ── colour helpers ─────────────────────────────────────────── */
const hexRgb = h => {
  h = h.replace('#', '');
  if (h.length === 3) h = [...h].map(c => c + c).join('');
  return [parseInt(h.slice(0, 2), 16), parseInt(h.slice(2, 4), 16), parseInt(h.slice(4, 6), 16)];
};
const shade = (hex, amt) => {
  const [r, g, b] = hexRgb(hex);
  const f = v => clamp(Math.round(amt > 0 ? v + (255 - v) * amt : v * (1 + amt)), 0, 255);
  return `rgb(${f(r)},${f(g)},${f(b)})`;
};
const rgba = (hex, a) => { const [r, g, b] = hexRgb(hex); return `rgba(${r},${g},${b},${a})`; };
const css = v => getComputedStyle(document.documentElement).getPropertyValue(v).trim();
const isDark = () => document.documentElement.dataset.theme === 'dark';
const ink = a => isDark() ? `rgba(214,208,196,${a})` : `rgba(60,56,47,${a})`;

let toastT;
const toast = msg => {
  const el = $('#toast');
  el.textContent = msg;
  el.classList.add('show');
  clearTimeout(toastT);
  toastT = setTimeout(() => el.classList.remove('show'), 2600);
};

/* ═══════════ CHROME ═══════════ */
$('#nav').innerHTML = NAV.slice(1).map(n =>
  `<a href="#${n.id}" data-nav="${n.id}">${n.label}</a>`).join('');
$('#heroDots').innerHTML = FLAVORS.map(f =>
  `<button data-dot="${FLAVORS.indexOf(f)}" aria-label="${f.name}"></button>`).join('');
$('#flavScrub').innerHTML = FLAVORS.map((f, i) =>
  `<button data-scrub="${i}" aria-label="${f.name}"></button>`).join('');
$('#termNode').innerHTML = LOCATIONS.filter(l => l.status !== 'CLOSED')
  .map(l => `<option>${l.city} — ${l.room}</option>`).join('');

document.addEventListener('click', e => {
  const t = e.target.closest('[data-nav]');
  if (!t) return;
  e.preventDefault();
  document.getElementById(t.dataset.nav)
    ?.scrollIntoView({ behavior: state.reduced ? 'auto' : 'smooth', block: 'start' });
});

/* section spy — the nav follows the reader */
{
  const spy = new IntersectionObserver(es => es.forEach(en => {
    if (en.isIntersecting) $$('.nav a').forEach(a => a.classList.toggle('on', a.dataset.nav === en.target.id));
  }), { threshold: .12, rootMargin: '-25% 0px -45% 0px' });
  $$('#main > section').forEach(s => spy.observe(s));
}

/* reveal on entry — 8px, once */
const rvIo = new IntersectionObserver(es => {
  es.forEach(en => { if (en.isIntersecting) { en.target.classList.add('in'); rvIo.unobserve(en.target); } });
}, { threshold: .06, rootMargin: '0px 0px -6% 0px' });
$$('.sec__head, .gallery, .flavour__copy, .stats, .lab__fig, .panels, .builder__controls, .builder__preview, .process__sticky, .pstep, .mapwrap, .visit__copy, .form, .foot__grid')
  .forEach(n => {
    n.setAttribute('data-rv', '');
    const r = n.getBoundingClientRect();
    if (r.top < innerHeight && r.bottom > 0) n.classList.add('in'); else rvIo.observe(n);
  });

/* header behaviour */
const hd = $('#hudTop'), toTop = $('#toTop');
let lastY = 0;
addEventListener('scroll', () => {
  const y = scrollY;
  hd.classList.toggle('stuck', y > innerHeight * .82);
  hd.classList.toggle('hidden', y > lastY && y > innerHeight);
  toTop.classList.toggle('show', y > innerHeight * 1.2);
  lastY = y;
}, { passive: true });
toTop.onclick = () => scrollTo({ top: 0, behavior: state.reduced ? 'auto' : 'smooth' });

/* ═══════════ FLAVOUR GALLERY ═══════════ */
const gallery = (() => {
  const track = $('#reactorTrack');

  track.innerHTML = FLAVORS.map((f, i) => `
    <button class="fcard" data-i="${i}" role="option" aria-selected="${i === 0}">
      <span class="fcard__art">
        <img src="${f.img}" alt="${f.name} — ${f.tag}" loading="${i < 3 ? 'eager' : 'lazy'}" width="820" height="1025" />
        <span class="fcard__idx">${f.index}</span>
        <span class="fcard__tick" aria-hidden="true">✓</span>
      </span>
      <span class="fcard__body">
        <h4>${f.name}</h4>
        <p>${f.tag}</p>
      </span>
    </button>`).join('');

  const cards = $$('.fcard', track);
  cards.forEach(c => c.addEventListener('click', () => select(+c.dataset.i)));

  function select(i, quiet) {
    i = ((i % FLAVORS.length) + FLAVORS.length) % FLAVORS.length;
    state.flavour = i;
    cards.forEach((c, k) => {
      c.classList.toggle('on', k === i);
      c.setAttribute('aria-selected', k === i);
    });
    $$('[data-scrub]').forEach((b, k) => b.classList.toggle('on', k === i));
    $$('[data-dot]').forEach((b, k) => b.classList.toggle('on', k === i));
    paintFlavour(FLAVORS[i]);
    if (!quiet) {
      const c = cards[i];
      track.scrollTo({ left: c.offsetLeft - track.offsetLeft - 8, behavior: state.reduced ? 'auto' : 'smooth' });
    }
  }

  $('#flavPrev').onclick = () => select(state.flavour - 1);
  $('#flavNext').onclick = () => select(state.flavour + 1);
  $('#heroPrev').onclick = () => select(state.flavour - 1);
  $('#heroNext').onclick = () => select(state.flavour + 1);
  $$('[data-scrub]').forEach(b => b.onclick = () => select(+b.dataset.scrub));
  $$('[data-dot]').forEach(b => b.onclick = () => select(+b.dataset.dot));

  /* drag to pan, the way a photo strip should behave */
  let down = false, sx = 0, sl = 0, moved = 0;
  track.addEventListener('pointerdown', e => {
    if (e.pointerType === 'touch') return;
    down = true; moved = 0; sx = e.clientX; sl = track.scrollLeft;
  });
  track.addEventListener('pointermove', e => {
    if (!down) return;
    const d = e.clientX - sx;
    moved = Math.abs(d);
    if (moved > 4) track.classList.add('drag');
    track.scrollLeft = sl - d;
  });
  const up = () => { down = false; track.classList.remove('drag'); };
  track.addEventListener('pointerup', up);
  track.addEventListener('pointerleave', up);
  track.addEventListener('click', e => { if (moved > 6) { e.stopPropagation(); e.preventDefault(); } }, true);

  return { select, next: () => select(state.flavour + 1), prev: () => select(state.flavour - 1) };
})();

/* ═══════════ TASTING PROFILE ═══════════ */
const STATS = [['sweetness', 'Sweetness'], ['chill', 'Cold'], ['density', 'Density'],
               ['aroma', 'Aroma'], ['crunch', 'Texture']];
$('#gaugeWall').innerHTML = STATS.map(([k, label]) => `
  <div class="stat">
    <b>${label}</b><i data-statv="${k}">0</i>
    <span class="stat__t"><em data-stat="${k}"></em></span>
  </div>`).join('');

function paintFlavour(f) {
  const i = FLAVORS.indexOf(f);
  document.documentElement.style.setProperty('--accent', f.hue);
  put('#heroFlavorIdx', f.index);
  put('#heroFlavorName', f.name);
  put('#heroFlavorTag', f.tag);
  put('#heroBatch', f.batch);
  put('#pinTemp', deg(f.temp));
  put('#fdName', f.name);
  put('#fdBlurb', f.blurb);
  put('#fdBatch', f.batch);
  put('#fdTemp', deg(f.temp));
  put('#fdAllergen', f.allergens.length ? f.allergens.join(', ') : 'none');
  $('#fdNotes').innerHTML = f.notes.map(n => `<li>${n}</li>`).join('');
  STATS.forEach(([k]) => {
    const bar = $(`[data-stat="${k}"]`), val = $(`[data-statv="${k}"]`);
    if (bar) bar.style.width = f.stats[k] + '%';
    if (val) val.textContent = f.stats[k];
  });
}

/* ═══════════ THE COLD ROOM ═══════════ */
(function lab() {
  const dpr = Math.min(devicePixelRatio || 1, 2);

  /* — temperature chart — */
  const cv = $('#chartLine'), ctx = cv.getContext('2d');
  const N = 96;
  const series = [
    { key: 'Bank A', base: -18.2, amp: .9, data: [], col: () => css('--olive') },
    { key: 'Bank B', base: -16.4, amp: 1.3, data: [], col: () => css('--amber') },
    { key: 'Ambient', base: -6.5, amp: 2.0, data: [], col: () => css('--ink-4') }
  ];
  series.forEach(s => { for (let i = 0; i < N; i++) s.data.push(s.base + Math.sin(i / 8) * s.amp + rnd(-.25, .25)); });

  const fit = () => {
    const r = cv.getBoundingClientRect();
    if (r.width < 2) return;
    cv.width = r.width * dpr; cv.height = 240 * dpr;
  };
  fit(); addEventListener('resize', fit);

  let hoverX = null;
  cv.addEventListener('pointermove', e => { hoverX = (e.clientX - cv.getBoundingClientRect().left) * dpr; });
  cv.addEventListener('pointerleave', () => { hoverX = null; });

  function drawLine() {
    const W = cv.width, H = cv.height, P = 16 * dpr, PL = 34 * dpr;
    if (!W) return;
    ctx.clearRect(0, 0, W, H);
    const lo = -24, hi = -4;
    const yOf = v => H - P - ((v - lo) / (hi - lo)) * (H - P * 2);
    ctx.font = `${10 * dpr}px Inter, system-ui, sans-serif`;

    for (let i = 0; i <= 4; i++) {
      const y = P + (H - P * 2) * (i / 4);
      ctx.strokeStyle = ink(i === 4 ? .18 : .09); ctx.lineWidth = 1;
      ctx.beginPath(); ctx.moveTo(PL, y); ctx.lineTo(W - P, y); ctx.stroke();
      ctx.fillStyle = ink(.45); ctx.textAlign = 'left';
      ctx.fillText(`${(hi - (hi - lo) * (i / 4)).toFixed(0)}°`, 2, y + 3.5 * dpr);
    }
    series.forEach(s => {
      ctx.beginPath();
      s.data.forEach((v, i) => {
        const x = PL + ((W - PL - P) * i) / (N - 1);
        i ? ctx.lineTo(x, yOf(v)) : ctx.moveTo(x, yOf(v));
      });
      ctx.strokeStyle = s.col(); ctx.lineWidth = 1.25 * dpr;
      ctx.lineJoin = 'round'; ctx.stroke();
      ctx.fillStyle = s.col();
      ctx.beginPath(); ctx.arc(W - P, yOf(s.data[N - 1]), 2.2 * dpr, 0, 7); ctx.fill();
    });
    if (hoverX != null) {
      const i = clamp(Math.round(((hoverX - PL) / (W - PL - P)) * (N - 1)), 0, N - 1);
      const x = PL + ((W - PL - P) * i) / (N - 1);
      ctx.strokeStyle = ink(.28); ctx.lineWidth = 1;
      ctx.beginPath(); ctx.moveTo(x, P); ctx.lineTo(x, H - P); ctx.stroke();
      const right = x > W * .62;
      ctx.textAlign = right ? 'right' : 'left';
      series.forEach((s, k) => {
        ctx.fillStyle = s.col();
        ctx.fillText(`${s.key} ${s.data[i].toFixed(1)}°`, x + (right ? -6 * dpr : 6 * dpr), P + (12 + k * 13) * dpr);
      });
    }
  }

  /* — what sold — */
  const demand = {};
  FLAVORS.forEach(f => demand[f.id] = Math.round(rnd(38, 96)));
  $('#demandBars').innerHTML = FLAVORS.map(f =>
    `<div class="bar" style="--c:${f.hue}"><span>${f.name}</span><b data-d="${f.id}">0%</b>
      <span class="bar__t"><i data-b="${f.id}"></i></span></div>`).join('');
  const paintBars = () => FLAVORS.forEach(f => {
    $(`[data-b="${f.id}"]`).style.width = demand[f.id] + '%';
    $(`[data-d="${f.id}"]`).textContent = demand[f.id] + '%';
  });

  /* — right now — */
  let queue = 11;
  const ros = [
    { k: 'hold', label: 'Hold', v: () => deg(-18.2 + Math.sin(Date.now() / 5200) * .3), s: 'bank A' },
    { k: 'crystal', label: 'Crystal', v: () => `${(11.4 + Math.sin(Date.now() / 3300) * .4).toFixed(1)} µm`, s: 'target 12.0' },
    { k: 'queue', label: 'Queue', v: () => String(queue), s: 'orders waiting' },
    { k: 'yield', label: 'Yield', v: () => `${(96.4 + Math.sin(Date.now() / 7100) * .8).toFixed(1)}%`, s: 'this shift' }
  ];
  $('#readouts').innerHTML = ros.map(r =>
    `<div class="ro"><em>${r.label}</em><b data-ro="${r.k}">–</b><span>${r.s}</span></div>`).join('');

  const LOGS = [
    'Probe 07 nominal', 'Conch cycle passed <b>six hours</b>', 'Batch <b>{B}</b> sealed',
    'Service door open <b>3s</b>', 'Scoop weight <b>92 g</b>', 'Nitrogen line at <b>84%</b>',
    '<b>{F}</b> restocked at the counter', 'Drift corrected <b>−0.2°</b>'
  ];
  const logEl = $('#labLog');
  const pushLog = () => {
    const d = new Date();
    const el = document.createElement('div');
    el.innerHTML = `<time>${pad(d.getHours())}:${pad(d.getMinutes())}</time><span>${
      LOGS[Math.floor(Math.random() * LOGS.length)].replace('{B}', F().batch).replace('{F}', F().name)}</span>`;
    logEl.prepend(el);
    while (logEl.children.length > 6) logEl.lastElementChild.remove();
  };

  paintBars(); pushLog(); pushLog(); pushLog();

  setInterval(() => {
    series.forEach(s => {
      s.data.shift();
      const last = s.data[s.data.length - 1];
      s.data.push(clamp(last + rnd(-.3, .3) + (s.base - last) * .08, -23, -5));
    });
  }, 900);
  setInterval(() => {
    queue = clamp(queue + Math.round(rnd(-2, 2.4)), 0, 40);
    ros.forEach(r => put(`[data-ro="${r.k}"]`, r.v()));
  }, 1600);
  setInterval(() => {
    const f = FLAVORS[Math.floor(Math.random() * FLAVORS.length)];
    demand[f.id] = clamp(demand[f.id] + Math.round(rnd(-5, 6)), 14, 100);
    paintBars();
  }, 3200);
  setInterval(pushLog, 5200);
  setInterval(() => {
    const t = -13.2 + Math.sin(Date.now() / 4000) * .6;
    put('#counterTemp', deg(t));
    put('#footTemp', 'Holding ' + deg(-18.2 + Math.sin(Date.now() / 5200) * .3));
  }, 2000);

  (function raf() { drawLine(); requestAnimationFrame(raf); })();
})();

/* ═══════════ THE DRAWING ═══════════ */
/* A quiet illustration of the order: soft gradients, a hairline edge,
   no glow. "Section" turns it into a technical drawing instead.        */
function drawBuild(ctx, W, H, o) {
  const cx = W / 2;
  const R = Math.min(W * .175, H * .125);
  const baseY = H * (o.vessel === 'cone' ? .64 : .74);
  const n = o.scoops.length;
  const rot = o.rot || 0;
  const airK = clamp((o.air - 8) / 56, 0, 1);
  const tempK = clamp((o.temp + 24) / 16, 0, 1);
  const line = o.xray ? ink(.55) : ink(.22);

  ctx.clearRect(0, 0, W, H);
  ctx.save();
  ctx.translate(cx, 0); ctx.rotate(Math.sin(rot) * .03); ctx.translate(-cx, 0);
  ctx.lineJoin = 'round';

  /* soft contact shadow */
  if (!o.xray) {
    const g = ctx.createRadialGradient(cx, baseY + R * 2.2, R * .2, cx, baseY + R * 2.2, R * 2.4);
    g.addColorStop(0, ink(.16)); g.addColorStop(1, ink(0));
    ctx.fillStyle = g;
    ctx.beginPath(); ctx.ellipse(cx, baseY + R * 2.3, R * 2.1, R * .34, 0, 0, 7); ctx.fill();
  }

  /* vessel */
  if (o.vessel === 'cone') {
    const topW = R * 1.2, tipY = baseY + R * 2.5;
    ctx.beginPath();
    ctx.moveTo(cx - topW, baseY); ctx.lineTo(cx + topW, baseY); ctx.lineTo(cx, tipY); ctx.closePath();
    if (!o.xray) {
      const g = ctx.createLinearGradient(cx - topW, 0, cx + topW, 0);
      g.addColorStop(0, '#A07C4C'); g.addColorStop(.34, '#D9BA85');
      g.addColorStop(.62, '#C7A46E'); g.addColorStop(1, '#8E6C3F');
      ctx.fillStyle = g; ctx.fill();
      ctx.save(); ctx.clip();
      ctx.strokeStyle = 'rgba(94,66,32,.26)'; ctx.lineWidth = 1;
      for (let i = -6; i <= 10; i++) {
        ctx.beginPath(); ctx.moveTo(cx - topW + i * 16, baseY); ctx.lineTo(cx - topW + i * 16 + R * 1.4, tipY); ctx.stroke();
        ctx.beginPath(); ctx.moveTo(cx + topW - i * 16, baseY); ctx.lineTo(cx + topW - i * 16 - R * 1.4, tipY); ctx.stroke();
      }
      ctx.restore();
    }
    ctx.strokeStyle = line; ctx.lineWidth = 1; ctx.stroke();
    ctx.beginPath(); ctx.ellipse(cx, baseY, topW, R * .24, 0, 0, 7);
    if (!o.xray) { ctx.fillStyle = '#BE9A63'; ctx.fill(); }
    ctx.strokeStyle = line; ctx.stroke();
  } else if (o.vessel === 'cup') {
    const tw = R * 1.45, bw = R * 1.08, bh = baseY + R * 1.8;
    ctx.beginPath();
    ctx.moveTo(cx - tw, baseY); ctx.lineTo(cx + tw, baseY);
    ctx.lineTo(cx + bw, bh); ctx.lineTo(cx - bw, bh); ctx.closePath();
    if (!o.xray) { ctx.fillStyle = ink(.05); ctx.fill(); }
    ctx.strokeStyle = line; ctx.lineWidth = 1; ctx.stroke();
    ctx.beginPath(); ctx.ellipse(cx, baseY, tw, R * .26, 0, 0, 7); ctx.stroke();
  } else if (o.vessel === 'tulip') {
    const tw = R * 1.38, stemY = baseY + R * 2.1;
    ctx.beginPath();
    ctx.moveTo(cx - tw, baseY);
    ctx.quadraticCurveTo(cx - tw * .5, baseY + R * 1.4, cx - R * .1, stemY);
    ctx.lineTo(cx + R * .1, stemY);
    ctx.quadraticCurveTo(cx + tw * .5, baseY + R * 1.4, cx + tw, baseY);
    ctx.closePath();
    if (!o.xray) { ctx.fillStyle = ink(.045); ctx.fill(); }
    ctx.strokeStyle = line; ctx.lineWidth = 1; ctx.stroke();
    ctx.beginPath(); ctx.ellipse(cx, stemY + R * .46, R * .84, R * .16, 0, 0, 7); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(cx, stemY); ctx.lineTo(cx, stemY + R * .46); ctx.stroke();
  } else {
    ctx.beginPath(); ctx.ellipse(cx, baseY + R * .45, R * 1.85, R * .4, 0, 0, 7);
    if (!o.xray) { ctx.fillStyle = ink(.05); ctx.fill(); }
    ctx.strokeStyle = line; ctx.lineWidth = 1; ctx.stroke();
  }

  /* scoops */
  const spacing = R * (1.36 - airK * .12);
  for (let i = 0; i < n; i++) {
    const hex = o.scoops[i];
    const cy = baseY - R * .46 - i * spacing;
    const rr = R * (.92 + airK * .1) * (1 - i * .028);
    const x = cx + (state.reduced ? 0 : Math.sin(rot * 1.4 + i) * R * .02);

    if (o.xray) {
      ctx.strokeStyle = rgba(hex, .85); ctx.lineWidth = 1;
      ctx.beginPath(); ctx.arc(x, cy, rr, 0, 7); ctx.stroke();
      ctx.fillStyle = rgba(hex, .06);
      ctx.beginPath(); ctx.arc(x, cy, rr, 0, 7); ctx.fill();
      ctx.setLineDash([2, 4]); ctx.strokeStyle = ink(.35);
      ctx.beginPath(); ctx.moveTo(x - rr - 10, cy); ctx.lineTo(x + rr + 10, cy); ctx.stroke();
      ctx.setLineDash([]);
      ctx.fillStyle = ink(.6); ctx.textAlign = 'left';
      ctx.font = '11px Inter, system-ui, sans-serif';
      ctx.fillText(`${(rr / R * 42).toFixed(0)} mm`, x + rr + 14, cy + 4);
      continue;
    }

    ctx.save();
    ctx.beginPath();
    const seg = 80;
    for (let a = 0; a <= seg; a++) {
      const ang = (a / seg) * Math.PI * 2 - Math.PI / 2;
      const bump = 1 + Math.sin(ang * 5 + i * 1.6) * (.024 + airK * .022);
      const px = x + Math.cos(ang) * rr * bump;
      const py = cy + Math.sin(ang) * rr * bump * (1 - tempK * .04);
      a === 0 ? ctx.moveTo(px, py) : ctx.lineTo(px, py);
    }
    ctx.closePath();
    const g = ctx.createRadialGradient(x - rr * .32, cy - rr * .38, rr * .08, x, cy, rr * 1.12);
    g.addColorStop(0, shade(hex, .3));
    g.addColorStop(.5, hex);
    g.addColorStop(1, shade(hex, -.34));
    ctx.fillStyle = g; ctx.fill();
    ctx.strokeStyle = rgba(hex, .5); ctx.lineWidth = 1; ctx.stroke();
    ctx.clip();
    ctx.globalAlpha = .18 - tempK * .08;
    for (let s = 0; s < 18; s++) {
      const a2 = rnd(0, 6.28), d2 = Math.sqrt(Math.random()) * rr;
      ctx.fillStyle = s % 2 ? shade(hex, .4) : shade(hex, -.32);
      ctx.beginPath(); ctx.arc(x + Math.cos(a2) * d2, cy + Math.sin(a2) * d2, rnd(.6, 1.6), 0, 7); ctx.fill();
    }
    ctx.globalAlpha = 1;
    const sg = ctx.createRadialGradient(x - rr * .34, cy - rr * .42, 0, x - rr * .34, cy - rr * .42, rr * .72);
    sg.addColorStop(0, 'rgba(255,255,255,.34)'); sg.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.fillStyle = sg; ctx.fillRect(x - rr, cy - rr, rr * 2, rr * 2);
    ctx.restore();
  }
  ctx.restore();
}

/* ═══════════ BUILD A CONE ═══════════ */
const builder = (() => {
  const B = state.build;
  const vesselOf = () => VESSELS.find(v => v.id === B.vessel);

  $('#vesselSeg').innerHTML = VESSELS.map(v => `<button data-vessel="${v.id}">${v.label}</button>`).join('');
  $('#toppingChips').innerHTML = TOPPINGS.map(t =>
    `<button class="chip" data-top="${t.id}">${t.label}<small>+${money(t.price)}</small></button>`).join('');
  $('#flavorChips').innerHTML = FLAVORS.map((f, i) =>
    `<button class="chip" data-fill="${i}" style="--c:${f.hue}"><i aria-hidden="true"></i>${f.name}</button>`).join('');

  function renderSlots() {
    $('#stackSlots').innerHTML = B.scoops.map((fi, i) =>
      `<button class="slot ${i === B.sel ? 'sel' : ''}" data-slot="${i}" style="--sc:${FLAVORS[fi].hue}"
         aria-label="Scoop ${i + 1}: ${FLAVORS[fi].name}"><em>${i + 1}</em><i aria-hidden="true"></i></button>`).join('');
    put('#scoopCount', `${B.scoops.length} of ${vesselOf().cap}`);
    $('#scoopFill').style.width = (B.scoops.length / vesselOf().cap * 100) + '%';
    $$('[data-slot]').forEach(s => s.onclick = () => { B.sel = +s.dataset.slot; renderSlots(); });
  }

  const sums = () => {
    const v = vesselOf();
    const base = B.scoops.reduce((s, i) => s + FLAVORS[i].price, 0);
    const tops = [...B.toppings].reduce((s, id) => s + TOPPINGS.find(t => t.id === id).price, 0);
    return {
      v, total: Math.max(0, base + v.price + tops),
      kcal: Math.round(B.scoops.reduce((s, i) => s + FLAVORS[i].kcal, 0) * (1 - (B.air - 28) / 260) + B.toppings.size * 34),
      mass: Math.round(B.scoops.length * 92 * (1 - (B.air - 28) / 200) + B.toppings.size * 6)
    };
  };
  const hash = () => {
    const s = B.scoops.join('') + B.vessel + B.temp + B.air + [...B.toppings].sort().join('');
    let h = 0; for (const ch of s) h = (h * 31 + ch.charCodeAt(0)) >>> 0;
    return `CC-${pad(h % 10000, 4)}-${pad(h % 997, 3)}`;
  };

  function renderTicket() {
    const { total, kcal, mass, v } = sums();
    const rows = [
      ...B.scoops.map((i, k) => [`Scoop ${k + 1} — ${FLAVORS[i].name}`, money(FLAVORS[i].price)]),
      [v.label, (v.price < 0 ? '−' : '+') + money(Math.abs(v.price))],
      ...[...B.toppings].map(id => {
        const t = TOPPINGS.find(x => x.id === id);
        return [t.label, '+' + money(t.price)];
      })
    ];
    $('#ticketList').innerHTML = rows.map(([a, b], i) =>
      `<li style="animation-delay:${i * 30}ms"><span>${a}</span><b>${b}</b></li>`).join('');
    put('#ticketKcal', `${kcal} kcal`);
    put('#ticketMass', `${mass} g`);
    put('#ticketTotal', money(total));
    put('#buildHash', hash());
    put('#pinMass', `${mass} g`);
    put('#topCount', B.toppings.size ? `${B.toppings.size} chosen` : 'none');
    put('#vesselCap', `holds ${vesselOf().cap}`);
    put('#vesselDesc', vesselOf().desc);
    $$('[data-vessel]').forEach(b => b.classList.toggle('on', b.dataset.vessel === B.vessel));
    $$('[data-top]').forEach(b => b.classList.toggle('on', B.toppings.has(b.dataset.top)));
    $$('[data-fill]').forEach(b => b.classList.toggle('on', +b.dataset.fill === B.scoops[B.sel]));
  }
  const render = () => { renderSlots(); renderTicket(); };

  $$('[data-scoop]').forEach(b => b.onclick = () => {
    const d = +b.dataset.scoop, cap = vesselOf().cap;
    if (d > 0 && B.scoops.length >= cap) return toast(`A ${vesselOf().label.toLowerCase()} holds ${cap} scoops.`);
    if (d < 0 && B.scoops.length <= 1) return toast('One scoop is the minimum.');
    d > 0 ? B.scoops.push(state.flavour) : B.scoops.pop();
    B.sel = clamp(B.sel, 0, B.scoops.length - 1);
    render();
  });
  $$('[data-fill]').forEach(b => b.onclick = () => { B.scoops[B.sel] = +b.dataset.fill; render(); });
  $$('[data-vessel]').forEach(b => b.onclick = () => {
    B.vessel = b.dataset.vessel;
    const cap = vesselOf().cap;
    if (B.scoops.length > cap) { B.scoops = B.scoops.slice(0, cap); toast(`Trimmed to ${cap} scoops.`); }
    B.sel = clamp(B.sel, 0, B.scoops.length - 1);
    render();
  });
  $$('[data-top]').forEach(b => b.onclick = () => {
    const id = b.dataset.top;
    B.toppings.has(id) ? B.toppings.delete(id) : B.toppings.add(id);
    render();
  });

  const TEMP_HINTS = [
    [-24, 'Glass-hard. A chisel job, but the aroma is locked in.'],
    [-19, 'Snaps under the scoop and melts slowly.'],
    [-15, 'Structured. Holds an edge on the spoon.'],
    [-12, 'The service window — what the counter actually hands over.'],
    [-10, 'Soft-set. Ribbons off the spatula.'],
    [-8,  'Nearly liquid. Drips inside ninety seconds.']
  ];
  $('#tempRange').oninput = e => {
    B.temp = +e.target.value;
    put('#tempVal', deg(B.temp));
    put('#tempHint', ([...TEMP_HINTS].reverse().find(([t]) => B.temp >= t) || TEMP_HINTS[0])[1]);
    renderTicket();
  };

  (function knob() {
    const el = $('#knob'), fill = $('#knobFill'), grip = $('#knobGrip');
    const MIN = 8, MAX = 64, LEN = 289, ARC = 216;
    const set = v => {
      B.air = clamp(v, MIN, MAX);
      const k = (B.air - MIN) / (MAX - MIN);
      fill.style.strokeDasharray = `${ARC * k} ${LEN}`;
      grip.style.transform = `rotate(${-135 + k * 270}deg)`;
      put('#knobNum', String(Math.round(B.air)));
      put('#airVal', Math.round(B.air) + '%');
      el.setAttribute('aria-valuenow', Math.round(B.air));
      el.setAttribute('aria-valuetext', `${Math.round(B.air)} percent air`);
      renderTicket();
    };
    let drag = false, sy = 0, sv = 0;
    el.addEventListener('pointerdown', e => { drag = true; sy = e.clientY; sv = B.air; el.setPointerCapture(e.pointerId); });
    el.addEventListener('pointermove', e => { if (drag) set(sv + (sy - e.clientY) * .4); });
    el.addEventListener('pointerup', () => drag = false);
    el.addEventListener('keydown', e => {
      if (['ArrowUp', 'ArrowRight'].includes(e.key)) { set(B.air + 2); e.preventDefault(); }
      if (['ArrowDown', 'ArrowLeft'].includes(e.key)) { set(B.air - 2); e.preventDefault(); }
    });
    set(B.air);
  })();

  $('#spinBtn').onclick = e => { B.spin = !B.spin; e.currentTarget.setAttribute('aria-pressed', B.spin); };
  $('#xrayBtn').onclick = e => {
    B.xray = !B.xray; e.currentTarget.setAttribute('aria-pressed', B.xray);
    toast(B.xray ? 'Section view — measured across the middle.' : 'Back to the drawing.');
  };
  $('#resetBtn').onclick = () => {
    B.scoops = [0, 1, 4]; B.vessel = 'cone'; B.temp = -14; B.toppings = new Set(['shard']); B.sel = 0;
    $('#tempRange').value = -14; put('#tempVal', '−14.0 °C');
    render(); toast('Back to the house cone.');
  };
  $('#fdAdd').onclick = () => {
    B.scoops[B.sel] = state.flavour;
    render();
    $('#build').scrollIntoView({ behavior: state.reduced ? 'auto' : 'smooth' });
    toast(`${F().name} added to scoop ${B.sel + 1}.`);
  };

  let sending = false;
  $('#fabBtn').onclick = () => {
    if (sending) return;
    sending = true;
    const btn = $('#fabBtn'), fill = $('#fabFill'), msg = $('#fabMsg');
    btn.disabled = true;
    const steps = ['Writing the ticket', 'Tempering to −18.2 °C', 'Portioning 92 g', 'Plating'];
    let p = 0, si = -1;
    const iv = setInterval(() => {
      p += rnd(3, 7);
      fill.style.width = clamp(p, 0, 100) + '%';
      const s = Math.min(steps.length - 1, Math.floor(p / (100 / steps.length)));
      if (s !== si) { si = s; msg.textContent = steps[si] + '…'; }
      if (p >= 100) {
        clearInterval(iv);
        msg.textContent = `Ticket ${hash()} is at the pass. (Demo only — nothing was sent.)`;
        btn.disabled = false; sending = false;
        toast('Order sent to the counter.');
        setTimeout(() => { fill.style.width = '0%'; msg.textContent = "Nothing leaves this page — it's a demo counter."; }, 6000);
      }
    }, 130);
  };

  /* drawing */
  const cv = $('#buildCanvas'), ctx = cv.getContext('2d');
  const dpr = Math.min(devicePixelRatio || 1, 2);
  const fit = () => {
    const r = cv.getBoundingClientRect();
    if (r.width < 2) return;
    cv.width = r.width * dpr; cv.height = (r.width * 700 / 640) * dpr;
  };
  fit(); addEventListener('resize', fit);
  let rot = 0, drag = false, sx = 0, sr = 0;
  cv.addEventListener('pointerdown', e => { drag = true; sx = e.clientX; sr = rot; cv.setPointerCapture(e.pointerId); });
  cv.addEventListener('pointermove', e => { if (drag) rot = sr + (e.clientX - sx) * .01; });
  cv.addEventListener('pointerup', () => drag = false);

  (function raf() {
    if (B.spin && !drag && !state.reduced) rot += .006;
    drawBuild(ctx, cv.width, cv.height, {
      scoops: B.scoops.map(i => FLAVORS[i].hue),
      vessel: B.vessel, rot, air: B.air, temp: B.temp, xray: B.xray
    });
    requestAnimationFrame(raf);
  })();

  setInterval(() => {
    const d = new Date();
    put('#ticketTime', `${pad(d.getHours())}:${pad(d.getMinutes())}`);
  }, 1000);

  render();
  return { render, loadFlavour: i => { B.scoops[B.sel] = i; render(); } };
})();

/* ═══════════ HOW IT'S MADE ═══════════ */
(function process() {
  $('#processSteps').innerHTML = PROCESS.map(p => `
    <li class="pstep" data-step>
      <span class="pstep__n">${p.n}</span>
      <div>
        <p class="pstep__k">${p.kicker}</p>
        <h3>${p.title}</h3>
        <p>${p.body}</p>
        <p class="pstep__m">${p.metric[0]} <b>${p.metric[1]}</b></p>
      </div>
    </li>`).join('');

  const wrap = $('#process'), fill = $('#procFill'), clock = $('#procClock'), phase = $('#procPhase');
  const steps = $$('[data-step]');
  let active = -1, prog = 0, target = 0;

  const update = () => {
    const r = wrap.getBoundingClientRect();
    target = clamp((innerHeight * .6 - r.top) / Math.max(1, r.height), 0, 1);
    let best = 0, bd = Infinity;
    steps.forEach((s, i) => {
      const sr = s.getBoundingClientRect();
      const d = Math.abs(sr.top + sr.height / 2 - innerHeight * .45);
      if (d < bd) { bd = d; best = i; }
    });
    if (best !== active) {
      active = best;
      steps.forEach((s, i) => s.classList.toggle('on', i === best));
      phase.textContent = PROCESS[best].title;
    }
  };
  addEventListener('scroll', update, { passive: true });
  addEventListener('resize', update);
  update();

  (function raf() {
    prog = state.reduced ? target : lerp(prog, target, .08);
    fill.style.width = (prog * 100) + '%';
    const mins = 4 * 60 + prog * 13 * 60;
    clock.textContent = `${pad(Math.floor(mins / 60))}:${pad(Math.floor(mins % 60))}`;
    requestAnimationFrame(raf);
  })();
})();

/* ═══════════ ROOMS ═══════════ */
(function rooms() {
  $('#mapNodes').innerHTML = LOCATIONS.map(l =>
    `<button class="mnode" data-node="${l.id}" data-status="${l.status}"
       style="left:${l.x}%;top:${l.y}%" aria-label="${l.city}, ${l.status.toLowerCase()}">
       <i aria-hidden="true"></i><b>${l.city}</b></button>`).join('');
  const label = { OPEN: 'Open', PREP: 'Opening soon', CLOSED: 'Closed today' };
  $('#mapList').innerHTML = LOCATIONS.map((l, i) => `
    <li class="mrow" data-row="${l.id}" data-status="${l.status}">
      <span class="mrow__n">${pad(i + 1)}</span>
      <div><h4>${l.city}</h4><p>${l.room}</p></div>
      <div class="mrow__s">${label[l.status]}
        <em>${l.status === 'CLOSED' ? '—' : `${l.queue} waiting · ${deg(l.temp)}`}</em></div>
    </li>`).join('');

  const link = id => {
    $$('.mnode').forEach(n => n.classList.toggle('on', n.dataset.node === id));
    $$('.mrow').forEach(n => n.classList.toggle('on', n.dataset.row === id));
  };
  $$('.mrow').forEach(r => { r.onmouseenter = () => link(r.dataset.row); r.onclick = () => link(r.dataset.row); });
  $$('.mnode').forEach(n => { n.onmouseenter = () => link(n.dataset.node); n.onfocus = () => link(n.dataset.node); });

  const cv = $('#mapCanvas'), ctx = cv.getContext('2d');
  const dpr = Math.min(devicePixelRatio || 1, 2);
  const fit = () => {
    const r = cv.getBoundingClientRect();
    if (r.width < 2 || r.height < 2) return;
    cv.width = r.width * dpr; cv.height = r.height * dpr; draw();
  };
  function draw() {
    const W = cv.width, H = cv.height;
    if (!W) return;
    ctx.clearRect(0, 0, W, H);
    ctx.strokeStyle = ink(.10); ctx.lineWidth = 1;
    for (let i = 1; i < 12; i++) { ctx.beginPath(); ctx.moveTo(W * i / 12, 0); ctx.lineTo(W * i / 12, H); ctx.stroke(); }
    for (let i = 1; i < 7; i++) {
      const y = H * i / 7;
      ctx.beginPath();
      for (let x = 0; x <= W; x += 10 * dpr) ctx.lineTo(x, y + Math.sin(x / W * Math.PI) * 8 * dpr * (i - 3.5) / 3.5);
      ctx.stroke();
    }
    const pts = LOCATIONS.map(l => ({ x: l.x / 100 * W, y: l.y / 100 * H }));
    ctx.strokeStyle = ink(.2); ctx.setLineDash([3 * dpr, 4 * dpr]);
    for (let i = 0; i < pts.length - 1; i++) {
      const a = pts[i], b = pts[i + 1];
      ctx.beginPath(); ctx.moveTo(a.x, a.y);
      ctx.quadraticCurveTo((a.x + b.x) / 2, Math.min(a.y, b.y) - H * .14, b.x, b.y);
      ctx.stroke();
    }
    ctx.setLineDash([]);
  }
  fit(); addEventListener('resize', fit);
  new ResizeObserver(fit).observe(cv);
})();

/* ═══════════ RESERVE ═══════════ */
$('#terminal').addEventListener('submit', e => {
  e.preventDefault();
  const fd = new FormData(e.currentTarget);
  const name = (fd.get('name') || '').toString().trim();
  const log = $('#termLog');
  log.innerHTML = `
    <div>Thank you${name ? ', ' + name : ''} — order <b>${$('#buildHash').textContent}</b> noted.</div>
    <div>${fd.get('node')}, pick-up at <b>${fd.get('time')}</b>.</div>
    <div>This is a demonstration form: nothing was sent, stored or tracked.</div>`;
  toast('Reservation noted (demo only).');
});

/* ═══════════ PREFERENCES ═══════════ */
const prefs = {
  motion(on) {
    state.reduced = on;
    document.body.classList.toggle('reduced', on);
    document.documentElement.classList.toggle('no-smooth', on);
    toast(on ? 'Animation reduced.' : 'Animation on.');
  },
  theme(on) {
    document.documentElement.dataset.theme = on ? 'dark' : 'light';
    toast(on ? 'Dark room.' : 'Daylight.');
  }
};
$$('[data-toggle]').forEach(b => b.onclick = () => {
  const on = b.getAttribute('aria-pressed') !== 'true';
  b.setAttribute('aria-pressed', on);
  prefs[b.dataset.toggle](on);
});
if (state.reduced) {
  document.body.classList.add('reduced');
  $('[data-toggle="motion"]').setAttribute('aria-pressed', 'true');
}

/* ═══════════ COMMANDS (⌘K) ═══════════ */
(function palette() {
  const el = $('#palette'), input = $('#paletteInput'), list = $('#paletteList');
  let items = [], sel = 0, open = false;

  const build = () => [
    ...NAV.map(n => ({ label: n.label, kind: 'Go to', run: () =>
      document.getElementById(n.id).scrollIntoView({ behavior: state.reduced ? 'auto' : 'smooth' }) })),
    ...FLAVORS.map((f, i) => ({ label: f.name, kind: 'Flavour', c: f.hue, run: () => {
      gallery.select(i); $('#flavours').scrollIntoView({ behavior: state.reduced ? 'auto' : 'smooth' }); } })),
    ...FLAVORS.map((f, i) => ({ label: `Add ${f.name} to my cone`, kind: 'Build', c: f.hue, run: () => {
      builder.loadFlavour(i); toast(`${f.name} added.`); } })),
    ...VESSELS.map(v => ({ label: v.label, kind: 'Serve in', run: () => $(`[data-vessel="${v.id}"]`).click() })),
    { label: 'Section view of my cone', kind: 'Build', run: () => $('#xrayBtn').click() },
    { label: 'Send my order to the counter', kind: 'Build', run: () => {
      $('#build').scrollIntoView({ behavior: 'smooth' }); setTimeout(() => $('#fabBtn').click(), 700); } },
    { label: 'Start the cone again', kind: 'Build', run: () => $('#resetBtn').click() },
    { label: 'Reduce animation', kind: 'Setting', run: () => $('[data-toggle="motion"]').click() },
    { label: 'Switch light / dark', kind: 'Setting', run: () => $('[data-toggle="theme"]').click() }
  ];

  const mark = () => $$('#paletteList li').forEach((li, k) => li.classList.toggle('sel', k === sel));
  function render(q = '') {
    const all = build();
    items = q ? all.filter(i => (i.label + i.kind).toLowerCase().includes(q.toLowerCase())) : all;
    sel = 0;
    list.innerHTML = items.length
      ? items.map((i, k) => `<li data-i="${k}" class="${k === 0 ? 'sel' : ''}" ${i.c ? `style="--c:${i.c}"` : ''}>
          <i aria-hidden="true"></i>${i.label}<em>${i.kind}</em></li>`).join('')
      : '<li><i aria-hidden="true"></i>Nothing matches that</li>';
    $$('#paletteList li').forEach(li => {
      if (li.dataset.i === undefined) return;
      li.onmouseenter = () => { sel = +li.dataset.i; mark(); };
      li.onclick = run;
    });
  }
  const run = () => { const it = items[sel]; if (!it) return; close(); it.run(); };
  const show = () => { open = true; el.hidden = false; input.value = ''; render(); input.focus(); };
  const close = () => { open = false; el.hidden = true; };

  input.oninput = () => render(input.value);
  $('[data-close]', el).onclick = close;
  $('#menuBtn').onclick = show;

  addEventListener('keydown', e => {
    if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') { e.preventDefault(); open ? close() : show(); return; }
    if (open) {
      if (e.key === 'Escape') close();
      if (e.key === 'ArrowDown') { sel = (sel + 1) % Math.max(1, items.length); mark(); e.preventDefault(); }
      if (e.key === 'ArrowUp') { sel = (sel - 1 + items.length) % Math.max(1, items.length); mark(); e.preventDefault(); }
      if (e.key === 'Enter') { run(); e.preventDefault(); }
      return;
    }
    if (e.target.closest('input,select,textarea')) return;
    if (/^[1-7]$/.test(e.key)) document.getElementById(NAV[+e.key - 1].id)
      ?.scrollIntoView({ behavior: state.reduced ? 'auto' : 'smooth' });
    if (e.key === 'ArrowRight') gallery.next();
    if (e.key === 'ArrowLeft') gallery.prev();
  });
})();

/* ═══════════ START ═══════════ */
gallery.select(0, true);
