import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {
  ANCIENT_LEN, AXIS, DEFAULT_ORIGIN, DISK_E1, DISK_E2, EARTH_RADIUS_KM, EDITION_DATE,
  MAX_AGE, MAX_DISTANCE_KM, MODERN_LEN, MODERN_STOPS, TOP_YEAR, WORLD_RADIUS,
  ageLabel, axisPoint, clamp, coordinates, distanceRadius, escapeXML, eventDistanceScale, eventYear, geography,
  lookback, modernProgress, orbitPoint, project, radialPoint, timeline, validOrigin, yearOf,
} from '../src/model.js';
import {events, relatedEvents, THREAD_NAMES} from '../src/events.js';
import {drawScene, exportDrawing} from '../src/drawing.js';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const view = {yaw: 1.05, pitch: -.1, zoom: 1, panX: 0, panY: 0};
const near = (a, b, eps = 1e-9) => assert.ok(Math.abs(a - b) < eps, `${a} != ${b}`);
const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const len = a => Math.hypot(...a);

test('the slanted axis and disk basis are orthonormal', () => {
  near(len(AXIS), 1); near(len(DISK_E1), 1); near(len(DISK_E2), 1);
  near(dot(AXIS, DISK_E1), 0); near(dot(AXIS, DISK_E2), 0); near(dot(DISK_E1, DISK_E2), 0);
  const p = radialPoint(.7, 100, 30);
  near(dot(p, AXIS), 30);
  near(len([p[0] - AXIS[0] * 30, p[1] - AXIS[1] * 30, p[2] - AXIS[2] * 30]), 100);
});

test('time is compressed in the deep past, stretched in the modern era and meets at year zero', () => {
  const zero = timeline(0);
  near(zero.s, 0);
  assert.equal(zero.segment, 'disk');
  const bigBang = timeline(-MAX_AGE);
  near(bigBang.s, -ANCIENT_LEN);
  const now = timeline(TOP_YEAR);
  near(now.s, MODERN_LEN);
  const years = [-MAX_AGE, -1e9, -1e6, -1000, 0, 1000, 1800, 1900, 1950, 2000, TOP_YEAR];
  for (let i = 1; i < years.length; i++) assert.ok(timeline(years[i]).s > timeline(years[i - 1]).s);
  assert.ok((timeline(TOP_YEAR).s - timeline(0).s) / 2026 > (timeline(0).s - timeline(-MAX_AGE).s) / MAX_AGE);
  assert.equal(modernProgress(0), 0);
  assert.equal(modernProgress(1900), .46);
  assert.equal(modernProgress(2000), .85);
  assert.equal(modernProgress(TOP_YEAR), 1);
  near(MODERN_STOPS.at(-1)[0], TOP_YEAR);
});

test('calendar years come from age, year and date without inventing a day', () => {
  near(yearOf({age: MAX_AGE}), TOP_YEAR - MAX_AGE);
  assert.equal(yearOf({year: -220}), -220);
  near(yearOf({date: '1776-07-04'}), 1776.505, .002);
  near(lookback({age: MAX_AGE}, EDITION_DATE), MAX_AGE);
  assert.equal(Math.round(lookback({year: -220}, EDITION_DATE)), 2247);
  assert.equal(Math.round(lookback({date: '1776-07-04'}, EDITION_DATE)), 250);
});

test('geography uses great-circle distance and a north-clockwise initial bearing', () => {
  const origin = {lat: 0, lon: 0};
  for (const [lat, lon, bearing] of [[10, 0, 0], [0, 10, 90], [-10, 0, 180], [0, -10, 270]]) {
    const p = geography(origin, {lat, lon});
    near(p.distance, EARTH_RADIUS_KM * Math.PI / 18, 1e-6);
    near(p.bearing, bearing, 1e-10);
  }
  assert.equal(geography(origin, origin).bearing, null);
  assert.equal(geography(origin, {lat: 0, lon: 180}).bearing, null);
  near(geography(origin, {lat: 0, lon: 180}).distance, MAX_DISTANCE_KM);
  const antipode = {lat: -DEFAULT_ORIGIN.lat, lon: DEFAULT_ORIGIN.lon + 180};
  near(geography(DEFAULT_ORIGIN, antipode).distance, MAX_DISTANCE_KM);
  assert.equal(geography(DEFAULT_ORIGIN, antipode).bearing, null);
});

test('radius is distance, axial position is time, and every slice has the same radius', () => {
  const origin = {lat: 0, lon: 0};
  const old = {id: 'old', year: 1800, point: {lat: 40, lon: 10}};
  const recent = {...old, id: 'recent', year: 2020};
  const far = {...old, id: 'far', point: {lat: -20, lon: 10}};
  const a = coordinates(old, origin), b = coordinates(recent, origin), c = coordinates(far, origin);
  near(a.distance, b.distance); assert.notEqual(a.s, b.s);
  near(a.r, b.r); // every time disk has the same radius
  assert.notEqual(a.r, c.r); near(a.s, c.s);
  for (const p of [a.position, b.position, c.position]) assert.ok(p.every(Number.isFinite));
  assert.ok(a.distance >= 0 && a.distance <= MAX_DISTANCE_KM);
  assert.ok(a.bearing >= 0 && a.bearing < 360);
  assert.equal(distanceRadius(0), 0);
  near(distanceRadius(MAX_DISTANCE_KM), WORLD_RADIUS);
  const scale = eventDistanceScale(events, DEFAULT_ORIGIN);
  assert.ok(scale >= 1000 && scale <= MAX_DISTANCE_KM);
  const farthest = events.filter(e => e.point).sort((a, b) => geography(DEFAULT_ORIGIN, b.point).distance - geography(DEFAULT_ORIGIN, a.point).distance)[0];
  const fc = coordinates(farthest, DEFAULT_ORIGIN, scale);
  assert.ok(fc.r > WORLD_RADIUS * .9 && fc.r <= WORLD_RADIUS);
});

test('the year-zero disk carries the full distance scale and the axis center is fixed under orbit', () => {
  const fake = {id: 'center', year: 0, point: {lat: DEFAULT_ORIGIN.lat, lon: DEFAULT_ORIGIN.lon}};
  const c = coordinates(fake, DEFAULT_ORIGIN);
  near(c.s, 0); assert.equal(c.distance, 0);
  near(len(c.position), 0);
  const p = [40, -20, 100], turned = orbitPoint(p, .9, -.2);
  near(len(p), len(turned));
  assert.deepEqual(orbitPoint(p, 0, 0), p);
  assert.deepEqual(orbitPoint([0, 0, 0], .9, -.2), [0, 0, 0]);
  assert.notDeepEqual(turned, p);
  assert.deepEqual(axisPoint(-ANCIENT_LEN), [-ANCIENT_LEN * AXIS[0], -ANCIENT_LEN * AXIS[1], -ANCIENT_LEN * AXIS[2]]);
});

test('time-only events sit on the axis and never acquire a fake bearing', () => {
  for (const id of ['big-bang', 'recombination', 'oxygen', 'moon-landing', 'hgp', 'wwii', 'watt']) {
    const event = events.find(e => e.id === id);
    const c = coordinates(event, DEFAULT_ORIGIN);
    assert.equal(c.located, false, id);
    assert.equal(c.distance, undefined, id);
    assert.equal(c.bearing, undefined, id);
    assert.deepEqual(c.position, axisPoint(c.s));
  }
});

test('every event has a time, a source and relationship threads', () => {
  assert.equal(events.length, 520);
  assert.equal(events.filter(e => e.anchor).length, 51);
  assert.equal(events.filter(e => !e.anchor).length, 469);
  assert.equal(new Set(events.map(e => e.id)).size, events.length);
  assert.ok(THREAD_NAMES.length > 8);
  for (const e of events) {
    for (const key of ['id', 'title', 'category', 'place', 'note', 'source', 'authority', 'precision']) {
      assert.ok(typeof e[key] === 'string' && e[key].trim(), `${e.id}: ${key}`);
    }
    assert.ok(['cosmos', 'earth', 'culture', 'history', 'science', 'personal'].includes(e.category), e.id);
    assert.equal(['age', 'year', 'date'].filter(k => e[k] != null).length, 1, e.id);
    assert.equal(new URL(e.source).protocol, 'https:', e.id);
    assert.ok(Array.isArray(e.threads) && e.threads.length > 0, e.id);
    for (const t of e.threads) assert.ok(THREAD_NAMES.includes(t), `${e.id}: ${t}`);
    assert.ok(lookback(e, EDITION_DATE) >= 0, e.id);
    if (e.age != null) assert.ok(e.age > 0 && e.age <= MAX_AGE, e.id);
    if (e.year != null) assert.ok(Number.isInteger(e.year) && e.year <= 2026, e.id);
    if (e.date != null) assert.match(e.date, /^\d{4}-\d{2}-\d{2}$/, e.id);
    if (e.point) {
      assert.ok(Number.isFinite(e.point.lat) && Math.abs(e.point.lat) <= 90, e.id);
      assert.ok(Number.isFinite(e.point.lon) && Math.abs(e.point.lon) <= 180, e.id);
    }
    assert.ok(eventYear(e).length > 0, e.id);
    if (e.anchor) assert.ok(relatedEvents(e).length > 0, `${e.id}: no related events`);
  }
});

test('relation threads are symmetric and meaningful at the cluster level', () => {
  const berlin = events.find(e => e.id === 'berlin');
  const related = new Set(relatedEvents(berlin).map(e => e.id));
  for (const id of ['wwii', 'hiroshima', 'us-declaration', 'bastille', 'un-charter', 'india', 'udhr']) assert.ok(related.has(id), id);
  assert.ok(!related.has('moon-landing'));
  const apollo = new Set(relatedEvents(events.find(e => e.id === 'apollo-launch')).map(e => e.id));
  for (const id of ['moon-landing', 'artemis-ii', 'sputnik', 'gagarin', 'first-flight']) assert.ok(apollo.has(id), id);
  const web = new Set(relatedEvents(events.find(e => e.id === 'web')).map(e => e.id));
  for (const id of ['web-open', 'higgs', 'transistor']) assert.ok(web.has(id), id);
  for (const e of events) assert.ok(!relatedEvents(e).some(o => o.id === e.id));
});

test('the observation origin validates name, latitude, longitude and the fixed edition date', () => {
  assert.equal(validOrigin(DEFAULT_ORIGIN), true);
  for (const patch of [
    {name: ''}, {name: 'x'.repeat(61)}, {lat: 91}, {lat: -91}, {lon: 181}, {lon: -181},
    {date: '2020-01-01'}, {date: '2026-12-09'}, {date: '2026-02-31'},
  ]) assert.equal(validOrigin({...DEFAULT_ORIGIN, ...patch}), false, JSON.stringify(patch));
});

test('projection is deterministic, zoomable and does not mutate the coordinates', () => {
  const c = coordinates(events.find(e => e.id === 'irhoud'), DEFAULT_ORIGIN);
  const before = structuredClone(c), turned = orbitPoint(c.position, view.yaw, view.pitch);
  assert.deepEqual(project(c.position, view), project(c.position, view));
  assert.notDeepEqual(project(c.position, view), project(orbitPoint(c.position, view.yaw + .3, view.pitch), view));
  assert.notDeepEqual(project(c.position, view), project(c.position, {...view, zoom: 1.5}));
  assert.deepEqual(c, before);
  assert.deepEqual(orbitPoint(axisPoint(0), view.yaw, view.pitch), axisPoint(0));
  assert.equal(turned.length, 3);
});

test('anchors get labels and every event gets exactly one pin', () => {
  const fake = {
    id: 'xss', title: '<img src=x onerror=alert(1)>', year: 2026, category: 'science',
    place: 'x', point: {lat: 0, lon: 0}, note: 'n', source: 'https://example.org/', authority: 'a', precision: 'p', threads: ['science'], anchor: true,
  };
  const dirty = drawScene([fake], DEFAULT_ORIGIN, view).svg;
  assert.ok(!dirty.includes('<img'));
  assert.ok(dirty.includes('&lt;img'));

  const scene = drawScene(events, DEFAULT_ORIGIN, view);
  assert.equal(scene.mapped.length, events.length);
  assert.equal((scene.svg.match(/class="event-label/g) || []).length, events.filter(e => e.anchor).length);
  assert.equal((scene.svg.match(/class="(?:geo|time)-pin/g) || []).length, events.length);
  for (const e of events) assert.ok(scene.svg.includes(`data-event="${e.id}"`), e.id);
});

test('the rest dial is faint and the hover dial lives in the event plane', () => {
  const rest = drawScene(events, DEFAULT_ORIGIN, view);
  assert.ok(rest.svg.includes('class="base-dial"'));
  assert.ok(rest.svg.includes('>0</text>'));
  assert.ok(!rest.svg.includes('class="local-dial"'));
  const hover = drawScene(events, DEFAULT_ORIGIN, view, {hovered: 'berlin'});
  assert.ok(!hover.svg.includes('class="base-dial"'));
  assert.ok(hover.svg.includes('class="local-dial" data-event="berlin"'));
});

test('the magnifier copies the scene without duplicating the hover card', () => {
  const scene = drawScene(events, DEFAULT_ORIGIN, view, {hovered: 'berlin', lens: {x: 900, y: 520, scale: 1.9, radius: 140}});
  assert.ok(scene.svg.includes('class="lens-copy"'));
  assert.ok(scene.svg.includes('id="lens-bg"'));
  assert.ok(scene.svg.includes('id="lens-rim"'));
  assert.equal((scene.svg.match(/class="hover-card"/g) || []).length, 1);
});

test('hovering one point dims unrelated annotations and keeps its thread visible', () => {
  const scene = drawScene(events, DEFAULT_ORIGIN, view, {hovered: 'berlin'});
  const opacity = id => scene.svg.match(new RegExp(`<g class="event-label[^"]*" data-event="${id}"[^>]*opacity="([^"]+)"`))?.[1];
  assert.equal(opacity('berlin'), '1');
  assert.equal(opacity('hiroshima'), '1');
  assert.equal(opacity('moon-landing'), '0.2');
  assert.ok(scene.svg.includes('class="hover-card"'));
  assert.match(scene.svg, /相关 \d+ 个事件/);
  assert.equal((scene.svg.match(/class="event-label/g) || []).length, events.filter(e => e.anchor).length);
  assert.equal(scene.hits.length, events.length);
});

test('selecting an event keeps its annotation pressed and exports the same data', () => {
  const scene = drawScene(events, DEFAULT_ORIGIN, view, {selected: 'berlin'});
  assert.ok(scene.svg.includes('data-event="berlin" role="button" tabindex="0" aria-pressed="true"'));
  const svg = exportDrawing(events, DEFAULT_ORIGIN, view);
  assert.ok(svg.startsWith('<svg '));
  assert.ok(svg.endsWith('</svg>'));
  assert.ok(svg.includes('Eveneedle · 以此刻为原点'));
  assert.ok(svg.includes('520 个事件'));
  assert.ok(svg.includes('等大时间盘'));
  assert.equal((svg.match(/class="event-label/g) || []).length, events.filter(e => e.anchor).length);
});

test('age and year labels stay readable at every scale and escape XML', () => {
  assert.equal(ageLabel(0), '0 天');
  assert.equal(ageLabel(.5), '183 天');
  assert.equal(ageLabel(1), '1 年');
  assert.equal(ageLabel(11625.9), '1.16 万年');
  assert.equal(ageLabel(538.8e6), '5.39 亿年');
  assert.equal(eventYear(events.find(e => e.id === 'qin')), '公元前 221 年');
  assert.equal(eventYear(events.find(e => e.id === 'diamond')), '0868-05-11');
  assert.equal(eventYear(events.find(e => e.id === 'big-bang')), '约 138 亿年前');
  assert.equal(escapeXML('<&>'), '&lt;&amp;&gt;');
  assert.equal(clamp(12, 0, 10), 10);
});

test('the committed build artifacts are current, self-contained and include the relation graph', async () => {
  const html = await fs.readFile(path.join(root, 'index.html'), 'utf8');
  const svg = await fs.readFile(path.join(root, 'eveneedle.svg'), 'utf8');
  const json = JSON.parse(await fs.readFile(path.join(root, 'events.json'), 'utf8'));
  assert.ok(html.includes('<title>Eveneedle · 以此刻为原点</title>'));
  assert.ok(!html.includes('/*STYLE*/') && !html.includes('/*SCRIPT*/'));
  assert.ok(html.includes('id="origin-date"'));
  assert.ok(!/<script[^>]+src=/.test(html));
  assert.equal(json.schema, 'eveneedle-events-v1');
  assert.equal(json.origin.date, EDITION_DATE);
  assert.equal(json.events.length, events.length);
  assert.equal(json.events.find(e => e.id === 'berlin').threads.join(','), 'war,rights');
  assert.equal((svg.match(/class="event-label/g) || []).length, events.filter(e => e.anchor).length);
  assert.ok(svg.includes('<metadata>'));
});

test('compact canvas camera stays positive and preserves wide-view projection', () => {
  for (const width of [320,390,520,768,900,1100,1440]) {
    const o=project([0,0,0],{zoom:1},width,800), x=project([1,0,0],{zoom:1},width,800);
    assert.ok(x[0]>o[0], `positive scale at ${width}px`);
    assert.ok(x.every(Number.isFinite));
  }
  const p=project([10,0,0],{zoom:1},1440,1000);
  assert.equal(p[0],720+10*Math.min(920/780,840/760));
});
