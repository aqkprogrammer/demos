/* ===============================================================
   Orbit Cards — Wallet OS

   Cards are placed in 3D, then projected by hand:
     project(z) = FOCAL / (FOCAL - z)  scales position and size
     z-index    = 1000 + z             sorts them in painter's order
   CSS preserve-3d would let two coplanar cards slice through each
   other; hand projection can't, at any radius or viewport size.

   Every card keeps a `cur` state that eases toward the target the
   active layout produces, so layout switches, focus changes and the
   detail view are all the same piece of animation.
   =============================================================== */

(() => {
  'use strict';

  /* ------------------------------ helpers ------------------------------ */

  const TAU = Math.PI * 2;
  const N = CARDS.length;
  const STEP = TAU / N;
  const FOCAL = 1500;
  const BASE_SPEED = 0.22;                    // rad/s at 100 %
  const TAP_SLOP = 9;                         // px of travel still counted as a tap
  const HOLD_MS = 420;

  const $ = (id) => document.getElementById(id);
  const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
  const lerp = (a, b, k) => a + (b - a) * k;
  const project = (z) => FOCAL / (FOCAL - z);
  const wrapSigned = (v, n) => { const k = ((v % n) + n) % n; return k > n / 2 ? k - n : k; };
  const wrapPos = (v, n) => ((v % n) + n) % n;
  const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;

  const el = {
    app: $('app'), stage: $('stage'), orbit: $('orbit'), path: $('path'), mirror: $('mirror'),
    hub: $('hub'), caption: $('caption'), detail: $('detail'), body: $('detailBody'),
    scrim: $('scrim'), toast: $('toast'), help: $('help'), boot: $('boot'), grip: $('grip'),
    peek: $('peekHint'), pagerDots: $('pagerDots'), fx: $('fx'),
  };

  const S = {
    mode: 'orbit',
    angle: 0, spin: BASE_SPEED, speed: 1, dir: 1, depth: 1,
    playing: !reduced, snap: true,
    focus: 0, front: 0, peek: -1,
    detail: false, tab: 'overview', flip: 0,
    privacy: false,
    heroRX: 0, heroRY: 0,
    px: 0, py: 0,
    hidden: false,
  };

  const geo = { rx: 380, rz: 236, ry: 62, fit: 1, wall: 1, cw: 260, ch: 164, slot: null, rect: null };

  /* ------------------------------ build ------------------------------ */

  const faceMarkup = (c) => `
    <div class="card__inner">
      <div class="card__side card__side--front">
        <div class="card__art"></div>
        <div class="card__sheen"></div>
        <div class="card__gloss"></div>
        <div class="card__row">
          <span class="card__tier">${c.tier}</span>
          <span class="card__wordmark">ORBIT</span>
        </div>
        <div class="card__chiprow">${ASSETS.chip}${ASSETS.wave}<div class="foil"></div></div>
        <div class="card__num" data-num></div>
        <dl class="card__meta">
          <div><dt>Card holder</dt><dd>${c.holder}</dd></div>
          <div><dt>Valid thru</dt><dd>${c.exp}</dd></div>
          <div class="card__mark"><i></i><i></i></div>
        </dl>
      </div>
      <div class="card__side card__side--back">
        <div class="card__art"></div>
        <div class="card__stripe"></div>
        <div class="card__sign"><em>${c.holder}</em><span>CVV ${c.cvv}</span></div>
        <p class="card__fine">${c.issuer} · ${c.network} network · authorised signature required.
          Demo data — this card carries no value.</p>
      </div>
    </div>`;

  const nodes = CARDS.map((c, i) => {
    const node = document.createElement('article');
    node.className = 'card';
    node.dataset.index = i;
    node.dataset.art = c.art;
    node.tabIndex = 0;
    node.setAttribute('role', 'button');
    node.setAttribute('aria-label', `Open ${c.name} ${c.tier} card`);
    node.style.setProperty('--c1', c.c1);
    node.style.setProperty('--c2', c.c2);
    node.style.setProperty('--fg', c.fg);
    node.innerHTML = faceMarkup(c);
    el.orbit.appendChild(node);

    const refl = document.createElement('div');
    refl.className = 'refl';
    refl.style.setProperty('--c1', c.c1);
    refl.style.setProperty('--c2', c.c2);
    el.mirror.appendChild(refl);

    return {
      i, card: c, el: node, refl,
      inner: node.querySelector('.card__inner'),
      // the depth filter lives on the faces: a filter on .card or .card__inner
      // would flatten the flip's 3D context and expose the back face
      sides: [...node.querySelectorAll('.card__side')],
      gloss: [...node.querySelectorAll('.card__gloss')],
      numEl: node.querySelector('[data-num]'),
      frozen: false, revealed: false, flip: 0, flipped: false,
      ctl: { contactless: true, online: true, atm: i % 3 === 0, limit: Math.round(c.limit * 0.4) },
      cur: { x: 0, y: 0, sc: 1, rx: 0, ry: 0, rz: 0, op: 1, bright: 1, blur: 0 },
    };
  });

  const paintNumber = (n) => {
    n.numEl.textContent = n.revealed ? n.card.number : maskNumber(n.card.number, S.privacy);
  };
  nodes.forEach(paintNumber);

  /* orbit trail */
  const buildPath = () => {
    const frag = document.createDocumentFragment();
    for (let i = 0; i < 96; i++) {
      const a = (i / 96) * TAU;
      const cos = Math.cos(a);
      const near = (cos + 1) / 2;
      const z = geo.rz * cos * S.depth;
      const s = project(z);
      const d = document.createElement('span');
      d.className = 'dot';
      // only the far half is drawn — dots crossing in front read as specks
      d.style.opacity = (0.5 * Math.max(0, 1 - near * 1.9)).toFixed(3);
      d.style.zIndex = String(Math.round(1000 + z));
      d.style.transform =
        `translate(${(geo.rx * Math.sin(a) * s).toFixed(1)}px, ${(geo.ry * cos * s).toFixed(1)}px)` +
        ` scale(${(s * (0.5 + near * 0.8)).toFixed(3)})`;
      frag.appendChild(d);
    }
    el.path.replaceChildren(frag);
  };

  const layout = () => {
    const r = el.stage.getBoundingClientRect();
    geo.rect = r;
    geo.cw = nodes[0].el.offsetWidth || 260;
    geo.ch = geo.cw / 1.586;
    const SPREAD = 1.45;                       // ring radius in card widths

    // Shrink the cards, never the gaps, until the ring fits the stage both ways.
    // Width settles in one step; height needs a couple of passes because the
    // radius (and so the perspective scale) depends on the fit itself.
    let fit = Math.min(1, (r.width / 2 - 12) / (geo.cw * (SPREAD + 0.5)));
    let rx = 0, ry = 0, rz = 0;

    for (let pass = 0; pass < 4; pass++) {
      const cw = geo.cw * fit;
      rx = fit < 1 ? cw * SPREAD : Math.max(Math.min(r.width * 0.38, 520), cw * SPREAD);
      rz = rx * 0.62;
      ry = Math.min(rx * 0.16, r.height * 0.16);
      const p = project(rz * S.depth);
      const half = ry * p + (geo.ch * fit * p) / 2;
      const room = r.height / 2 - 18;
      if (half <= room) break;
      fit *= room / half;
    }

    geo.fit = fit;
    geo.rx = rx;
    geo.rz = rz;
    geo.ry = ry;
    geo.wall = Math.min(1, (r.width - 40) / (4 * geo.cw * 1.1), (r.height - 40) / (Math.ceil(N / 4) * geo.ch * 1.28));

    measureSlot();
    buildPath();
  };

  /** where the open card parks, in stage-local px */
  const measureSlot = () => {
    const a = el.app.getBoundingClientRect();
    const s = geo.rect || el.stage.getBoundingClientRect();
    const narrow = a.width <= 900;
    let cx, cy, scale;

    if (narrow) {
      const sheet = Math.min(a.height * 0.68, 640);
      cx = a.left + a.width / 2;
      cy = a.top + (a.height - sheet) * 0.52;
      scale = clamp((a.width * 0.72) / geo.cw, 0.8, 1.45);
    } else {
      const panel = Math.min(540, a.width * 0.46);
      const free = a.width - panel;
      cx = a.left + free / 2;
      cy = a.top + a.height * 0.52;
      scale = clamp((free * 0.6) / geo.cw, 1, 1.95);
    }
    geo.slot = { x: cx - (s.left + s.width / 2), y: cy - (s.top + s.height / 2), scale };
  };

  /* ------------------------------ layouts ------------------------------ */

  const LAYOUTS = {
    orbit(i, t) {
      const a = S.angle + i * STEP;
      const sin = Math.sin(a), cos = Math.cos(a);
      return {
        x: geo.rx * sin,
        y: geo.ry * cos + Math.sin(t * 0.9 + i * 1.7) * 7,
        z: geo.rz * cos * S.depth,
        rx: -7 + Math.cos(t * 0.7 + i) * 1.2,
        ry: Math.atan2(sin, cos) * (180 / Math.PI) * 0.2,
        rz: sin * 3.4,
        sc: geo.fit, op: 1,
      };
    },
    fan(i, t) {
      const k = wrapSigned(i - S.angle / STEP, N);
      const edge = Math.abs(k) / (N / 2);
      return {
        x: k * geo.cw * 0.54 * geo.fit,
        y: Math.abs(k) ** 1.8 * 6 + Math.sin(t * 0.8 + i) * 4,
        z: (60 - Math.abs(k) * 95) * S.depth,
        rx: -5, ry: -k * 7, rz: k * 4.5,
        sc: geo.fit, op: clamp(1.3 - edge * 1.6, 0, 1),
      };
    },
    wall(i, t) {
      const cols = 4, rows = Math.ceil(N / cols);
      const col = i % cols, row = Math.floor(i / cols);
      return {
        x: (col - (cols - 1) / 2) * geo.cw * 1.1 * geo.wall,
        y: (row - (rows - 1) / 2) * geo.ch * 1.28 * geo.wall,
        z: Math.sin(t * 0.9 + i * 0.6) * 30 * S.depth,
        rx: -S.py * 7, ry: S.px * 9, rz: 0,
        sc: geo.wall, op: 1,
      };
    },
    stack(i, t) {
      const k = wrapPos(i - S.angle / STEP, N);
      const vis = clamp(1 - (k - 4.4) / 1.2, 0, 1);   // fade the tail out
      return {
        x: (k * 40 - 96) * geo.fit,
        y: (k * 17 - 34) * geo.fit + Math.sin(t * 0.8 + i) * 3,
        z: (150 - k * 130) * S.depth,
        rx: -6, ry: 14, rz: -k * 1.5,
        sc: geo.fit, op: vis,
      };
    },
  };

  const SPINNABLE = { orbit: true, fan: true, stack: true, wall: false };
  const frontIndex = () =>
    S.mode === 'orbit' ? wrapPos(Math.round(-S.angle / STEP), N) : wrapPos(Math.round(S.angle / STEP), N);

  /* ------------------------------ frame ------------------------------ */

  let last = performance.now();
  let fps = 60, telTimer = 0, glossTick = 0;
  let firstFrame = true;                        // frame 1 snaps: one painted frame is always correct
  let intro = reduced ? 1 : 0;                  // 0..1 entrance, advanced by the render clock

  function render(now) {
    const dt = Math.min((now - last) / 1000, 0.05);
    last = now;
    const t = now / 1000;
    if (intro < 1) intro = Math.min(1, intro + dt / 1.1);

    /* rotation ------------------------------------------------------- */
    if (S.detail && SPINNABLE[S.mode]) {
      const target = S.mode === 'orbit' ? -S.focus * STEP : S.focus * STEP;
      S.angle += (((target - S.angle + Math.PI) % TAU + TAU) % TAU - Math.PI) * (1 - Math.exp(-dt * 7));
      S.spin = 0;
    } else if (!drag.active) {
      const auto = S.playing && SPINNABLE[S.mode] ? BASE_SPEED * S.speed * S.dir : 0;
      S.spin += (auto - S.spin) * (1 - Math.exp(-dt * 1.8));
      S.angle += S.spin * dt;

      // magnetic snap once the flick has bled off
      if (S.snap && !S.playing && Math.abs(S.spin) < 0.45) {
        const nearest = Math.round(S.angle / STEP) * STEP;
        S.angle += (nearest - S.angle) * (1 - Math.exp(-dt * 5.5));
        S.spin *= 0.85;
      }
    }

    const f = frontIndex();
    if (f !== S.front) {
      S.front = f;
      if (!S.detail) { setCaption(nodes[f].card); $('telCard').textContent = nodes[f].card.name; }
    }

    /* cards ---------------------------------------------------------- */
    const layoutFn = LAYOUTS[S.mode];
    const ease = firstFrame ? 1 : 1 - Math.exp(-dt * (S.detail ? 9 : 6.5));
    const showMirror = !S.detail && (S.mode === 'orbit' || S.mode === 'fan');
    glossTick = (glossTick + 1) % 2;

    for (let i = 0; i < N; i++) {
      const n = nodes[i];
      const tg = layoutFn(i, t);
      const isHero = S.detail && i === S.focus;
      const enter = clamp((intro - i * 0.045) / 0.68, 0, 1);
      const ease3 = 1 - Math.pow(1 - enter, 3);
      const near = clamp(1 + tg.z / 700, 0, 1);
      let sx, sy, sc, op = tg.op, bright = 1, blur = 0;

      if (isHero) {
        sx = geo.slot.x; sy = geo.slot.y; sc = geo.slot.scale;
        tg.rx = S.heroRX - S.py * 4;
        tg.ry = S.heroRY + S.px * 6;
        tg.rz = 0;
        op = 1;
      } else if (S.detail) {
        const p = project(-460);
        sx = tg.x * 1.3 * p; sy = tg.y * p; sc = p * tg.sc;
        op = tg.op * 0.22; bright = 0.35; blur = 6;
      } else {
        const p = project(tg.z);
        const par = 0.55 + 0.45 * near;
        const peekK = S.peek === i ? 1.14 : 1;
        sx = tg.x * p + S.px * 26 * par;
        sy = tg.y * p + S.py * 15 * par + (1 - ease3) * 46;
        sc = p * tg.sc * peekK * (0.82 + 0.18 * ease3);
        op *= ease3;
        bright = (0.5 + 0.5 * near) * (S.peek >= 0 && S.peek !== i ? 0.55 : 1);
        blur = Math.round((1 - near) ** 1.7 * 9) / 2;
      }

      const c = n.cur;
      c.x = lerp(c.x, sx, ease);
      c.y = lerp(c.y, sy, ease);
      c.sc = lerp(c.sc, sc, ease);
      c.rx = lerp(c.rx, tg.rx, ease);
      c.ry = lerp(c.ry, tg.ry, ease);
      c.rz = lerp(c.rz, tg.rz, ease);
      c.op = lerp(c.op, op, ease);
      c.bright = lerp(c.bright, bright, ease);
      c.blur = lerp(c.blur, blur, ease);
      n.flip = lerp(n.flip, isHero ? S.flip : 0, 1 - Math.exp(-dt * 8));

      n.el.style.transform =
        `translate(${c.x.toFixed(1)}px, ${c.y.toFixed(1)}px) scale(${c.sc.toFixed(4)})` +
        ` perspective(1100px) rotateX(${c.rx.toFixed(2)}deg) rotateY(${c.ry.toFixed(2)}deg) rotateZ(${c.rz.toFixed(2)}deg)`;
      n.el.style.opacity = c.op.toFixed(3);
      n.el.style.zIndex = String(Math.round(1000 + (isHero ? 900 : tg.z)));
      n.el.style.setProperty('--bloom', (near * 0.5 * c.op).toFixed(3));
      n.el.style.pointerEvents = c.op < 0.1 ? 'none' : 'auto';
      n.inner.style.transform = `rotateY(${n.flip.toFixed(2)}deg)`;

      const flipped = n.flip > 90;
      if (flipped !== n.flipped) { n.flipped = flipped; n.el.classList.toggle('is-flipped', flipped); }

      const fx = `brightness(${c.bright.toFixed(3)})` + (c.blur > 0.15 ? ` blur(${c.blur.toFixed(1)}px)` : '');
      n.sides[0].style.filter = fx;
      n.sides[1].style.filter = fx;

      // pointer-tracked specular, every other frame
      if (!glossTick && geo.rect) {
        const w = geo.cw * c.sc, h = geo.ch * c.sc;
        const lx = clamp(((S.px * geo.rect.width) / 2 - c.x) / w + 0.5, -0.4, 1.4) * 100;
        const ly = clamp(((S.py * geo.rect.height) / 2 - c.y) / h + 0.5, -0.4, 1.4) * 100;
        n.gloss[0].style.setProperty('--mx', lx.toFixed(1) + '%');
        n.gloss[0].style.setProperty('--my', ly.toFixed(1) + '%');
      }

      // reflection
      if (showMirror && near > 0.42 && c.op > 0.2) {
        const h = geo.ch * c.sc;
        n.refl.style.opacity = (0.22 * (near - 0.42) / 0.58 * c.op).toFixed(3);
        n.refl.style.transform =
          `translate(${c.x.toFixed(1)}px, ${(c.y + h * 1.02).toFixed(1)}px) scale(${c.sc.toFixed(3)}, ${(-c.sc).toFixed(3)})`;
      } else if (n.refl.style.opacity !== '0') {
        n.refl.style.opacity = '0';
      }
    }

    firstFrame = false;

    /* hero card springs back to square when released */
    if (!drag.active) {
      S.heroRX = lerp(S.heroRX, 0, 1 - Math.exp(-dt * 5));
      S.heroRY = lerp(S.heroRY, 0, 1 - Math.exp(-dt * 5));
    }

    const ringVisible = S.mode === 'orbit' && !S.detail ? 1 : 0;
    el.hub.style.opacity = ringVisible;
    el.path.style.opacity = ringVisible;

    telTimer += dt;
    if (telTimer > 0.25) {
      telTimer = 0;
      $('telFps').textContent = Math.round(fps);
      $('telVel').textContent = Math.abs(S.spin).toFixed(2);
    }

    drawFX(t);
  }

  /* rAF drives the scene when the page is visible. Embedded/offscreen hosts can
     report `hidden` forever, which would freeze rAF and leave stale transforms
     behind a resize, so a slow timer keeps rendering in that case. */
  function loop(now) {
    fps = lerp(fps, 1 / Math.max((now - last) / 1000, 1e-4), 0.08);
    render(now);
    requestAnimationFrame(loop);
  }

  setInterval(() => { if (document.hidden) render(performance.now()); }, 66);

  /* ------------------------------ canvas fx ------------------------------ */

  const ctx = el.fx.getContext('2d');
  let stars = [], streak = null, nextStreak = 4;

  function seedStars() {
    const dpr = Math.min(devicePixelRatio || 1, 2);
    el.fx.width = Math.max(1, innerWidth * dpr);
    el.fx.height = Math.max(1, innerHeight * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    const count = clamp(Math.round((innerWidth * innerHeight) / 14000), 40, 220);
    stars = Array.from({ length: count }, () => ({
      x: Math.random() * innerWidth,
      y: Math.random() * innerHeight,
      z: 0.25 + Math.random() * 0.75,
      p: Math.random() * TAU,
    }));
  }

  function drawFX(t) {
    ctx.clearRect(0, 0, innerWidth, innerHeight);
    const rgb = getComputedStyle(document.documentElement).getPropertyValue('--accent-rgb').trim();

    for (const s of stars) {
      if (!reduced) s.y -= s.z * 0.16;
      if (s.y < -4) { s.y = innerHeight + 4; s.x = Math.random() * innerWidth; }
      const tw = 0.45 + 0.55 * Math.sin(t * 1.4 + s.p);
      ctx.beginPath();
      ctx.arc(s.x + S.px * 20 * s.z, s.y + S.py * 13 * s.z, s.z * 1.3, 0, TAU);
      ctx.fillStyle = `rgba(${rgb}, ${(0.08 + s.z * 0.34 * tw).toFixed(3)})`;
      ctx.fill();
    }

    if (reduced) return;
    if (!streak && t > nextStreak) {
      streak = { x: Math.random() * innerWidth * 0.7, y: Math.random() * innerHeight * 0.4, life: 0 };
      nextStreak = t + 6 + Math.random() * 9;
    }
    if (streak) {
      streak.life += 0.016;
      const p = streak.life / 0.9;
      if (p >= 1) { streak = null; return; }
      const len = 130 * Math.sin(Math.PI * p);
      const x = streak.x + p * 340, y = streak.y + p * 180;
      const g = ctx.createLinearGradient(x - len, y - len * 0.53, x, y);
      g.addColorStop(0, 'rgba(255,255,255,0)');
      g.addColorStop(1, `rgba(${rgb}, ${(0.7 * Math.sin(Math.PI * p)).toFixed(2)})`);
      ctx.strokeStyle = g;
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.moveTo(x - len, y - len * 0.53);
      ctx.lineTo(x, y);
      ctx.stroke();
    }
  }

  /* ------------------------------ detail view ------------------------------ */

  const donut = (cats) => {
    const R = 50, C = TAU * R;
    let acc = 0;
    const total = cats.reduce((s, [, v]) => s + v, 0);
    const rings = cats.map(([name, v]) => {
      const frac = v / total;
      const seg = `<circle cx="65" cy="65" r="${R}" stroke="hsl(${CATEGORY_HUE[name] ?? 232} 78% 62%)"
        stroke-dasharray="${(frac * C - 4).toFixed(1)} ${C}" stroke-dashoffset="${(-acc * C).toFixed(1)}"></circle>`;
      acc += frac;
      return seg;
    }).join('');
    const legend = cats.map(([name, v]) => `
      <div><i style="background:hsl(${CATEGORY_HUE[name] ?? 232} 78% 62%)"></i>${name}<b>${v}%</b></div>`).join('');
    return `<div class="donut-wrap">
        <svg class="donut" viewBox="0 0 130 130" aria-hidden="true">${rings}</svg>
        <div class="legend">${legend}</div>
      </div>`;
  };

  function detailMarkup(n) {
    const c = n.card;
    const peak = Math.max(...c.spend);
    const stats = [['Points', compact(c.points)], ['APR', c.apr], ['Valid thru', c.exp], ['Network', c.network]];

    return `
      <header class="d-head rise" style="--i:0">
        <div>
          <h2 id="detailName">${c.name}</h2>
          <p>${c.issuer} · ${c.tier}</p>
        </div>
        <span class="chip-tag ${n.frozen ? 'chip-tag--frozen' : 'chip-tag--live'}" style="margin-left:auto">
          <i></i>${n.frozen ? 'Frozen' : 'Active'}</span>
      </header>

      <div class="rise" style="--i:1">
        <div class="d-balance" data-counter="${c.balance}">$0<small>.00</small></div>
        <p class="d-sub">Current balance · <b>${money(c.limit - c.balance)}</b> available of ${money(c.limit)}</p>
        <div class="meter"><i data-meter></i></div>
      </div>

      <nav class="tabs rise" style="--i:2" role="tablist">
        <button class="tab" data-tab="overview" role="tab">Overview</button>
        <button class="tab" data-tab="activity" role="tab">Activity</button>
        <button class="tab" data-tab="controls" role="tab">Controls</button>
        <span class="tabs__pill" data-tabpill></span>
      </nav>

      <section class="pane rise" data-pane="overview" style="--i:3">
        <dl class="d-grid">${stats.map(([k, v]) => `<div class="stat"><dt>${k}</dt><dd>${v}</dd></div>`).join('')}</dl>
        <div class="d-section">
          <h3>Card number</h3>
          <div class="numline">
            <code data-panelnum></code>
            <button class="btn" data-act="reveal">${n.revealed ? 'Hide' : 'Reveal'}</button>
          </div>
        </div>
        <div class="d-section">
          <h3>Where it goes</h3>
          ${donut(c.categories)}
        </div>
        <div class="d-section">
          <h3>Benefits</h3>
          <div class="perks">${c.perks.map((p) => `<span class="chip-tag"><b>${p}</b></span>`).join('')}</div>
        </div>
      </section>

      <section class="pane" data-pane="activity">
        <div class="d-section" style="margin-top:0">
          <h3>Spend · 12 months</h3>
          <div class="spark">${c.spend.map((v, i) =>
            `<span style="height:${Math.round((v / peak) * 100)}%;--i:${i}" title="${MONTHS[i]} · ${money(-v * 10, 0)}"></span>`).join('')}</div>
          <div class="spark-x"><span>JAN</span><span>JUN</span><span>DEC</span></div>
        </div>
        <div class="d-section">
          <h3>Recent activity</h3>
          ${c.tx.map((x) => `
            <div class="tx">
              <span class="tx__dot" style="--hue:${CATEGORY_HUE[x.c] ?? 232}">${x.m[0]}</span>
              <span class="tx__body">
                <span class="tx__m">${x.m}</span>
                <span class="tx__c">${x.c} · ${x.d}</span>
              </span>
              <span class="tx__a ${x.a > 0 ? 'is-in' : ''}">${x.a > 0 ? '+' : ''}${money(x.a)}</span>
            </div>`).join('')}
        </div>
      </section>

      <section class="pane" data-pane="controls">
        <div class="rowline">
          <span class="rowline__t"><b>Contactless</b><span>Tap to pay up to $200</span></span>
          <button class="switch" role="switch" data-toggle="contactless" aria-checked="${n.ctl.contactless}"></button>
        </div>
        <div class="rowline">
          <span class="rowline__t"><b>Online payments</b><span>E-commerce and subscriptions</span></span>
          <button class="switch" role="switch" data-toggle="online" aria-checked="${n.ctl.online}"></button>
        </div>
        <div class="rowline">
          <span class="rowline__t"><b>ATM withdrawals</b><span>Cash advances at 3% fee</span></span>
          <button class="switch" role="switch" data-toggle="atm" aria-checked="${n.ctl.atm}"></button>
        </div>

        <div class="limit">
          <div class="limit__head">
            <span class="rowline__t"><b data-limitval>${money(n.ctl.limit, 0)}</b><span>Monthly spending cap</span></span>
          </div>
          <input type="range" data-limit min="500" max="${c.limit}" step="500" value="${n.ctl.limit}" aria-label="Monthly spending cap" />
        </div>

        <div class="d-actions">
          <button class="btn btn--primary" data-act="flip">
            <svg viewBox="0 0 16 16"><path d="M2 5.5A3.5 3.5 0 0 1 5.5 2h5A3.5 3.5 0 0 1 14 5.5v5a3.5 3.5 0 0 1-3.5 3.5h-5A3.5 3.5 0 0 1 2 10.5v-5Zm6.75-1.25v7.5L12 8l-3.25-3.75Z"/></svg>
            Flip card
          </button>
          <button class="btn ${n.frozen ? 'is-on' : ''}" data-act="freeze">
            <svg viewBox="0 0 16 16"><path d="M8 1v14M2 4.5l12 7M14 4.5l-12 7" stroke="currentColor" stroke-width="1.6" fill="none" stroke-linecap="round"/></svg>
            ${n.frozen ? 'Unfreeze' : 'Freeze'}
          </button>
        </div>
      </section>`;
  }

  let counterTimer;
  function animateCounter(node, to) {
    clearInterval(counterTimer);
    const paint = (v) => {
      const [whole, cents] = money(v).split('.');
      node.innerHTML = `${whole}<small>.${cents}</small>`;
    };
    if (reduced) return paint(to);

    // interval rather than rAF: this has to finish even if the host freezes rAF
    const start = performance.now();
    const dur = 850;
    counterTimer = setInterval(() => {
      const p = clamp((performance.now() - start) / dur, 0, 1);
      paint(to * (1 - Math.pow(1 - p, 3)));
      if (p >= 1) clearInterval(counterTimer);
    }, 24);
  }

  function setTab(name) {
    S.tab = name;
    const tabs = [...el.body.querySelectorAll('.tab')];
    const pill = el.body.querySelector('[data-tabpill]');
    tabs.forEach((b) => {
      const on = b.dataset.tab === name;
      b.classList.toggle('is-on', on);
      b.setAttribute('aria-selected', String(on));
    });
    el.body.querySelectorAll('.pane').forEach((p) => p.classList.toggle('is-on', p.dataset.pane === name));
    const on = tabs.find((b) => b.dataset.tab === name);
    if (on && pill) { pill.style.width = on.offsetWidth + 'px'; pill.style.transform = `translateX(${on.offsetLeft - 4}px)`; }
  }

  function renderDetail() {
    const n = nodes[S.focus];
    el.body.innerHTML = detailMarkup(n);
    el.body.querySelector('[data-panelnum]').textContent =
      n.revealed ? n.card.number : maskNumber(n.card.number);
    animateCounter(el.body.querySelector('[data-counter]'), n.card.balance);
    setTab(S.tab);
    setTimeout(() => {
      const meter = el.body.querySelector('[data-meter]');
      if (meter) meter.style.width = Math.round((n.card.balance / n.card.limit) * 100) + '%';
    }, 40);
    el.pagerDots.innerHTML = nodes.map((x, i) =>
      `<b class="${i === S.focus ? 'is-on' : ''}" data-dot="${i}" title="${x.card.name}"></b>`).join('');
    el.body.scrollTop = 0;
  }

  let lastFocused = null;

  function openDetail(i) {
    if (S.detail && S.focus === i) return;
    if (!S.detail) lastFocused = document.activeElement;
    S.focus = i;
    S.detail = true;
    S.flip = 0;
    S.tab = 'overview';
    measureSlot();
    renderDetail();
    el.app.classList.add('is-detail');
    el.detail.classList.add('is-open');
    el.detail.setAttribute('aria-hidden', 'false');
    el.scrim.hidden = false;
    setTimeout(() => el.scrim.classList.add('is-on'), 20);
    setCaption(nodes[i].card);
    $('telCard').textContent = nodes[i].card.name;
    $('detailClose').focus({ preventScroll: true });
  }

  function closeDetail() {
    if (!S.detail) return;
    S.detail = false;
    S.flip = 0;
    el.app.classList.remove('is-detail');
    el.detail.classList.remove('is-open');
    el.detail.style.transform = '';
    el.detail.setAttribute('aria-hidden', 'true');
    el.scrim.classList.remove('is-on');
    setTimeout(() => { el.scrim.hidden = true; }, 500);
    setCaption(nodes[S.front].card);
    if (lastFocused && lastFocused.focus) lastFocused.focus({ preventScroll: true });
  }

  const stepCard = (dir) => openDetail(wrapPos(S.focus + dir, N));

  /* detail interactions */
  el.body.addEventListener('click', (e) => {
    const n = nodes[S.focus];
    const tab = e.target.closest('.tab');
    if (tab) return setTab(tab.dataset.tab);

    const sw = e.target.closest('[data-toggle]');
    if (sw) {
      const key = sw.dataset.toggle;
      n.ctl[key] = !n.ctl[key];
      sw.setAttribute('aria-checked', String(n.ctl[key]));
      toast(`${key === 'atm' ? 'ATM withdrawals' : key} ${n.ctl[key] ? 'on' : 'off'}`);
      return;
    }

    const act = e.target.closest('[data-act]')?.dataset.act;
    if (act === 'flip') { S.flip = S.flip ? 0 : 180; toast(S.flip ? 'Card back' : 'Card front'); }
    if (act === 'reveal') { n.revealed = !n.revealed; paintNumber(n); renderDetail(); toast(n.revealed ? 'Number revealed' : 'Number hidden'); }
    if (act === 'freeze') {
      n.frozen = !n.frozen;
      n.el.classList.toggle('is-frozen', n.frozen);
      S.tab = 'controls';
      renderDetail();
      toast(`${n.card.name} ${n.frozen ? 'frozen' : 'unfrozen'}`);
    }
  });

  el.body.addEventListener('input', (e) => {
    if (!e.target.matches('[data-limit]')) return;
    const n = nodes[S.focus];
    n.ctl.limit = Number(e.target.value);
    el.body.querySelector('[data-limitval]').textContent = money(n.ctl.limit, 0);
  });

  el.detail.addEventListener('click', (e) => {
    const nav = e.target.closest('[data-nav]');
    if (nav) return stepCard(nav.dataset.nav === 'next' ? 1 : -1);
    const dot = e.target.closest('[data-dot]');
    if (dot) return openDetail(Number(dot.dataset.dot));
  });

  $('detailClose').addEventListener('click', closeDetail);
  el.scrim.addEventListener('click', closeDetail);

  /* ------------------------------ hud ------------------------------ */

  function setCaption(card) {
    el.caption.textContent = card
      ? `${card.name} · ${card.tier} · •••• ${card.number.slice(-4)}`
      : 'Drag to spin · tap a card to open it';
    el.caption.classList.toggle('is-active', !!card);
  }

  let toastTimer;
  function toast(msg) {
    el.toast.textContent = msg;
    el.toast.classList.add('is-on');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => el.toast.classList.remove('is-on'), 1700);
  }

  const modeBtns = [...$('modes').querySelectorAll('.seg__btn')];
  const segPill = $('segPill');

  function movePill() {
    const on = modeBtns.find((b) => b.dataset.mode === S.mode);
    segPill.style.width = on.offsetWidth + 'px';
    segPill.style.transform = `translateX(${on.offsetLeft - 5}px)`;
  }

  function setMode(mode, quiet) {
    if (!LAYOUTS[mode] || mode === S.mode) return;
    S.mode = mode;
    modeBtns.forEach((b) => {
      const on = b.dataset.mode === mode;
      b.classList.toggle('is-on', on);
      b.setAttribute('aria-selected', String(on));
    });
    movePill();
    $('telMode').textContent = mode[0].toUpperCase() + mode.slice(1);
    if (!SPINNABLE[mode]) S.spin = 0;
    if (!quiet) toast(`${mode} layout`);
  }

  modeBtns.forEach((b) => b.addEventListener('click', () => setMode(b.dataset.mode)));

  const playBtn = $('playBtn');
  function togglePlay(force) {
    S.playing = force !== undefined ? force : !S.playing;
    playBtn.setAttribute('aria-pressed', String(!S.playing));
  }
  playBtn.addEventListener('click', () => togglePlay());

  $('dirBtn').addEventListener('click', () => {
    S.dir *= -1;
    togglePlay(true);
    toast(S.dir > 0 ? 'Forward' : 'Reverse');
  });

  const snapBtn = $('snapBtn');
  function toggleSnap(force) {
    S.snap = force !== undefined ? force : !S.snap;
    snapBtn.setAttribute('aria-pressed', String(S.snap));
    toast(S.snap ? 'Magnetic snap on' : 'Free spin');
  }
  snapBtn.addEventListener('click', () => toggleSnap());

  $('speed').addEventListener('input', (e) => {
    S.speed = Number(e.target.value) / 100;
    togglePlay(S.speed > 0);
  });

  $('depth').addEventListener('input', (e) => { S.depth = Number(e.target.value) / 100; buildPath(); });

  const privacyBtn = $('privacyBtn');
  function togglePrivacy(force) {
    S.privacy = force !== undefined ? force : !S.privacy;
    privacyBtn.setAttribute('aria-pressed', String(S.privacy));
    $('privacyLabel').textContent = S.privacy ? 'Masked' : 'Numbers';
    nodes.forEach((n) => { if (S.privacy) n.revealed = false; paintNumber(n); });
    if (S.detail) renderDetail();
    toast(S.privacy ? 'All numbers masked' : 'Numbers unmasked');
  }
  privacyBtn.addEventListener('click', () => togglePrivacy());

  $('swatches').addEventListener('click', (e) => {
    const sw = e.target.closest('.sw');
    if (!sw) return;
    document.documentElement.dataset.accent = sw.dataset.accent;
    [...e.currentTarget.children].forEach((b) => b.classList.toggle('is-on', b === sw));
  });

  const showHelp = (on) => {
    el.help.classList.toggle('is-open', on);
    el.help.setAttribute('aria-hidden', String(!on));
    if (on) $('helpClose').focus({ preventScroll: true });
  };
  $('helpBtn').addEventListener('click', () => showHelp(true));
  $('helpClose').addEventListener('click', () => showHelp(false));
  el.help.addEventListener('click', (e) => { if (e.target === el.help) showHelp(false); });

  /* ------------------------------ gestures ------------------------------ */

  const drag = { active: false, id: null, x0: 0, y0: 0, x: 0, y: 0, moved: 0, index: -1, hold: null, held: false, samples: [] };
  const pointers = new Map();
  let pinch = null;

  /** setPointerCapture throws if the pointer is already gone — never fatal */
  const capture = (node, id) => { try { node.setPointerCapture(id); } catch { /* pointer already released */ } };

  const cardAt = (target) => {
    const c = target.closest?.('.card');
    return c ? Number(c.dataset.index) : -1;
  };

  el.stage.addEventListener('pointerdown', (e) => {
    pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });

    if (pointers.size === 2) {                       // pinch pushes the ring away
      const [a, b] = [...pointers.values()];
      pinch = { d: Math.hypot(a.x - b.x, a.y - b.y), depth: S.depth };
      drag.active = false;
      return;
    }
    if (pointers.size > 2) return;

    drag.active = true;
    drag.id = e.pointerId;
    drag.x0 = drag.x = e.clientX;
    drag.y0 = drag.y = e.clientY;
    drag.moved = 0;
    drag.held = false;
    drag.samples.length = 0;
    drag.index = cardAt(e.target);
    el.stage.classList.add('is-dragging');
    capture(el.stage, e.pointerId);

    clearTimeout(drag.hold);
    if (drag.index >= 0 && !S.detail) {
      drag.hold = setTimeout(() => {
        drag.held = true;
        S.peek = drag.index;
        el.peek.textContent = nodes[drag.index].card.name;
        el.peek.classList.add('is-on');
      }, HOLD_MS);
    }
  });

  el.stage.addEventListener('pointermove', (e) => {
    if (pointers.has(e.pointerId)) pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });

    if (pinch && pointers.size === 2) {
      const [a, b] = [...pointers.values()];
      const d = Math.hypot(a.x - b.x, a.y - b.y);
      S.depth = clamp(pinch.depth * (pinch.d / Math.max(d, 1)), 0.4, 1.4);
      $('depth').value = String(Math.round(S.depth * 100));
      buildPath();
      return;
    }
    if (!drag.active || e.pointerId !== drag.id) return;

    const dx = e.clientX - drag.x;
    const dy = e.clientY - drag.y;
    drag.x = e.clientX;
    drag.y = e.clientY;
    drag.moved += Math.abs(dx) + Math.abs(dy);
    drag.samples.push({ t: e.timeStamp, x: e.clientX });
    if (drag.samples.length > 6) drag.samples.shift();

    if (drag.moved > TAP_SLOP) {
      clearTimeout(drag.hold);
      if (S.peek >= 0) { S.peek = -1; el.peek.classList.remove('is-on'); }
    }

    if (S.detail) {                                  // drag the open card in 3D
      S.heroRY = clamp(S.heroRY + dx * 0.35, -32, 32);
      S.heroRX = clamp(S.heroRX - dy * 0.28, -26, 26);
    } else if (SPINNABLE[S.mode]) {
      S.angle += dx * 0.006;
      togglePlay(false);
    }
  });

  function endDrag(e) {
    if (pointers.has(e.pointerId)) pointers.delete(e.pointerId);
    if (pointers.size < 2) pinch = null;
    if (!drag.active || e.pointerId !== drag.id) return;

    drag.active = false;
    clearTimeout(drag.hold);
    el.stage.classList.remove('is-dragging');

    const dx = e.clientX - drag.x0;
    const dy = e.clientY - drag.y0;
    const wasPeek = drag.held;
    if (wasPeek) { S.peek = -1; el.peek.classList.remove('is-on'); }

    /* tap */
    if (drag.moved <= TAP_SLOP && !wasPeek) {
      if (drag.index >= 0) openDetail(drag.index);
      else if (S.detail) closeDetail();
      return;
    }

    /* swipes */
    const vertical = Math.abs(dy) > Math.abs(dx) * 1.2;
    if (vertical && dy < -70 && drag.index >= 0 && !S.detail) return openDetail(drag.index);
    if (vertical && dy > 70 && S.detail) return closeDetail();
    if (S.detail && Math.abs(dx) > 110) return stepCard(dx < 0 ? 1 : -1);
    if (S.detail) return;

    /* flick: velocity from the last few samples */
    const s = drag.samples;
    if (s.length >= 2 && SPINNABLE[S.mode]) {
      const a = s[0], b = s[s.length - 1];
      const dt = Math.max(b.t - a.t, 1);
      S.spin = clamp(((b.x - a.x) / dt) * 6, -3, 3);
    }
  }

  el.stage.addEventListener('pointerup', endDrag);
  el.stage.addEventListener('pointercancel', endDrag);

  // A pointer that ends outside the stage (or is lost to another surface) would
  // otherwise stay in the map and make the next touch look like a pinch.
  const forget = (e) => {
    if (!pointers.has(e.pointerId)) return;
    pointers.delete(e.pointerId);
    if (pointers.size < 2) pinch = null;
    if (drag.active && e.pointerId === drag.id) endDrag(e);
  };
  addEventListener('pointerup', forget);
  addEventListener('pointercancel', forget);
  addEventListener('blur', () => {
    pointers.clear();
    pinch = null;
    clearTimeout(drag.hold);
    drag.active = false;
    if (S.peek >= 0) { S.peek = -1; el.peek.classList.remove('is-on'); }
    el.stage.classList.remove('is-dragging');
  });

  el.stage.addEventListener('wheel', (e) => {
    e.preventDefault();
    if (e.altKey) {
      S.depth = clamp(S.depth - e.deltaY * 0.0012, 0.4, 1.4);
      $('depth').value = String(Math.round(S.depth * 100));
      buildPath();
      return;
    }
    if (!SPINNABLE[S.mode] || S.detail) return;
    const d = Math.abs(e.deltaX) > Math.abs(e.deltaY) ? e.deltaX : e.deltaY;
    S.angle += d * 0.0016;
    S.spin = clamp(d * 0.02, -2, 2);
    togglePlay(false);
  }, { passive: false });

  /* cards are buttons too */
  el.orbit.addEventListener('keydown', (e) => {
    if (e.key !== 'Enter' && e.key !== ' ') return;
    const i = cardAt(e.target);
    if (i < 0) return;
    e.preventDefault();
    openDetail(i);
  });

  /* sheet grip (mobile): drag down to dismiss */
  let gripY = null;
  el.grip.addEventListener('pointerdown', (e) => {
    gripY = e.clientY;
    capture(el.grip, e.pointerId);
    el.detail.style.transition = 'none';
  });
  el.grip.addEventListener('pointermove', (e) => {
    if (gripY === null) return;
    const dy = Math.max(0, e.clientY - gripY);
    el.detail.style.transform = `translateY(${dy}px)`;
  });
  const gripEnd = (e) => {
    if (gripY === null) return;
    const dy = Math.max(0, e.clientY - gripY);
    gripY = null;
    el.detail.style.transition = '';
    el.detail.style.transform = '';
    if (dy > 90) closeDetail();
  };
  el.grip.addEventListener('pointerup', gripEnd);
  el.grip.addEventListener('pointercancel', gripEnd);

  /* parallax */
  addEventListener('pointermove', (e) => {
    S.px = (e.clientX / innerWidth) * 2 - 1;
    S.py = (e.clientY / innerHeight) * 2 - 1;
  }, { passive: true });

  /* ------------------------------ keyboard ------------------------------ */

  const trap = (box, e) => {
    if (e.key !== 'Tab') return;
    const f = [...box.querySelectorAll('button, [href], input, [tabindex]:not([tabindex="-1"])')]
      .filter((n) => n.offsetParent !== null);
    if (!f.length) return;
    const first = f[0], lastEl = f[f.length - 1];
    if (e.shiftKey && document.activeElement === first) { e.preventDefault(); lastEl.focus(); }
    else if (!e.shiftKey && document.activeElement === lastEl) { e.preventDefault(); first.focus(); }
  };

  addEventListener('keydown', (e) => {
    const helpOpen = el.help.classList.contains('is-open');
    if (helpOpen) trap(el.help.querySelector('.modal__panel'), e);
    else if (S.detail) trap(el.detail, e);

    if (e.key === 'Escape') { helpOpen ? showHelp(false) : closeDetail(); return; }
    if (e.key === '?') { showHelp(!helpOpen); return; }
    if (e.target.matches('input')) return;

    const k = e.key.toLowerCase();
    if (e.key === ' ') { e.preventDefault(); togglePlay(); return; }

    if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') {
      e.preventDefault();
      const dir = e.key === 'ArrowRight' ? 1 : -1;
      if (S.detail) return stepCard(dir);
      S.focus = wrapPos((S.detail ? S.focus : S.front) + dir, N);
      S.angle = S.mode === 'orbit' ? -S.focus * STEP : S.focus * STEP;
      togglePlay(false);
      return;
    }

    if (e.key === 'Enter' && !S.detail) return openDetail(S.front);
    if (k === 'f' && S.detail) { S.flip = S.flip ? 0 : 180; return; }
    if (k === 'r') return $('dirBtn').click();
    if (k === 's') return toggleSnap();
    if (k === 'm') return togglePrivacy();
    if ('1234'.includes(k)) setMode(['orbit', 'fan', 'wall', 'stack'][Number(k) - 1]);
  });

  /* ------------------------------ lifecycle ------------------------------ */

  let resizeTimer;
  const relayout = () => {
    clearTimeout(resizeTimer);
    resizeTimer = setTimeout(() => {
      layout();
      movePill();
      if (S.detail) setTab(S.tab);
      render(performance.now());                 // reflect new geometry immediately
    }, 110);
  };
  addEventListener('resize', () => { relayout(); seedStars(); });
  new ResizeObserver(relayout).observe(el.stage);

  // rAF keeps ticking (the browser throttles it when hidden); we only skip the
  // canvas work and reset the clock so a long hide can't produce a giant dt
  document.addEventListener('visibilitychange', () => {
    S.hidden = document.hidden;
    last = performance.now();
  });

  /* ------------------------------ go ------------------------------ */

  layout();
  movePill();
  seedStars();
  setCaption(nodes[0].card);
  togglePlay(!reduced);
  snapBtn.setAttribute('aria-pressed', String(S.snap));
  last = performance.now();
  render(last);                                  // paint once now, then animate
  requestAnimationFrame(loop);

  setTimeout(() => el.app.removeAttribute('data-boot'), reduced ? 0 : 1350);
})();
