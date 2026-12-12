/* NOVA BREW — telemetry instruments: radar, oscilloscope, arc gauges, starfield. */

const TAU = Math.PI * 2;
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const lerp = (a, b, t) => a + (b - a) * t;

function fit(cv) {
  const r = cv.getBoundingClientRect();
  const dpr = Math.min(devicePixelRatio || 1, 2);
  const cw = Math.max(1, Math.round(r.width * dpr)), ch = Math.max(1, Math.round(r.height * dpr));
  if (cv.width !== cw || cv.height !== ch) { cv.width = cw; cv.height = ch; }
  const ctx = cv.getContext('2d');
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  return { ctx, w: r.width, h: r.height };
}

/* ---------------- FLAVOUR RADAR ---------------- */
export class Radar {
  constructor(cv, axes) {
    this.cv = cv; this.axes = axes;
    this.cur = axes.map(() => 0);
    this.target = axes.map(() => 0);
    this.ghost = null;
    this.t = 0;
    addEventListener('resize', () => this.draw());
    const step = () => { this.tick(); requestAnimationFrame(step); };
    requestAnimationFrame(step);
  }
  set(values, ghost) { this.target = values.slice(); this.ghost = ghost ? ghost.slice() : null; }
  tick() {
    let moved = false;
    this.cur = this.cur.map((v, i) => {
      const n = lerp(v, this.target[i], 0.12);
      if (Math.abs(n - v) > 0.02) moved = true;
      return n;
    });
    this.t += 0.016;
    if (moved || this._dirty !== this.ghost) { this._dirty = this.ghost; this.draw(); }
    else if (Math.floor(this.t * 60) % 3 === 0) this.draw();
  }
  draw() {
    const { ctx, w, h } = fit(this.cv);
    if (w < 24 || h < 24) return;
    const cx = w / 2, cy = h / 2 + 2, R = Math.min(w, h) * 0.30;
    const n = this.axes.length;
    ctx.clearRect(0, 0, w, h);
    const pt = (i, r) => {
      const a = -Math.PI / 2 + (i / n) * TAU;
      return [cx + Math.cos(a) * r, cy + Math.sin(a) * r];
    };
    // web
    ctx.strokeStyle = 'rgba(110,200,235,0.16)';
    ctx.lineWidth = 1;
    for (let ring = 1; ring <= 4; ring++) {
      ctx.beginPath();
      for (let i = 0; i <= n; i++) {
        const [x, y] = pt(i % n, R * ring / 4);
        i ? ctx.lineTo(x, y) : ctx.moveTo(x, y);
      }
      ctx.closePath(); ctx.stroke();
    }
    for (let i = 0; i < n; i++) {
      const [x, y] = pt(i, R);
      ctx.beginPath(); ctx.moveTo(cx, cy); ctx.lineTo(x, y); ctx.stroke();
    }
    // ghost (bean baseline)
    if (this.ghost) {
      ctx.strokeStyle = 'rgba(255,178,87,0.38)';
      ctx.setLineDash([3, 4]);
      ctx.beginPath();
      this.ghost.forEach((v, i) => { const [x, y] = pt(i, R * v / 100); i ? ctx.lineTo(x, y) : ctx.moveTo(x, y); });
      ctx.closePath(); ctx.stroke();
      ctx.setLineDash([]);
    }
    // live polygon
    const g = ctx.createRadialGradient(cx, cy, 2, cx, cy, R);
    g.addColorStop(0, 'rgba(79,240,255,0.42)');
    g.addColorStop(1, 'rgba(79,240,255,0.06)');
    ctx.beginPath();
    this.cur.forEach((v, i) => { const [x, y] = pt(i, R * v / 100); i ? ctx.lineTo(x, y) : ctx.moveTo(x, y); });
    ctx.closePath();
    ctx.fillStyle = g; ctx.fill();
    ctx.strokeStyle = 'rgba(120,250,255,0.95)'; ctx.lineWidth = 1.6; ctx.stroke();
    this.cur.forEach((v, i) => {
      const [x, y] = pt(i, R * v / 100);
      ctx.fillStyle = '#8ff6ff';
      ctx.beginPath(); ctx.arc(x, y, 2.4, 0, TAU); ctx.fill();
    });
    // labels
    ctx.font = '9px ui-monospace, monospace';
    ctx.fillStyle = 'rgba(175,225,240,0.8)';
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    this.axes.forEach((ax, i) => {
      const [x, y] = pt(i, R + 16);
      ctx.fillStyle = 'rgba(175,225,240,0.8)';
      ctx.font = '9px ui-monospace, monospace';
      ctx.fillText(ax, x, y - 5);
      ctx.fillStyle = 'rgba(255,178,87,0.9)';
      ctx.font = 'bold 9px ui-monospace, monospace';
      ctx.fillText(String(Math.round(this.cur[i])), x, y + 6);
    });
  }
}

/* ---------------- EXTRACTION OSCILLOSCOPE ---------------- */
export class Scope {
  constructor(cv) {
    this.cv = cv; this.p = { pressure: 9, time: 28, ideal: 28, yield: 20, risk: 0 };
    this.t = 0;
    const step = () => { this.draw(); requestAnimationFrame(step); };
    requestAnimationFrame(step);
  }
  set(p) { this.p = { ...this.p, ...p }; }
  curve(x) { // 0..1 along shot → pressure bar
    const { pressure } = this.p;
    const preinf = 0.14;
    if (x < preinf) return lerp(0.6, 3.2, x / preinf);
    if (x < preinf + 0.10) return lerp(3.2, pressure, (x - preinf) / 0.10);
    const decl = (x - preinf - 0.10) / (1 - preinf - 0.10);
    return pressure - decl * pressure * 0.30;
  }
  draw() {
    const { ctx, w, h } = fit(this.cv);
    if (w < 60 || h < 40) return;
    this.t += 0.016;
    ctx.clearRect(0, 0, w, h);
    const pad = { l: 26, r: 8, t: 10, b: 16 };
    const iw = w - pad.l - pad.r, ih = h - pad.t - pad.b;
    // grid
    ctx.strokeStyle = 'rgba(110,200,235,0.12)'; ctx.lineWidth = 1;
    ctx.font = '8px ui-monospace, monospace';
    ctx.fillStyle = 'rgba(150,210,230,0.55)';
    for (let b = 0; b <= 12; b += 3) {
      const y = pad.t + ih - (b / 12) * ih;
      ctx.beginPath(); ctx.moveTo(pad.l, y); ctx.lineTo(w - pad.r, y); ctx.stroke();
      ctx.textAlign = 'right'; ctx.textBaseline = 'middle';
      ctx.fillText(b + 'b', pad.l - 4, y);
    }
    for (let i = 0; i <= 6; i++) {
      const x = pad.l + (i / 6) * iw;
      ctx.beginPath(); ctx.moveTo(x, pad.t); ctx.lineTo(x, pad.t + ih); ctx.stroke();
    }
    // ideal window band
    const tRatio = clamp(this.p.ideal / Math.max(1, this.p.time), 0, 1);
    ctx.fillStyle = 'rgba(92,255,177,0.09)';
    ctx.fillRect(pad.l + iw * tRatio - iw * 0.04, pad.t, iw * 0.08, ih);
    ctx.strokeStyle = 'rgba(92,255,177,0.5)'; ctx.setLineDash([2, 3]);
    ctx.beginPath();
    ctx.moveTo(pad.l + iw * tRatio, pad.t); ctx.lineTo(pad.l + iw * tRatio, pad.t + ih);
    ctx.stroke(); ctx.setLineDash([]);
    // curve
    ctx.beginPath();
    for (let i = 0; i <= 120; i++) {
      const x01 = i / 120;
      const bar = this.curve(x01);
      const x = pad.l + x01 * iw;
      const y = pad.t + ih - (bar / 12) * ih;
      i ? ctx.lineTo(x, y) : ctx.moveTo(x, y);
    }
    const g = ctx.createLinearGradient(pad.l, 0, w, 0);
    g.addColorStop(0, '#4ff0ff'); g.addColorStop(1, '#ffb257');
    ctx.strokeStyle = g; ctx.lineWidth = 1.8; ctx.stroke();
    ctx.lineTo(w - pad.r, pad.t + ih); ctx.lineTo(pad.l, pad.t + ih); ctx.closePath();
    ctx.fillStyle = 'rgba(79,240,255,0.08)'; ctx.fill();
    // scanning playhead
    const ph = (this.t * 0.35) % 1;
    const px = pad.l + ph * iw;
    ctx.strokeStyle = 'rgba(255,255,255,0.5)';
    ctx.beginPath(); ctx.moveTo(px, pad.t); ctx.lineTo(px, pad.t + ih); ctx.stroke();
    const py = pad.t + ih - (this.curve(ph) / 12) * ih;
    ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(px, py, 2.6, 0, TAU); ctx.fill();
    // footer
    ctx.textAlign = 'left'; ctx.textBaseline = 'alphabetic';
    ctx.fillStyle = 'rgba(150,210,230,0.6)';
    ctx.fillText(`0s`, pad.l, h - 4);
    ctx.textAlign = 'right';
    ctx.fillText(`${this.p.time.toFixed(0)}s`, w - pad.r, h - 4);
  }
}

/* ---------------- ARC GAUGE ---------------- */
export class Gauge {
  constructor(cv, { label, unit = '%', danger = false }) {
    this.cv = cv; this.label = label; this.unit = unit; this.danger = danger;
    this.v = 0; this.target = 0;
    const step = () => { this.v = lerp(this.v, this.target, 0.12); this.draw(); requestAnimationFrame(step); };
    requestAnimationFrame(step);
  }
  set(v) { this.target = v; }
  draw() {
    const { ctx, w, h } = fit(this.cv);
    if (w < 24 || h < 24) return;
    ctx.clearRect(0, 0, w, h);
    const R = Math.max(6, Math.min(w / 2 - 6, (h - 26) / 1.42));
    const cx = w / 2, cy = 6 + R;
    const A0 = Math.PI * 0.86, A1 = Math.PI * 2.14;
    ctx.lineCap = 'round';
    ctx.lineWidth = 6;
    ctx.strokeStyle = 'rgba(120,200,230,0.14)';
    ctx.beginPath(); ctx.arc(cx, cy, R, A0, A1); ctx.stroke();
    const t = clamp(this.v / 100, 0, 1);
    const col = this.danger
      ? (t > 0.6 ? '#ff4d6d' : t > 0.3 ? '#ffb257' : '#5cffb1')
      : (t > 0.66 ? '#5cffb1' : t > 0.33 ? '#ffb257' : '#ff4d6d');
    ctx.strokeStyle = col;
    ctx.shadowColor = col; ctx.shadowBlur = 10;
    ctx.beginPath(); ctx.arc(cx, cy, R, A0, A0 + (A1 - A0) * t); ctx.stroke();
    ctx.shadowBlur = 0;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'alphabetic';
    ctx.fillStyle = col;
    ctx.font = `bold ${Math.round(R * 0.5)}px ui-monospace, monospace`;
    ctx.fillText(Math.round(this.v) + '', cx, cy + R * 0.18);
    ctx.font = '8px ui-monospace, monospace';
    ctx.fillStyle = 'rgba(160,215,235,0.75)';
    ctx.fillText(this.label, cx, h - 4);
  }
}

/* ---------------- BACKGROUND STARFIELD ---------------- */
export class Starfield {
  constructor(cv) {
    this.cv = cv;
    this.stars = [];
    this.mx = 0.5; this.my = 0.5;
    this.reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
    const seed = () => {
      this.stars = Array.from({ length: 190 }, () => ({
        x: Math.random(), y: Math.random(), z: Math.random() * 0.9 + 0.1,
        s: Math.random() * 1.6 + 0.3, ph: Math.random() * TAU
      }));
    };
    seed();
    addEventListener('pointermove', e => {
      this.mx = e.clientX / innerWidth; this.my = e.clientY / innerHeight;
    }, { passive: true });
    this.t = 0;
    const step = () => { this.draw(); requestAnimationFrame(step); };
    requestAnimationFrame(step);
  }
  draw() {
    const { ctx, w, h } = fit(this.cv);
    this.t += this.reduced ? 0 : 0.006;
    ctx.clearRect(0, 0, w, h);
    const ox = (this.mx - 0.5) * 26, oy = (this.my - 0.5) * 18;
    this.stars.forEach(st => {
      const x = ((st.x + this.t * 0.01 * st.z) % 1) * w + ox * st.z;
      const y = st.y * h + oy * st.z;
      const tw = 0.35 + 0.65 * Math.abs(Math.sin(this.t * 2 + st.ph));
      ctx.fillStyle = `rgba(${st.z > 0.7 ? '180,240,255' : '140,180,220'},${0.10 + tw * 0.45 * st.z})`;
      ctx.beginPath(); ctx.arc(x, y, st.s * st.z, 0, TAU); ctx.fill();
    });
    // slow nebula wash
    const g = ctx.createRadialGradient(w * (0.22 + ox * 0.002), h * 0.3, 0, w * 0.22, h * 0.3, w * 0.55);
    g.addColorStop(0, 'rgba(40,120,180,0.10)');
    g.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = g; ctx.fillRect(0, 0, w, h);
    const g2 = ctx.createRadialGradient(w * 0.82, h * 0.72, 0, w * 0.82, h * 0.72, w * 0.5);
    g2.addColorStop(0, 'rgba(190,110,40,0.09)');
    g2.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = g2; ctx.fillRect(0, 0, w, h);
  }
}
