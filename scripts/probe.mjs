// Reads the rendered page back as text and reports layout numbers.
// Used to check the page instead of trusting a screenshot I cannot always see.
//
//   node scripts/probe.mjs --w 1440 --h 900
//   node scripts/probe.mjs --w 390 --h 844
import { spawn } from 'node:child_process';
import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { extname, join, resolve } from 'node:path';
import { existsSync, statSync } from 'node:fs';
import { tmpdir } from 'node:os';

const args = process.argv.slice(2);
const getArg = (n, d) => {
  const i = args.indexOf(`--${n}`);
  return i === -1 ? d : args[i + 1];
};

const root = resolve(process.cwd());
const dist = resolve(root, getArg('root', 'out'));
const port = Number(getArg('port', 8400 + (process.pid % 400)));
const width = Number(getArg('w', 1440));
const height = Number(getArg('h', 900));

const TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.woff2': 'font/woff2',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.ico': 'image/x-icon',
};

const server = createServer(async (req, res) => {
  const clean = decodeURIComponent((req.url || '/').split('?')[0]);
  let p = join(dist, clean === '/' ? 'index.html' : clean);
  if (!existsSync(p) && existsSync(join(p, 'index.html'))) p = join(p, 'index.html');
  if (!existsSync(p)) {
    res.writeHead(404).end('nf');
    return;
  }
  const body = await readFile(p);
  res.writeHead(200, { 'content-type': TYPES[extname(p)] || 'application/octet-stream' });
  res.end(body);
});
await new Promise((r) => server.listen(port, '127.0.0.1', r));
const url = `http://127.0.0.1:${port}/`;

const BROWSERS = [
  'C:/Program Files/Google/Chrome/Application/chrome.exe',
  'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe',
  'C:/Program Files/Microsoft/Edge/Application/msedge.exe',
];
const browser = BROWSERS.find((b) => existsSync(b));
const profile = join(tmpdir(), `tgt-probe-${process.pid}`);

const child = spawn(
  browser,
  [
    '--headless=new',
    '--disable-gpu',
    '--hide-scrollbars',
    '--no-first-run',
    '--no-default-browser-check',
    '--remote-debugging-port=0',
    `--user-data-dir=${profile}`,
    `--window-size=${width},${height}`,
    url,
  ],
  { stdio: ['ignore', 'ignore', 'pipe'] },
);

const wsUrl = await new Promise((resolve, reject) => {
  let buf = '';
  const t = setTimeout(() => reject(new Error('no devtools endpoint')), 15000);
  child.stderr.on('data', (d) => {
    buf += String(d);
    const m = buf.match(/ws:\/\/[^\s]+/);
    if (m) {
      clearTimeout(t);
      resolve(m[0]);
    }
  });
});

const base = wsUrl.replace(/^ws:\/\//, 'http://').replace(/\/devtools\/browser\/.*$/, '');
let page = null;
for (let i = 0; i < 40 && !page; i += 1) {
  try {
    const list = await (await fetch(`${base}/json/list`)).json();
    page = list.find((p) => p.type === 'page');
  } catch {
    /* not up yet */
  }
  if (!page) await new Promise((r) => setTimeout(r, 250));
}

const ws = new WebSocket(page.webSocketDebuggerUrl);
await new Promise((res, rej) => {
  ws.onopen = res;
  ws.onerror = rej;
});
let id = 0;
const pending = new Map();
ws.onmessage = (e) => {
  const m = JSON.parse(String(e.data));
  if (m.id && pending.has(m.id)) {
    const p = pending.get(m.id);
    pending.delete(m.id);
    m.error ? p.reject(new Error(m.error.message)) : p.resolve(m.result);
  }
};
const send = (method, params = {}) =>
  new Promise((resolve, reject) => {
    const mid = ++id;
    pending.set(mid, { resolve, reject });
    ws.send(JSON.stringify({ id: mid, method, params }));
  });

await send('Page.enable');
await send('Runtime.enable');
/* Headless Chrome refuses a window narrower than ~500px, so the mobile width
   has to come from device metrics rather than --window-size. */
if (width < 900) {
  await send('Emulation.setDeviceMetricsOverride', {
    width,
    height,
    deviceScaleFactor: 1,
    mobile: true,
  });
}
await send('Emulation.setEmulatedMedia', {
  features: [{ name: 'prefers-reduced-motion', value: 'no-preference' }],
});
await new Promise((r) => setTimeout(r, 900));

const probe = `(() => {
  const out = {};
  out.title = document.title;
  out.h1 = [...document.querySelectorAll('h1')].map(h => h.textContent.trim());
  out.h2 = [...document.querySelectorAll('h2')].map(h => h.textContent.trim());
  out.h3 = [...document.querySelectorAll('h3')].map(h => h.textContent.trim());
  out.headingOrder = [...document.querySelectorAll('h1,h2,h3,h4')].map(h => +h.tagName[1]);
  out.text = document.body.innerText.slice(0, 700);
  out.textLen = document.body.innerText.length;
  out.scrollW = document.documentElement.scrollWidth;
  out.scrollH = document.documentElement.scrollHeight;
  out.viewW = innerWidth;
  out.viewH = innerHeight;
  out.overflowX = document.documentElement.scrollWidth > innerWidth + 1;
  out.fonts = [...document.fonts].filter(f => f.status === 'loaded').map(f => f.family);
  out.smallTargets = [...document.querySelectorAll('button,a,input')].map(el => {
    const r = el.getBoundingClientRect();
    return { text: (el.innerText||el.getAttribute('aria-label')||'').trim().slice(0,24), h: Math.round(r.height), w: Math.round(r.width) };
  }).filter(x => x.h > 0 && x.h < 24);
  out.imgsWithoutAlt = [...document.querySelectorAll('img')].filter(i => !i.hasAttribute('alt')).length;
  out.h1Count = document.querySelectorAll('h1').length;
  out.unnamedControls = [...document.querySelectorAll('button,a')].filter(el => !(el.innerText||'').trim() && !el.getAttribute('aria-label')).length;
  return out;
})()`;

const r = await send('Runtime.evaluate', { expression: probe, returnByValue: true });
console.log(JSON.stringify(r.result.value, null, 2));

ws.close();
child.kill('SIGKILL');
server.close();
