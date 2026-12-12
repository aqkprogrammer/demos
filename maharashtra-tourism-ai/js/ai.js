// Sahyadri chat guide and AI Lens.
import { BY_ID, VOICE, IDS } from './data.js';
import { PHOTOS } from './photos.js';
import { state, $, $$, t, esc, nm, photo, head, track, api, sleep, say, hush, placesIn, go } from './core.js';
import { select } from './atlas.js';
import { openRequest, planAround } from './planner.js';
import { demoAnswer, matchPhoto } from './demo.js';

/* ================= GUIDE ================= */
const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
let history = [], thread = [], rec = null, voiceOn = false, pending = false;

export function renderGuide() {
  $('#guide').innerHTML = head(3, 'guide') + `<div class="guide">
  <div class="glass panel chatbox reveal"><div class="chat" id="chat" aria-live="polite"></div>
    <div class="chips-row" id="follow"></div>
    <form class="composer" id="composer"><input id="q" autocomplete="off" placeholder="${esc(t('ask'))}" aria-label="${esc(t('ask'))}" maxlength="500">
    ${SR ? '<button type="button" class="btn sm ghost" id="mic" aria-label="Voice input">🎤</button>' : ''}<button class="btn sm">${t('send')}</button></form>
    <label class="note"><input type="checkbox" id="voice" ${voiceOn ? 'checked' : ''}> 🔊 ${t('speak')}</label></div>
  <div class="voice glass panel reveal"><div class="sphere"><i></i><i></i><i></i><b>✦</b></div><div class="wave">${'<i></i>'.repeat(28)}</div>
    <div class="mono" id="vstate">● ${state.live ? t('live') : t('offline')}</div>
    <ul class="notes"><li>Grounded in a curated knowledge base; unknown facts are referred to official sources.</li><li>Replies link to places on the 3D atlas.</li><li>Safety questions are directed to <b>112</b>.</li></ul></div></div>`;
  $('#composer').onsubmit = e => { e.preventDefault(); askQ($('#q').value); };
  $('#voice').onchange = e => { voiceOn = e.target.checked; if (!voiceOn) hush(); };
  if (SR) $('#mic').onclick = mic;
  if (thread.length && thread[0].lang !== state.lang) { thread = []; history = []; }
  if (!thread.length) thread.push({ cls: 'b', text: t('hello'), sites: [], follow: t('chips'), lang: state.lang });
  paintChat();
}

function paintChat() {
  const c = $('#chat');
  c.innerHTML = thread.map(m => `<div class="m ${m.cls}">${m.steps?.length ? `<ul class="think">${m.steps.map(s => `<li>${esc(s)}</li>`).join('')}</ul>` : ''}${m.typing ? '<span class="dots"><i></i><i></i><i></i></span>' : `<span class="txt${m.streaming ? ' caret' : ''}">${esc(m.text)}</span>`}${m.sites?.length ? `<div class="cites">${m.sites.map(s => `<button data-s="${s}">${photo(s, 's')}<span>${esc(nm(s))}<small>View on atlas →</small></span></button>`).join('')}</div>` : ''}${m.engine ? `<small class="eng">${m.engine}</small>` : ''}</div>`).join('');
  $$('[data-s]', c).forEach(b => b.onclick = () => select(b.dataset.s, { scroll: true }));
  c.scrollTop = c.scrollHeight;
  const f = [...thread].reverse().find(m => m.follow)?.follow || [];
  $('#follow').innerHTML = f.map(x => `<button class="chip sm">${esc(x)}</button>`).join('');
  $$('#follow .chip').forEach(b => b.onclick = () => askQ(b.textContent));
}

function mic() {
  if (rec) return rec.stop();
  rec = new SR(); rec.lang = VOICE[state.lang]; rec.interimResults = true;
  rec.onresult = e => { const r = e.results[e.results.length - 1]; $('#q').value = r[0].transcript; if (r.isFinal) { voiceOn = true; $('#voice').checked = true; askQ(r[0].transcript); } };
  rec.onend = rec.onerror = () => { rec = null; $('#mic')?.classList.remove('rec'); document.body.classList.remove('listening'); };
  $('#mic').classList.add('rec'); document.body.classList.add('listening'); hush(); rec.start();
}

export async function askQ(raw) {
  const v = String(raw || '').trim(); if (!v || pending) return; pending = true; $('#q').value = ''; hush();
  const found = placesIn(v);
  thread.push({ cls: 'u', text: v, lang: state.lang });
  const wait = { cls: 'b', typing: true, steps: [], lang: state.lang }; thread.push(wait); paintChat();
  track('ask', { site: found[0], text: v.slice(0, 80) });
  document.body.classList.add('thinking');
  const step = async (s, ms = 420) => { wait.steps.push(s); paintChat(); await sleep(ms); };
  let out = null, notice = '';
  await step(STEP[state.lang][0]);
  if (state.live) {
    try {
      await step(STEP[state.lang][1], 100);
      history.push({ role: 'user', content: v });
      const j = await api('chat', { messages: history, lang: state.lang });
      history.push({ role: 'assistant', content: j.answer });
      out = { text: j.answer, sites: (j.sites || []).filter(s => IDS.includes(s)).slice(0, 4), follow: (j.followups || []).slice(0, 3), engine: 'Claude · curated sources' };
    } catch { history.pop(); notice = ' · live service unavailable'; }
  }
  if (!out) {
    const a = demoAnswer(v);
    await step(STEP[state.lang][1]);
    for (const s of a.steps) await step(s);
    out = { ...a, engine: 'Demo mode · curated data' + notice };
  }
  await step(STEP[state.lang][2], 280);
  await stream(wait, out);
  document.body.classList.remove('thinking'); pending = false;
  if (voiceOn) say(out.text);
  if (out.plan) setTimeout(() => openRequest(v), 700);
}

// Type the answer out word by word, then attach sources and follow-ups.
async function stream(msg, out) {
  const { steps, sites, follow, text, plan, ...rest } = out;
  Object.assign(msg, rest, { typing: false, streaming: true, text: '' }); paintChat();
  const parts = text.match(/\S+\s*|\s+/g) || [text], size = /[\u3040-\u30ff\u4e00-\u9fff]/.test(text) ? 4 : 1;
  const chunks = size > 1 ? text.match(new RegExp(`[\\s\\S]{1,${size}}`, 'g')) : parts;
  const quick = matchMedia('(prefers-reduced-motion: reduce)').matches;
  for (const c of chunks) {
    msg.text += c; if (quick) continue;
    const el = $$('#chat .m .txt').at(-1); if (el) { el.textContent = msg.text; $('#chat').scrollTop = 1e9; }
    await sleep(24);
  }
  Object.assign(msg, { text, streaming: false, steps: [], sites, follow: follow || t('chips') }); paintChat();
}
const STEP = {
  en: ['Understanding your question', 'Searching the knowledge base', 'Composing the answer'],
  hi: ['प्रश्न समझ रहा हूँ', 'जानकारी खोज रहा हूँ', 'उत्तर लिख रहा हूँ'],
  mr: ['प्रश्न समजून घेत आहे', 'माहिती शोधत आहे', 'उत्तर लिहीत आहे'],
  ja: ['質問を解析中', '知識ベースを検索中', '回答を作成中'],
};

/* ================= LENS ================= */
const SAMPLES = ['ellora', 'sambhajinagar', 'elephanta', 'tadoba', 'raigad'];
let lastShot = null;

export function renderLens() {
  lastShot = null;
  $('#lens').innerHTML = head(4, 'lens') + `<div class="lens">
  <div class="viewfinder glass reveal" id="finder"><div class="vf-empty"><div class="aperture"></div><b>${t('upload')}</b><small>JPEG · PNG · WebP · or drop an image here</small></div><span class="corner a"></span><span class="corner b"></span><span class="corner c"></span><span class="corner d"></span><span class="beam"></span><div class="marks" aria-hidden="true"></div>
    <input type="file" id="file" accept="image/jpeg,image/png,image/webp" aria-label="${esc(t('upload'))}"></div>
  <div class="glass panel reveal" id="lensOut"><div class="mono">${state.live ? 'CLAUDE VISION READY' : 'DEMO MODE · READY'}</div><h3>Waiting for a photo</h3>
    <p class="note">${state.live ? 'Your photo is resized in the browser, sent to Claude for this one request and not stored by this app.' : 'Upload a photo or tap a sample. Demo mode compares it with the reference photo library inside your browser; your photo never leaves the device. It matches look-alike views and is not full AI recognition.'}</p></div></div>
  <div class="samples reveal">${SAMPLES.map(s => `<button data-s="${s}">${photo(s, 's')}<span>Sample · ${esc(nm(s))}</span></button>`).join('')}</div>`;
  const f = $('#finder');
  $('#file').onchange = e => e.target.files[0] && analyseFile(e.target.files[0]);
  f.ondragover = e => { e.preventDefault(); f.classList.add('over'); }; f.ondragleave = () => f.classList.remove('over');
  f.ondrop = e => { e.preventDefault(); f.classList.remove('over'); e.dataTransfer.files[0] && analyseFile(e.dataTransfer.files[0]); };
  $$('.samples button').forEach(b => b.onclick = () => analyse(PHOTOS[b.dataset.s].m));
}

function show(src) {
  const f = $('#finder'); f.querySelector('img')?.remove(); f.querySelector('.vf-empty').classList.add('hide'); f.querySelector('.marks').innerHTML = '';
  const img = new Image(); img.src = src; img.alt = 'Photo being analysed'; f.prepend(img); f.classList.add('scanning');
}

async function analyseFile(file) {
  const out = $('#lensOut');
  if (!/^image\/(jpeg|png|webp)$/.test(file.type)) return out.innerHTML = '<p class="warn">Please choose a JPEG, PNG or WebP image.</p>';
  let data;
  try {
    const bmp = await createImageBitmap(file), k = Math.min(1, 1280 / Math.max(bmp.width, bmp.height));
    const c = document.createElement('canvas'); c.width = Math.round(bmp.width * k); c.height = Math.round(bmp.height * k); c.getContext('2d').drawImage(bmp, 0, 0, c.width, c.height);
    data = c.toDataURL('image/jpeg', .85);
  } catch { return out.innerHTML = '<p class="warn">That image could not be read.</p>'; }
  analyse(data);
}

// One pipeline for uploads and samples; live mode calls Claude, demo mode matches in the browser.
async function analyse(src) {
  const shot = lastShot = Symbol(), stale = () => shot !== lastShot;
  show(src);
  const live = state.live && src.startsWith('data:');
  const stages = live ? ['Preparing image', 'Sending to Claude vision', 'Reading shapes and context', 'Composing the answer'] : ['Preparing image', 'Loading reference library', 'Comparing colour and structure', 'Ranking candidates'];
  $('#lensOut').innerHTML = `<div class="mono">◉ ANALYSING</div><ul class="stages">${stages.map(s => `<li><i></i><span>${s}</span></li>`).join('')}</ul><div class="progress det"><i></i></div>`;
  const li = $$('#lensOut .stages li');
  const at = i => { if (stale()) return; li.forEach((e, j) => e.className = j < i ? 'done' : j === i ? 'act' : ''); $('#lensOut .progress i').style.width = (i + 1) / (li.length + 1) * 100 + '%'; };
  try {
    at(0); await sleep(450); at(1);
    if (live) {
      const r = await api('lens', { image: src.split(',')[1], mediaType: 'image/jpeg', lang: state.lang });
      if (stale()) return; at(3); await sleep(300);
      result(r, 'Claude vision');
      track('lens', { site: BY_ID[r.site] ? r.site : undefined, text: 'Lens: ' + r.name });
    } else {
      const m = await matchPhoto(src, (n, all) => { if (!stale() && li[1]) li[1].querySelector('span').textContent = `Loading reference library ${n}/${all}`; });
      if (stale()) return; at(2); await sleep(700); if (stale()) return; at(3); await sleep(500); if (stale()) return;
      if (!m.ranked.length) throw new Error('The reference photo library could not be loaded. Check your connection and try again.');
      const top = m.ranked[0], p = BY_ID[top.id], sure = m.confidence !== 'low';
      $('#finder .marks').innerHTML = sure ? `<span class="tagbox">${esc(nm(top.id))} · ${top.score}%</span>` : '';
      result({ name: sure ? p.name[state.lang] : 'Not sure yet', site: sure ? top.id : 'unknown', confidence: m.confidence, description: sure ? p.blurb[state.lang] : 'I am not confident about this one. Tap the right look-alike below, or choose the place, and I will open its story.', clues: sure ? p.hl : [], tips: sure ? [p.tip] : [], ranked: m.ranked }, `Demo mode · visual match against ${m.size} reference photos`);
      track('lens', { site: sure ? top.id : undefined, text: sure ? 'Lens match: ' + p.name.en : 'Lens: no confident match' });
    }
  } catch (e) { if (!stale()) $('#lensOut').innerHTML = `<p class="warn">${esc(e.message)}</p>`; }
  if (!stale()) $('#finder').classList.remove('scanning');
}

function result(r, engine) {
  const known = BY_ID[r.site];
  $('#lensOut').innerHTML = `<div class="mono">${esc(engine)}</div><h3>${esc(r.name)}</h3>
  ${r.confidence ? `<div class="conf ${r.confidence}"><i></i><i></i><i></i> ${r.confidence} confidence</div>` : ''}
  <p>${esc(r.description)}</p><div class="tags">${(r.clues || []).map(c => `<span>${esc(c)}</span>`).join('')}</div>
  <ul>${(r.tips || []).map(x => `<li>${esc(x)}</li>`).join('')}</ul>
  ${r.ranked ? `<div class="cands">${r.ranked.map(c => `<button data-c="${c.id}"><span>${esc(nm(c.id))}</span><div><i style="width:${c.score}%"></i></div><em>${c.score}%</em></button>`).join('')}<small class="note">Similarity scores, not probabilities.</small>${known ? '' : `<select id="lpick" aria-label="Choose the place"><option value="">Choose the place…</option>${IDS.map(i => `<option value="${i}">${esc(nm(i))}</option>`).join('')}</select>`}</div>` : ''}
  <div class="row"><button class="btn sm" id="lsay">🔊 ${t('listen')}</button>${known ? `<button class="btn sm ghost" id="lmap">🗺 ${t('onMap')}</button><button class="btn sm ghost" id="lplan">✦ ${t('add')}</button>` : ''}</div>`;
  // when unsure, the visitor confirms the place; the record then opens as their choice, not as a recognition
  const confirm = id => { const p = BY_ID[id]; if (!p) return; $('#finder .marks').innerHTML = `<span class="tagbox">${esc(nm(id))} · your choice</span>`; result({ name: p.name[state.lang], site: id, description: p.blurb[state.lang], clues: p.hl, tips: [p.tip] }, 'Demo mode · confirmed by you'); track('lens', { site: id, text: 'Lens confirmed: ' + p.name.en }); };
  $$('#lensOut [data-c]').forEach(b => b.onclick = () => known ? select(b.dataset.c, { scroll: true }) : confirm(b.dataset.c));
  if ($('#lpick')) $('#lpick').onchange = e => confirm(e.target.value);
  $('#lsay').onclick = () => say(`${r.name}. ${r.description}`);
  if (known) { $('#lmap').onclick = () => select(r.site, { scroll: true }); $('#lplan').onclick = () => planAround(r.site); }
}

export function askAbout(id) { go('guide'); askQ(nm(id)); }
