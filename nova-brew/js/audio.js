/* NOVA BREW — minimal WebAudio interface sfx. Off until the operator enables it. */

let ctx = null;
let master = null;
let enabled = false;
let last = 0;

function ensure() {
  if (ctx) return ctx;
  const AC = window.AudioContext || window.webkitAudioContext;
  if (!AC) return null;
  ctx = new AC();
  master = ctx.createGain();
  master.gain.value = 0.18;
  master.connect(ctx.destination);
  return ctx;
}

export function setEnabled(on) {
  enabled = on;
  if (on) { ensure(); ctx?.resume?.(); blip(880, 0.05); setTimeout(() => blip(1320, 0.05), 70); }
}
export function isEnabled() { return enabled; }

export function blip(freq = 660, dur = 0.045, type = 'square', gain = 0.25) {
  if (!enabled) return;
  const c = ensure(); if (!c) return;
  const now = c.currentTime;
  const o = c.createOscillator();
  const g = c.createGain();
  o.type = type;
  o.frequency.setValueAtTime(freq, now);
  o.frequency.exponentialRampToValueAtTime(freq * 0.82, now + dur);
  g.gain.setValueAtTime(0, now);
  g.gain.linearRampToValueAtTime(gain, now + 0.004);
  g.gain.exponentialRampToValueAtTime(0.0001, now + dur);
  o.connect(g); g.connect(master);
  o.start(now); o.stop(now + dur + 0.02);
}

/* throttled tick for continuous controls */
export function tick(v = 0) {
  const now = performance.now();
  if (now - last < 38) return;
  last = now;
  const f = 520 + (Number(v) || 0) % 7 * 40 + Math.random() * 30;
  blip(f, 0.028, 'triangle', 0.16);
}

export function chord(freqs, dur = 0.5) {
  if (!enabled) return;
  const c = ensure(); if (!c) return;
  freqs.forEach((f, i) => setTimeout(() => blip(f, dur, 'sawtooth', 0.12), i * 90));
}

export function alarm() { blip(180, 0.16, 'sawtooth', 0.22); }
