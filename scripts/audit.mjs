// Layout audit without eyes: measures contrast, overflow, overlap, tap sizes
// and section heights at several widths. Catches the defects a screenshot review
// would catch, but as numbers that can be re-run.
//
//   node scripts/audit.mjs --w 1440 --h 900
//   node scripts/audit.mjs --w 390 --h 844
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
const width = Number(getArg('w', 1440));
const height = Number(getArg('h', 900));
const panel = getArg('panel', null);
const urlOverride = getArg('url', null);
const port = 8510 + (process.pid % 300);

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
  let c = decodeURIComponent((req.url || '/').split('?')[0]);
  /* When a --url prefix is given, strip it the way Pages does for a project
     site, so the same build can be checked at both / and /cv-tgt/. */
  if (urlOverride && c.startsWith('/' + urlOverride.replace(/^\/+|\/+$/g, ''))) {
    c = c.replace('/' + urlOverride.replace(/^\/+|\/+$/g, ''), '') || '/';
  }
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

const BROWSERS = [
  'C:/Program Files/Google/Chrome/Application/chrome.exe',
  'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe',
  'C:/Program Files/Microsoft/Edge/Application/msedge.exe',
];
const browser = BROWSERS.find((b) => existsSync(b));
const profile = join(tmpdir(), `tgt-audit-${process.pid}`);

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
    `--window-size=${Math.max(width, 500)},${height}`,
    urlOverride ? `http://127.0.0.1:${port}/${urlOverride}` : `http://127.0.0.1:${port}/`,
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
  setTimeout(() => rej(new Error('devtools endpoint timeout')), 15000);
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
if (width < 900) {
  await send('Emulation.setDeviceMetricsOverride', { width, height, deviceScaleFactor: 1, mobile: true });
}
await new Promise((r) => setTimeout(r, 900));

if (panel) {
  await send('Runtime.evaluate', {
    expression: `(()=>{const b=[...document.querySelectorAll('button')].find(x=>x.innerText.trim()===${JSON.stringify(panel)});if(b)b.click();return !!b})()`,
  });
  await new Promise((r) => setTimeout(r, 400));
}

const script = `(() => {
  const lum = (hex) => {
    const n = hex.match(/\\d+(\\.\\d+)?/g);
    if (!n) return null;
    const [r, g, b] = n.slice(0, 3).map(Number).map((v) => {
      const s = v / 255;
      return s <= 0.03928 ? s / 12.92 : Math.pow((s + 0.055) / 1.055, 2.4);
    });
    return 0.2126 * r + 0.7152 * g + 0.0722 * b;
  };
  const bgOf = (el) => {
    let cur = el;
    while (cur && cur !== document.documentElement) {
      const c = getComputedStyle(cur).backgroundColor;
      if (c && c !== 'rgba(0, 0, 0, 0)' && c !== 'transparent') return c;
      cur = cur.parentElement;
    }
    return getComputedStyle(document.body).backgroundColor;
  };
  const ratio = (a, b) => {
    const la = lum(a), lb = lum(b);
    if (la == null || lb == null) return null;
    const hi = Math.max(la, lb), lo = Math.min(la, lb);
    return (hi + 0.05) / (lo + 0.05);
  };

  const out = {};

  // contrast of every text run with real content, at its own size
  const texts = [...document.querySelectorAll('p,span,a,button,td,th,h1,h2,h3,li,code,figcaption,label,kbd')]
    .filter((el) => {
      const t = (el.innerText || '').trim();
      if (!t) return false;
      /* A separator dot is decoration, not text: it carries no information and
         is already hidden from assistive tech. Failing it on contrast asks the
         designer to darken a glyph that only exists to space two links. */
      if (el.getAttribute('aria-hidden') === 'true') return false;
      if (el.children.length > 0 && !['A','BUTTON','TD','TH','LI','SPAN'].includes(el.tagName)) return false;
      const r = el.getBoundingClientRect();
      return r.width > 0 && r.height > 0;
    });
  const lows = [];
  for (const el of texts) {
    const cs = getComputedStyle(el);
    const fg = cs.color;
    const bg = bgOf(el);
    const rt = ratio(fg, bg);
    if (rt == null) continue;
    const px = parseFloat(cs.fontSize);
    const bold = parseInt(cs.fontWeight, 10) >= 600;
    const large = px >= 24 || (px >= 18.66 && bold);
    const min = large ? 3 : 4.5;
    if (rt < min) {
      lows.push({
        t: (el.innerText || '').trim().slice(0, 34),
        rt: +rt.toFixed(2),
        need: min,
        px: +px.toFixed(1),
        fg, bg,
        cls: String(el.className).slice(0, 30),
      });
    }
  }
  out.lowContrast = lows.slice(0, 14);
  out.lowContrastCount = lows.length;

  // anything wider than the viewport
  const vw = innerWidth;
  out.overflow = [...document.querySelectorAll('body *')]
    .map((el) => {
      const r = el.getBoundingClientRect();
      return { el, r };
    })
    .filter(({ el, r }) => {
      if (r.width === 0) return false;
      /* Something off-screen but explicitly hidden is not an overflow defect —
         it is a closed drawer. Only visible elements count. */
      const cs = getComputedStyle(el);
      if (cs.visibility === 'hidden' || cs.display === 'none' || cs.opacity === '0') return false;
      /* Inside a horizontal scroller the content is meant to be wider than the
         box (code blocks, the diff header). That is contained, not a defect. */
      let p = el.parentElement;
      while (p) {
        const pcs = getComputedStyle(p);
        if (/auto|scroll/.test(pcs.overflowX)) return false;
        p = p.parentElement;
      }
      return r.right > vw + 1 || r.left < -1;
    })
    .map(({ el, r }) => ({
      tag: el.tagName,
      cls: String(el.className).slice(0, 26),
      left: Math.round(r.left),
      right: Math.round(r.right),
      w: Math.round(r.width),
    }))
    .slice(0, 10);
  out.docScrollW = document.documentElement.scrollWidth;
  out.vw = vw;
  out.hasHScroll = document.documentElement.scrollWidth > vw + 1;

  // text clipped by a fixed-height parent (a classic overflow bug)
  out.clipped = [...document.querySelectorAll('body *')]
    .filter((el) => {
      const cs = getComputedStyle(el);
      if (!/hidden|clip/.test(cs.overflowY)) return false;
      return el.scrollHeight > el.clientHeight + 4 && (el.innerText || '').trim().length > 0;
    })
    .map((el) => ({
      cls: String(el.className).slice(0, 26),
      scrollH: el.scrollHeight,
      clientH: el.clientHeight,
    }))
    .slice(0, 8);

  // interactive targets
  out.smallTargets = [...document.querySelectorAll('button,a[href],input,[role=switch]')]
    .map((el) => {
      const r = el.getBoundingClientRect();
      return {
        t: (el.innerText || el.getAttribute('aria-label') || '').trim().slice(0, 26),
        h: Math.round(r.height),
        w: Math.round(r.width),
        visible: r.width > 0 && r.height > 0,
      };
    })
    .filter((x) => x.visible && (x.h < 24 || x.w < 8))
    .slice(0, 12);

  // section heights in the scroll column
  const scroll = document.querySelector('main > div:last-child');
  out.mainColH = scroll ? Math.round(scroll.getBoundingClientRect().height) : null;
  out.mainContentH = scroll ? scroll.scrollHeight : null;
  out.footer = (() => {
    const f = document.querySelector('footer');
    if (!f) return null;
    const r = f.getBoundingClientRect();
    return { h: Math.round(r.height), top: Math.round(r.top), visible: r.top < innerHeight };
  })();

  // headings
  out.headings = [...document.querySelectorAll('h1,h2,h3')].map((h) => h.tagName + ': ' + h.innerText.trim().slice(0, 40));
  out.clicks = [...document.querySelectorAll('button')].length;

  /* Fonts are the failure that hides best: a missing woff2 falls back to the
     system font and the page still looks "designed", just not as designed.
     So report both what loaded and what the browser actually renders with. */
  out.fontsAll = [...document.fonts].map((f) => f.family + ':' + f.status);
  out.fontsLoaded = [...document.fonts].filter((f) => f.status === 'loaded').map((f) => f.family);
  out.bodyFont = getComputedStyle(document.body).fontFamily;
  out.headingFont = document.querySelector('h1, h2')
    ? getComputedStyle(document.querySelector('h1, h2')).fontFamily
    : null;
  out.monoFont = document.querySelector('code, kbd')
    ? getComputedStyle(document.querySelector('code, kbd')).fontFamily
    : null;

  /* Boxes that were squeezed to nothing are a visual bug even when nothing
     overflows: a 12px tall card, a 0-width switch, a one-line verdict.
     A class prefix is not enough to identify a box: the artefact prefix also
     matches the caption lines inside the artefact button, which are 14px tall
     by design and were reported as six collapsed boxes on every run. Only
     elements that are controls, or that hold other elements, can be a
     collapsed box. */
  out.collapsed = [...document.querySelectorAll('button, [role=switch], [class*=verdict], [class*=finding]')]
    .filter((el) => el.children.length > 0 || el.matches('button, [role=switch]'))
    .map((el) => {
      const r = el.getBoundingClientRect();
      return { cls: String(el.className).split(' ')[0].slice(0, 22), w: Math.round(r.width), h: Math.round(r.height), t: (el.innerText || '').trim().slice(0, 20) };
    })
    .filter((x) => x.w > 0 && (x.h < 16 || x.w < 12))
    .slice(0, 8);

  /* The reading column: does the panel need scrolling, and is the first screen
     spent on a single panel rather than three? */
  const col = document.querySelector('main > div:last-child');
  out.scrollColumn = col
    ? { clientH: col.clientHeight, scrollH: col.scrollHeight, needsScroll: col.scrollHeight > col.clientHeight + 2 }
    : null;

  /* The single most important element of a panel has to be inside the first
     screen, not below the fold. On the resume that element is the candidate's
     name: matched on the head block, not on a generic class match, which also
     hits the editor filename chip and would pass on the chrome alone. */
  const key = document.querySelector(
    '[class*=verdict], [class*=lead], [class*=empty], [class*=doc] > header',
  );
  out.keyBox = key
    ? (() => {
        const r = key.getBoundingClientRect();
        return {
          text: (key.textContent || '').trim().slice(0, 40),
          top: Math.round(r.top),
          bottom: Math.round(r.bottom),
          inFirstScreen: r.bottom <= innerHeight,
        };
      })()
    : null;

  /* A resume has to name its subject on screen, not only in a screen-reader
     h1. Checked as data because a missing name is exactly the defect that is
     invisible in a screenshot review — the page still "looks designed". */
  const visibleName = [...document.querySelectorAll('h1,h2')].find((h) => {
    if (h.classList.contains('sr-only')) return false;
    const r = h.getBoundingClientRect();
    return r.width > 0 && r.height > 0 && r.top >= 0 && r.top < innerHeight;
  });
  out.visibleName = visibleName
    ? { text: visibleName.textContent.trim().slice(0, 60), tag: visibleName.tagName }
    : null;
  return out;
})()`;

const r = await send('Runtime.evaluate', { expression: script, returnByValue: true });
const result = { width, height, panel, ...r.result.value };

/* A missing font is a FAIL, not a note: the design is a type system, and a
   fallback to Times New Roman is a different page. This is checked here because
   it hid for a whole deploy behind a basePath bug. */
const expectFonts = ['Onest', 'JetBrains Mono'];
const missing = expectFonts.filter((f) => !(result.fontsLoaded || []).includes(f));
if (missing.length > 0) {
  result.FONT_FAIL = missing;
}

/* A resume without a visible name is not a resume. This was the actual defect
   on the first version: the h1 carried the name but was `sr-only`, so a
   recruiter saw a toolbar and a file tree. Hard fail, same as a missing font —
   a regression here must not depend on someone looking at a screenshot. */
if (panel === null && !result.visibleName) {
  result.NAME_FAIL = 'no visible h1/h2 with the candidate name in the first screen';
}

/* Same for the document sheet itself: a resume screen that shows only the
   editor chrome has lost its subject even if the name happens to render. */
if (panel === null && result.visibleName && result.keyBox && !result.keyBox.inFirstScreen) {
  result.NAME_FAIL = 'name rendered below the fold';
}

console.log(JSON.stringify(result, null, 2));

ws.close();
child.kill('SIGKILL');
server.close();
