// Event coordinates around a slanted time spindle. This is a situated diagram,
// not physical spacetime: radius is geographic distance, height is calendar time.
export const EARTH_RADIUS_KM = 6371.0088;
export const MAX_DISTANCE_KM = Math.PI * EARTH_RADIUS_KM;
export const EDITION_DATE = '2026-12-08';
export const EDITION_YEAR = 2026;
export const DEFAULT_ORIGIN = Object.freeze({ lat: 42.28, lon: -83.74, date: EDITION_DATE, name: 'Ann Arbor' });
const rad = n => n * Math.PI / 180;
export const clamp = (n, a, b) => Math.max(a, Math.min(b, n));

const vadd = (a, b) => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
const vsub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const vmul = (a, k) => [a[0] * k, a[1] * k, a[2] * k];
const vdot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const vcross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const vlen = a => Math.hypot(...a);
const vnorm = a => vmul(a, 1 / vlen(a));

// The apparatus leans in the scene. The disk at year zero is perpendicular to
// this axis; the ancient cone falls below it and the modern spindle rises above.
export const AXIS = vnorm([0.42, 0.20, 1]);
export const DISK_E1 = vnorm(vcross(AXIS, [0, 0, 1]));
export const DISK_E2 = vnorm(vcross(AXIS, DISK_E1));
export const WORLD_RADIUS = 250;
export const ANCIENT_LEN = 240;
export const MODERN_LEN = 640;
export const MAX_AGE = 13.8e9;
const ANCIENT_LOG = Math.log1p(MAX_AGE);
export const TOP_YEAR = (() => {
  const d = new Date(EDITION_DATE + 'T00:00:00Z'), y = d.getUTCFullYear();
  return y + (d - Date.UTC(y, 0, 1)) / (Date.UTC(y + 1, 0, 1) - Date.UTC(y, 0, 1));
})();

// Non-proportional modern timeline: recent centuries get room, early modern
// history is compressed. Values are [calendar year, fraction of modern axis].
export const MODERN_STOPS = Object.freeze([
  [0, 0], [1000, .12], [1800, .28], [1900, .46], [1950, .64], [2000, .85], [TOP_YEAR, 1],
]);

export function yearAt(date) {
  const d = new Date(date + 'T00:00:00Z'), y = d.getUTCFullYear();
  return y + (d - Date.UTC(y, 0, 1)) / (Date.UTC(y + 1, 0, 1) - Date.UTC(y, 0, 1));
}

export function yearOf(event) {
  if (event.age != null) return TOP_YEAR - event.age;
  if (event.date) return yearAt(event.date);
  return event.year;
}

export function lookback(event, date = EDITION_DATE) {
  // Geological ages are measured from the edition's 2026 reference year.
  if (event.age != null) return event.age + yearAt(date) - TOP_YEAR;
  if (event.date) return yearAt(date) - yearAt(event.date);
  return yearAt(date) - event.year;
}

export function modernProgress(year) {
  const y = clamp(year, 0, TOP_YEAR);
  for (let i = 0; i < MODERN_STOPS.length - 1; i++) {
    const [a, ua] = MODERN_STOPS[i], [b, ub] = MODERN_STOPS[i + 1];
    if (y <= b) return ua + (ub - ua) * (y - a) / (b - a);
  }
  return 1;
}

// Returns axial position (negative = deep past, 0 = year zero, positive = modern)
// Every time slice shares the same disk radius; only the axial spacing changes.
export function timeline(year) {
  if (year <= 0) {
    const frac = clamp(Math.log1p(-year) / ANCIENT_LOG, 0, 1);
    return {
      segment: year === 0 ? 'disk' : 'ancient',
      s: -ANCIENT_LEN * frac,
      frac,
    };
  }
  const v = modernProgress(year);
  return {
    segment: 'modern',
    s: MODERN_LEN * v,
    v,
  };
}

export function axisPoint(s) { return vmul(AXIS, s); }

export function radialPoint(angle, radius, s = 0) {
  return vadd(axisPoint(s), vadd(vmul(DISK_E1, Math.cos(angle) * radius), vmul(DISK_E2, Math.sin(angle) * radius)));
}

// Rotate the whole apparatus around the year-zero disk center (the axis center),
// not around the axis line. This is what lets the viewer look into the disk.
export function orbitPoint(p, yaw = 0, pitch = 0) {
  const cy = Math.cos(yaw), sy = Math.sin(yaw), cp = Math.cos(pitch), sp = Math.sin(pitch);
  const x = p[0] * cy - p[1] * sy;
  const y = p[0] * sy + p[1] * cy;
  return [x, y * cp - p[2] * sp, y * sp + p[2] * cp];
}

export function validOrigin(o) {
  return o && typeof o.name === 'string' && o.name.trim().length > 0 && o.name.length <= 60 && Number.isFinite(o.lat) && Math.abs(o.lat) <= 90 && Number.isFinite(o.lon) && Math.abs(o.lon) <= 180 && o.date === EDITION_DATE;
}

export function geography(origin, point) {
  const a = rad(origin.lat), b = rad(point.lat), dl = rad(point.lon - origin.lon);
  const h = Math.sin((b - a) / 2) ** 2 + Math.cos(a) * Math.cos(b) * Math.sin(dl / 2) ** 2;
  const distance = 2 * EARTH_RADIUS_KM * Math.asin(Math.sqrt(clamp(h, 0, 1)));
  // At a coincident/antipodal point the initial bearing is undefined.
  const bearing = distance < 1e-8 || Math.abs(distance - MAX_DISTANCE_KM) < 1e-5 ? null :
    (Math.atan2(Math.sin(dl) * Math.cos(b), Math.cos(a) * Math.sin(b) - Math.sin(a) * Math.cos(b) * Math.cos(dl)) * 180 / Math.PI + 360) % 360;
  return { distance, bearing };
}

export function distanceRadius(distance, maxDistance = MAX_DISTANCE_KM) { return WORLD_RADIUS * distance / maxDistance; }

export function eventDistanceScale(data, origin = DEFAULT_ORIGIN) {
  let max = 0;
  for (const e of data) if (e.point) max = Math.max(max, geography(origin, e.point).distance);
  return Math.max(1000, Math.ceil(max / 500) * 500);
}

export function coordinates(event, origin = DEFAULT_ORIGIN, maxDistance = MAX_DISTANCE_KM) {
  const year = yearOf(event), t = timeline(year), age = lookback(event, EDITION_DATE);
  if (!event.point) {
    return { year, age, ...t, located: false, position: axisPoint(t.s) };
  }
  const { distance, bearing } = geography(origin, event.point);
  const r = distanceRadius(distance, maxDistance);
  const theta = rad(bearing ?? 0);
  const radial = vadd(vmul(DISK_E1, Math.cos(theta)), vmul(DISK_E2, Math.sin(theta)));
  return {
    year, age, ...t, located: true, r, distance, bearing,
    position: vadd(axisPoint(t.s), vmul(radial, r)),
  };
}

// Fixed axonometric camera. The orbit is applied around the year-zero disk
// center, so the whole apparatus can be inspected without moving the camera.
export function project([x, y, z], view = { zoom: 1, panX: 0, panY: 0 }, width = 1440, height = 1000) {
  const sx = x + .55 * y;
  const sy = -z + .55 * y + .22 * x;
  // Wide SVG views reserve label gutters. Compact V4 canvases have no side labels:
  // keep their camera scale positive instead of mirroring the scene below 520px.
  const gutter = 64 + 456 * clamp((width - 390) / 710, 0, 1);
  const k = Math.min((width - gutter) / 780, (height - 160) / 760) * (view.zoom || 1);
  return [
    width / 2 + sx * k + (view.panX || 0),
    height * .58 + sy * k + (view.panY || 0),
    y * .8 + z * .2 + x * .1,
  ];
}

export function ageLabel(n) {
  if (n >= 1e8) return `${+(n / 1e8).toFixed(2)} 亿年`;
  if (n >= 1e4) return `${+(n / 1e4).toFixed(2)} 万年`;
  if (n < 1) return `${Math.max(0, Math.round(n * 365.2425))} 天`;
  return `${n >= 1000 ? Math.round(n).toLocaleString('zh-CN') : +n.toFixed(1)} 年`;
}

export function eventYear(e) {
  if (e.date) return e.date;
  if (e.year != null) return e.year < 1 ? `公元前 ${1 - e.year} 年` : `${e.year} 年`;
  return `约 ${ageLabel(e.age)}前`;
}

export const escapeXML = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&apos;' }[c]));

export function validatePin(e) {
  if (!e || typeof e !== 'object' || typeof e.title !== 'string' || !e.title.trim() || e.title.length > 120) throw Error('事件名称需要 1–120 个字符。');
  if (!Number.isInteger(e.year) || e.year > 2026 || e.year < -13.8e9) throw Error('年份应为宇宙起点至 2026 年间的整数。');
  if (e.point && (!Number.isFinite(e.point.lat) || Math.abs(e.point.lat) > 90 || !Number.isFinite(e.point.lon) || Math.abs(e.point.lon) > 180)) throw Error('经纬度超出有效范围。');
  if (typeof e.note !== 'string' || e.note.length > 2000) throw Error('说明不得超过 2000 个字符。');
  if (e.source && (typeof e.source !== 'string' || !/^https:\/\//.test(e.source) || e.source.length > 2000)) throw Error('来源链接需为 https:// 链接。');
  if (e.source) { try { if (new URL(e.source).protocol !== 'https:') throw Error(); } catch { throw Error('来源链接无效。'); } }
  return { id: 'local-' + String(e.id || '').replace(/^local-/, '').replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 64), title: e.title.trim(), year: e.year, category: 'personal', note: e.note, place: String(e.place || '自定义地点').slice(0, 120), point: e.point ? { lat: e.point.lat, lon: e.point.lon } : null, source: e.source || '', authority: '本机添加 · 未经编辑核验', precision: '用户自定义年份与参考点', local: true };
}
