import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {
  DEFAULT_ORIGIN, EDITION_DATE, EARTH_RADIUS_KM, MAX_DISTANCE_KM, MAX_AGE,
  WORLD_RADIUS, WORLD_HEIGHT, ageLabel, coordinates, distanceRadius, escapeXML,
  eventYear, geography, lookback, project, timeHeight, validOrigin,
} from '../src/model.js';
import {events} from '../src/events.js';
import {drawScene, exportDrawing} from '../src/drawing.js';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const view = {yaw: -.45, pitch: .38, zoom: 1, panX: 0, panY: 0};
const near = (a, b, eps = 1e-9) => assert.ok(Math.abs(a - b) < eps, `${a} != ${b}`);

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
  const berlin = {lat: 52.55, lon: 13.40};
  const a = geography(DEFAULT_ORIGIN, berlin);
  const b = geography(berlin, DEFAULT_ORIGIN);
  near(a.distance, b.distance);
  assert.ok(a.bearing >= 0 && a.bearing < 360);
  assert.ok(b.bearing >= 0 && b.bearing < 360);
  const antipode = {lat: -DEFAULT_ORIGIN.lat, lon: DEFAULT_ORIGIN.lon + 180};
  const across = geography(DEFAULT_ORIGIN, antipode);
  near(across.distance, MAX_DISTANCE_KM);
  assert.equal(across.bearing, null);
});

test('radius is distance, height is time, and the two axes stay independent', () => {
  assert.equal(distanceRadius(0), 0);
  near(distanceRadius(MAX_DISTANCE_KM), WORLD_RADIUS);
  assert.equal(timeHeight(0), 0);
  near(timeHeight(MAX_AGE), WORLD_HEIGHT);

  const old = {id: 'old', year: 1800, point: {lat: 40, lon: 10}};
  const recent = {...old, id: 'recent', year: 2020};
  const far = {...old, id: 'far', point: {lat: -20, lon: 10}};
  const a = coordinates(old, DEFAULT_ORIGIN), b = coordinates(recent, DEFAULT_ORIGIN), c = coordinates(far, DEFAULT_ORIGIN);
  near(a.r, b.r); near(a.distance, b.distance); assert.notEqual(a.height, b.height);
  assert.notEqual(a.r, c.r); near(a.height, c.height);
  assert.ok(a.position.every(Number.isFinite));
  assert.ok(a.distance >= 0 && a.distance <= MAX_DISTANCE_KM);
  assert.ok(a.bearing >= 0 && a.bearing < 360);
});

test('cosmic, global and extra-terrestrial records only register time', () => {
  for (const id of ['big-bang', 'recombination', 'oxygen', 'moon-landing', 'hgp', 'wwii', 'watt']) {
    const event = events.find(e => e.id === id);
    const c = coordinates(event, DEFAULT_ORIGIN);
    assert.equal(c.located, false, id);
    assert.equal(c.position, null, id);
    assert.equal(c.future, false, id);
    assert.ok(Number.isFinite(c.height), id);
  }
});

test('every curated record is dated, traceable, spatially valid and inside the edition', () => {
  assert.equal(events.length, 51);
  assert.equal(new Set(events.map(e => e.id)).size, events.length);
  for (const e of events) {
    for (const key of ['id', 'title', 'category', 'place', 'note', 'source', 'authority', 'precision']) {
      assert.ok(typeof e[key] === 'string' && e[key].trim(), `${e.id}: ${key}`);
    }
    assert.ok(['cosmos', 'earth', 'culture', 'history', 'science', 'personal'].includes(e.category), e.id);
    const timeKeys = ['age', 'year', 'date'].filter(k => e[k] != null);
    assert.equal(timeKeys.length, 1, `${e.id}: exactly one time field`);
    assert.equal(new URL(e.source).protocol, 'https:', e.id);
    assert.ok(lookback(e, EDITION_DATE) >= 0, `${e.id}: not after edition`);
    if (e.age != null) assert.ok(e.age > 0 && e.age <= MAX_AGE, e.id);
    if (e.year != null) assert.ok(Number.isInteger(e.year) && e.year <= 2026, e.id);
    if (e.date != null) {
      assert.match(e.date, /^\d{4}-\d{2}-\d{2}$/, e.id);
      assert.equal(new Date(e.date + 'T00:00:00Z').toISOString().slice(0, 10), e.date, e.id);
      assert.ok(e.date <= EDITION_DATE, e.id);
    }
    if (e.point) {
      assert.ok(Number.isFinite(e.point.lat) && Math.abs(e.point.lat) <= 90, e.id);
      assert.ok(Number.isFinite(e.point.lon) && Math.abs(e.point.lon) <= 180, e.id);
    }
    assert.ok(eventYear(e).length > 0, e.id);
  }
});

test('the observation origin validates dates and coordinates', () => {
  assert.equal(validOrigin(DEFAULT_ORIGIN), true);
  assert.equal(validOrigin({...DEFAULT_ORIGIN, date: '1900-01-01'}), true);
  assert.equal(validOrigin({...DEFAULT_ORIGIN, date: EDITION_DATE}), true);
  for (const patch of [
    {name: ''}, {name: 'x'.repeat(61)}, {lat: 91}, {lat: -91}, {lon: 181}, {lon: -181},
    {date: '2026-02-31'}, {date: '2026-12-09'}, {date: '1899-12-31'}, {date: '2026-1-1'}, {date: 'nope'},
  ]) assert.equal(validOrigin({...DEFAULT_ORIGIN, ...patch}), false, JSON.stringify(patch));
});

test('projection is deterministic, view-only and responds to yaw, pitch and zoom', () => {
  const c = coordinates(events.find(e => e.id === 'irhoud'), DEFAULT_ORIGIN);
  const before = structuredClone(c);
  assert.deepEqual(project(c.position, view), project(c.position, view));
  assert.notDeepEqual(project(c.position, view), project(c.position, {...view, yaw: view.yaw + 1}));
  assert.notDeepEqual(project(c.position, view), project(c.position, {...view, pitch: view.pitch + .3}));
  assert.notDeepEqual(project(c.position, view), project(c.position, {...view, zoom: 1.5}));
  assert.deepEqual(c, before);
});

test('labels are escaped and every event gets exactly one label and one pin', () => {
  const fake = {
    id: 'xss', title: '<img src=x onerror=alert(1)>', year: 2026, category: 'science',
    place: 'x', point: {lat: 0, lon: 0}, note: 'n', source: 'https://example.org/', authority: 'a', precision: 'p',
  };
  const dirty = drawScene([fake], {...DEFAULT_ORIGIN}, view).svg;
  assert.ok(!dirty.includes('<img'));
  assert.ok(dirty.includes('&lt;img'));

  const scene = drawScene(events, DEFAULT_ORIGIN, view);
  assert.equal(scene.hidden, 0);
  assert.equal(scene.mapped.length, events.length);
  assert.equal((scene.svg.match(/class="event-label"/g) || []).length, events.length);
  const pins = (scene.svg.match(/class="(?:geo|time)-pin"/g) || []).length;
  assert.equal(pins, events.length);
  for (const e of events) assert.ok(scene.svg.includes(`data-event="${e.id}"`), e.id);
});

test('changing the observation date hides only the not-yet-happened events', () => {
  const early = {name: 'Ann Arbor', lat: 42.28, lon: -83.74, date: '2020-01-01'};
  const scene = drawScene(events, early, view);
  assert.ok(scene.hidden > 0);
  assert.equal(scene.mapped.length + scene.hidden, events.length);
  assert.ok(!scene.svg.includes('data-event="artemis-ii"'));
  assert.ok(!scene.svg.includes('data-event="covid"'));
  assert.ok(scene.svg.includes('data-event="ligo"'));
  const later = drawScene(events, {...early, date: '2026-12-08'}, view);
  assert.equal(later.hidden, 0);
});

test('age and year labels stay readable at every scale', () => {
  assert.equal(ageLabel(0), '0 天');
  assert.equal(ageLabel(0.5), '183 天');
  assert.equal(ageLabel(1), '1 年');
  assert.equal(ageLabel(11625.9), '1.16 万年');
  assert.equal(ageLabel(538.8e6), '5.39 亿年');
  assert.equal(eventYear(events.find(e => e.id === 'qin')), '公元前 221 年');
  assert.equal(eventYear(events.find(e => e.id === 'diamond')), '0868-05-11');
  assert.equal(eventYear(events.find(e => e.id === 'big-bang')), '约 138 亿年前');
});

test('the static export carries the same data and an accessible fallback', () => {
  const svg = exportDrawing(events, DEFAULT_ORIGIN, view);
  assert.ok(svg.startsWith('<svg '));
  assert.ok(svg.endsWith('</svg>'));
  assert.ok(svg.includes('Eveneedle · 以此刻为原点'));
  assert.ok(svg.includes('51 个事件同时呈现'));
  assert.ok(svg.includes('<metadata>'));
  assert.equal((svg.match(/class="event-label"/g) || []).length, events.length);
});

test('the committed build artifacts are current and self-contained', async () => {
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
  assert.equal((svg.match(/class="event-label"/g) || []).length, events.length);
  assert.ok(escapeXML('<&>').includes('&lt;'));
});
