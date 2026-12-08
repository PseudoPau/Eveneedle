import { events, categories, relatedEvents } from './events.js';
import { DEFAULT_ORIGIN, EDITION_DATE, validOrigin, coordinates, ageLabel, eventYear, clamp } from './model.js';
import { drawScene, exportDrawing } from './drawing.js';
const $ = s => document.querySelector(s), drawing = $('#drawing');
const initialView = () => ({ yaw: 1.05, pitch: -.1, zoom: 1, panX: 0, panY: 0 });
let origin = { ...DEFAULT_ORIGIN }, view = initialView(), selected = null, hovered = null;
let lensOn = false, lensPos = null;
let width = 1440, height = 1000, hits = [];
try { const saved = JSON.parse(localStorage.getItem('eveneedle-origin-v1') || 'null'); if (validOrigin(saved)) origin = saved; } catch {}

function render() {
  width = Math.max(1100, drawing.clientWidth); height = drawing.clientHeight;
  drawing.setAttribute('viewBox', `0 0 ${width} ${height}`);
  try {
    const lens = lensOn && lensPos ? { ...lensPos, scale: 1.9, radius: Math.min(160, Math.max(100, width * .1)) } : null;
    const scene = drawScene(events, origin, view, { width, height, selected, hovered, lens });
    drawing.innerHTML = scene.svg;
    hits = scene.hits;
    const anchors = events.filter(e => e.anchor).length;
    $('#event-count').textContent = `${events.length} 个事件 · ${anchors} 个锚点标签`;
  } catch (err) {
    drawing.innerHTML = '';
    hits = [];
    $('#event-count').textContent = '图形生成失败';
    $('#status').textContent = '图形生成失败：' + err.message;
    console.error(err);
  }
  drawing.dataset.yaw = String(view.yaw);
  drawing.dataset.pitch = String(view.pitch);
  drawing.dataset.zoom = String(view.zoom);
  drawing.dataset.selected = selected || '';
  drawing.dataset.hovered = hovered || '';
  drawing.dataset.lens = lensOn ? '1' : '0';
  $('#origin-open').textContent = `${origin.name.toUpperCase()} · ${Math.abs(origin.lat)}°${origin.lat >= 0 ? 'N' : 'S'} / ${Math.abs(origin.lon)}°${origin.lon >= 0 ? 'E' : 'W'}`;
}

function updateHover(id) {
  if (id === hovered) return;
  hovered = id || null;
  render();
}

function toSvg(clientX, clientY) {
  const rect = drawing.getBoundingClientRect();
  return { x: (clientX - rect.left) * (width / rect.width), y: (clientY - rect.top) * (height / rect.height) };
}

function nearestHit(clientX, clientY) {
  const { x, y } = toSvg(clientX, clientY);
  let best = null, bestDistance = 24;
  for (const hit of hits) {
    const d = Math.hypot(hit.x - x, hit.y - y);
    if (d < bestDistance) { bestDistance = d; best = hit.id; }
  }
  return best;
}

function moveLensDom() {
  if (!lensOn || !lensPos) return;
  const radius = Math.min(160, Math.max(100, width * .1));
  const cx = Math.max(radius + 6, Math.min(width - radius - 6, lensPos.x));
  const cy = Math.max(radius + 6, Math.min(height - radius - 6, lensPos.y));
  const bg = drawing.querySelector('#lens-bg');
  if (!bg) return;
  for (const id of ['lens-bg', 'lens-rim', 'lens-clip-circle']) {
    const el = drawing.querySelector('#' + id);
    if (el) { el.setAttribute('cx', String(cx)); el.setAttribute('cy', String(cy)); }
  }
  drawing.querySelector('#lens-transform')?.setAttribute('transform', `translate(${cx} ${cy}) scale(1.9) translate(${-cx} ${-cy})`);
}

function hoverAt(event) {
  // Labels are unambiguous targets; points are resolved by screen distance so
  // overlapping pins do not simply hand the hover to whichever was drawn last.
  const { x, y } = toSvg(event.clientX, event.clientY);
  if (lensOn) lensPos = { x, y };
  const label = event.target.closest?.('.event-label')?.dataset.event;
  const id = label || nearestHit(event.clientX, event.clientY);
  if (id !== hovered) updateHover(id);
  else if (lensOn) {
    if (!drawing.querySelector('#lens-bg')) render();
    else moveLensDom();
  }
}

function toggleLens() {
  lensOn = !lensOn;
  if (lensOn && !lensPos) lensPos = { x: width * .5, y: height * .5 };
  $('#lens-toggle').setAttribute('aria-pressed', String(lensOn));
  render();
}

function zoomBy(factor) {
  view.zoom = clamp(view.zoom * factor, .5, 4);
  render();
}

function select(id, focus = false) {
  const e = events.find(e => e.id === id); if (!e) return;
  selected = id; render();
  const c = coordinates(e, origin), rel = relatedEvents(e);
  $('#detail-date').textContent = eventYear(e) + ' / ' + categories[e.category].name;
  $('#detail-title').textContent = e.title;
  $('#detail-note').textContent = e.note;
  $('#detail-precision').textContent = e.precision;
  const rows = [
    ['t · 距今', ageLabel(c.age)],
    ['r · 地表距离', c.located ? '约 ' + Math.round(c.distance).toLocaleString('zh-CN') + ' km' : '不适用'],
    ['θ · 初始方位', c.located ? (c.bearing == null ? '未定义' : c.bearing.toFixed(1) + '°') : '不适用'],
    ['参考地点', e.place],
    ['坐标', e.point ? `${e.point.lat.toFixed(2)}°, ${e.point.lon.toFixed(2)}°` : '仅时间定位'],
    ['相关事件', rel.length ? `${rel.length} 个` : '无'],
  ];
  $('#detail-values').replaceChildren(...rows.map(([key, value]) => {
    const row = document.createElement('div'), dt = document.createElement('dt'), dd = document.createElement('dd');
    dt.textContent = key; dd.textContent = value; row.append(dt, dd); return row;
  }));
  const source = $('#detail-source'); source.href = e.source; source.textContent = e.authority;
  $('#detail').hidden = false; $('#origin-panel').hidden = true;
  if (focus) drawing.querySelector(`.event-label[data-event="${CSS.escape(id)}"]`)?.focus({ preventScroll: true });
}

function closeDetail() { selected = null; $('#detail').hidden = true; render(); }
$('#detail-close').onclick = closeDetail;
$('#reset').onclick = () => { view = initialView(); closeDetail(); updateHover(null); };
$('#zoom-in').onclick = () => zoomBy(1.25);
$('#zoom-out').onclick = () => zoomBy(.8);
$('#lens-toggle').onclick = toggleLens;

const pointers = new Map();
let drag = null, pinchDistance = 0, moved = false;
function separation() { const p = [...pointers.values()]; return p.length === 2 ? Math.hypot(p[0].x - p[1].x, p[0].y - p[1].y) : 0; }

drawing.onpointerdown = e => {
  if (e.button !== 0) return;
  drawing.setPointerCapture(e.pointerId);
  pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
  if (pointers.size === 1) {
    drag = { x: e.clientX, y: e.clientY, ...view, pan: e.shiftKey, id: e.target.closest('[data-event]')?.dataset.event };
    moved = false;
    if (hovered) { hovered = null; render(); }
  } else { pinchDistance = separation(); moved = true; }
  drawing.classList.add('dragging');
};

drawing.onpointermove = e => {
  if (!pointers.has(e.pointerId)) { hoverAt(e); return; }
  pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
  if (pointers.size === 2) {
    const next = separation();
    if (pinchDistance) view.zoom = clamp(view.zoom * next / pinchDistance, .5, 4);
    pinchDistance = next; moved = true; render(); return;
  }
  if (!drag) return;
  const dx = e.clientX - drag.x, dy = e.clientY - drag.y;
  if (Math.hypot(dx, dy) > 4) moved = true;
  if (moved) {
    if (drag.pan) { view.panX = drag.panX + dx; view.panY = drag.panY + dy; }
    else { view.yaw = drag.yaw + dx * .008; view.pitch = clamp(drag.pitch + dy * .005, -.55, .55); }
    render();
  }
};

function release(e) {
  const click = e.type === 'pointerup' && !moved && pointers.size === 1, id = drag?.id;
  pointers.delete(e.pointerId); drag = null; pinchDistance = 0;
  if (!pointers.size) drawing.classList.remove('dragging');
  if (click && id) select(id);
}
drawing.onpointerup = release;
drawing.onpointercancel = release;
drawing.onpointerleave = () => {
  if (drag) return;
  if (lensOn) { lensPos = null; render(); }
  updateHover(null);
};
drawing.addEventListener('wheel', e => {
  e.preventDefault();
  view.zoom = clamp(view.zoom * Math.exp(-clamp(e.deltaY, -100, 100) * .002), .5, 4);
  render();
}, { passive: false });

drawing.onkeydown = e => {
  const pin = e.target.closest('[data-event]');
  if (pin && ['Enter', ' '].includes(e.key)) { e.preventDefault(); select(pin.dataset.event, true); return; }
  if (e.key === 'z' || e.key === 'Z') { e.preventDefault(); toggleLens(); return; }
  if (['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', '+', '=', '-', '0'].includes(e.key)) {
    e.preventDefault();
    if (e.key === 'ArrowLeft') view.yaw -= .1;
    if (e.key === 'ArrowRight') view.yaw += .1;
    if (e.key === 'ArrowUp') view.pitch = clamp(view.pitch - .06, -.55, .55);
    if (e.key === 'ArrowDown') view.pitch = clamp(view.pitch + .06, -.55, .55);
    if (e.key === '+' || e.key === '=') view.zoom = clamp(view.zoom * 1.15, .5, 4);
    if (e.key === '-') view.zoom = clamp(view.zoom / 1.15, .5, 4);
    if (e.key === '0') view = initialView();
    render(); drawing.focus({ preventScroll: true });
  }
};

$('#origin-open').onclick = () => {
  const panel = $('#origin-panel'); panel.hidden = !panel.hidden;
  $('#origin-open').setAttribute('aria-expanded', String(!panel.hidden));
  $('#detail').hidden = true;
  for (const key of ['name', 'lat', 'lon']) $('#origin-form').elements[key].value = origin[key];
};
$('#origin-close').onclick = () => { $('#origin-panel').hidden = true; $('#origin-open').setAttribute('aria-expanded', 'false'); };
function saveOrigin() { try { localStorage.setItem('eveneedle-origin-v1', JSON.stringify(origin)); } catch { $('#status').textContent = '浏览器未允许保存原点；本次观察仍可使用。'; } }

$('#origin-form').onsubmit = e => {
  e.preventDefault();
  const f = e.target.elements;
  const next = { name: f.name.value.trim(), lat: Number(f.lat.value), lon: Number(f.lon.value), date: EDITION_DATE };
  if (!validOrigin(next)) { $('#status').textContent = '请输入有效的名称、纬度和经度。'; return; }
  origin = next; saveOrigin(); render(); if (selected) select(selected);
};
$('#origin-reset').onclick = () => {
  origin = { ...DEFAULT_ORIGIN }; saveOrigin(); render();
  if (selected) select(selected);
  for (const key of ['name', 'lat', 'lon']) $('#origin-form').elements[key].value = origin[key];
};

$('#sources-open').onclick = () => $('#sources').showModal();
$('#sources-close').onclick = () => $('#sources').close();
for (const e of [...events].sort((a, b) => coordinates(b, origin).year - coordinates(a, origin).year)) {
  const row = document.createElement('div'), title = document.createElement('strong'), meta = document.createElement('small'), link = document.createElement('a');
  title.textContent = e.title + ' · ' + eventYear(e);
  meta.textContent = e.precision + ' / ' + e.place;
  link.href = e.source; link.textContent = e.authority; link.target = '_blank'; link.rel = 'noopener noreferrer';
  row.append(title, meta, link); $('#source-list').append(row);
}

function download(blob, name) {
  const url = URL.createObjectURL(blob), a = document.createElement('a');
  a.href = url; a.download = name; a.click();
  setTimeout(() => URL.revokeObjectURL(url), 5000);
}
$('#data-export').onclick = e => {
  e.preventDefault();
  download(new Blob([JSON.stringify({ schema: 'eveneedle-events-v1', origin, events }, null, 2)], { type: 'application/json' }), 'eveneedle-events.json');
};
$('#svg-export').onclick = () => download(new Blob([exportDrawing(events, origin, view, selected)], { type: 'image/svg+xml;charset=utf-8' }), 'eveneedle.svg');
$('#png-export').onclick = async () => {
  const b = $('#png-export'); b.disabled = true;
  try {
    await document.fonts.ready;
    const url = URL.createObjectURL(new Blob([exportDrawing(events, origin, view, selected)], { type: 'image/svg+xml;charset=utf-8' }));
    try {
      const img = new Image(); img.src = url; await img.decode();
      const c = document.createElement('canvas'); c.width = 3600; c.height = 2880;
      c.getContext('2d').drawImage(img, 0, 0, 3600, 2880);
      const blob = await new Promise(r => c.toBlob(r, 'image/png'));
      if (!blob) throw Error('PNG 生成失败');
      download(blob, 'eveneedle.png');
    } finally { URL.revokeObjectURL(url); }
  } catch (err) { $('#status').textContent = err.message; } finally { b.disabled = false; }
};

document.addEventListener('keydown', e => {
  if (e.key === 'Escape') {
    closeDetail(); $('#origin-panel').hidden = true;
    $('#origin-open').setAttribute('aria-expanded', 'false');
    updateHover(null);
  }
});

const scroller = $('.drawing-scroll'); let scrollerTouched = false;
function centerScroller() { if (scroller.scrollWidth > scroller.clientWidth + 2) scroller.scrollLeft = (scroller.scrollWidth - scroller.clientWidth) / 2; }
scroller.addEventListener('pointerdown', () => { scrollerTouched = true; }, { passive: true });
$('#scroll-left').onclick = () => { scrollerTouched = true; scroller.scrollBy({ left: -scroller.clientWidth * .6, behavior: 'smooth' }); };
$('#scroll-right').onclick = () => { scrollerTouched = true; scroller.scrollBy({ left: scroller.clientWidth * .6, behavior: 'smooth' }); };
function handleResize() { render(); if (innerWidth <= 700 && !scrollerTouched) requestAnimationFrame(centerScroller); }
window.addEventListener('resize', handleResize);
render();
if (innerWidth <= 700) requestAnimationFrame(centerScroller);
// Every event stays in the scene. Hover only changes emphasis; it never filters.
