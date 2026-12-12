/* NOVA BREW — bespoke holographic control primitives.
   Every control: pointer drag, wheel, keyboard (arrows / shift-fine / home-end), aria. */

const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const round = (v, step) => Math.round(v / step) * step;
const fmt = (v, step) => (step < 1 ? v.toFixed(String(step).split('.')[1].length) : String(Math.round(v)));

let onChangeHook = () => {};
export function setChangeHook(fn) { onChangeHook = fn; }

function pointerDrag(el, { onStart, onMove, onEnd }) {
  el.addEventListener('pointerdown', e => {
    if (e.button !== 0 && e.pointerType === 'mouse') return;
    e.preventDefault();
    el.setPointerCapture(e.pointerId);
    el.classList.add('is-grabbing');
    const ctx = { x0: e.clientX, y0: e.clientY, e };
    onStart?.(ctx, e);
    const move = ev => onMove?.(ctx, ev);
    const up = ev => {
      el.releasePointerCapture?.(e.pointerId);
      el.classList.remove('is-grabbing');
      el.removeEventListener('pointermove', move);
      el.removeEventListener('pointerup', up);
      el.removeEventListener('pointercancel', up);
      onEnd?.(ctx, ev);
    };
    el.addEventListener('pointermove', move);
    el.addEventListener('pointerup', up);
    el.addEventListener('pointercancel', up);
  });
}

/* ---------------- ROTARY KNOB ---------------- */
export function Knob({ label, unit = '', min, max, step = 1, value, size = 96, onInput, hint = '' }) {
  const el = document.createElement('div');
  el.className = 'knob';
  el.innerHTML = `
    <div class="knob-dial" tabindex="0" role="slider"
         aria-label="${label}" aria-valuemin="${min}" aria-valuemax="${max}" aria-valuenow="${value}">
      <svg viewBox="0 0 100 100" width="${size}" height="${size}" aria-hidden="true">
        <defs>
          <linearGradient id="kg-${label.replace(/\W/g, '')}" x1="0" y1="1" x2="1" y2="0">
            <stop offset="0%" stop-color="var(--cyan)"/><stop offset="100%" stop-color="var(--amber)"/>
          </linearGradient>
        </defs>
        <circle class="k-well" cx="50" cy="50" r="42"/>
        <path class="k-track" d="" />
        <path class="k-fill" d="" stroke="url(#kg-${label.replace(/\W/g, '')})"/>
        <g class="k-ticks"></g>
        <circle class="k-cap" cx="50" cy="50" r="27"/>
        <line class="k-needle" x1="50" y1="50" x2="50" y2="24"/>
        <circle class="k-hub" cx="50" cy="50" r="4.2"/>
      </svg>
      <div class="knob-readout"><b class="k-val">${fmt(value, step)}</b><i>${unit}</i></div>
    </div>
    <div class="knob-label">${label}</div>
    ${hint ? `<div class="knob-hint">${hint}</div>` : ''}`;

  const dial = el.querySelector('.knob-dial');
  const fillP = el.querySelector('.k-fill');
  const trackP = el.querySelector('.k-track');
  const needle = el.querySelector('.k-needle');
  const val = el.querySelector('.k-val');
  const ticks = el.querySelector('.k-ticks');

  const A0 = -220, A1 = 40; // sweep degrees
  const pol = (a, r) => [50 + r * Math.cos(a * Math.PI / 180), 50 + r * Math.sin(a * Math.PI / 180)];
  const arc = (a0, a1, r) => {
    const [x0, y0] = pol(a0, r), [x1, y1] = pol(a1, r);
    return `M ${x0.toFixed(2)} ${y0.toFixed(2)} A ${r} ${r} 0 ${Math.abs(a1 - a0) > 180 ? 1 : 0} 1 ${x1.toFixed(2)} ${y1.toFixed(2)}`;
  };
  trackP.setAttribute('d', arc(A0, A1, 38));
  for (let i = 0; i <= 10; i++) {
    const a = A0 + (A1 - A0) * (i / 10);
    const [x0, y0] = pol(a, 33), [x1, y1] = pol(a, i % 5 === 0 ? 27.5 : 30);
    const l = document.createElementNS('http://www.w3.org/2000/svg', 'line');
    l.setAttribute('x1', x0); l.setAttribute('y1', y0); l.setAttribute('x2', x1); l.setAttribute('y2', y1);
    l.setAttribute('class', i % 5 === 0 ? 'maj' : '');
    ticks.appendChild(l);
  }

  let v = value;
  function render() {
    const t = (v - min) / (max - min);
    const a = A0 + (A1 - A0) * t;
    fillP.setAttribute('d', arc(A0, Math.max(A0 + 0.01, a), 38));
    needle.setAttribute('transform', `rotate(${a + 90} 50 50)`);
    val.textContent = fmt(v, step);
    dial.setAttribute('aria-valuenow', v);
    dial.style.setProperty('--t', t.toFixed(3));
  }
  function commit(nv, silent) {
    nv = clamp(round(nv, step), min, max);
    if (nv === v) return;
    v = nv; render();
    onInput?.(v);
    if (!silent) onChangeHook(v);
  }

  pointerDrag(dial, {
    onStart: ctx => { ctx.v0 = v; },
    onMove: (ctx, ev) => {
      const dy = ctx.y0 - ev.clientY, dx = ev.clientX - ctx.x0;
      const fine = ev.shiftKey ? 0.25 : 1;
      commit(ctx.v0 + ((dy + dx) / 190) * (max - min) * fine);
    }
  });
  dial.addEventListener('wheel', e => { e.preventDefault(); commit(v - Math.sign(e.deltaY) * step * (e.shiftKey ? 1 : 2)); }, { passive: false });
  dial.addEventListener('keydown', e => {
    const big = (max - min) / 10;
    const map = { ArrowUp: step, ArrowRight: step, ArrowDown: -step, ArrowLeft: -step, PageUp: big, PageDown: -big };
    if (e.key in map) { e.preventDefault(); commit(v + map[e.key] * (e.shiftKey ? 0.25 : 1)); }
    else if (e.key === 'Home') { e.preventDefault(); commit(min); }
    else if (e.key === 'End') { e.preventDefault(); commit(max); }
  });
  dial.addEventListener('dblclick', () => commit(value));

  render();
  return { el, set: nv => { v = clamp(nv, min, max); render(); }, get: () => v };
}

/* ---------------- LINEAR SLIDER ---------------- */
export function Slider({ label, unit = '', min, max, step = 1, value, onInput, ticks = 8, gradient = '', readout = null }) {
  const el = document.createElement('div');
  el.className = 'slider';
  el.innerHTML = `
    <div class="slider-head"><span class="s-label">${label}</span><span class="s-val"><b>${fmt(value, step)}</b><i>${unit}</i></span></div>
    <div class="slider-rail" tabindex="0" role="slider" aria-label="${label}"
         aria-valuemin="${min}" aria-valuemax="${max}" aria-valuenow="${value}">
      <div class="s-ticks"></div>
      <div class="s-track"></div>
      <div class="s-fill" ${gradient ? `style="background:${gradient}"` : ''}></div>
      <div class="s-thumb"><span></span></div>
    </div>`;
  const rail = el.querySelector('.slider-rail');
  const fill = el.querySelector('.s-fill');
  const thumb = el.querySelector('.s-thumb');
  const out = el.querySelector('.s-val b');
  const tk = el.querySelector('.s-ticks');
  for (let i = 0; i <= ticks; i++) tk.appendChild(document.createElement('i'));

  let v = value;
  function render() {
    const t = (v - min) / (max - min);
    fill.style.width = (t * 100) + '%';
    thumb.style.left = (t * 100) + '%';
    out.textContent = readout ? readout(v) : fmt(v, step);
    rail.setAttribute('aria-valuenow', v);
  }
  function commit(nv, silent) {
    nv = clamp(round(nv, step), min, max);
    if (nv === v) return;
    v = nv; render(); onInput?.(v);
    if (!silent) onChangeHook(v);
  }
  const fromX = cx => {
    const r = rail.getBoundingClientRect();
    return min + clamp((cx - r.left) / r.width, 0, 1) * (max - min);
  };
  pointerDrag(rail, {
    onStart: (_c, e) => commit(fromX(e.clientX)),
    onMove: (_c, e) => commit(fromX(e.clientX))
  });
  rail.addEventListener('wheel', e => { e.preventDefault(); commit(v - Math.sign(e.deltaY) * step * (e.shiftKey ? 1 : 4)); }, { passive: false });
  rail.addEventListener('keydown', e => {
    const big = (max - min) / 10;
    const map = { ArrowRight: step, ArrowUp: step, ArrowLeft: -step, ArrowDown: -step, PageUp: big, PageDown: -big };
    if (e.key in map) { e.preventDefault(); commit(v + map[e.key]); }
    else if (e.key === 'Home') { e.preventDefault(); commit(min); }
    else if (e.key === 'End') { e.preventDefault(); commit(max); }
  });
  render();
  return { el, set: nv => { v = clamp(nv, min, max); render(); }, get: () => v };
}

/* ---------------- XY PAD ---------------- */
export function XYPad({ xLabel, yLabel, value, onInput, corners = [] }) {
  const el = document.createElement('div');
  el.className = 'xypad';
  el.innerHTML = `
    <div class="xy-surface" tabindex="0" role="application" aria-label="${xLabel} versus ${yLabel} pad">
      <div class="xy-grid"></div>
      <div class="xy-corner tl">${corners[0] || ''}</div>
      <div class="xy-corner tr">${corners[1] || ''}</div>
      <div class="xy-corner bl">${corners[2] || ''}</div>
      <div class="xy-corner br">${corners[3] || ''}</div>
      <div class="xy-cross-h"></div><div class="xy-cross-v"></div>
      <div class="xy-node"><span></span></div>
    </div>
    <div class="xy-axes"><span>◀ ${yLabel}</span><span>${xLabel} ▶</span></div>`;
  const surf = el.querySelector('.xy-surface');
  const node = el.querySelector('.xy-node');
  const ch = el.querySelector('.xy-cross-h'), cv = el.querySelector('.xy-cross-v');
  let v = { ...value };
  function render() {
    node.style.left = (v.x * 100) + '%';
    node.style.top = ((1 - v.y) * 100) + '%';
    cv.style.left = (v.x * 100) + '%';
    ch.style.top = ((1 - v.y) * 100) + '%';
  }
  function commit(nx, ny, silent) {
    const x = clamp(nx, 0, 1), y = clamp(ny, 0, 1);
    if (x === v.x && y === v.y) return;
    v = { x, y }; render(); onInput?.(v);
    if (!silent) onChangeHook(x);
  }
  const from = e => {
    const r = surf.getBoundingClientRect();
    return [(e.clientX - r.left) / r.width, 1 - (e.clientY - r.top) / r.height];
  };
  pointerDrag(surf, {
    onStart: (_c, e) => commit(...from(e)),
    onMove: (_c, e) => commit(...from(e))
  });
  surf.addEventListener('keydown', e => {
    const d = e.shiftKey ? 0.01 : 0.04;
    const map = { ArrowLeft: [-d, 0], ArrowRight: [d, 0], ArrowUp: [0, d], ArrowDown: [0, -d] };
    if (e.key in map) { e.preventDefault(); commit(v.x + map[e.key][0], v.y + map[e.key][1]); }
  });
  render();
  return { el, set: nv => { v = { ...nv }; render(); }, get: () => v };
}

/* ---------------- SEGMENTED SELECTOR ---------------- */
export function Segmented({ label, options, value, onInput, compact = false }) {
  const el = document.createElement('div');
  el.className = 'segmented' + (compact ? ' compact' : '');
  el.innerHTML = `${label ? `<div class="seg-label">${label}</div>` : ''}
    <div class="seg-row" role="radiogroup" aria-label="${label || ''}"></div>`;
  const row = el.querySelector('.seg-row');
  const btns = options.map(o => {
    const b = document.createElement('button');
    b.type = 'button'; b.className = 'seg'; b.dataset.v = o.id;
    b.setAttribute('role', 'radio');
    b.innerHTML = `<span>${o.name}</span>${o.sub ? `<i>${o.sub}</i>` : ''}`;
    b.addEventListener('click', () => { set(o.id); onInput?.(o.id); onChangeHook(o.id); });
    row.appendChild(b);
    return b;
  });
  function set(id) {
    btns.forEach(b => {
      const on = b.dataset.v === id;
      b.classList.toggle('on', on);
      b.setAttribute('aria-checked', on);
    });
  }
  set(value);
  return { el, set, get: () => row.querySelector('.on')?.dataset.v };
}

/* ---------------- STEPPER (dosage) ---------------- */
export function Stepper({ label, sub, color, value = 0, max = 3, price, onInput }) {
  const el = document.createElement('div');
  el.className = 'stepper';
  el.innerHTML = `
    <span class="st-swatch" style="--sw:${color}"></span>
    <span class="st-name">${label}<i>${sub || ''}</i></span>
    <span class="st-price">+$${price.toFixed(2)}</span>
    <span class="st-ctl">
      <button type="button" class="st-b" data-d="-1" aria-label="less ${label}">–</button>
      <span class="st-pips" aria-live="polite"></span>
      <button type="button" class="st-b" data-d="1" aria-label="more ${label}">+</button>
    </span>`;
  const pips = el.querySelector('.st-pips');
  let v = value;
  function render() {
    pips.innerHTML = Array.from({ length: max }, (_, i) => `<i class="${i < v ? 'on' : ''}"></i>`).join('');
    el.classList.toggle('active', v > 0);
  }
  el.querySelectorAll('.st-b').forEach(b => b.addEventListener('click', () => {
    const nv = clamp(v + Number(b.dataset.d), 0, max);
    if (nv === v) return;
    v = nv; render(); onInput?.(v); onChangeHook(v);
  }));
  render();
  return { el, set: nv => { v = nv; render(); }, get: () => v };
}

/* ---------------- TOGGLE ---------------- */
export function Toggle({ label, value = false, onInput }) {
  const el = document.createElement('button');
  el.type = 'button';
  el.className = 'toggle' + (value ? ' on' : '');
  el.setAttribute('role', 'switch');
  el.setAttribute('aria-checked', String(value));
  el.innerHTML = `<span class="tg-track"><span class="tg-dot"></span></span><span class="tg-label">${label}</span>`;
  let v = value;
  el.addEventListener('click', () => {
    v = !v;
    el.classList.toggle('on', v);
    el.setAttribute('aria-checked', String(v));
    onInput?.(v); onChangeHook(v);
  });
  return { el, set: nv => { v = nv; el.classList.toggle('on', v); el.setAttribute('aria-checked', String(v)); }, get: () => v };
}
