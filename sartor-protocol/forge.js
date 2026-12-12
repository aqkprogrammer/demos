/* forge.js — the cloth configurator.
 *
 * The weave is drawn thread by thread at roughly forty times life size: warp
 * over weft according to the cloth's own weave, lit by a movable highlight so
 * the surface reads as wool rather than as a pattern swatch. */

import { CLOTHS, LAPELS, VENTS, ACCENTS } from './data.js';

const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const lerp = (a, b, t) => a + (b - a) * t;
const hex2rgb = h => { const m = h.replace('#', ''); return [0, 2, 4].map(i => parseInt(m.slice(i, i + 2), 16)); };
const mix = (a, b, t) => a.map((v, i) => Math.round(lerp(v, b[i], t)));
const rgb = (c, a = 1) => `rgba(${c[0]},${c[1]},${c[2]},${a})`;

export function initForge(ui) {
  const S = {
    cloth: CLOTHS[0], lapel: LAPELS[0], vent: VENTS[0], accent: ACCENTS[0],
    density: 72, silhouette: 54, canvasAmt: 68,
    price: 0, priceShown: 0, light: { x: .42, y: .34 }, t: 0,
  };

  const $ = id => document.getElementById(id);
  const weave = $('weave'), wctx = weave.getContext('2d');

  /* ── controls ──────────────────────────────────────────────────── */
  CLOTHS.forEach(c => {
    const b = document.createElement('button');
    b.className = 'sw'; b.type = 'button'; b.dataset.id = c.id;
    b.title = `${c.name} — ${c.mill}`;
    b.setAttribute('aria-label', `${c.name}, ${c.mill}`);
    b.innerHTML = `<i style="background:linear-gradient(135deg,${c.warp},${c.hex} 55%,${c.weft})"></i>`;
    b.addEventListener('click', () => { S.cloth = c; sync(); ui.toast(`${c.name} — ${c.mill}`); });
    $('cloths').appendChild(b);
  });

  function seg(host, items, key, label) {
    host.innerHTML = '';
    items.forEach(it => {
      const b = document.createElement('button');
      b.type = 'button'; b.dataset.id = it.id;
      b.textContent = it.name;
      b.addEventListener('click', () => { S[key] = it; sync(); ui.toast(`${label}: ${it.name.toLowerCase()}`); });
      host.appendChild(b);
    });
  }
  seg($('lapels'), LAPELS, 'lapel', 'Lapel');
  seg($('vents'), VENTS, 'vent', 'Vent');

  ACCENTS.forEach(a => {
    const b = document.createElement('button');
    b.className = 'acc'; b.type = 'button'; b.dataset.id = a.id;
    b.style.background = a.hex;
    b.title = a.name;
    b.setAttribute('aria-label', `Lining silk: ${a.name}`);
    b.addEventListener('click', () => {
      S.accent = a;
      document.documentElement.dataset.accent = a.id;
      sync();
      ui.toast(`Lining silk — ${a.name}`);
    });
    $('accents').appendChild(b);
  });

  ['density', 'silhouette', 'canvasAmt'].forEach(id =>
    $(id).addEventListener('input', e => { S[id] = Number(e.target.value); sync(); }));

  $('randomise').addEventListener('click', randomise);
  $('commit').addEventListener('click', () => {
    const ref = `SX-${Math.floor(Math.random() * 8999 + 1000)}`;
    $('forgeRev').textContent = ref;
    ui.toast(`Saved as ${ref} — we'll have it at your first fitting`);
  });

  function randomise() {
    S.cloth = CLOTHS[Math.floor(Math.random() * CLOTHS.length)];
    S.lapel = LAPELS[Math.floor(Math.random() * LAPELS.length)];
    S.vent = VENTS[Math.floor(Math.random() * VENTS.length)];
    S.density = 30 + Math.floor(Math.random() * 88);
    S.silhouette = Math.floor(Math.random() * 100);
    S.canvasAmt = Math.floor(Math.random() * 100);
    ['density', 'silhouette', 'canvasAmt'].forEach(k => ($(k).value = S[k]));
    sync();
    ui.toast(`${S.cloth.name}, ${S.lapel.name.toLowerCase()} lapel`);
  }

  /* ── derived ───────────────────────────────────────────────────── */
  function compute() {
    const c = S.cloth;
    return {
      drape: clamp(c.drape + (S.silhouette - 50) * 0.55 - S.canvasAmt * 0.18, 4, 100),
      structure: clamp(c.structure + S.canvasAmt * 0.34 - (S.silhouette - 50) * 0.3 + S.lapel.structure, 4, 100),
      luster: clamp(c.luster + (S.density - 72) * 0.28 + S.lapel.luster, 4, 100),
      weight: clamp((c.weight - 240) / 1.4 + S.canvasAmt * 0.2, 4, 100),
      thermal: clamp(c.thermal + S.canvasAmt * 0.18 + (S.density - 72) * 0.22, 4, 100),
      hours: Math.round(58 + S.canvasAmt * 0.34 + S.lapel.delta / 90 + (S.density - 28) * 0.16),
      price: Math.round(c.price + S.lapel.delta + S.vent.delta + (S.density - 28) * 34
        + S.canvasAmt * 22 + Math.abs(S.silhouette - 50) * 8),
      ends: S.density, picks: Math.round(S.density * 0.86),
    };
  }

  /* Plain-language readings, so the numbers mean something to a customer. */
  const READING = (v, low, high) => (v < 34 ? low : v > 67 ? high : 'balanced');
  const ATTRS = [
    { k: 'Structure', get: d => d.structure, note: d => READING(d.structure, 'soft', 'sharp') },
    { k: 'Drape',     get: d => d.drape,     note: d => READING(d.drape, 'crisp', 'fluid') },
    { k: 'Lustre',    get: d => d.luster,    note: d => READING(d.luster, 'matte', 'bright') },
    { k: 'Weight',    get: d => d.weight,    note: d => READING(d.weight, 'light', 'heavy') },
    { k: 'Warmth',    get: d => d.thermal,   note: d => READING(d.thermal, 'cool', 'warm') },
  ];

  /* ── sync ──────────────────────────────────────────────────────── */
  function sync() {
    const d = compute();
    document.querySelectorAll('#cloths .sw').forEach(b => b.classList.toggle('on', b.dataset.id === S.cloth.id));
    document.querySelectorAll('#lapels button').forEach(b => b.classList.toggle('on', b.dataset.id === S.lapel.id));
    document.querySelectorAll('#vents button').forEach(b => b.classList.toggle('on', b.dataset.id === S.vent.id));
    document.querySelectorAll('#accents .acc').forEach(b => b.classList.toggle('on', b.dataset.id === document.documentElement.dataset.accent));

    $('clothMill').textContent = S.cloth.mill;
    $('densityVal').textContent = S.density;
    $('silVal').textContent = S.silhouette;
    $('canvasVal').textContent = S.canvasAmt;
    $('weaveName').textContent = S.cloth.weave === 'twill' ? 'Twill 2/1'
      : S.cloth.weave[0].toUpperCase() + S.cloth.weave.slice(1);
    $('weaveMag').textContent = Math.round(20 + S.density * 0.6);

    const r = document.documentElement.style;
    r.setProperty('--cloth-base', S.cloth.hex);
    r.setProperty('--cloth-warp', S.cloth.warp);
    r.setProperty('--cloth-weft', S.cloth.weft);

    $('weaveStrip').innerHTML = [
      ['Ends/cm', d.ends], ['Picks/cm', d.picks],
      ['Weight', S.cloth.weight + ' g'], ['Mill', S.cloth.mill.split(' ')[0]],
    ].map(([k, v]) => `<div>${k}<b>${v}</b></div>`).join('');

    $('attrs').innerHTML = ATTRS.map(a => {
      const v = a.get(d);
      return `<li>
        <span class="k">${a.k}</span><span class="v">${a.note(d)}</span>
        <span class="track"><i style="width:${Math.round(v)}%"></i></span>
      </li>`;
    }).join('');

    $('spec').innerHTML = [
      ['Cloth', S.cloth.name],
      ['Weave', S.cloth.weave[0].toUpperCase() + S.cloth.weave.slice(1)],
      ['Lapel', `${S.lapel.name} · ${S.lapel.width} mm`],
      ['Vent', S.vent.name],
      ['Canvas', `${S.canvasAmt}% floating`],
      ['Drop', `${(6 + S.silhouette / 12).toFixed(1)} cm`],
      ['Bench hours', d.hours],
      ['Ready in', `${Math.round(d.hours / 6)} weeks`],
    ].map(([k, v]) => `<div><dt>${k}</dt><dd>${v}</dd></div>`).join('');

    $('priceNote').textContent = `includes three fittings · ${d.hours} hours at the bench`;
    S.price = d.price;
  }

  /* ── weave ─────────────────────────────────────────────────────── */
  function weaveOn(type, i, j) {
    switch (type) {
      case 'plain': return (i + j) % 2 === 0;
      case 'twill': return ((i + j) % 3) < 2;
      case 'herringbone': {
        const band = Math.floor(i / 8) % 2 === 0;
        return ((band ? i + j : i - j) % 4 + 4) % 4 < 2;
      }
      case 'birdseye': return (i % 4 === 0 && j % 4 === 0) || ((i + 2) % 4 === 0 && (j + 2) % 4 === 0) || ((i + j) % 2 === 0 && i % 4 < 2);
      case 'hopsack': return (Math.floor(i / 2) + Math.floor(j / 2)) % 2 === 0;
      default: return (i + j) % 2 === 0;
    }
  }

  function drawWeave() {
    const rect = weave.getBoundingClientRect();
    if (!rect.width) return;
    const dpr = Math.min(2, devicePixelRatio || 1);
    if (weave.width !== Math.floor(rect.width * dpr)) {
      weave.width = Math.floor(rect.width * dpr);
      weave.height = Math.floor(rect.height * dpr);
    }
    const w = rect.width, h = rect.height;
    wctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    const cells = Math.round(lerp(18, 82, (S.density - 28) / 92));
    const cw = w / cells, ch = cw;
    const rows = Math.ceil(h / ch) + 1;
    const warp = hex2rgb(S.cloth.warp), weft = hex2rgb(S.cloth.weft), base = hex2rgb(S.cloth.hex);
    const lx = S.light.x * w, ly = S.light.y * h;
    const maxD = Math.hypot(w, h);

    wctx.fillStyle = rgb(mix(base, [0, 0, 0], .34));
    wctx.fillRect(0, 0, w, h);

    for (let j = 0; j < rows; j++) {
      for (let i = 0; i < cells; i++) {
        const up = weaveOn(S.cloth.weave, i, j);
        const x = i * cw, y = j * ch;
        const d = Math.hypot(x + cw / 2 - lx, y + ch / 2 - ly) / maxD;
        const spec = Math.pow(clamp(1 - d * 2.0, 0, 1), 2.1) * (S.cloth.luster / 100);
        const shimmer = 0.5 + 0.5 * Math.sin(S.t * 0.9 + i * 0.35 + j * 0.22);
        let col = mix(up ? warp : weft, base, .35);
        col = mix(col, [255, 250, 240], spec * (0.3 + shimmer * 0.22));
        wctx.fillStyle = rgb(col);
        wctx.fillRect(x, y, cw + .6, ch + .6);
        wctx.fillStyle = rgb(mix(col, [255, 255, 255], .16), .45);
        if (up) wctx.fillRect(x, y + ch * .2, cw + .6, ch * .12);
        else wctx.fillRect(x + cw * .2, y, cw * .12, ch + .6);
        wctx.fillStyle = `rgba(0,0,0,${up ? .2 : .28})`;
        if (up) wctx.fillRect(x, y + ch * .86, cw + .6, ch * .14);
        else wctx.fillRect(x + cw * .86, y, cw * .14, ch + .6);
      }
    }
    // stray fibres — cloth is never perfectly clean
    wctx.globalAlpha = .06;
    for (let n = 0; n < 220; n++) {
      wctx.fillStyle = n % 3 ? '#fff' : '#000';
      wctx.fillRect(Math.random() * w, Math.random() * h, 1.3, 1.3);
    }
    wctx.globalAlpha = 1;
    const v = wctx.createRadialGradient(w / 2, h / 2, Math.min(w, h) * .3, w / 2, h / 2, Math.max(w, h) * .72);
    v.addColorStop(0, 'rgba(0,0,0,0)');
    v.addColorStop(1, 'rgba(0,0,0,.34)');
    wctx.fillStyle = v;
    wctx.fillRect(0, 0, w, h);
  }

  weave.addEventListener('pointermove', e => {
    const r = weave.getBoundingClientRect();
    S.light.x = (e.clientX - r.left) / r.width;
    S.light.y = (e.clientY - r.top) / r.height;
  });

  /* ── loop ──────────────────────────────────────────────────────── */
  let last = performance.now(), visible = true;
  new IntersectionObserver(([e]) => (visible = e.isIntersecting), { threshold: 0 })
    .observe(document.getElementById('forge'));

  function loop(now) {
    const dt = Math.min(50, now - last); last = now;
    S.t += dt * 0.001;
    S.priceShown = lerp(S.priceShown, S.price, 0.14);
    document.getElementById('price').textContent =
      '£' + Math.round(S.priceShown).toLocaleString('en-GB');
    if (visible) drawWeave();
    requestAnimationFrame(loop);
  }

  sync();
  requestAnimationFrame(loop);
  addEventListener('resize', drawWeave);

  return { randomise, sync, state: S };
}
