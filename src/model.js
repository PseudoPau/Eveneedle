// Cylindrical event coordinates. This is a situated diagram, not physical spacetime.
export const EARTH_RADIUS_KM = 6371.0088;
export const MAX_DISTANCE_KM = Math.PI * EARTH_RADIUS_KM;
export const EDITION_DATE = '2026-12-08';
export const DEFAULT_ORIGIN = Object.freeze({ lat: 42.28, lon: -83.74, date: EDITION_DATE, name: 'Ann Arbor' });
const rad = n => n * Math.PI / 180;
export const clamp = (n, a, b) => Math.max(a, Math.min(b, n));
export function validOrigin(o) {
  return o && typeof o.name === 'string' && o.name.trim().length > 0 && o.name.length <= 60 && Number.isFinite(o.lat) && Math.abs(o.lat) <= 90 && Number.isFinite(o.lon) && Math.abs(o.lon) <= 180 && /^\d{4}-\d{2}-\d{2}$/.test(o.date) && !Number.isNaN(Date.parse(o.date)) && new Date(o.date).toISOString().slice(0,10) === o.date && o.date <= EDITION_DATE && o.date >= '1900-01-01';
}
export function yearAt(date) {
  const d = new Date(date + 'T00:00:00Z'), y = d.getUTCFullYear();
  return y + (d - Date.UTC(y, 0, 1)) / (Date.UTC(y + 1, 0, 1) - Date.UTC(y, 0, 1));
}
export function lookback(event, date) {
  // Geological ages are measured from the edition's 2026 reference year; BP has a separate 1950 datum.
  if (event.age != null) return event.age + yearAt(date) - yearAt(EDITION_DATE);
  if (event.date) return yearAt(date) - yearAt(event.date);
  return yearAt(date) - event.year;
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
export const MAX_AGE = 13.8e9;
export const WORLD_RADIUS = 340;
export const WORLD_HEIGHT = 760;
export function timeHeight(age) { return WORLD_HEIGHT * Math.log1p(Math.max(0,age)) / Math.log1p(MAX_AGE); }
export function distanceRadius(distance) { return WORLD_RADIUS * distance / MAX_DISTANCE_KM; }
export function coordinates(event, origin=DEFAULT_ORIGIN) {
  const age=lookback(event,origin.date),height=timeHeight(age),future=age<0;
  // An unknown/non-terrestrial location has a time registration, never a fake (r=0,theta=0) pin.
  if(!event.point)return {age,height,future,located:false,position:null};
  const {distance,bearing}=geography(origin,event.point),r=distanceRadius(distance),theta=rad(bearing??0);
  return {age,height,future,r,distance,bearing,located:true,position:[r*Math.sin(theta),r*Math.cos(theta),height]};
}
export function project([x,y,z],view,width=1440,height=1000) {
  const c=Math.cos(view.yaw),s=Math.sin(view.yaw),xx=x*c-y*s,yy=x*s+y*c;
  const k=Math.min((width-520)/760,(height-150)/900)*view.zoom;
  return [width/2+xx*k+(view.panX||0),height*.84+(yy*Math.sin(view.pitch)-z*Math.cos(view.pitch))*k+(view.panY||0),yy*Math.cos(view.pitch)+z*Math.sin(view.pitch)];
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
export const escapeXML = s => String(s).replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&apos;'}[c]));
export function validatePin(e) {
  if (!e || typeof e !== 'object' || typeof e.title !== 'string' || !e.title.trim() || e.title.length > 120) throw Error('事件名称需要 1–120 个字符。');
  if (!Number.isInteger(e.year) || e.year > 2026 || e.year < -13.8e9) throw Error('年份应为宇宙起点至 2026 年间的整数。');
  if (e.point && (!Number.isFinite(e.point.lat) || Math.abs(e.point.lat) > 90 || !Number.isFinite(e.point.lon) || Math.abs(e.point.lon) > 180)) throw Error('经纬度超出有效范围。');
  if (typeof e.note !== 'string' || e.note.length > 2000) throw Error('说明不得超过 2000 个字符。');
  if (e.source && (typeof e.source !== 'string' || !/^https:\/\//.test(e.source) || e.source.length>2000)) throw Error('来源链接需为 https:// 链接。');
  if(e.source){try{if(new URL(e.source).protocol!=='https:')throw Error();}catch{throw Error('来源链接无效。');}}
  return { id: 'local-' + String(e.id || '').replace(/^local-/, '').replace(/[^a-zA-Z0-9_-]/g, '').slice(0,64), title: e.title.trim(), year: e.year, category: 'personal', note: e.note, place: String(e.place || '自定义地点').slice(0,120), point: e.point ? {lat:e.point.lat,lon:e.point.lon} : null, source: e.source || '', authority: '本机添加 · 未经编辑核验', precision: '用户自定义年份与参考点', local: true };
}
