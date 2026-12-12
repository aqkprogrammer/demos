/* fitting.js — biometric intake: metric sliders, wireframe block, scan routine */

import { METRICS } from './data.js';

const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const lerp = (a, b, t) => a + (b - a) * t;

export function initFitting(ui) {
  const host = document.getElementById('metrics');
  const cv = document.getElementById('mannequin');
  const ctx = cv.getContext('2d');
  const logEl = document.getElementById('fitLog');
  const stateEl = document.getElementById('fitState');
  const dropEl = document.getElementById('fitDrop');

  const M = Object.fromEntries(METRICS.map(m => [m.id, m.value]));
  const S = { t: 0, scan: null, ring: -1, pulse: 0 };

  METRICS.forEach(m => {
    const row = document.createElement('div');
    row.className = 'metric';
    row.innerHTML = `
      <div class="metric-top"><span>${m.name}</span><b><span id="mv-${m.id}">${m.value}</span> ${m.unit}</b></div>
      <input type="range" id="m-${m.id}" min="${m.min}" max="${m.max}" value="${m.value}" step="0.5" aria-label="${m.name}" />`;
    host.appendChild(row);
    row.querySelector('input').addEventListener('input', e => {
      M[m.id] = Number(e.target.value);
      document.getElementById(`mv-${m.id}`).textContent = M[m.id];
      dropEl.textContent = `Drop ${Math.round(M.chest - M.waist)}`;
      S.pulse = 1;
    });
  });
  dropEl.textContent = `Drop ${Math.round(M.chest - M.waist)}`;

  const lines = [];
  function log(text, hot = false) {
    lines.push(hot ? `<b>${text}</b>` : text);
    while (lines.length > 5) lines.shift();
    logEl.innerHTML = lines.join('<br>');
  }
  log('Move a slider, or let us draft the block from these figures.');

  /* ── body profile ──────────────────────────────────────────── */
  // A tailor's dress form, not a body: [normalised y, half-width as a fraction of stature, driver]
  const FORM_END = 0.78;
  const STATIONS = [
    [0.000, 0.040, null], [0.030, 0.046, null], [0.070, 0.058, 'drop'],
    [0.115, 0.132, 'drop'], [0.150, 0.146, 'drop'], [0.235, 0.152, 'chest'],
    [0.330, 0.133, 'chest'], [0.450, 0.109, 'waist'], [0.560, 0.132, 'hip'],
    [0.660, 0.145, 'hip'], [0.730, 0.136, 'hip'], [0.780, 0.120, 'hip'],
  ];

  function halfWidthAt(ny, W) {
    const scale = {
      drop: 0.6 + (M.drop - 38) / 40,
      chest: 0.62 + (M.chest - 84) / 92,
      waist: 0.62 + (M.waist - 68) / 100,
      hip: 0.72 + (M.waist - 68) / 150,
    };
    for (let i = 0; i < STATIONS.length - 1; i++) {
      const [y0, w0, k0] = STATIONS[i], [y1, w1, k1] = STATIONS[i + 1];
      if (ny >= y0 && ny <= y1) {
        const t = (ny - y0) / (y1 - y0);
        const a = w0 * (k0 ? scale[k0] : 1), b = w1 * (k1 ? scale[k1] : 1);
        const e = t * t * (3 - 2 * t);
        return lerp(a, b, e) * W;
      }
    }
    return STATIONS.at(-1)[1] * W;
  }

  function formPath(ctx2, cx, top, bodyH, W) {
    ctx2.beginPath();
    for (let i = 0; i <= 48; i++) {
      const ny = (i / 48) * FORM_END;
      const y = top + bodyH * ny, hw = halfWidthAt(ny, W);
      i ? ctx2.lineTo(cx - hw, y) : ctx2.moveTo(cx - hw, y);
    }
    for (let i = 48; i >= 0; i--) {
      const ny = (i / 48) * FORM_END;
      const y = top + bodyH * ny, hw = halfWidthAt(ny, W);
      ctx2.lineTo(cx + hw, y);
    }
    ctx2.closePath();
  }

  function draw() {
    const rect = cv.getBoundingClientRect();
    const dpr = Math.min(2, devicePixelRatio || 1);
    if (cv.width !== Math.floor(rect.width * dpr)) {
      cv.width = Math.floor(rect.width * dpr); cv.height = Math.floor(rect.height * dpr);
    }
    const w = rect.width, h = rect.height;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, w, h);
    const acc = getComputedStyle(document.documentElement).getPropertyValue('--accent').trim() || '#e8b45c';

    // backdrop grid
    ctx.strokeStyle = 'rgba(26,23,20,.055)'; ctx.lineWidth = 1;
    for (let x = 0; x < w; x += 26) { ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, h); ctx.stroke(); }
    for (let y = 0; y < h; y += 26) { ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(w, y); ctx.stroke(); }

    const bodyH = h * 0.88 * (0.86 + (M.height - 152) / 400);
    const top = (h - bodyH) / 2;
    const cx = w * 0.5;
    const W = Math.min(w * 0.62, bodyH); // half-widths are fractions of stature

    // stature scale
    ctx.strokeStyle = 'rgba(26,23,20,.2)';
    ctx.beginPath(); ctx.moveTo(w * 0.09, top); ctx.lineTo(w * 0.09, top + bodyH); ctx.stroke();
    ctx.font = '400 8px "IBM Plex Mono", monospace';
    ctx.fillStyle = 'rgba(107,101,92,.95)'; ctx.textAlign = 'right'; ctx.textBaseline = 'middle';
    for (let i = 0; i <= 8; i++) {
      const y = top + (bodyH * i) / 8;
      ctx.beginPath(); ctx.moveTo(w * 0.09, y); ctx.lineTo(w * 0.09 + (i % 2 ? 4 : 8), y); ctx.stroke();
      if (i % 2 === 0) ctx.fillText(Math.round(M.height - (M.height * i) / 8) + '', w * 0.085, y);
    }

    // horizontal section rings
    const scanY = S.scan !== null ? top + bodyH * (1 - S.scan) : -1;
    for (let i = 0; i <= 30; i++) {
      const ny = (i / 30) * FORM_END;
      const y = top + bodyH * ny;
      const hw = halfWidthAt(ny, W);
      const near = scanY > 0 ? clamp(1 - Math.abs(y - scanY) / 46, 0, 1) : 0;
      ctx.beginPath();
      ctx.ellipse(cx, y, hw, hw * 0.22, 0, 0, Math.PI * 2);
      ctx.strokeStyle = near > 0.02
        ? `rgba(26,23,20,${0.24 + near * 0.6})`
        : `rgba(26,23,20,${0.14 + (i % 4 === 0 ? 0.1 : 0)})`;
      ctx.lineWidth = near > 0.3 ? 1.6 : 1;
      ctx.stroke();
    }

    // stand: pole and base
    const poleTop = top + bodyH * FORM_END;
    const poleBot = top + bodyH * 0.965;
    ctx.strokeStyle = 'rgba(26,23,20,.34)'; ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(cx - 3, poleTop); ctx.lineTo(cx - 3, poleBot);
    ctx.moveTo(cx + 3, poleTop); ctx.lineTo(cx + 3, poleBot);
    ctx.stroke();
    ctx.beginPath();
    ctx.ellipse(cx, poleBot, W * 0.11, W * 0.028, 0, 0, Math.PI * 2);
    ctx.strokeStyle = acc; ctx.globalAlpha = .55; ctx.stroke(); ctx.globalAlpha = 1;

    // form outline
    formPath(ctx, cx, top, bodyH, W);
    ctx.strokeStyle = acc; ctx.lineWidth = 1.5; ctx.globalAlpha = 1; ctx.stroke();
    ctx.globalAlpha = .07; ctx.fillStyle = acc; ctx.fill(); ctx.globalAlpha = 1;

    // princess seam + centre front
    ctx.strokeStyle = 'rgba(26,23,20,.24)'; ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(cx, top + bodyH * 0.03); ctx.lineTo(cx, poleTop);
    ctx.stroke();
    ctx.setLineDash([3, 5]);
    [-0.55, 0.55].forEach(f => {
      ctx.beginPath();
      for (let i = 0; i <= 24; i++) {
        const ny = 0.10 + (i / 24) * (FORM_END - 0.14);
        const y = top + bodyH * ny, hw = halfWidthAt(ny, W) * f;
        i ? ctx.lineTo(cx + hw, y) : ctx.moveTo(cx + hw, y);
      }
      ctx.stroke();
    });
    ctx.setLineDash([]);

    // measurement callouts
    const marks = [
      [0.150, `SHOULDER ${M.drop.toFixed(1)}`],
      [0.235, `CHEST ${M.chest.toFixed(1)}`],
      [0.450, `WAIST ${M.waist.toFixed(1)}`],
      [0.660, `SEAT ${(M.waist * 1.12).toFixed(1)}`],
    ];
    ctx.textAlign = 'left'; ctx.font = '400 8.5px "IBM Plex Mono", monospace';
    // sleeve length runs down the side, off the form
    const sy0 = top + bodyH * 0.115, sy1 = sy0 + bodyH * 0.42 * (M.sleeve / 64);
    const sx = cx - halfWidthAt(0.15, W) - 26;
    ctx.strokeStyle = 'rgba(26,23,20,.28)';
    ctx.beginPath();
    ctx.moveTo(sx, sy0); ctx.lineTo(sx, sy1);
    ctx.moveTo(sx - 4, sy0); ctx.lineTo(sx + 4, sy0);
    ctx.moveTo(sx - 4, sy1); ctx.lineTo(sx + 4, sy1);
    ctx.stroke();
    ctx.fillStyle = acc; ctx.textAlign = 'right';
    ctx.fillText(`SLEEVE ${M.sleeve.toFixed(1)}`, sx - 8, (sy0 + sy1) / 2);
    ctx.textAlign = 'left';
    marks.forEach(([ny, label], i) => {
      const y = top + bodyH * ny, hw = halfWidthAt(ny, W);
      const x = cx + hw + 14 + (i % 2) * 10;
      ctx.strokeStyle = 'rgba(26,23,20,.3)';
      ctx.beginPath(); ctx.moveTo(cx + hw + 3, y); ctx.lineTo(x, y); ctx.lineTo(x + 8, y - 7); ctx.stroke();
      ctx.fillStyle = acc; ctx.fillText(label, x + 12, y - 9);
      ctx.beginPath(); ctx.arc(cx + hw, y, 2, 0, 7); ctx.fillStyle = acc; ctx.fill();
    });

    // scan beam
    if (S.scan !== null) {
      const g = ctx.createLinearGradient(0, scanY - 30, 0, scanY + 30);
      g.addColorStop(0, 'rgba(26,23,20,0)');
      g.addColorStop(.5, acc); g.addColorStop(1, 'rgba(26,23,20,0)');
      ctx.globalAlpha = .32; ctx.fillStyle = g; ctx.fillRect(0, scanY - 30, w, 60); ctx.globalAlpha = 1;
      ctx.fillStyle = acc; ctx.font = '400 10px "IBM Plex Mono", monospace'; ctx.textAlign = 'left';
      ctx.fillText(`${Math.round(S.scan * 100)}%`, w - 48, scanY - 10);
    }

    // corner ticks
    ctx.strokeStyle = 'rgba(26,23,20,.24)';
    [[10, 10, 1, 1], [w - 10, 10, -1, 1], [10, h - 10, 1, -1], [w - 10, h - 10, -1, -1]].forEach(([x, y, sx, sy]) => {
      ctx.beginPath(); ctx.moveTo(x + 12 * sx, y); ctx.lineTo(x, y); ctx.lineTo(x, y + 12 * sy); ctx.stroke();
    });
  }

  /* ── scan routine ──────────────────────────────────────────── */
  const STEPS = [
    'Squaring the shoulders — right sits 2.4° lower.',
    'Scye depth taken, 23.6 cm.',
    'Blade to blade, 41.8 cm.',
    'Comparing against the house blocks.',
    'Adding 4 mm of ease into the sleeve crown.',
  ];
  let scanTimer = null;
  function runScan() {
    if (S.scan !== null) return;
    S.scan = 0; stateEl.textContent = 'Drafting';
    lines.length = 0; log('Drafting from your figures…');
    let stepIdx = 0;
    clearInterval(scanTimer);
    scanTimer = setInterval(() => {
      if (stepIdx < STEPS.length) log(STEPS[stepIdx++]);
    }, 620);
    const t0 = performance.now();
    const dur = 3400;
    (function step(now) {
      const p = clamp(((now ?? performance.now()) - t0) / dur, 0, 1);
      S.scan = p;
      if (p < 1) requestAnimationFrame(step);
      else {
        clearInterval(scanTimer);
        S.scan = null;
        stateEl.textContent = 'Drafted';
        log(`Block ${Math.floor(Math.random() * 40000 + 1000)} drafted — 3.2 mm from stock.`, true);
        ui.toast('Block drafted — bring it to your first fitting');
      }
    })();
  }

  document.getElementById('scanBtn').addEventListener('click', runScan);
  document.getElementById('reserveBtn').addEventListener('click', () => {
    const d = new Date(Date.now() + (5 + Math.floor(Math.random() * 20)) * 864e5);
    const when = d.toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'long' });
    log(`Bench held for ${when}, 11:00.`, true);
    stateEl.textContent = 'Reserved';
    ui.toast(`Bench held — ${when}, 11:00`);
  });

  let visible = true;
  new IntersectionObserver(([e]) => (visible = e.isIntersecting), { threshold: 0 })
    .observe(document.getElementById('fitting'));

  (function loop() {
    S.t += 0.016;
    if (visible) draw();
    requestAnimationFrame(loop);
  })();

  return { runScan };
}
