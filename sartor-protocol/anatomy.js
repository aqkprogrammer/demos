/* anatomy.js — scroll-driven exploded technical view */

import { PARTS } from './data.js';

const lerp = (a, b, t) => a + (b - a) * t;
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const ease = t => t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;

// Which rail each callout docks to, in reading order down the stage.
const RAIL = {
  left:  ['collar', 'lapel-l', 'front-l', 'sleeve-l', 'chest', 'cuff-l', 'pocket-l'],
  right: ['lining', 'lapel-r', 'front-r', 'sleeve-r', 'back', 'cuff-r', 'pocket-r', 'buttons'],
};
const SIDE = {};
Object.entries(RAIL).forEach(([side, ids]) => ids.forEach((id, i) => (SIDE[id] = { side, slot: i, of: ids.length })));

export function initAnatomy(ctxUI) {
  const section = document.getElementById('anatomy');
  const space = document.getElementById('anatomySpace');
  const stage = document.getElementById('stage');
  const scene = document.getElementById('scene');
  const suit = document.getElementById('suit');
  const leaders = document.getElementById('leaders');
  const hotWrap = document.getElementById('hotspots');
  const list = document.getElementById('partList');
  const tag = document.getElementById('stageExplode');
  const slider = document.getElementById('explodeManual');
  const sliderVal = document.getElementById('explodeVal');
  const readCode = document.getElementById('readCode');
  const readName = document.getElementById('readName');
  const readNote = document.getElementById('readNote');
  const readSpecs = document.getElementById('readSpecs');

  const groups = new Map();
  suit.querySelectorAll('.part').forEach(g => groups.set(g.dataset.part, g));

  const S = { explode: 0, manual: null, rx: 0, ry: 0, trx: 0, try_: 0, active: null, dirty: true, spin: false, spinT: 0 };

  /* ── manifest list ─────────────────────────────────────────── */
  PARTS.forEach(p => {
    const li = document.createElement('li');
    li.dataset.part = p.id;
    li.dataset.cursor = 'INSPECT';
    li.innerHTML = `<span class="p-code">${p.code}</span><span class="p-name">${p.name}</span><span class="p-bar"><i></i></span>`;
    li.addEventListener('mouseenter', () => setActive(p.id));
    li.addEventListener('mouseleave', () => setActive(null));
    li.addEventListener('click', () => { pulse(p.id); setActive(p.id); });
    list.appendChild(li);
  });
  document.getElementById('partCount').textContent = PARTS.length;
  document.querySelector('.stage-tag--br').textContent = `${PARTS.length} components`;

  /* ── hotspot labels ────────────────────────────────────────── */
  const hots = new Map();
  PARTS.forEach(p => {
    const el = document.createElement('button');
    el.className = 'hot';
    el.type = 'button';
    el.dataset.part = p.id;
    el.dataset.cursor = 'INSPECT';
    el.innerHTML = `<b>${p.code}</b> ${p.name.toUpperCase()}`;
    el.classList.add(`hot--${SIDE[p.id]?.side || 'left'}`);
    el.addEventListener('mouseenter', () => setActive(p.id));
    el.addEventListener('mouseleave', () => setActive(null));
    el.addEventListener('click', () => { pulse(p.id); setActive(p.id); });
    hotWrap.appendChild(el);
    hots.set(p.id, el);
    const ln = document.createElementNS('http://www.w3.org/2000/svg', 'line');
    const hook = document.createElementNS('http://www.w3.org/2000/svg', 'path');
    const dot = document.createElementNS('http://www.w3.org/2000/svg', 'circle');
    dot.setAttribute('r', '2.2');
    leaders.append(ln, hook, dot);
    p._line = ln; p._hook = hook; p._dot = dot;
  });

  /* ── readout ───────────────────────────────────────────────── */
  function setActive(id) {
    S.active = id;
    groups.forEach((g, key) => g.classList.toggle('hot', key === id));
    list.querySelectorAll('li').forEach(li => {
      const on = li.dataset.part === id;
      li.classList.toggle('on', on);
      li.querySelector('.p-bar i').style.transform = `scaleX(${on ? 1 : S.explode})`;
    });
    hots.forEach((el, key) => el.classList.toggle('on', key === id));
    const p = PARTS.find(x => x.id === id);
    if (!p) {
      readCode.textContent = '—';
      readName.textContent = 'Hover a component';
      readNote.textContent = 'The jacket separates as you scroll. Each piece carries its own manifest entry, tolerance and stitch count.';
      readSpecs.innerHTML = '';
      return;
    }
    readCode.textContent = p.code;
    readName.textContent = p.name;
    readNote.textContent = p.note;
    const seed = p.code.charCodeAt(3) + p.code.charCodeAt(4);
    readSpecs.innerHTML = [
      ['Cut from', p.spec],
      ['Stitches', `${(seed * 37 + 412).toLocaleString('en-GB')}`],
      ['Tolerance', `± ${(0.4 + (seed % 7) / 10).toFixed(1)} mm`],
      ['Bench time', `${(1.5 + (seed % 9) * 0.7).toFixed(1)} h`],
      ['Offset', `${Math.abs(p.dx)} / ${Math.abs(p.dy)} mm`],
    ].map(([k, v]) => `<div><dt>${k}</dt><dd>${v}</dd></div>`).join('');
  }

  function pulse(id) {
    const g = groups.get(id);
    if (!g) return;
    g.animate(
      [{ filter: 'brightness(1)' }, { filter: 'brightness(1.45)' }, { filter: 'brightness(1)' }],
      { duration: 520, easing: 'ease-out' }
    );
    const part = PARTS.find(x => x.id === id);
    ctxUI?.toast?.(`${part?.code} — ${part?.name}`);
  }

  suit.querySelectorAll('.part').forEach(g => {
    g.style.pointerEvents = 'auto';
    g.addEventListener('mouseenter', () => setActive(g.dataset.part));
    g.addEventListener('mouseleave', () => setActive(null));
  });

  /* ── transforms ────────────────────────────────────────────── */
  function apply() {
    const e = S.explode;
    const k = ease(clamp(e, 0, 1));
    PARTS.forEach(p => {
      const g = groups.get(p.id);
      if (!g) return;
      const z = p.dz * k;
      const sc = 1 + (z / 1400);
      g.style.transform =
        `translate(${p.dx * k}px, ${p.dy * k}px) rotate(${p.rot * k}deg) scale(${sc})`;
      g.style.opacity = String(1 - k * 0.06);
    });
    const rot = S.spin ? Math.sin(S.spinT) * 22 : S.rx;
    suit.style.transform = `rotateY(${rot}deg) rotateX(${S.ry}deg) translate3d(0, ${-k * 16}px, ${k * 40}px) scale(${1 - k * 0.13})`;
    tag.textContent = `Explode ${Math.round(e * 100)}%`;
    sliderVal.textContent = `${Math.round(e * 100)}%`;
    if (document.activeElement !== slider) slider.value = String(Math.round(e * 100));
    document.querySelectorAll('.part-list li').forEach(li => {
      if (!li.classList.contains('on')) li.querySelector('.p-bar i').style.transform = `scaleX(${k})`;
    });
    layoutLabels(k);
  }

  function layoutLabels(k) {
    const sr = scene.getBoundingClientRect();
    if (!sr.width) return;
    leaders.setAttribute('viewBox', `0 0 ${sr.width} ${sr.height}`);
    const pad = 26, GUT = 12;
    const on = k > 0.12;
    const fade = on ? String(clamp((k - 0.12) * 4, 0, 1)) : '0';

    PARTS.forEach(p => {
      const g = groups.get(p.id);
      const el = hots.get(p.id);
      const s = SIDE[p.id];
      if (!g || !el || !s) return;

      const r = g.getBoundingClientRect();
      const cx = r.left + r.width / 2 - sr.left;
      const cy = r.top + r.height / 2 - sr.top;

      // callouts dock to a rail so they never collide with each other
      const band = (sr.height - pad * 2) / s.of;
      const ly = pad + band * (s.slot + 0.5);
      const lw = el.offsetWidth || 130;
      if (s.side === 'left') { el.style.left = `${GUT}px`; el.style.right = 'auto'; }
      else { el.style.right = `${GUT}px`; el.style.left = 'auto'; }
      el.style.top = `${ly}px`;
      el.style.opacity = fade;
      el.style.pointerEvents = on ? 'auto' : 'none';

      const ax = s.side === 'left' ? GUT + lw + 6 : sr.width - GUT - lw - 6;
      const mx = s.side === 'left' ? ax + 18 : ax - 18;
      p._line.setAttribute('x1', ax); p._line.setAttribute('y1', ly);
      p._line.setAttribute('x2', mx); p._line.setAttribute('y2', ly);
      p._line.style.opacity = fade;
      p._hook.setAttribute('d', `M${mx},${ly} L${cx},${cy}`);
      p._hook.style.opacity = fade;
      p._dot.setAttribute('cx', cx); p._dot.setAttribute('cy', cy);
      p._dot.style.opacity = fade;
    });
  }

  /* ── scroll driver ─────────────────────────────────────────── */
  function onScroll() {
    const top = section.offsetTop;
    const span = space.offsetHeight;
    const p = clamp((window.scrollY - top) / Math.max(1, span - window.innerHeight * 0.2), 0, 1);
    if (S.manual === null) S.explode = clamp(p * 1.18, 0, 1);
    S.dirty = true;
  }

  slider.addEventListener('input', () => {
    S.manual = Number(slider.value) / 100;
    S.explode = S.manual;
    S.dirty = true;
  });
  slider.addEventListener('change', () => { setTimeout(() => { S.manual = null; }, 1400); });

  stage.addEventListener('pointermove', e => {
    const r = stage.getBoundingClientRect();
    S.trx = ((e.clientX - r.left) / r.width - 0.5) * 34;
    S.try_ = -((e.clientY - r.top) / r.height - 0.5) * 18;
    S.dirty = true;
  });
  stage.addEventListener('pointerleave', () => { S.trx = 0; S.try_ = 0; S.dirty = true; });

  function tick() {
    if (S.spin) { S.spinT += 0.012; S.dirty = true; }
    const nrx = lerp(S.rx, S.trx, 0.08), nry = lerp(S.ry, S.try_, 0.08);
    if (Math.abs(nrx - S.rx) > 0.01 || Math.abs(nry - S.ry) > 0.01) S.dirty = true;
    S.rx = nrx; S.ry = nry;
    if (S.dirty) { apply(); S.dirty = false; }
    requestAnimationFrame(tick);
  }

  window.addEventListener('scroll', onScroll, { passive: true });
  window.addEventListener('resize', () => { S.dirty = true; onScroll(); });
  onScroll(); apply(); tick();

  return {
    setExplode(v) { S.manual = v; S.explode = clamp(v, 0, 1); S.dirty = true; setTimeout(() => (S.manual = null), 1600); },
    toggleSpin(on) { S.spin = on ?? !S.spin; S.dirty = true; return S.spin; },
    focus(id) { setActive(id); pulse(id); },
  };
}
