/* NOVA BREW — scroll orchestration: reveals, stage rail, parallax, boot typing. */

export function initReveal(root = document) {
  const io = new IntersectionObserver(entries => {
    entries.forEach(en => {
      if (en.isIntersecting) {
        en.target.classList.add('in');
        if (en.target.dataset.once !== 'false') io.unobserve(en.target);
      }
    });
  }, { rootMargin: '0px 0px -12% 0px', threshold: 0.12 });
  root.querySelectorAll('[data-reveal]').forEach((el, i) => {
    el.style.setProperty('--d', (i % 8) * 55 + 'ms');
    io.observe(el);
  });
  return io;
}

export function initRail(railEl, onStage) {
  const sections = [...document.querySelectorAll('section[data-stage]')];
  railEl.innerHTML = sections.map((s, i) => `
    <button class="rail-node" data-i="${i}" aria-label="Go to ${s.dataset.title}">
      <span class="rn-dot"></span>
      <span class="rn-label">${String(i).padStart(2, '0')} · ${s.dataset.title}</span>
    </button>`).join('');
  const nodes = [...railEl.querySelectorAll('.rail-node')];
  nodes.forEach(n => n.addEventListener('click', () => {
    sections[Number(n.dataset.i)].scrollIntoView({ behavior: 'smooth', block: 'start' });
  }));

  let active = -1;
  const io = new IntersectionObserver(entries => {
    entries.forEach(en => {
      if (!en.isIntersecting) return;
      const i = sections.indexOf(en.target);
      if (i === active) return;
      active = i;
      nodes.forEach((n, j) => n.classList.toggle('on', j === i));
      onStage?.(sections[i], i);
    });
  }, { rootMargin: '-42% 0px -50% 0px' });
  sections.forEach(s => io.observe(s));
  return { sections, nodes };
}

export function initProgress(bar) {
  const upd = () => {
    const max = document.documentElement.scrollHeight - innerHeight;
    const p = max > 0 ? scrollY / max : 0;
    bar.style.transform = `scaleX(${p.toFixed(4)})`;
    document.documentElement.style.setProperty('--scrollp', p.toFixed(4));
  };
  addEventListener('scroll', upd, { passive: true });
  addEventListener('resize', upd);
  upd();
}

export function initParallax() {
  const items = [...document.querySelectorAll('[data-para]')];
  if (!items.length) return;
  let raf = null;
  const upd = () => {
    raf = null;
    const vh = innerHeight;
    items.forEach(el => {
      const r = el.getBoundingClientRect();
      const c = (r.top + r.height / 2 - vh / 2) / vh;  // -1..1
      const k = Number(el.dataset.para) || 20;
      el.style.setProperty('--py', (-c * k).toFixed(2) + 'px');
      el.style.setProperty('--pc', c.toFixed(3));
    });
  };
  addEventListener('scroll', () => { if (!raf) raf = requestAnimationFrame(upd); }, { passive: true });
  addEventListener('resize', upd);
  upd();
}

export function typeBoot(el, lines, { speed = 13, lineGap = 90, onDone } = {}) {
  el.textContent = '';
  let li = 0;
  const next = () => {
    if (li >= lines.length) { el.classList.add('done'); onDone?.(); return; }
    const line = lines[li++];
    let ci = 0;
    const row = document.createElement('div');
    row.className = 'boot-line';
    el.appendChild(row);
    const step = () => {
      row.textContent = '> ' + line.slice(0, ++ci);
      if (ci < line.length) setTimeout(step, speed);
      else {
        row.classList.add('ok');
        el.scrollTop = el.scrollHeight;
        setTimeout(next, lineGap);
      }
    };
    step();
  };
  next();
}

export function initMagnetics() {
  document.querySelectorAll('[data-magnet]').forEach(el => {
    el.addEventListener('pointermove', e => {
      const r = el.getBoundingClientRect();
      el.style.setProperty('--mx', ((e.clientX - r.left) / r.width * 100).toFixed(1) + '%');
      el.style.setProperty('--my', ((e.clientY - r.top) / r.height * 100).toFixed(1) + '%');
    });
    el.addEventListener('pointerleave', () => {
      el.style.setProperty('--mx', '50%'); el.style.setProperty('--my', '50%');
    });
  });
}
