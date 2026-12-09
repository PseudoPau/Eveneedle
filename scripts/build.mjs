import fs from 'node:fs/promises';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {events} from '../src/events.js';
import {DEFAULT_ORIGIN} from '../src/model.js';
import {exportDrawing} from '../src/drawing.js';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const read = name => fs.readFile(path.join(root, name), 'utf8');
if (new Set(events.map(e => e.id)).size !== events.length) throw Error('event ids must be unique');

// The public page is the V4 dark starfield shell. It reads events.json and the
// projection model directly; only the data and static SVG are generated here.
const html = await read('src/v4.html');
await fs.writeFile(path.join(root, 'index.html'), html);
await fs.writeFile(path.join(root, 'eveneedle.svg'), exportDrawing(events, DEFAULT_ORIGIN, {yaw: 1.05, pitch: -.1, zoom: 1, panX: 0, panY: 0}));
await fs.writeFile(path.join(root, 'events.json'), JSON.stringify({schema: 'eveneedle-events-v1', origin: DEFAULT_ORIGIN, events}, null, 2) + '\n');
console.log(`Built V4 index.html + eveneedle.svg + events.json (${events.length} simultaneous events; external data/model)`);
