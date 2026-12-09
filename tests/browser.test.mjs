// Optional end-to-end smoke test. Requires a local Chrome/Chromium; no external packages.
// Run: npm run test:browser
import assert from 'node:assert/strict';
import {spawn} from 'node:child_process';
import fs from 'node:fs/promises';
import http from 'node:http';
import os from 'node:os';
import path from 'node:path';
import {fileURLToPath} from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const mime = {'.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.json': 'application/json; charset=utf-8', '.svg': 'image/svg+xml; charset=utf-8', '.png': 'image/png'};
const server = http.createServer(async (req, res) => {
  try {
    let name = decodeURIComponent(new URL(req.url, 'http://localhost').pathname);
    if (name.endsWith('/')) name += 'index.html';
    const file = path.resolve(root, '.' + name);
    if (!file.startsWith(root + path.sep)) throw Error('outside root');
    res.setHeader('Content-Type', mime[path.extname(file)] || 'application/octet-stream');
    res.end(await fs.readFile(file));
  } catch {
    res.writeHead(404); res.end();
  }
});
await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
const base = `http://127.0.0.1:${server.address().port}/`;

async function findChrome() {
  const candidates = [process.env.CHROME_PATH, '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', '/usr/bin/google-chrome', '/usr/bin/chromium', '/usr/bin/chromium-browser'];
  for (const candidate of candidates) {
    if (!candidate) continue;
    try { await fs.access(candidate); return candidate; } catch {}
  }
  throw Error('Chrome/Chromium not found; set CHROME_PATH to run this test');
}

const work = await fs.mkdtemp(path.join(os.tmpdir(), 'eveneedle-browser-'));
const profile = path.join(work, 'profile');
const downloads = path.join(work, 'downloads');
await fs.mkdir(downloads, {recursive: true});
const chrome = spawn(await findChrome(), ['--headless=new', '--disable-gpu', '--no-first-run', '--no-default-browser-check', `--user-data-dir=${profile}`, '--remote-debugging-port=0', 'about:blank'], {stdio: 'ignore'});
let port = 0;
for (let i = 0; i < 100 && !port; i++) {
  await new Promise(resolve => setTimeout(resolve, 100));
  try {
    const content = await fs.readFile(path.join(profile, 'DevToolsActivePort'), 'utf8');
    port = Number(content.split(/\r?\n/)[0]);
  } catch {}
}
if (!port) throw Error('Chrome did not expose a DevTools port');
const targets = await (await fetch(`http://127.0.0.1:${port}/json`)).json();
const target = targets.find(t => t.type === 'page');
const ws = new WebSocket(target.webSocketDebuggerUrl);
const errors = [];
let id = 0;
const pending = new Map();
ws.onmessage = event => {
  const message = JSON.parse(event.data);
  if (message.id && pending.has(message.id)) {
    const {resolve, reject} = pending.get(message.id);
    pending.delete(message.id);
    message.error ? reject(Error(JSON.stringify(message.error))) : resolve(message.result);
  }
  if (message.method === 'Runtime.exceptionThrown') errors.push(message.params.exceptionDetails.exception?.description || message.params.exceptionDetails.text);
  if (message.method === 'Log.entryAdded' && message.params.entry.level === 'error') errors.push(message.params.entry.text);
};
await new Promise((resolve, reject) => { ws.onopen = resolve; ws.onerror = reject; });
const send = (method, params = {}) => new Promise((resolve, reject) => {
  const commandId = ++id;
  pending.set(commandId, {resolve, reject});
  ws.send(JSON.stringify({id: commandId, method, params}));
});
const evaluate = async expression => (await send('Runtime.evaluate', {expression, returnByValue: true, awaitPromise: true})).result.value;
const waitFor = async (expression, timeout = 5000) => {
  const started = Date.now();
  while (Date.now() - started < timeout) {
    if (await evaluate(expression)) return;
    await new Promise(resolve => setTimeout(resolve, 100));
  }
  throw Error(`timed out waiting for ${expression}`);
};
const boxOf = selector => evaluate(`(()=>{const r=document.querySelector(${JSON.stringify(selector)}).getBoundingClientRect();return {x:r.x+r.width/2,y:r.y+r.height/2}})()`);
const moveTo = async (selector) => {
  const box = await boxOf(selector);
  await send('Input.dispatchMouseEvent', {type: 'mouseMoved', x: box.x, y: box.y});
};
const click = async selector => {
  const box = await boxOf(selector);
  await send('Input.dispatchMouseEvent', {type: 'mousePressed', x: box.x, y: box.y, button: 'left', buttons: 1, clickCount: 1});
  await send('Input.dispatchMouseEvent', {type: 'mouseReleased', x: box.x, y: box.y, button: 'left', buttons: 0, clickCount: 1});
};
const waitForDownload = async name => {
  for (let i = 0; i < 100; i++) {
    const file = path.join(downloads, name);
    try { const stat = await fs.stat(file); if (stat.size > 0) return file; } catch {}
    await new Promise(resolve => setTimeout(resolve, 100));
  }
  throw Error(`download did not appear: ${name}`);
};

try {
  await send('Runtime.enable');
  await send('Page.enable');
  await send('Log.enable');
  await send('Emulation.setDeviceMetricsOverride', {width: 1600, height: 1200, deviceScaleFactor: 1, mobile: false});
  await send('Page.navigate', {url: `${base}?map=1&t=${Date.now()}`});
  await waitFor("document.querySelectorAll('.row').length === 10000");

  assert.equal(await evaluate("document.querySelector('#sky').tagName"), 'CANVAS');
  assert.equal(await evaluate("document.querySelector('#catalog').classList.contains('open')"), false);
  assert.equal(await evaluate("document.querySelector('#catalog-toggle').getAttribute('aria-expanded')"), 'false');
  assert.ok((await evaluate("document.querySelector('#legend').innerText")).includes('科技 16'));
  assert.ok((await evaluate("document.querySelector('#legend').innerText")).includes('金融 15'));
  const visibleAtOverview = Number(await evaluate("document.querySelector('#sky').dataset.visible"));
  assert.ok(visibleAtOverview < 10000, 'LOD should cull overlapping points at overview');
  await send('Input.dispatchMouseEvent', {type: 'mouseWheel', x: 800, y: 600, deltaX: 0, deltaY: -500});
  await new Promise(resolve => setTimeout(resolve, 300));
  const visibleZoomed = Number(await evaluate("document.querySelector('#sky').dataset.visible"));
  assert.ok(visibleZoomed > visibleAtOverview, 'zooming in should reveal more points');
  await evaluate("document.querySelector('#reset').click()");
  console.log('PASS initial render: 10000 events, LOD culling, catalog collapsed');

  await evaluate("document.querySelector('#catalog-toggle').click()");
  await waitFor("document.querySelector('#catalog').classList.contains('open')");
  assert.equal(await evaluate("document.querySelectorAll('.row').length"), 10000);
  console.log('PASS catalog opens with all 10000 rows');

  await evaluate("document.querySelector('.row').dispatchEvent(new MouseEvent('mouseenter',{bubbles:true}))");
  await new Promise(resolve => setTimeout(resolve, 300));
  assert.equal(await evaluate("document.querySelector('#card').classList.contains('on')"), true);
  assert.ok((await evaluate("document.querySelector('#card').innerText")).includes('宇宙大爆炸'));
  const bounds = await evaluate(`(()=>{const c=document.querySelector('#card').getBoundingClientRect(),s=document.querySelector('.stage').getBoundingClientRect(),a=document.querySelector('#catalog').getBoundingClientRect();return {inside:c.right<=s.right&&c.left>=s.left&&c.bottom<=s.bottom&&c.top>=s.top,leftOfCatalog:c.right<=a.left||c.left>=a.right}})()`);
  assert.ok(bounds.inside && bounds.leftOfCatalog);
  console.log('PASS hover card stays inside the viewport and clear of the catalog');

  await evaluate("document.querySelector('.row').click()");
  await waitFor("document.querySelector('#card').classList.contains('pinned')");
  assert.equal(await evaluate("document.querySelector('#sky').dataset.focus"), 'big-bang');
  assert.ok(Number(await evaluate("document.querySelector('#sky').dataset.related")) >= 0);
  await send('Input.dispatchMouseEvent', {type: 'mouseMoved', x: 100, y: 100});
  await new Promise(resolve => setTimeout(resolve, 200));
  assert.equal(await evaluate("document.querySelector('#card').classList.contains('on')"), true);
  await evaluate("document.querySelector('#card-close').click()");
  assert.equal(await evaluate("document.querySelector('#card').classList.contains('on')"), false);
  console.log('PASS click pins the card, keeps it after pointer leaves, and close clears it');

  await evaluate("document.querySelector('#catalog-close').click()");
  await waitFor("!document.querySelector('#catalog').classList.contains('open')");
  await evaluate("document.querySelector('#origin-tag').click()");
  assert.equal(await evaluate("document.querySelector('#origin-dialog').open"), true);
  assert.equal(await evaluate("document.querySelector('#origin-preset').options.length"), 9);
  await evaluate("document.querySelector('#origin-cancel').click()");
  assert.equal(await evaluate("document.querySelector('#origin-dialog').open"), false);
  console.log('PASS editable origin dialog');

  await evaluate("document.querySelector('#field-toggle').click()");
  await waitFor("document.body.classList.contains('field-mode')");
  await waitFor("Number(document.querySelector('#field-sky').dataset.visible) > 0");
  const fieldVisible = Number(await evaluate("document.querySelector('#field-sky').dataset.visible"));
  assert.ok(fieldVisible > 0 && fieldVisible < 10000);
  const yawBefore = await evaluate("document.querySelector('#field-sky').dataset.yaw");
  await send('Input.dispatchMouseEvent', {type: 'mousePressed', x: 800, y: 600, button: 'left', buttons: 1, clickCount: 1});
  await send('Input.dispatchMouseEvent', {type: 'mouseMoved', x: 900, y: 600, buttons: 1});
  await send('Input.dispatchMouseEvent', {type: 'mouseReleased', x: 900, y: 600, button: 'left', buttons: 0, clickCount: 1});
  await new Promise(resolve => setTimeout(resolve, 300));
  assert.notEqual(await evaluate("document.querySelector('#field-sky').dataset.yaw"), yawBefore);
  const point = await evaluate("(()=>{const p=window.__fieldVisible.find(q=>q.x>300&&q.x<1200&&q.y>200&&q.y<900);return p&&{x:p.x,y:p.y}})()");
  if (point) {
    await send('Input.dispatchMouseEvent', {type: 'mousePressed', x: point.x, y: point.y, button: 'left', buttons: 1, clickCount: 1});
    await send('Input.dispatchMouseEvent', {type: 'mouseReleased', x: point.x, y: point.y, button: 'left', buttons: 0, clickCount: 1});
    await new Promise(resolve => setTimeout(resolve, 200));
    assert.equal(await evaluate("document.querySelector('#field-card').classList.contains('on')"), true);
  }
  await evaluate("document.querySelector('#field-exit').click()");
  await waitFor("!document.body.classList.contains('field-mode')");
  console.log('PASS first-person field mode, look and event lock');

  await send('Page.navigate', {url: `${base}?t=${Date.now()}`});
  await waitFor("document.body.classList.contains('field-mode')");
  assert.equal(await evaluate("document.querySelector('#field-sky').dataset.visible") !== undefined, true);
  console.log('PASS root URL opens directly in FIELD');

  await send('Input.dispatchMouseEvent', {type: 'mousePressed', x: 800, y: 700, button: 'left', buttons: 1, clickCount: 1});
  await send('Input.dispatchMouseEvent', {type: 'mouseMoved', x: 950, y: 760, buttons: 1});
  await send('Input.dispatchMouseEvent', {type: 'mouseReleased', x: 950, y: 760, button: 'left', buttons: 0, clickCount: 1});
  await new Promise(resolve => setTimeout(resolve, 300));
  assert.deepEqual(errors, []);
  console.log('PASS drag, no uncaught page or console errors');

} finally {
  try { await send('Browser.close'); } catch {}
  ws.close();
  chrome.kill('SIGTERM');
  await new Promise(resolve => server.close(resolve));
  await fs.rm(work, {recursive: true, force: true});
}
