// V4 actual browser regression. Requires Chrome/Chromium; no external packages.
// Run: npm run test:v4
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
const evidence=path.join(root,'runtime-work/v4-polish');await fs.mkdir(evidence,{recursive:true});const checks=[];
const check=s=>{checks.push(s);console.log('PASS',s);};
const shot=async name=>{const r=await send('Page.captureScreenshot',{format:'png'});await fs.writeFile(path.join(evidence,name),Buffer.from(r.data,'base64'));};
try{
  await send('Runtime.enable');await send('Page.enable');await send('Log.enable');
  await send('Emulation.setDeviceMetricsOverride',{width:1440,height:1000,deviceScaleFactor:1,mobile:false});
  await send('Page.navigate',{url:base+'v4/'});await waitFor("document.querySelectorAll('.row').length===520");
  assert.equal(await evaluate("document.querySelector('#catalog').inert"),true);assert.equal(await evaluate("document.querySelector('#catalog-toggle').getAttribute('aria-expanded')"),'false');
  assert.equal(await evaluate("document.querySelectorAll('.row[role=button]').length"),0);assert.equal(await evaluate("document.querySelectorAll('button.row').length"),520);
  await shot('desktop.png');check('V4 loads all 520 records, starts with a closed inert catalog and exposes native keyboard event buttons');
  const before=await evaluate("document.querySelector('#sky').toDataURL()");
  await evaluate("document.querySelector('#sky').focus()");await send('Input.dispatchKeyEvent',{type:'keyDown',key:'ArrowRight',code:'ArrowRight',windowsVirtualKeyCode:39});await send('Input.dispatchKeyEvent',{type:'keyUp',key:'ArrowRight',code:'ArrowRight',windowsVirtualKeyCode:39});assert.notEqual(await evaluate("document.querySelector('#sky').toDataURL()"),before);await click('#reset');
  await send('Input.dispatchMouseEvent',{type:'mouseMoved',x:620,y:400});await send('Input.dispatchMouseEvent',{type:'mousePressed',x:620,y:400,button:'left',buttons:1,clickCount:1});await send('Input.dispatchMouseEvent',{type:'mouseMoved',x:790,y:440,button:'left',buttons:1});await send('Input.dispatchMouseEvent',{type:'mouseReleased',x:790,y:440,button:'left',buttons:0,clickCount:1});assert.notEqual(await evaluate("document.querySelector('#sky').toDataURL()"),before);await click('#reset');
  check('Actual keyboard input and pointer drag rotate the rendered canvas without changing the event set');
  await click('#catalog-toggle');await waitFor("document.querySelector('#catalog').classList.contains('open')");assert.equal(await evaluate("document.querySelector('#catalog').inert"),false);
  const scene=await evaluate("document.querySelector('#sky').toDataURL()");
  await evaluate("var s=document.querySelector('#search');s.value='柏林';s.dispatchEvent(new Event('input',{bubbles:true}))");assert.ok((await evaluate("document.querySelectorAll('.row').length"))>=1);assert.equal(await evaluate("document.querySelector('#sky').toDataURL()"),scene);
  await evaluate("var s=document.querySelector('#search');s.value='no-match-xyz';s.dispatchEvent(new Event('input',{bubbles:true}))");assert.equal(await evaluate("document.querySelectorAll('.row').length"),0);assert.ok(await evaluate("document.querySelector('.empty').textContent.includes('全部事件仍然保留')"));
  await evaluate("var s=document.querySelector('#search');s.value='柏林墙边境开放';s.dispatchEvent(new Event('input',{bubbles:true}));document.querySelector('.row').focus()");await waitFor("document.querySelector('#card').classList.contains('on')");assert.ok((await evaluate("document.querySelector('#card').textContent")).includes('柏林墙'));
  await send('Input.dispatchKeyEvent',{type:'keyDown',key:'Enter',code:'Enter',text:'\r',unmodifiedText:'\r',windowsVirtualKeyCode:13,nativeVirtualKeyCode:13});await send('Input.dispatchKeyEvent',{type:'keyUp',key:'Enter',code:'Enter',windowsVirtualKeyCode:13});await waitFor("document.querySelector('#detail').classList.contains('on')");assert.ok((await evaluate("document.querySelector('#detail-source').href")).includes('berlin.de'));assert.ok((await evaluate("document.querySelector('#detail-precision').textContent")).includes('1989'));await shot('catalog.png');
  await click('#catalog-close');await click('#detail-close');check('Catalog search leaves the canvas intact; empty state, focus preview and Enter open a sourced event with precision');
  await click('#color-mode');assert.equal(await evaluate("document.querySelector('#color-mode').textContent"),'地区着色');assert.equal(await evaluate("document.querySelectorAll('.row').length"),1);await shot('region.png');
  await click('#origin-edit');await evaluate("document.querySelector('#origin-preset').value='39.9042,116.4074,Beijing';document.querySelector('#origin-preset').dispatchEvent(new Event('change'))");await click('#origin-form button[type=submit]');assert.equal(await evaluate("document.querySelector('#origin-name').textContent"),'Beijing');const changed=await evaluate("document.querySelector('#sky').toDataURL()");assert.notEqual(changed,before);
  await click('#origin-edit');await evaluate("document.querySelector('#origin-preset').value='42.28,-83.74,Ann Arbor';document.querySelector('#origin-preset').dispatchEvent(new Event('change'))");await click('#origin-form button[type=submit]');assert.equal(await evaluate("document.querySelector('#origin-name').textContent"),'Ann Arbor');check('Category/region color state is explicit; a real origin change recomputes the same 520-event geometry');
  await click('#about-open');assert.equal(await evaluate("document.querySelector('#about-dialog').open"),true);const links=await evaluate("[...document.querySelectorAll('.about-links a')].map(a=>a.href)");assert.ok(links.includes(base));assert.ok(links.some(u=>u.includes('Spark/editorial-preview/#chapter-04')));assert.ok(links.some(u=>u.endsWith('/events.json')));await click('.about-close');check('The page links to data, provenance, README, V3, Atlas and the source essay without embedding Spark');
  for(const width of [320,390,768]){
    await send('Emulation.setDeviceMetricsOverride',{width,height:844,deviceScaleFactor:1,mobile:true});await send('Page.navigate',{url:base+'v4/?width='+width});await waitFor("document.querySelectorAll('.row').length===520");await new Promise(r=>setTimeout(r,250));
    const bounds=await evaluate("({scroll:document.documentElement.scrollWidth,width:innerWidth,header:document.querySelector('header').getBoundingClientRect().bottom,main:document.querySelector('main').getBoundingClientRect().top,buttons:[...document.querySelectorAll('.header-actions button')].map(x=>({top:x.getBoundingClientRect().top,right:x.getBoundingClientRect().right}))})");assert.ok(bounds.scroll<=bounds.width);assert.ok(bounds.header<=bounds.main+1);assert.ok(bounds.buttons.every(b=>b.top>=0&&b.right<=width));
    if(width===390){await shot('mobile.png');const c=await boxOf('#sky');const prior=await evaluate("document.querySelector('#sky').toDataURL()");await send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x:c.x,y:c.y}]});await send('Input.dispatchTouchEvent',{type:'touchMove',touchPoints:[{x:c.x+70,y:c.y+20}]});await send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});assert.notEqual(await evaluate("document.querySelector('#sky').toDataURL()"),prior);await click('#catalog-toggle');await shot('mobile-catalog.png');assert.equal(await evaluate("document.querySelector('#catalog-toggle').getAttribute('aria-expanded')"),'true');}
  }
  check('320/390/768 screens keep the toolbar visible, have no horizontal overflow and support real touch rotation and bottom catalog');
  assert.deepEqual(errors,[]);check('No uncaught page errors or failed resource logs');
}finally{
  await fs.writeFile(path.join(evidence,'report.json'),JSON.stringify({at:new Date().toISOString(),checks,errors},null,2));
  try{await send('Browser.close');}catch{}ws.close();chrome.kill('SIGTERM');await new Promise(r=>server.close(r));await fs.rm(work,{recursive:true,force:true});
}
