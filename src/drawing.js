import { categories, relatedEvents } from './events.js';
import {
  ANCIENT_LEN, MODERN_LEN, TOP_YEAR, WORLD_RADIUS, axisPoint, clamp, coordinates, distanceRadius,
  escapeXML, eventDistanceScale, eventYear, orbitPoint, project, radialPoint, timeline,
} from './model.js';
const n = x => +x.toFixed(2);

const TIME_TICKS = [
  [-13.8e9, '138 亿年前'], [-1e6, '100 万年前'], [-1000, '公元前 1000 年'], [0, '公元 0 年'],
  [1000, '1000 年'], [1800, '1800'], [1900, '1900'], [1950, '1950'], [2000, '2000'], [TOP_YEAR, '2026'],
];
const TIME_SLICES = [-13.8e9, -1e9, -1e8, -1e7, -1e6, -1e5, -1e4, -1000, -100, 0, 100, 500, 1000, 1500, 1800, 1900, 1950, 2000, TOP_YEAR];

export function drawScene(data, origin, view, { width = 1440, height = 1000, selected = null, hovered = null, lens = null } = {}) {
  const yaw = view.yaw || 0, pitch = view.pitch || 0;
  const P = p => project(orbitPoint(p, yaw, pitch), view, width, height);
  const xy = p => { const [x, y] = P(p); return `${n(x)},${n(y)}`; };
  const line = (a, b, color = '#b8bec6', dash = '', weight = 1, opacity = 1) =>
    `<path d="M${xy(a)}L${xy(b)}" fill="none" stroke="${color}" stroke-width="${weight}" opacity="${opacity}" ${dash ? `stroke-dasharray="${dash}"` : ''}/>`;
  const text = (x, y, s, size = 12, color = '#596273', anchor = 'start', weight = 400) =>
    `<text x="${n(x)}" y="${n(y)}" font-size="${size}" fill="${color}" text-anchor="${anchor}" font-weight="${weight}">${escapeXML(s)}</text>`;
  const at = (p, s, size, color, anchor, weight) => { const [x, y] = P(p); return text(x, y, s, size, color, anchor, weight); };
  const ring = (radius, s, color = '#d6dee8', dash = '', weight = .9) => {
    const pts = Array.from({ length: 97 }, (_, i) => xy(radialPoint(i * Math.PI / 48, radius, s))).join(' ');
    return `<polyline points="${pts}" fill="none" stroke="${color}" stroke-width="${weight}" ${dash ? `stroke-dasharray="${dash}"` : ''}/>`;
  };

  const maxDistance = eventDistanceScale(data, origin);
  const mapped = data.map(e => ({ e, ...coordinates(e, origin, maxDistance) }));
  const byId = new Map(mapped.map(d => [d.e.id, d]));
  const screen = new Map(mapped.map(d => [d.e.id, P(d.position)]));
  const hoveredEvent = hovered ? byId.get(hovered)?.e : null;
  const related = hoveredEvent ? new Set(relatedEvents(hoveredEvent).map(e => e.id)) : new Set();
  const focus = hovered ? new Set([hovered, ...related, selected].filter(Boolean)) : null;
  const dim = id => Boolean(focus && !focus.has(id));
  const opacity = id => dim(id) ? .2 : 1;

  let svg = `<g stroke-linecap="round" stroke-linejoin="round">`;
  const ringDistances = [...new Set([.25, .5, .75, 1].map(f => Math.max(500, Math.round(maxDistance * f / 500) * 500)))].sort((a, b) => a - b);
  const kmLabel = km => km >= 1000 ? `${+(km / 1000).toFixed(1)}k` : `${km}km`;

  // Every time plane has the same radius. The object is an oblique cylinder of
  // equal disks; the time axis is only compressed/stretched in spacing.
  const dialTicks = (s, R, color, major) => {
    let out = '';
    for (let deg = 0; deg < 360; deg += 10) {
      const a = deg * Math.PI / 180, length = deg % 90 === 0 ? 9 : deg % 30 === 0 ? 6 : 3;
      out += line(radialPoint(a, R - length, s), radialPoint(a, R, s), deg % 90 === 0 ? major : color, '', deg % 90 === 0 ? 1 : .7);
    }
    return out;
  };
  const baseDial = () => {
    let out = `<g class="base-dial">`;
    out += ring(WORLD_RADIUS, 0, '#c2cfdf', '4 6', .9);
    out += dialTicks(0, WORLD_RADIUS, '#d6e0ea', '#9fb0c4');
    return out + `</g>`;
  };
  const localDial = d => {
    const R = WORLD_RADIUS, s = d.s;
    const fill = Array.from({ length: 97 }, (_, i) => xy(radialPoint(i * Math.PI / 48, R, s))).join(' ');
    let out = `<polygon points="${fill}" fill="#c73264" fill-opacity=".035"/>`;
    out += ring(R, s, '#c73264', '', 1.25);
    out += dialTicks(s, R, '#d8a2b7', '#c73264');
    for (const km of ringDistances) {
      const rr = distanceRadius(km, maxDistance);
      out += ring(rr, s, km === maxDistance ? '#8798ab' : '#d6e0ea', km === maxDistance ? '' : '4 5', km === maxDistance ? 1.1 : .7);
    }
    for (let deg = 0; deg < 360; deg += 30) {
      const a = deg * Math.PI / 180;
      out += line(axisPoint(s), radialPoint(a, R, s), deg % 90 ? '#e3e9f0' : '#c9d4e1', '', deg % 90 ? .7 : .9);
    }
    if (d.located) out += line(axisPoint(s), d.position, '#c73264', '4 5', 1.05, .9);
    for (const [deg, label] of [[0, 'N / 北'], [90, 'E / 东'], [180, 'S / 南'], [270, 'W / 西']]) {
      out += at(radialPoint(deg * Math.PI / 180, R + 14, s), label, 9.5, '#536278', 'middle', 500);
    }
    for (const km of ringDistances) {
      const p = radialPoint(300 * Math.PI / 180, distanceRadius(km, maxDistance), s);
      const [x, y] = P(p);
      out += `<circle cx="${n(x)}" cy="${n(y)}" r="1.8" fill="#7c8a9a"/>` + text(x, y - 5, kmLabel(km), 9, '#697789', 'middle');
    }
    return `<g class="local-dial" data-event="${escapeXML(d.e.id)}">${out}</g>`;
  };

  // A wire cage of equal disks. The time axis only changes the spacing between
  // rings; it never changes their radius.
  svg += `<g class="structure" opacity="${hovered ? .34 : 1}">`;
  for (let a = 0; a < 360; a += 30) {
    const angle = a * Math.PI / 180;
    const pts = TIME_SLICES.map(year => {
      const t = timeline(year);
      return xy(radialPoint(angle, WORLD_RADIUS, t.s));
    }).join(' ');
    svg += `<polyline points="${pts}" fill="none" stroke="#b9c8db" stroke-width=".85" opacity=".82"/>`;
  }
  for (const year of TIME_SLICES) {
    const t = timeline(year);
    if (year === 0) continue;
    svg += ring(WORLD_RADIUS, t.s, year === TOP_YEAR ? '#b07b91' : '#c0cedf', year === TOP_YEAR ? '' : '3 5', year === TOP_YEAR ? 1.2 : .7);
  }
  if (!hovered) svg += baseDial();
  svg += `</g>`;
  if (hovered) { const h = byId.get(hovered); if (h) svg += localDial(h); }
  // Axis, arrow, and the non-uniform time ticks.
  svg += `<g class="axis-layer" opacity="${hovered ? .42 : 1}">`;
  svg += line(axisPoint(-ANCIENT_LEN), axisPoint(MODERN_LEN), '#c73264', '', 2);
  const [ax0, ay0] = P(axisPoint(MODERN_LEN));
  const [ax1, ay1] = P(axisPoint(MODERN_LEN - 26));
  const ang = Math.atan2(ay0 - ay1, ax0 - ax1);
  svg += `<path d="M${n(ax0)},${n(ay0)}l${n(-Math.cos(ang - .5) * 11)},${n(-Math.sin(ang - .5) * 11)}l${n(-Math.cos(ang + .5) * 11)},${n(-Math.sin(ang + .5) * 11)}Z" fill="#c73264"/>`;
  for (const [year, label] of TIME_TICKS) {
    const t = timeline(year), [x, y] = P(axisPoint(t.s));
    svg += `<path d="M${n(x - 3)},${n(y)}h6" stroke="#c73264" stroke-width="1.1"/>`;
    if (year === 0) continue;
    const left = year < 0, tx = left ? x - 8 : x + 8;
    const bgW = label.length * 7.2 + 7;
    svg += `<rect x="${n(left ? tx - bgW : x + 5)}" y="${n(y - 9)}" width="${n(bgW)}" height="13" fill="#fff" opacity=".86"/>`;
    svg += text(tx, y + 4, label, 11, '#9b2b52', left ? 'end' : 'start');
  }
  const [zx, zy] = P(axisPoint(0));
  svg += `<circle cx="${n(zx)}" cy="${n(zy)}" r="4" fill="#c73264"/>`;
  svg += `<rect x="${n(zx + 8)}" y="${n(zy - 22)}" width="22" height="18" fill="#fff" opacity=".96"/>`;
  svg += text(zx + 13, zy - 8, '0', 14, '#9b2b52', 'start', 700);
  svg += text(ax0 + 20, ay0 - 14, 't · 时间', 12, '#9b2b52', 'start', 500);
  const [bx, by] = P(axisPoint(-ANCIENT_LEN));
  svg += text(bx, by + 18, '宇宙起点', 10, '#9b2b52', 'middle');
  svg += `</g>`;

  // Relation lines first, then the pins; both are hidden once the hover ends.
  if (hovered) {
    const h = byId.get(hovered);
    if (h) for (const id of related) {
      const r = byId.get(id);
      if (r?.e.anchor) svg += line(h.position, r.position, '#c73264', '3 5', .8, .36);
    }
  }

  const sorted = [...mapped].sort((a, b) => screen.get(a.e.id)[2] - screen.get(b.e.id)[2]);
  for (const d of sorted) {
    const id = d.e.id, [x, y] = screen.get(id), c = categories[d.e.category].color;
    const hot = id === hovered, rel = related.has(id), active = id === selected, op = dim(id) ? .2 : (d.e.anchor || rel || hot ? 1 : .78);
    if (d.located) {
      svg += `<g class="geo-pin${dim(id) ? ' dim' : ''}" data-event="${escapeXML(id)}" data-located="true" opacity="${op}" data-anchor="${d.e.anchor ? 'true' : 'false'}">`;
      svg += `<title>${escapeXML(d.e.title + ' · ' + eventYear(d.e))}</title>`;
      svg += `<circle cx="${n(x)}" cy="${n(y)}" r="14" fill="transparent"/>`;
      if (hot || active) svg += `<circle cx="${n(x)}" cy="${n(y)}" r="${hot ? 14 : 11}" fill="none" stroke="${c}" stroke-width="1.2" opacity=".55"/>`;
      svg += `<circle cx="${n(x)}" cy="${n(y)}" r="${hot ? 6.5 : rel ? 4.6 : d.e.anchor ? 3.5 : 2.2}" fill="${hot ? '#fff' : c}" stroke="${c}" stroke-width="${hot ? 2.2 : .85}"/>`;
      svg += `</g>`;
    } else {
      const s = hot ? 7 : rel ? 5.2 : d.e.anchor ? 4.2 : 3.2;
      svg += `<g class="time-pin${dim(id) ? ' dim' : ''}" data-event="${escapeXML(id)}" data-located="false" opacity="${op}" data-anchor="${d.e.anchor ? 'true' : 'false'}">`;
      svg += `<title>${escapeXML(d.e.title + ' · 仅时间定位')}</title>`;
      svg += `<circle cx="${n(x)}" cy="${n(y)}" r="14" fill="transparent"/>`;
      svg += `<path d="M${n(x)},${n(y - s)}l${s},${s} -${s},${s} -${s},-${s}Z" fill="${hot ? '#fff' : '#fff'}" stroke="${c}" stroke-width="${hot ? 2.2 : 1.1}"/>`;
      svg += `</g>`;
    }
  }

  // Two annotation rails keep all 51 names readable while the device rotates.
  const anchors = mapped.filter(d => d.e.anchor).map(d => { const [x, y] = screen.get(d.e.id); return { ...d, x, y }; });
  const byX = [...anchors].sort((a, b) => a.x - b.x), half = Math.ceil(byX.length / 2);
  const groups = [byX.slice(0, half), byX.slice(half)];
  for (let side = 0; side < 2; side++) {
    const group = groups[side].sort((a, b) => a.y - b.y), top = 76, bottom = height - 85;
    const gap = Math.min(28, (bottom - top) / Math.max(1, group.length));
    const positions = group.map((d, i) => Math.max(top + i * gap, Math.min(bottom - (group.length - i - 1) * gap, d.y)));
    for (let i = 1; i < positions.length; i++) positions[i] = Math.max(positions[i], positions[i - 1] + gap);
    for (let i = positions.length - 2; i >= 0; i--) positions[i] = Math.min(positions[i], positions[i + 1] - gap);
    for (const [i, d] of group.entries()) {
      const id = d.e.id, y = positions[i], x = side === 0 ? 28 : width - 270;
      const end = side === 0 ? x + 242 : x - 10, c = categories[d.e.category].color;
      const hot = id === hovered, rel = related.has(id), active = id === selected, op = opacity(id);
      const leaderX = side === 0 ? end + 18 : end - 18;
      svg += `<g class="event-label${dim(id) ? ' dim' : ''}" data-event="${escapeXML(id)}" role="button" tabindex="0" aria-pressed="${active}" aria-label="${escapeXML(d.e.title + '，' + eventYear(d.e))}" opacity="${op}">`;
      if (hot || active) svg += `<path class="leader" d="M${n(d.x)},${n(d.y)}L${n(leaderX)},${n(y - 4)}H${n(end)}" fill="none" stroke="${c}" stroke-width="1.4"/>`;
      svg += `<rect x="${x - 5}" y="${n(y - 19)}" width="250" height="27" fill="${hot ? '#fbe9f0' : rel ? '#fff7fa' : 'white'}" fill-opacity=".96" ${hot ? `stroke="${c}" stroke-width=".7"` : ''}/>`;
      svg += `<text x="${x}" y="${n(y - 5)}" font-size="12.5" fill="${hot || rel ? c : '#263446'}" font-weight="${hot ? 600 : 400}">${d.located ? '●' : '◇'} ${escapeXML(d.e.title)}</text>`;
      svg += `<text x="${x + 13}" y="${n(y + 7)}" font-size="10" fill="#7a8492">${escapeXML(eventYear(d.e))}</text>`;
      svg += `</g>`;
    }
  }

  svg += `</g>`;
  const scene = svg;

  // A small snapped card near the nearest point. It stays outside the magnified
  // copy so the lens magnifies the geometry, not a duplicate tooltip.
  let card = '';
  if (hovered) {
    const d = byId.get(hovered);
    if (d) {
      const [x, y] = screen.get(hovered), w = 282, h = 108;
      let bx = x + 17, by = y - 122;
      if (bx + w > width - 10) bx = x - w - 17;
      if (by < 10) by = y + 18;
      bx = clamp(bx, 10, width - w - 10); by = clamp(by, 10, height - h - 10);
      const title = d.e.title.length > 25 ? d.e.title.slice(0, 24) + '…' : d.e.title;
      const place = d.e.place && d.e.place.length > 30 ? d.e.place.slice(0, 29) + '…' : (d.e.place || '地点未注明');
      const coords = d.e.point ? `${d.e.point.lat.toFixed(2)}°, ${d.e.point.lon.toFixed(2)}°` : '仅时间定位';
      const metric = d.located
        ? `${Math.round(d.distance).toLocaleString('zh-CN')} km · ${d.bearing == null ? '方位未定义' : d.bearing.toFixed(1) + '°'}`
        : '无地表距离/方位';
      const note = d.e.note && d.e.note.length > 36 ? d.e.note.slice(0, 35) + '…' : (d.e.note || '');
      card += `<g class="hover-card" pointer-events="none">`;
      card += `<rect x="${n(bx + 2)}" y="${n(by + 3)}" width="${w}" height="${h}" fill="#24364e" opacity=".08"/>`;
      card += `<rect x="${n(bx)}" y="${n(by)}" width="${w}" height="${h}" fill="#fff" stroke="#c73264" stroke-width="1"/>`;
      card += text(bx + 12, by + 21, title, 13, '#24364e', 'start', 600);
      card += text(bx + 12, by + 40, `${eventYear(d.e)} · ${place}`, 10.5, '#596273');
      card += text(bx + 12, by + 57, `${metric} · ${coords}`, 10, '#596273');
      card += text(bx + 12, by + 77, note, 10, '#7a8492');
      card += text(bx + 12, by + 95, `相关 ${related.size} 个事件`, 9.5, '#9b2b52');
      card += `</g>`;
    }
  }

  const hits = mapped.map(d => ({ id: d.e.id, x: screen.get(d.e.id)[0], y: screen.get(d.e.id)[1], located: d.located, depth: screen.get(d.e.id)[2] }));
  let lensSvg = '';
  if (lens) {
    const radius = clamp(lens.radius || 140, 80, Math.min(width, height) * .22);
    const cx = clamp(lens.x, radius + 6, width - radius - 6);
    const cy = clamp(lens.y, radius + 6, height - radius - 6);
    const k = lens.scale || 1.9;
    lensSvg += `<defs><clipPath id="lens-clip"><circle id="lens-clip-circle" cx="${n(cx)}" cy="${n(cy)}" r="${n(radius)}"/></clipPath></defs>`;
    const lensScene = scene.replace(/tabindex="0"/g, 'tabindex="-1"');
    lensSvg += `<circle id="lens-bg" cx="${n(cx)}" cy="${n(cy)}" r="${n(radius)}" fill="#fff" opacity=".97" pointer-events="none"/>`;
    lensSvg += `<g class="lens-copy" clip-path="url(#lens-clip)" pointer-events="none" aria-hidden="true"><g id="lens-transform" transform="translate(${n(cx)} ${n(cy)}) scale(${k}) translate(${n(-cx)} ${n(-cy)})">${lensScene}</g></g>`;
    lensSvg += `<circle id="lens-rim" cx="${n(cx)}" cy="${n(cy)}" r="${n(radius)}" fill="none" stroke="#c73264" stroke-width="1.3" pointer-events="none"/>`;
  }
  return { svg: scene + lensSvg + card, mapped, hits, maxDistance };
}

export function exportDrawing(data, origin, view, selected = null) {
  const width = 1800, height = 1350;
  const { svg, maxDistance } = drawScene(data, origin, view, { width, height, selected });
  return `<svg xmlns="http://www.w3.org/2000/svg" width="1800" height="1440" viewBox="0 0 1800 1440"><title>Eveneedle · 以此刻为原点</title><desc>一张三维斜轴时间装置。每个时间切片的圆盘半径相同；时间轴在远古压缩、在近现代拉伸。半径是当前数据最大地表距离内的相对长度，角度是初始方位，轴向位置是日历时间。</desc><style>text{font-family:Arial,'PingFang SC','Microsoft YaHei',sans-serif}.event-label{cursor:default}</style><rect width="1800" height="1440" fill="white"/><text x="30" y="34" font-size="15" fill="#1a2c43" letter-spacing="2">EVENEEDLE / 以此刻为原点</text><text x="1770" y="34" text-anchor="end" font-size="12" fill="#627084">${escapeXML(origin.name)} · ${origin.lat}°, ${origin.lon}° · ${escapeXML(origin.date)}</text><g transform="translate(0 35)">${svg}</g><path d="M28 1386H1772" stroke="#c6ced7"/><text x="30" y="1410" font-size="12" fill="#536278">r 距离（0–${maxDistance.toLocaleString('zh-CN')} km） · θ 初始方位 · t 时间（远古压缩 / 近现代拉伸） · ${data.length} 个事件 · 等大时间盘</text><text x="30" y="1431" font-size="11" fill="#768294">原创重绘 / 2026-12-08 · 来源及年代精度见逐项元数据 · https://github.com/PseudoPau/Eveneedle</text><metadata>${escapeXML(JSON.stringify({ schema: 'eveneedle-v1', mapping: { radius: 'great-circle distance normalized to current maximum', angle: 'initial bearing clockwise from north', axis: 'non-linear calendar time; ancient compressed, modern stretched', disk: 'equal radius at every time' }, origin, events: data }))}</metadata></svg>`;
}
