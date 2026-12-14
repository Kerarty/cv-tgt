// End-to-end check of the deployed page: fonts, panels, the gate switch.
// Runs against the real URL, because a basePath bug is invisible locally.
//
//   node scripts/check-live.mjs
//   node scripts/check-live.mjs --url https://kerarty.github.io/cv-tgt/
import { spawn } from 'node:child_process';
import { existsSync } from 'node:fs';
import { join } from 'node:path';
import { tmpdir } from 'node:os';

const args = process.argv.slice(2);
const getArg = (n, d) => {
  const i = args.indexOf(`--${n}`);
  return i === -1 ? d : args[i + 1];
};
const url = getArg('url', 'https://kerarty.github.io/cv-tgt/');

const BROWSERS = [
  'C:/Program Files/Google/Chrome/Application/chrome.exe',
  'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe',
];
const browser = BROWSERS.find((b) => existsSync(b));
const profile = join(tmpdir(), `tgt-live-${process.pid}`);

const child = spawn(
  browser,
  [
    '--headless=new',
    '--disable-gpu',
    '--remote-debugging-port=0',
    `--user-data-dir=${profile}`,
    '--window-size=1440,900',
    url,
  ],
  { stdio: ['ignore', 'ignore', 'pipe'] },
);

const wsUrl = await new Promise((res, rej) => {
  let buf = '';
  child.stderr.on('data', (d) => {
    buf += String(d);
    const m = buf.match(/ws:\/\/[^\s]+/);
    if (m) res(m[0]);
  });
  setTimeout(() => rej(new Error('devtools endpoint timeout')), 20000);
});

const base = wsUrl.replace(/^ws:\/\//, 'http://').replace(/\/devtools\/browser\/.*$/, '');
let page;
for (let i = 0; i < 60 && !page; i += 1) {
  try {
    const list = await (await fetch(`${base}/json/list`)).json();
    page = list.find((p) => p.type === 'page');
  } catch {
    /* not up yet */
  }
  if (!page) await new Promise((r) => setTimeout(r, 250));
}

const ws = new WebSocket(page.webSocketDebuggerUrl);
await new Promise((r, j) => {
  ws.onopen = r;
  ws.onerror = j;
});

let id = 0;
const pending = new Map();
const netFails = [];
const consoleErrors = [];

ws.onmessage = (e) => {
  const m = JSON.parse(String(e.data));
  if (m.id && pending.has(m.id)) {
    const p = pending.get(m.id);
    pending.delete(m.id);
    m.error ? p.reject(new Error(m.error.message)) : p.resolve(m.result);
  }
  if (m.method === 'Network.loadingFailed') netFails.push(m.params.errorText);
  if (m.method === 'Runtime.exceptionThrown') {
    consoleErrors.push(m.params.exceptionDetails.text);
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
await send('Network.enable');
await new Promise((r) => setTimeout(r, 4500));

const ev = async (expr) => {
  const res = await send('Runtime.evaluate', { expression: expr, returnByValue: true, awaitPromise: true });
  return res.result.value;
};

const out = {
  url,
  fonts: await ev("[...document.fonts].filter(f=>f.status==='loaded').map(f=>f.family)"),
  bodyFont: await ev('getComputedStyle(document.body).fontFamily'),
  h1Count: await ev("document.querySelectorAll('h1').length"),
  statusbar: await ev("(document.querySelector('footer')||{}).innerText"),
  hasHScroll: await ev('document.documentElement.scrollWidth > innerWidth + 1'),
};

/* The resume is the first screen, so the deployed page has to show the name
   before anything is clicked. This is the check that would have caught the
   sr-only h1: the page rendered, the fonts loaded, and the candidate was
   invisible.

   It runs before the tab sweep on purpose. Read after it, the "visible name"
   was the heading of whichever panel the loop had left open — it passed by
   reporting "Требования ТГТ к Product Builder", a heading that proves nothing
   about who the candidate is. */
out.visibleName = await ev(`(()=>{
  const h=[...document.querySelectorAll('h1,h2')].find(x=>{
    if(x.classList.contains('sr-only'))return false;
    const r=x.getBoundingClientRect();
    return r.width>0&&r.height>0&&r.top>=0&&r.top<innerHeight;
  });
  return h?h.innerText.trim().slice(0,60):null;
})()`);

/* Every panel must render its own content: identical lengths mean the tabs do
   not switch, which is what a broken JS bundle looks like. */
const clickTab = (name) =>
  ev(`(()=>{const b=[...document.querySelectorAll('button')].find(x=>x.innerText.trim()===${JSON.stringify(name)});if(!b)return false;b.click();return true})()`);

const panelLens = {};
for (const t of ['Резюме', 'Дифф', 'Гейт', 'Промпт', 'Соответствие']) {
  await clickTab(t);
  await new Promise((r) => setTimeout(r, 400));
  panelLens[t] = await ev("document.querySelector('main').innerText.length");
}
out.panels = panelLens;
out.panelsDistinct = new Set(Object.values(panelLens)).size === 5;

/* The evidence links inside the resume have to open the project of their own
   row. A link without the project id would show whichever project the tree
   had selected, and that reads as working until someone checks the filename. */
await clickTab('Резюме');
await new Promise((r) => setTimeout(r, 350));
out.evidenceLink = await ev(`(()=>{
  const items=[...document.querySelectorAll('article li')].filter(li=>li.querySelector('h4'));
  const salon=items.find(li=>li.querySelector('h4').innerText.includes('SALON'));
  if(!salon)return {found:false};
  const btn=[...salon.querySelectorAll('button')].find(b=>b.innerText.trim()==='Правка');
  if(!btn)return {found:true,button:false};
  btn.click();
  return {found:true,button:true};
})()`);
await new Promise((r) => setTimeout(r, 400));
out.evidenceLink.file = await ev("(document.querySelector('[class*=filename]')||{}).innerText");
out.evidenceLink.correct = out.evidenceLink.file === 'src/dao/AppointmentDao.java';

await clickTab('Гейт');
await new Promise((r) => setTimeout(r, 350));
out.gate = await ev(`(()=>{
  const s=document.querySelector('[role=switch]');
  const before=s.getAttribute('aria-checked');
  const vBefore=document.querySelector('[class*=verdictTitle]')?.innerText;
  s.click();
  return {before, vBefore};
})()`);
await new Promise((r) => setTimeout(r, 350));
out.gate.after = await ev("document.querySelector('[role=switch]').getAttribute('aria-checked')");
out.gate.vAfter = await ev("document.querySelector('[class*=verdictTitle]')?.innerText");
out.gate.notChecked = await ev("document.querySelectorAll('[class*=muted]').length");

const expected = ['Onest', 'JetBrains Mono'];
out.missingFonts = expected.filter((f) => !out.fonts.includes(f));
out.netFails = netFails.slice(0, 5);
out.consoleErrors = consoleErrors.slice(0, 5);

console.log(JSON.stringify(out, null, 2));
ws.close();
child.kill('SIGKILL');
