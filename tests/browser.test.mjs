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
const click = async selector => {
  const box = await evaluate(`(()=>{const r=document.querySelector(${JSON.stringify(selector)}).getBoundingClientRect();return {x:r.x+r.width/2,y:r.y+r.height/2}})()`);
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
  await send('Browser.setDownloadBehavior', {behavior: 'allow', downloadPath: downloads, eventsEnabled: true});
  await send('Emulation.setDeviceMetricsOverride', {width: 1600, height: 1200, deviceScaleFactor: 1, mobile: false});
  await send('Page.navigate', {url: `${base}?t=${Date.now()}`});
  await waitFor("document.querySelectorAll('#drawing .event-label').length === 51");

  assert.equal(await evaluate("document.querySelectorAll('#drawing .geo-pin, #drawing .time-pin').length"), 51);
  assert.equal(await evaluate("document.querySelector('#event-count').textContent"), '51 个事件 · 全部同时呈现');
  assert.equal(await evaluate("document.querySelector('#origin-date').textContent"), '2026-12-08');
  console.log('PASS initial render: 51 labels, 51 pins, edition date');

  await evaluate("document.querySelector('#origin-open').click()");
  assert.equal(await evaluate("document.querySelector('#origin-panel').hidden"), false);
  await evaluate("document.querySelector('#origin-form [name=date]').value='2020-01-01'");
  await evaluate("document.querySelector('#origin-form').requestSubmit()");
  await waitFor("document.querySelector('#drawing').dataset.hidden === '2'");
  assert.ok((await evaluate("document.querySelector('#event-count').textContent")).includes('2 个在所选日期之后'));
  assert.ok(!(await evaluate("document.querySelector('#drawing').innerHTML")).includes('data-event="artemis-ii"'));
  await evaluate("document.querySelector('#origin-reset').click()");
  await waitFor("document.querySelector('#drawing').dataset.hidden === '0'");
  assert.equal(await evaluate("document.querySelector('#origin-date').textContent"), '2026-12-08');
  console.log('PASS origin date changes the set and reset restores all events');

  await click('.event-label[data-event=berlin] rect');
  await waitFor("document.querySelector('#detail').hidden === false");
  assert.equal(await evaluate("document.querySelector('#detail-title').textContent"), '柏林墙边境开放');
  assert.ok((await evaluate("document.querySelector('#detail-values').textContent")).includes('6,831'));
  await evaluate("document.querySelector('#detail-close').click()");
  assert.equal(await evaluate("document.querySelector('#detail').hidden"), true);
  console.log('PASS label click opens the sourced event detail');

  const beforeYaw = await evaluate("document.querySelector('#drawing').dataset.yaw");
  await evaluate("document.querySelector('#drawing').focus()");
  await send('Input.dispatchKeyEvent', {type: 'keyDown', key: 'ArrowRight', code: 'ArrowRight', windowsVirtualKeyCode: 39, nativeVirtualKeyCode: 39});
  await send('Input.dispatchKeyEvent', {type: 'keyUp', key: 'ArrowRight', code: 'ArrowRight', windowsVirtualKeyCode: 39, nativeVirtualKeyCode: 39});
  assert.notEqual(await evaluate("document.querySelector('#drawing').dataset.yaw"), beforeYaw);
  console.log('PASS keyboard rotation changes the projection');

  await evaluate("document.querySelector('#svg-export').click()");
  const svgFile = await waitForDownload('eveneedle.svg');
  const svg = await fs.readFile(svgFile, 'utf8');
  assert.ok(svg.startsWith('<svg '));
  assert.ok(svg.includes('class="event-label"'));
  await evaluate("document.querySelector('#png-export').click()");
  const pngFile = await waitForDownload('eveneedle.png');
  const png = await fs.readFile(pngFile);
  assert.equal(png.readUInt32BE(0), 0x89504e47);
  assert.equal(png.readUInt32BE(16), 3600);
  assert.equal(png.readUInt32BE(20), 2880);
  console.log('PASS SVG and 3600×2880 PNG exports are real files');

  await send('Emulation.setDeviceMetricsOverride', {width: 390, height: 844, deviceScaleFactor: 1, mobile: true});
  await send('Page.navigate', {url: `${base}?mobile=${Date.now()}`});
  await waitFor("document.querySelectorAll('#drawing .event-label').length === 51");
  assert.ok((await evaluate("document.querySelector('#origin-open').getBoundingClientRect().right")) <= 390);
  assert.notEqual(await evaluate("getComputedStyle(document.querySelector('#scroll-right')).display"), 'none');
  const scrolled = await evaluate("document.querySelector('.drawing-scroll').scrollLeft");
  assert.ok(scrolled > 0, 'mobile starts centered on the chart');
  await evaluate("document.querySelector('#scroll-right').click()");
  await new Promise(resolve => setTimeout(resolve, 600));
  assert.ok((await evaluate("document.querySelector('.drawing-scroll').scrollLeft")) > scrolled);
  console.log('PASS mobile header, centered chart and pan controls');

  assert.deepEqual(errors, []);
  console.log('PASS no uncaught page or console errors');
} finally {
  try { await send('Browser.close'); } catch {}
  ws.close();
  chrome.kill('SIGTERM');
  await new Promise(resolve => server.close(resolve));
  await fs.rm(work, {recursive: true, force: true});
}
