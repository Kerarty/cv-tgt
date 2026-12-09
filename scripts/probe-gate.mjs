// Interaction test: does the gate switch and the artefact selector really
// change what a visitor sees? Runs against the built export.
import { spawn } from 'node:child_process';
import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { extname, join, resolve } from 'node:path';
import { existsSync, statSync } from 'node:fs';
import { tmpdir } from 'node:os';

const root = resolve(process.cwd());
const dist = resolve(root, 'out');
const port = 8488;
const TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.woff2': 'font/woff2',
  '.svg': 'image/svg+xml',
};

const server = createServer(async (req, res) => {
  const c = decodeURIComponent((req.url || '/').split('?')[0]);
  let p = join(dist, c === '/' ? 'index.html' : c);
  if (existsSync(p) && statSync(p).isDirectory()) p = join(p, 'index.html');
  if (!existsSync(p) && existsSync(join(p, 'index.html'))) p = join(p, 'index.html');
  if (!existsSync(p)) {
    res.writeHead(404).end('nf');
    return;
  }
  res.writeHead(200, { 'content-type': TYPES[extname(p)] || 'application/octet-stream' });
  res.end(await readFile(p));
});
await new Promise((r) => server.listen(port, '127.0.0.1', r));
const url = `http://127.0.0.1:${port}/`;

const browser = [
  'C:/Program Files/Google/Chrome/Application/chrome.exe',
  'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe',
].find((b) => existsSync(b));

const child = spawn(
  browser,
  [
    '--headless=new',
    '--disable-gpu',
    '--no-first-run',
    '--remote-debugging-port=0',
    `--user-data-dir=${join(tmpdir(), 'p3-' + process.pid)}`,
    '--window-size=1440,900',
    url,
  ],
  { stdio: ['ignore', 'ignore', 'pipe'] },
);

const wsUrl = await new Promise((res, rej) => {
  let b = '';
  child.stderr.on('data', (d) => {
    b += String(d);
    const m = b.match(/ws:\/\/[^\s]+/);
    if (m) res(m[0]);
  });
  setTimeout(() => rej(new Error('timeout')), 15000);
});
const base = wsUrl.replace(/^ws:\/\//, 'http://').replace(/\/devtools\/browser\/.*$/, '');
let page;
for (let i = 0; i < 40 && !page; i += 1) {
  try {
    const l = await (await fetch(`${base}/json/list`)).json();
    page = l.find((p) => p.type === 'page');
  } catch {
    /* not up */
  }
  if (!page) await new Promise((r) => setTimeout(r, 250));
}

const ws = new WebSocket(page.webSocketDebuggerUrl);
await new Promise((r, j) => {
  ws.onopen = r;
  ws.onerror = j;
});
let id = 0;
const pend = new Map();
ws.onmessage = (e) => {
  const m = JSON.parse(String(e.data));
  if (m.id && pend.has(m.id)) {
    const p = pend.get(m.id);
    pend.delete(m.id);
    m.error ? p.reject(new Error(m.error.message)) : p.resolve(m.result);
  }
};
const send = (method, params = {}) =>
  new Promise((resolve, reject) => {
    const mid = ++id;
    pend.set(mid, { resolve, reject });
    ws.send(JSON.stringify({ id: mid, method, params }));
  });

await send('Page.enable');
await send('Runtime.enable');
await new Promise((r) => setTimeout(r, 900));
const ev = async (expr) => {
  const r = await send('Runtime.evaluate', { expression: expr, returnByValue: true, awaitPromise: true });
  return r.result.value;
};

const clickTab = (name) =>
  ev(`(()=>{const b=[...document.querySelectorAll('button')].find(x=>x.innerText.trim()===${JSON.stringify(name)});b&&b.click();return !!b})()`);

const out = {};

await clickTab('Гейт');
await new Promise((r) => setTimeout(r, 300));

out.metaBuild = await ev(`(()=>({
  arts: [...document.querySelectorAll('[aria-pressed]')].map(b=>({f:b.innerText.split('\\n')[0], on:b.getAttribute('aria-pressed')})),
  fails: document.querySelectorAll('li[data-state=fail]').length,
  verdict: document.querySelector('[class*=verdictTitle]')?.innerText,
  summary: document.querySelector('[class*=summary]')?.innerText.replace(/\\n/g,' ')
}))()`);

await ev(`(()=>{const b=[...document.querySelectorAll('[aria-pressed]')].find(x=>x.innerText.includes('mraid.html'));b.click();return true})()`);
await new Promise((r) => setTimeout(r, 300));

out.mraidBuild = await ev(`(()=>({
  arts: [...document.querySelectorAll('[aria-pressed]')].map(b=>({f:b.innerText.split('\\n')[0], on:b.getAttribute('aria-pressed')})),
  fails: document.querySelectorAll('li[data-state=fail]').length,
  verdict: document.querySelector('[class*=verdictTitle]')?.innerText,
  summary: document.querySelector('[class*=summary]')?.innerText.replace(/\\n/g,' ')
}))()`);

await ev(`(()=>{document.querySelector('[role=switch]').click();return true})()`);
await new Promise((r) => setTimeout(r, 250));

out.switchedOff = await ev(`(()=>({
  checked: document.querySelector('[role=switch]').getAttribute('aria-checked'),
  verdict: document.querySelector('[class*=verdictTitle]')?.innerText,
  body: document.querySelector('[class*=verdictBody]')?.innerText,
  notChecked: document.querySelectorAll('[class*=muted]').length
}))()`);

// keyboard: palette opens on Ctrl+K
await ev(`(()=>{document.body.focus();return true})()`);
await send('Input.dispatchKeyEvent', { type: 'keyDown', key: 'k', code: 'KeyK', modifiers: 2, windowsVirtualKeyCode: 75 });
await new Promise((r) => setTimeout(r, 250));
out.palette = await ev(`(()=>({open: !!document.querySelector('[role=dialog]'), opts: document.querySelectorAll('[class*=paletteRow]').length, focused: document.activeElement?.tagName}))()`);

console.log(JSON.stringify(out, null, 2));
ws.close();
child.kill('SIGKILL');
server.close();
