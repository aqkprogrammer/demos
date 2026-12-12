/* NOVA BREW — holographic vessel renderer.
   Draws the live beverage: ice bed, espresso body, milk gradient, foam cap,
   latte art, aroma particles, steam plume, measurement gauge, gimbal rings. */

const TAU = Math.PI * 2;
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const lerp = (a, b, t) => a + (b - a) * t;

function hex(c, a = 1) {
  const n = parseInt(c.slice(1), 16);
  return `rgba(${(n >> 16) & 255},${(n >> 8) & 255},${n & 255},${a})`;
}
function mix(c1, c2, t) {
  const a = parseInt(c1.slice(1), 16), b = parseInt(c2.slice(1), 16);
  const r = Math.round(lerp((a >> 16) & 255, (b >> 16) & 255, t));
  const g = Math.round(lerp((a >> 8) & 255, (b >> 8) & 255, t));
  const bl = Math.round(lerp(a & 255, b & 255, t));
  return `#${((r << 16) | (g << 8) | bl).toString(16).padStart(6, '0')}`;
}

export class CupStage {
  constructor(canvas) {
    this.cv = canvas;
    this.ctx = canvas.getContext('2d');
    this.t = 0;
    this.spin = 0.35;
    this.spinVel = 0;
    this.dragging = false;
    this.steam = [];
    this.aroma = [];
    this.pour = 0;            // 0..1 pour animation
    this.eased = { fill: 0, coffee: 0.5, foam: 0.2, ice: 0, crema: 0.5, temp: 90, quality: 60 };
    this.data = null;
    this.reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
    this._resize();
    addEventListener('resize', () => this._resize());
    this._bindDrag();
    this.loop = this.loop.bind(this);
    requestAnimationFrame(this.loop);
  }

  _resize() {
    const r = this.cv.getBoundingClientRect();
    const dpr = Math.min(devicePixelRatio || 1, 2);
    const cw = Math.max(1, Math.round(r.width * dpr));
    const ch = Math.max(1, Math.round(r.height * dpr));
    if (this.cv.width !== cw || this.cv.height !== ch) { this.cv.width = cw; this.cv.height = ch; }
    this.dpr = dpr; this.w = r.width; this.h = r.height;
  }

  _bindDrag() {
    let x0 = 0, s0 = 0;
    this.cv.addEventListener('pointerdown', e => {
      this.dragging = true; x0 = e.clientX; s0 = this.spin;
      this.cv.setPointerCapture(e.pointerId);
      this.cv.classList.add('grabbing');
    });
    this.cv.addEventListener('pointermove', e => {
      if (!this.dragging) return;
      this.spin = s0 + (e.clientX - x0) / 160;
    });
    const up = () => { this.dragging = false; this.cv.classList.remove('grabbing'); };
    this.cv.addEventListener('pointerup', up);
    this.cv.addEventListener('pointercancel', up);
  }

  update(state, d) {
    this.state = state; this.data = d;
    this.pour = 1;
  }

  /* replay the pour animation without a state change */
  splash() { this.pour = 1; }

  loop(now) {
    requestAnimationFrame(this.loop);
    const dt = Math.min(0.05, (now - (this._last || now)) / 1000);
    this._last = now;
    if (!this.data) return;
    this._resize();
    if (this.w < 8 || this.h < 8) return;
    this.t += dt;
    if (!this.dragging) this.spin += dt * 0.09;
    this.pour = Math.max(0, this.pour - dt * 0.55);

    const d = this.data, s = this.state;
    const e = this.eased, k = this.reduced ? 1 : 1 - Math.pow(0.001, dt);
    const coffeeShare = d.totalVol ? d.liquid / d.totalVol : 1;
    e.fill += (clamp(d.fill, 0, 1.14) - e.fill) * k;
    e.coffee += (coffeeShare - e.coffee) * k;
    e.foam = lerp(e.foam, d.totalVol ? clamp(d.foamVol / d.totalVol, 0, 0.55) : 0, k);
    e.ice = lerp(e.ice, s.ice, k);
    e.crema = lerp(e.crema, d.crema / 100, k);
    e.temp = lerp(e.temp, d.servedTemp, k * 0.6);
    e.quality = lerp(e.quality, d.quality, k * 0.5);

    this.render();
  }

  render() {
    const { ctx, w, h } = this;
    ctx.save();
    ctx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
    ctx.clearRect(0, 0, w, h);

    const d = this.data, s = this.state, e = this.eased;
    const v = d.vessel;
    const cx = w / 2;
    const maxH = h * 0.60;
    const cupH = maxH * v.h;
    const cupW = Math.min(w * 0.52, maxH * 0.72) * v.w;
    const cy = h * 0.55;              // vertical centre of cup
    const top = cy - cupH / 2;
    const bot = cy + cupH / 2;
    const rTop = Math.max(6, cupW / 2);
    const rBot = rTop * v.taper;
    if (!Number.isFinite(rTop) || !Number.isFinite(cupH) || cupH < 8) { ctx.restore(); return; }
    const ellY = rTop * 0.30;         // perspective squash

    this._rings(cx, cy, cupW, cupH);
    this._grid(cx, bot, rBot, ellY);

    // ---- vessel geometry helpers ----
    const radiusAt = y => lerp(rBot, rTop, (bot - y) === 0 ? 0 : (y - bot) / (top - bot));
    const ellAt = y => ellY * (radiusAt(y) / rTop);

    // ---- back wall (glass) ----
    ctx.save();
    ctx.beginPath();
    ctx.moveTo(cx - rTop, top);
    ctx.lineTo(cx - rBot, bot);
    ctx.ellipse(cx, bot, rBot, ellY * v.taper, 0, Math.PI, 0, true);
    ctx.lineTo(cx + rTop, top);
    ctx.ellipse(cx, top, rTop, ellY, 0, 0, Math.PI, true);
    ctx.closePath();
    ctx.clip();

    const glass = ctx.createLinearGradient(cx - rTop, 0, cx + rTop, 0);
    glass.addColorStop(0, 'rgba(120,220,255,0.16)');
    glass.addColorStop(0.28, 'rgba(120,220,255,0.04)');
    glass.addColorStop(0.6, 'rgba(255,255,255,0.02)');
    glass.addColorStop(1, 'rgba(120,220,255,0.14)');
    ctx.fillStyle = glass;
    ctx.fillRect(cx - rTop - 4, top - 10, rTop * 2 + 8, cupH + 30);

    // ---- liquid ----
    const fillT = clamp(e.fill, 0, 1);
    const surfY = bot - cupH * fillT * 0.94;
    const bean = d.bean;
    const milk = d.milk;
    const espresso = mix('#1b0d06', bean.color, 0.32);
    const bodyCol = milk.id === 'none' ? espresso : mix(espresso, milk.color, clamp(1 - e.coffee * 1.35, 0, 0.9));

    if (fillT > 0.01) {
      ctx.save();
      ctx.beginPath();
      ctx.moveTo(cx - rBot, bot);
      ctx.lineTo(cx - radiusAt(surfY), surfY);
      ctx.lineTo(cx + radiusAt(surfY), surfY);
      ctx.lineTo(cx + rBot, bot);
      ctx.closePath();
      ctx.clip();

      const lg = ctx.createLinearGradient(0, bot, 0, surfY);
      lg.addColorStop(0, mix(espresso, '#000000', 0.35));
      lg.addColorStop(0.34, espresso);
      lg.addColorStop(0.62, bodyCol);
      lg.addColorStop(1, mix(bodyCol, milk.id === 'none' ? bean.color : milk.color, 0.35));
      ctx.fillStyle = lg;
      ctx.fillRect(cx - rTop, surfY - 2, rTop * 2, bot - surfY + 6);

      // stratification bands (visible layering)
      ctx.globalAlpha = 0.10;
      for (let i = 0; i < 9; i++) {
        const y = surfY + (bot - surfY) * (i / 9) + Math.sin(this.t * 0.7 + i) * 1.2;
        ctx.fillStyle = i % 2 ? '#ffffff' : '#000000';
        ctx.fillRect(cx - rTop, y, rTop * 2, 1.4);
      }
      ctx.globalAlpha = 1;

      // side sheen
      const sh = ctx.createLinearGradient(cx - rTop, 0, cx + rTop, 0);
      sh.addColorStop(0, 'rgba(255,255,255,0.16)');
      sh.addColorStop(0.18, 'rgba(255,255,255,0.02)');
      sh.addColorStop(0.78, 'rgba(255,255,255,0)');
      sh.addColorStop(1, 'rgba(255,255,255,0.10)');
      ctx.fillStyle = sh;
      ctx.fillRect(cx - rTop, surfY, rTop * 2, bot - surfY);

      this._ice(cx, surfY, bot, radiusAt);
      this._aromaInside(cx, surfY, bot, radiusAt);
      ctx.restore();
    }
    ctx.restore();

    // ---- liquid surface + foam cap ----
    if (fillT > 0.01) {
      const rs = Math.max(2, radiusAt(surfY)), es = Math.max(1, ellAt(surfY));
      const foamT = clamp(e.foam, 0, 0.55);
      const capH = foamT * cupH * 0.55;

      // foam side band
      if (capH > 1.5) {
        ctx.save();
        ctx.beginPath();
        ctx.ellipse(cx, surfY, rs, es, 0, 0, TAU);
        ctx.rect(cx - rs, surfY, rs * 2, capH);
        ctx.fillStyle = hex(milk.id === 'none' ? '#c9803e' : '#fff6e8', 0.85);
        ctx.globalAlpha = 0.55;
        ctx.fill();
        ctx.restore();
      }

      const surfaceY = surfY - capH * 0.15;
      const grd = ctx.createRadialGradient(cx - rs * 0.25, surfaceY - es * 0.4, es * 0.2, cx, surfaceY, rs);
      const cremaCol = mix('#8a4d22', '#e0a95d', clamp(e.crema, 0, 1));
      const foamCol = milk.id === 'none' ? cremaCol : mix(cremaCol, '#fff4e4', clamp(foamT * 3.4, 0, 0.94));
      grd.addColorStop(0, mix(foamCol, '#ffffff', 0.35));
      grd.addColorStop(0.55, foamCol);
      grd.addColorStop(1, mix(foamCol, '#2a1408', 0.42));
      ctx.beginPath();
      ctx.ellipse(cx, surfaceY, rs, es, 0, 0, TAU);
      ctx.fillStyle = grd;
      ctx.fill();

      // micro-texture speckle
      ctx.save();
      ctx.beginPath(); ctx.ellipse(cx, surfaceY, rs, es, 0, 0, TAU); ctx.clip();
      ctx.globalAlpha = 0.10 + foamT * 0.3;
      for (let i = 0; i < 46; i++) {
        const a = (i * 2.39996 + this.t * 0.08) % TAU;
        const rr = Math.sqrt((i / 46)) * rs * 0.96;
        ctx.fillStyle = i % 3 ? '#ffffff' : '#3a1c0c';
        ctx.beginPath();
        ctx.ellipse(cx + Math.cos(a) * rr, surfaceY + Math.sin(a) * rr * (es / rs), 1.5, 1.1, 0, 0, TAU);
        ctx.fill();
      }
      ctx.restore();

      this._art(cx, surfaceY, rs, es, foamT, foamCol);
      this._pourStream(cx, top, surfaceY, rs);

      ctx.strokeStyle = 'rgba(255,255,255,0.22)';
      ctx.lineWidth = 1;
      ctx.beginPath(); ctx.ellipse(cx, surfaceY, rs, es, 0, 0, TAU); ctx.stroke();

      if (e.temp > 48 && s.ice === 0) this._steam(cx, surfaceY - es, rs, e.temp);
    }

    // ---- rim + outline ----
    ctx.lineWidth = 1.6;
    ctx.strokeStyle = 'rgba(150,240,255,0.55)';
    ctx.beginPath();
    ctx.moveTo(cx - rTop, top); ctx.lineTo(cx - rBot, bot);
    ctx.moveTo(cx + rTop, top); ctx.lineTo(cx + rBot, bot);
    ctx.stroke();
    ctx.beginPath(); ctx.ellipse(cx, bot, rBot, ellY * v.taper, 0, 0, Math.PI); ctx.stroke();
    ctx.strokeStyle = 'rgba(180,250,255,0.9)';
    ctx.beginPath(); ctx.ellipse(cx, top, rTop, ellY, 0, 0, TAU); ctx.stroke();
    ctx.strokeStyle = 'rgba(180,250,255,0.28)';
    ctx.beginPath(); ctx.ellipse(cx, top + 5, rTop * 0.97, ellY * 0.95, 0, 0, TAU); ctx.stroke();

    this._gauge(cx + rTop + 16, top, bot, d);
    this._overflow(cx, top, rTop, d);
    ctx.restore();
  }

  /* ---------- sub-renderers ---------- */

  _rings(cx, cy, cw, ch) {
    const { ctx } = this;
    const R = Math.max(cw, ch) * 0.78;
    for (let i = 0; i < 3; i++) {
      const p = this.spin * (i % 2 ? -1 : 1) * (0.6 + i * 0.25);
      const sq = 0.14 + 0.30 * Math.abs(Math.sin(p));
      ctx.save();
      ctx.translate(cx, cy);
      ctx.rotate(i * 0.5 + this.spin * 0.15);
      ctx.strokeStyle = `rgba(${i === 1 ? '255,178,87' : '90,230,255'},${0.10 + 0.12 * (3 - i) / 3})`;
      ctx.lineWidth = i === 1 ? 1.4 : 1;
      ctx.setLineDash(i === 2 ? [4, 8] : []);
      ctx.beginPath();
      ctx.ellipse(0, 0, R * (1 - i * 0.11), R * (1 - i * 0.11) * sq, 0, 0, TAU);
      ctx.stroke();
      // ring node
      const a = this.t * (0.4 + i * 0.3) + i;
      ctx.setLineDash([]);
      ctx.fillStyle = i === 1 ? 'rgba(255,178,87,0.85)' : 'rgba(90,230,255,0.8)';
      ctx.beginPath();
      ctx.arc(Math.cos(a) * R * (1 - i * 0.11), Math.sin(a) * R * (1 - i * 0.11) * sq, 2.2, 0, TAU);
      ctx.fill();
      ctx.restore();
    }
  }

  _grid(cx, bot, rBot, ellY) {
    const { ctx } = this;
    ctx.save();
    ctx.globalAlpha = 0.30;
    ctx.strokeStyle = 'rgba(90,230,255,0.5)';
    ctx.lineWidth = 1;
    for (let i = 1; i <= 4; i++) {
      ctx.beginPath();
      ctx.ellipse(cx, bot + 6, rBot * (1 + i * 0.55), ellY * v0(i), 0, 0, TAU);
      ctx.globalAlpha = 0.22 - i * 0.04;
      ctx.stroke();
    }
    ctx.restore();
    function v0(i) { return (1 + i * 0.55) * 0.9; }
  }

  _ice(cx, surfY, bot, radiusAt) {
    const { ctx } = this;
    const n = Math.round(this.eased.ice);
    for (let i = 0; i < n; i++) {
      const seed = i * 12.9898;
      const fy = ((Math.sin(seed) + 1) / 2);
      const y = lerp(surfY + 8, bot - 10, fy);
      const rr = radiusAt(y) * 0.72;
      const x = cx + Math.sin(seed * 3.1 + this.t * 0.5 + i) * rr;
      const sz = 9 + ((Math.cos(seed) + 1) / 2) * 7;
      const rot = seed + this.t * 0.25 * (i % 2 ? 1 : -1);
      ctx.save();
      ctx.translate(x, y + Math.sin(this.t * 0.9 + i) * 2);
      ctx.rotate(rot);
      ctx.fillStyle = 'rgba(220,250,255,0.34)';
      ctx.strokeStyle = 'rgba(235,253,255,0.75)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.roundRect(-sz / 2, -sz / 2, sz, sz, 3);
      ctx.fill(); ctx.stroke();
      ctx.strokeStyle = 'rgba(255,255,255,0.5)';
      ctx.beginPath(); ctx.moveTo(-sz / 2 + 2, sz / 2 - 3); ctx.lineTo(sz / 2 - 3, -sz / 2 + 2); ctx.stroke();
      ctx.restore();
    }
  }

  _aromaInside(cx, surfY, bot, radiusAt) {
    const { ctx } = this;
    if (this.aroma.length < 26 && !this.reduced) {
      this.aroma.push({ x: (Math.random() - 0.5), y: 1, r: 0.6 + Math.random() * 1.8, v: 0.15 + Math.random() * 0.35 });
    }
    this.aroma = this.aroma.filter(p => {
      p.y -= p.v * 0.012;
      return p.y > 0;
    });
    ctx.save();
    ctx.globalAlpha = 0.35;
    this.aroma.forEach(p => {
      const y = lerp(surfY, bot, p.y);
      const rr = radiusAt(y) * 0.8;
      ctx.fillStyle = 'rgba(255,220,180,0.8)';
      ctx.beginPath();
      ctx.arc(cx + p.x * rr + Math.sin(this.t * 2 + p.r * 9) * 3, y, p.r, 0, TAU);
      ctx.fill();
    });
    ctx.restore();
  }

  _art(cx, cy, rs, es, foamT, foamCol) {
    const s = this.state;
    if (s.art === 'none' || foamT < 0.06 || s.milk === 'none') return;
    const { ctx } = this;
    const ink = mix(foamCol, '#3d1c08', 0.72);
    ctx.save();
    ctx.beginPath(); ctx.ellipse(cx, cy, rs * 0.98, es * 0.98, 0, 0, TAU); ctx.clip();
    ctx.translate(cx, cy);
    ctx.scale(1, es / rs);
    ctx.rotate(this.spin * 0.5);
    ctx.globalAlpha = clamp(foamT * 3.6, 0.25, 0.95);
    ctx.fillStyle = ink;
    ctx.strokeStyle = ink;
    ctx.lineWidth = rs * 0.05;
    const R = rs * 0.78;

    if (s.art === 'heart') {
      ctx.beginPath();
      ctx.moveTo(0, R * 0.72);
      ctx.bezierCurveTo(-R * 1.15, R * 0.05, -R * 0.55, -R * 0.85, 0, -R * 0.28);
      ctx.bezierCurveTo(R * 0.55, -R * 0.85, R * 1.15, R * 0.05, 0, R * 0.72);
      ctx.fill();
    } else if (s.art === 'tulip') {
      [[0, 0.42, 0.42], [0, -0.02, 0.32], [0, -0.42, 0.22]].forEach(([x, y, r]) => {
        ctx.beginPath(); ctx.arc(x * R, y * R, r * R, 0, TAU); ctx.fill();
      });
      ctx.beginPath(); ctx.moveTo(0, R * 0.85); ctx.lineTo(0, -R * 0.6); ctx.stroke();
    } else if (s.art === 'rosetta') {
      // stacked crescents, widest at the base, tapering to a drawn-through stem
      const leaves = 7;
      for (let i = 0; i < leaves; i++) {
        const t = i / (leaves - 1);
        const y = lerp(R * 0.66, -R * 0.42, t);
        const wdt = R * (0.92 - t * 0.62);
        const lift = R * (0.30 - t * 0.16);
        ctx.beginPath();
        ctx.moveTo(-wdt, y);
        ctx.quadraticCurveTo(0, y - lift, wdt, y);
        ctx.quadraticCurveTo(0, y + lift * 0.45, -wdt, y);
        ctx.closePath();
        ctx.fill();
      }
      // stem + crown
      ctx.lineWidth = rs * 0.045;
      ctx.beginPath();
      ctx.moveTo(0, R * 0.80); ctx.lineTo(0, -R * 0.52); ctx.stroke();
      ctx.beginPath();
      ctx.ellipse(0, -R * 0.66, R * 0.20, R * 0.24, 0, 0, TAU); ctx.fill();
    } else if (s.art === 'fractal') {
      ctx.lineWidth = rs * 0.028;
      for (let ring = 0; ring < 3; ring++) {
        const n = 6 + ring * 2, rr = R * (0.35 + ring * 0.24);
        ctx.beginPath();
        for (let i = 0; i <= n; i++) {
          const a = (i / n) * TAU + ring * 0.3 - this.t * 0.15 * (ring % 2 ? -1 : 1);
          const x = Math.cos(a) * rr, y = Math.sin(a) * rr;
          i ? ctx.lineTo(x, y) : ctx.moveTo(x, y);
        }
        ctx.stroke();
      }
      ctx.beginPath(); ctx.arc(0, 0, R * 0.1, 0, TAU); ctx.fill();
    }
    ctx.restore();
  }

  _pourStream(cx, top, surfaceY, rs) {
    if (this.pour <= 0.02 || this.reduced) return;
    const { ctx } = this;
    const a = this.pour;
    ctx.save();
    ctx.globalAlpha = a * 0.8;
    const g = ctx.createLinearGradient(0, top - 26, 0, surfaceY);
    g.addColorStop(0, 'rgba(255,200,130,0.0)');
    g.addColorStop(0.3, 'rgba(255,196,120,0.75)');
    g.addColorStop(1, 'rgba(180,110,55,0.9)');
    ctx.fillStyle = g;
    const wdt = 3 + Math.sin(this.t * 22) * 0.8;
    ctx.beginPath();
    ctx.moveTo(cx - wdt * 1.7, top - 26);
    ctx.lineTo(cx + wdt * 1.7, top - 26);
    ctx.lineTo(cx + wdt * 0.7, surfaceY);
    ctx.lineTo(cx - wdt * 0.7, surfaceY);
    ctx.closePath(); ctx.fill();
    for (let i = 0; i < 8; i++) {
      const p = ((this.t * 2.2 + i / 8) % 1);
      ctx.globalAlpha = a * (1 - p) * 0.5;
      ctx.fillStyle = 'rgba(255,225,180,0.9)';
      ctx.beginPath();
      ctx.arc(cx + Math.sin(i * 4 + this.t * 9) * (rs * 0.25) * p, lerp(surfaceY, surfaceY - 16, p), 1.6 + p * 2.4, 0, TAU);
      ctx.fill();
    }
    ctx.restore();
  }

  _steam(cx, y, rs, temp) {
    const { ctx } = this;
    const heat = clamp((temp - 45) / 45, 0, 1);
    if (!this.reduced && this.steam.length < 34 && Math.random() < heat) {
      this.steam.push({
        x: cx + (Math.random() - 0.5) * rs * 1.1, y,
        vy: 0.5 + Math.random() * 0.9, life: 1,
        r: 6 + Math.random() * 12, ph: Math.random() * TAU
      });
    }
    ctx.save();
    this.steam = this.steam.filter(p => {
      p.y -= p.vy; p.life -= 0.007; p.r += 0.22;
      if (p.life <= 0) return false;
      const alpha = p.life * 0.16 * heat;
      const g = ctx.createRadialGradient(p.x, p.y, 0, p.x, p.y, p.r);
      g.addColorStop(0, `rgba(220,245,255,${alpha})`);
      g.addColorStop(1, 'rgba(220,245,255,0)');
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(p.x + Math.sin(p.ph + this.t * 1.6) * 10, p.y, p.r, 0, TAU);
      ctx.fill();
      return true;
    });
    ctx.restore();
  }

  _gauge(x, top, bot, d) {
    const { ctx } = this;
    const cap = d.vessel.cap;
    ctx.save();
    ctx.strokeStyle = 'rgba(120,230,255,0.35)';
    ctx.fillStyle = 'rgba(150,235,255,0.65)';
    ctx.lineWidth = 1;
    ctx.font = '9px ui-monospace, monospace';
    ctx.textBaseline = 'middle';
    ctx.beginPath(); ctx.moveTo(x, top); ctx.lineTo(x, bot); ctx.stroke();
    const stepMl = cap > 300 ? 100 : 50;
    for (let ml = 0; ml <= cap; ml += stepMl) {
      const y = lerp(bot, bot - (bot - top) * 0.94, ml / cap);
      ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + 6, y); ctx.stroke();
      ctx.fillText(String(ml), x + 10, y);
    }
    // current level marker
    const yy = lerp(bot, bot - (bot - top) * 0.94, clamp(d.fill, 0, 1.1));
    ctx.strokeStyle = d.overflow > 0 ? 'rgba(255,80,110,0.95)' : 'rgba(255,178,87,0.95)';
    ctx.fillStyle = ctx.strokeStyle;
    ctx.lineWidth = 1.6;
    ctx.beginPath(); ctx.moveTo(x - 5, yy); ctx.lineTo(x + 7, yy); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(x - 5, yy); ctx.lineTo(x - 10, yy - 3.5); ctx.lineTo(x - 10, yy + 3.5); ctx.closePath(); ctx.fill();
    ctx.font = 'bold 9px ui-monospace, monospace';
    ctx.fillText(`${Math.round(d.totalVol)}ml`, x + 10, yy - 9);
    ctx.restore();
  }

  _overflow(cx, top, rTop, d) {
    if (d.overflow <= 0) return;
    const { ctx } = this;
    const pulse = 0.5 + 0.5 * Math.sin(this.t * 6);
    ctx.save();
    ctx.font = 'bold 11px ui-monospace, monospace';
    ctx.textAlign = 'center';
    ctx.fillStyle = `rgba(255,70,105,${0.55 + pulse * 0.45})`;
    ctx.fillText('⚠ VESSEL OVERFLOW', cx, top - 34);
    ctx.strokeStyle = `rgba(255,70,105,${0.25 + pulse * 0.3})`;
    ctx.lineWidth = 1;
    ctx.beginPath(); ctx.ellipse(cx, top, rTop * 1.16, rTop * 0.36, 0, 0, TAU); ctx.stroke();
    ctx.restore();
  }
}
