import fs from 'node:fs/promises';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {events} from '../src/events.js';
import {DEFAULT_ORIGIN} from '../src/model.js';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const read = name => fs.readFile(path.join(root, name), 'utf8');
if (new Set(events.map(e => e.id)).size !== events.length) throw Error('event ids must be unique');

const html = await read('src/v4.html');
await fs.writeFile(path.join(root, 'index.html'), html);
await fs.writeFile(path.join(root, 'events.json'), JSON.stringify({schema: 'eveneedle-events-v1', origin: DEFAULT_ORIGIN, events}, null, 2) + '\n');
console.log(`Built index.html + events.json (${events.length} events)`);
