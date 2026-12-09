import fs from 'node:fs/promises';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {events} from '../src/events.js';
import {DEFAULT_ORIGIN} from '../src/model.js';
import {exportDrawing} from '../src/drawing.js';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const read = name => fs.readFile(path.join(root, name), 'utf8');
const modules = await Promise.all(['src/extras.js', 'src/textbook.js', 'src/contemporary.js', 'src/events.js', 'src/model.js', 'src/drawing.js', 'src/app.js'].map(read));

// The page is deliberately one self-contained HTML file. Strip module syntax so the
// four source modules can be concatenated in dependency order. Import aliases are not
// supported by this tiny bundler; keep imports unaliased in src/.
const js = modules.map(m => m.replace(/^import[\s\S]*?from\s+['"][^'"]+['"];?\r?\n/gm, '').replace(/^export /gm, '')).join('\n');
if (/(^|\n)\s*(import|export)\s/.test(js)) throw Error('bundler left module syntax behind; keep src/ imports unaliased and flat');
try { new Function(js); } catch (err) { throw Error(`bundled JavaScript does not parse: ${err.message}`); }
if (new Set(events.map(e => e.id)).size !== events.length) throw Error('event ids must be unique');

const style = await read('src/style.css');
const page = await read('src/page.html');
if (!page.includes('/*STYLE*/') || !page.includes('/*SCRIPT*/')) throw Error('src/page.html is missing a build placeholder');
const html = page.replace('/*STYLE*/', style).replace('/*SCRIPT*/', js.replace(/<\/script/gi, '<\\/script'));

await fs.writeFile(path.join(root, 'index.html'), html);
await fs.writeFile(path.join(root, 'eveneedle.svg'), exportDrawing(events, DEFAULT_ORIGIN, {yaw: 1.05, pitch: -.1, zoom: 1, panX: 0, panY: 0}));
await fs.writeFile(path.join(root, 'events.json'), JSON.stringify({schema: 'eveneedle-events-v1', origin: DEFAULT_ORIGIN, events}, null, 2) + '\n');
console.log(`Built standalone index.html + eveneedle.svg + events.json (${events.length} simultaneous events; no external runtime dependencies)`);
