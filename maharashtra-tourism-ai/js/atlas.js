// 3D terrain atlas (MapLibre + open terrain tiles), with an SVG fallback.
import { PLACES, BY_ID, THEMES } from './data.js';
import { state, $, $$, t, esc, nm, themeName, photo, head, track, say, WX, monthName, directionsUrl, go } from './core.js';

let map, mapOk = false, filter = 'all', sel = 'raigad', touring = null, markers = {}, route = [];
const visible = () => PLACES.filter(p => filter === 'all' || p.themes.includes(filter));

export function renderAtlas() {
  const el = $('#atlas');
  if (!el.firstChild) {
    el.innerHTML = `<div id="atlasHead"></div><div class="filters" id="filters"></div>
    <div class="atlas-grid"><div class="mapwrap glass"><div id="map"></div><div class="hud tl" id="hudTL">TERRAIN · 3D</div>
      <div class="map-ctl"><button class="btn sm" id="tourBtn"></button><button class="btn sm ghost" id="tiltBtn">2D / 3D</button><button class="btn sm ghost" id="resetBtn">⟲</button></div></div>
      <aside class="holo glass" id="holo"></aside></div><div class="rail" id="rail"></div>`;
    $('#tourBtn').onclick = toggleTour;
    $('#tiltBtn').onclick = () => map?.easeTo({ pitch: map.getPitch() > 10 ? 0 : 62, duration: 900 });
    $('#resetBtn').onclick = () => { stopTour(); map?.flyTo({ center: [75.7, 18.9], zoom: 6, pitch: 45, bearing: 0 }); };
    initMap();
  }
  $('#atlasHead').innerHTML = head(1, 'atlas');
  $('#filters').innerHTML = [`<button class="chip ${filter === 'all' ? 'on' : ''}" data-f="all">✦ ${t('all')}</button>`,
    ...Object.entries(THEMES).map(([k, v]) => `<button class="chip ${filter === k ? 'on' : ''}" data-f="${k}" style="--c:${v.color}">${v.icon} ${themeName(k)}</button>`)].join('');
  $$('#filters .chip').forEach(b => b.onclick = () => { filter = b.dataset.f; stopTour(); renderAtlas(); fit(); });
  $('#tourBtn').textContent = touring ? '■ ' + t('stop') : '▶ ' + t('tour');
  $('#rail').innerHTML = visible().map(p => `<button class="rcard ${p.id === sel ? 'on' : ''}" data-id="${p.id}">${photo(p.id, 's')}<span><b>${esc(nm(p.id))}</b><small>${esc(p.tagline)}</small></span>${p.unesco ? '<em>UNESCO</em>' : ''}</button>`).join('');
  $$('#rail .rcard').forEach(b => b.onclick = () => { stopTour(); select(b.dataset.id); });
  drawMarkers(); renderHolo();
}

function initMap() {
  const box = $('#map');
  try {
    if (!window.maplibregl) throw new Error('no map library');
    map = new maplibregl.Map({
      container: box, style: look().style, center: [75.7, 18.9], zoom: 6, pitch: 45,
      maxBounds: [[68.5, 12.5], [84.5, 24.5]], minZoom: 4.6, maxPitch: 75, cooperativeGestures: true, attributionControl: { compact: true },
    });
    map.addControl(new maplibregl.NavigationControl({ visualizePitch: true }), 'top-right');
    map.on('style.load', decorate);
    document.addEventListener('mh:theme', () => { mapOk = false; map.setStyle(look().style, { diff: false }); });
  } catch (e) { console.warn(e); fallbackMap(); }
}

const look = () => document.documentElement.dataset.theme === 'light'
  ? { style: 'https://tiles.openfreemap.org/styles/positron', land: '#eef0e4', water: '#a8d5ee', shade: ['.55', '#5b628c', '#ffffff', '#8a90b5'], route: ['#ff7a1a', '#7a2e00'] }
  : { style: 'https://tiles.openfreemap.org/styles/dark', land: '#111a3d', water: '#06384f', shade: ['.85', '#02030c', '#6f8fe0', '#2a2f78'], route: ['#ff8a3d', '#ffe3a8'] };

// Terrain, relief and route layers are re-added every time the base style changes.
function decorate() {
  const c = look(), dem = { type: 'raster-dem', tiles: ['https://s3.amazonaws.com/elevation-tiles-prod/terrarium/{z}/{x}/{y}.png'], encoding: 'terrarium', tileSize: 256, maxzoom: 13 };
  if (map.getSource('dem')) return;
  mapOk = true;
  map.addSource('dem', { ...dem, attribution: 'Elevation: AWS Terrain Tiles' });
  const firstSymbol = map.getStyle().layers.find(l => l.type === 'symbol')?.id;
  for (const l of map.getStyle().layers) {
    if (l.type === 'background') map.setPaintProperty(l.id, 'background-color', c.land);
    if (l.id === 'water') map.setPaintProperty(l.id, 'fill-color', c.water);
  }
  map.addLayer({ id: 'hills', type: 'hillshade', source: 'dem', paint: { 'hillshade-exaggeration': +c.shade[0], 'hillshade-shadow-color': c.shade[1], 'hillshade-highlight-color': c.shade[2], 'hillshade-accent-color': c.shade[3] } }, firstSymbol);
  map.addSource('dem3d', { ...dem });
  map.setTerrain({ source: 'dem3d', exaggeration: 1.8 });
  map.addSource('route', { type: 'geojson', data: line([]) });
  map.addLayer({ id: 'route-glow', type: 'line', source: 'route', paint: { 'line-color': c.route[0], 'line-width': 12, 'line-blur': 10, 'line-opacity': .7 } });
  map.addLayer({ id: 'route', type: 'line', source: 'route', paint: { 'line-color': c.route[1], 'line-width': 2.5, 'line-dasharray': [2, 1.5] } });
  drawRoute(route);
}

const line = (ids) => ({ type: 'Feature', geometry: { type: 'LineString', coordinates: ids.map(i => [BY_ID[i].lng, BY_ID[i].lat]) } });

// Schematic projection used when WebGL is unavailable.
function fallbackMap() {
  map = null; $('#map').classList.add('flat'); $('#hudTL').textContent = 'SCHEMATIC VIEW';
}
const flatXY = (p) => [(p.lng - 72.3) / 7.6 * 100, (21.4 - p.lat) / 6 * 100];

function drawMarkers() {
  Object.values(markers).forEach(m => m.remove()); markers = {};
  const make = (p) => {
    const b = document.createElement('button'); const c = THEMES[p.themes[0]].color;
    b.className = 'pin' + (p.id === sel ? ' on' : '') + (route.includes(p.id) ? ' in-route' : ''); b.style.setProperty('--c', c);
    b.setAttribute('aria-label', p.name.en);
    const n = route.indexOf(p.id);
    b.innerHTML = `<i></i><span>${n >= 0 ? `<u>${n + 1}</u>` : ''}${esc(nm(p.id))}</span>`;
    b.onclick = (e) => { e.stopPropagation(); stopTour(); select(p.id); };
    return b;
  };
  const list = [...new Set([...visible().map(p => p.id), ...route])].map(i => BY_ID[i]);
  if (map) list.forEach(p => { markers[p.id] = new maplibregl.Marker({ element: make(p), anchor: 'center' }).setLngLat([p.lng, p.lat]).addTo(map); });
  else {
    const box = $('#map'); box.innerHTML = '<svg viewBox="0 0 100 100" preserveAspectRatio="none"></svg>';
    if (route.length > 1) box.firstChild.innerHTML = `<polyline points="${route.map(i => flatXY(BY_ID[i]).join(',')).join(' ')}" fill="none" stroke="#ffb066" stroke-width=".6" stroke-dasharray="2 1"/>`;
    list.forEach(p => { const e = make(p), [x, y] = flatXY(p); e.style.left = x + '%'; e.style.top = y + '%'; box.appendChild(e); markers[p.id] = e; });
  }
}

function fit() {
  if (!map) return;
  const b = new maplibregl.LngLatBounds(); visible().forEach(p => b.extend([p.lng, p.lat]));
  map.fitBounds(b, { padding: 70, pitch: 40, maxZoom: 8.5, duration: 1400 });
}

export function select(id, { fly = true, scroll = false } = {}) {
  sel = id;
  if (filter !== 'all' && !BY_ID[id].themes.includes(filter)) filter = 'all';
  renderAtlas();
  const p = BY_ID[id];
  if (fly && map) map.flyTo({ center: [p.lng, p.lat], zoom: 11, pitch: 66, bearing: (Math.random() * 80) - 40, duration: 3200, essential: false });
  const card = $(`#rail [data-id="${id}"]`); if (card) $('#rail').scrollTo({ left: card.offsetLeft - $('#rail').offsetLeft - 40, behavior: 'smooth' });
  if (scroll) go('atlas');
  track('view', { site: id, text: 'Explored ' + p.name.en });
}

function renderHolo() {
  const p = BY_ID[sel], w = state.weather[sel];
  const wx = w ? `<div class="wx"><span class="big">${WX(w.code)[0]} ${w.temp}°</span><span>${WX(w.code)[1]}<br><small>${w.hum}% humidity · wind ${w.wind} km/h</small></span></div>
    <div class="fc">${w.daily.time.slice(0, 6).map((d, i) => `<div><small>${new Date(d + 'T12:00').toLocaleDateString('en-IN', { weekday: 'short' })}</small>${WX(w.daily.weather_code[i])[0]}<b>${Math.round(w.daily.temperature_2m_max[i])}°</b></div>`).join('')}</div>`
    : `<div class="wx muted">${state.weatherFailed ? 'Live weather unavailable right now' : 'Loading live weather…'}</div>`;
  $('#holo').innerHTML = `<div class="holo-img">${photo(p.id, 'm')}<span class="scanline"></span>${p.unesco ? `<em class="unesco">◆ UNESCO · ${esc(p.unesco)}</em>` : ''}</div>
  <div class="holo-body"><div class="mono">${p.lat.toFixed(3)}°N ${p.lng.toFixed(3)}°E · ${esc(p.region)}</div><h3>${esc(nm(p.id))}</h3><p>${esc(p.blurb[state.lang])}</p>${wx}
  <div class="meter"><span>Best months</span><div class="months">${Array.from({ length: 12 }, (_, i) => `<i class="${p.best.includes(i + 1) ? 'y' : ''} ${i === new Date().getMonth() ? 'now' : ''}" title="${monthName(i + 1)}">${monthName(i + 1, 'narrow')}</i>`).join('')}</div></div>
  <div class="stats"><div><b>${p.days < 1 ? '½' : p.days}</b><small>day(s)</small></div><div><b>${'▮'.repeat(p.effort)}<s>${'▮'.repeat(3 - p.effort)}</s></b><small>effort</small></div><div><b>${p.themes.map(x => THEMES[x].icon).join('')}</b><small>themes</small></div></div>
  <div class="tags">${p.hl.map(h => `<span>${esc(h)}</span>`).join('')}</div>
  <details><summary>History · food · access</summary><p><b>History.</b> ${esc(p.history)}</p><p><b>Taste.</b> ${esc(p.food)}</p><p><b>Getting there.</b> ${esc(p.access)}</p></details>
  <p class="tip">⚠ ${esc(p.tip)}</p>
  <div class="row"><button class="btn sm" data-a="listen">🔊 ${t('listen')}</button><button class="btn sm ghost" data-a="ask">💬 ${t('askAi')}</button><button class="btn sm ghost" data-a="plan">✦ ${t('add')}</button><a class="btn sm ghost" target="_blank" rel="noopener" href="${directionsUrl([p.id])}">📍 ${t('directions')}</a></div></div>`;
  $$('#holo [data-a]').forEach(b => b.onclick = () => {
    if (b.dataset.a === 'listen') say(`${nm(p.id)}. ${p.blurb[state.lang]}`);
    else document.dispatchEvent(new CustomEvent('mh:' + b.dataset.a, { detail: p.id }));
  });
}

export function drawRoute(ids) {
  route = ids; if (!ids) return;
  if (mapOk) map.getSource('route')?.setData(line(ids));
  drawMarkers();
}
export function showRoute(ids) {
  stopTour(); drawRoute(ids); go('atlas');
  if (map && ids.length > 1) { const b = new maplibregl.LngLatBounds(); ids.forEach(i => b.extend([BY_ID[i].lng, BY_ID[i].lat])); setTimeout(() => map.fitBounds(b, { padding: 90, pitch: 50, duration: 2200 }), 500); }
  else if (ids.length) select(ids[0]);
}

function toggleTour() {
  if (touring) return stopTour();
  const list = visible(); let i = 0;
  const step = () => select(list[i++ % list.length].id);
  touring = setInterval(step, 6500); step();
  $('#tourBtn').textContent = '■ ' + t('stop');
}
function stopTour() { if (!touring) return; clearInterval(touring); touring = null; $('#tourBtn').textContent = '▶ ' + t('tour'); }
document.addEventListener('mh:weather', renderHolo);
