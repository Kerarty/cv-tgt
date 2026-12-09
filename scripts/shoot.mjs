// Screenshots and PDF through the Chrome/Edge already on the machine, no
// dependencies. Same approach as the other cv-* projects, deliberately: a
// build step that needs a package manager is a build step that breaks.
//
//   node scripts/shoot.mjs --url index --w 1440 --h 900 --out shots/1440.png
//   node scripts/shoot.mjs --url index --w 390 --h 844 --full --out shots/390.png
//   node scripts/shoot.mjs --pdf resume.pdf
//
// Serves `out/` (the static export) over 127.0.0.1 because a file:// page
// cannot load a module graph the same way a real visit does.
import { spawn } from 'node:child_process';
import { createServer } from 'node:http';
import { readFile, mkdir, writeFile } from 'node:fs/promises';
import { extname, join, resolve, dirname } from 'node:path';
import { existsSync, statSync } from 'node:fs';
import { tmpdir } from 'node:os';

const args = process.argv.slice(2);
const getArg = (name, fallback) => {
  const i = args.indexOf(`--${name}`);
  return i === -1 ? fallback : args[i + 1];
};
const hasFlag = (name) => args.includes(`--${name}`);

const root = resolve(process.cwd());
const rootDir = getArg('root', 'out');
const port = Number(getArg('port', 8300 + (process.pid % 500)));
const width = Number(getArg('w', 1440));
const height = Number(getArg('h', 900));
const out = getArg('out', `shots/${width}.png`);
const urlPath = getArg('url', 'index');
const fullPage = hasFlag('full');
const pdfPath = getArg('pdf', null);
const waitMs = Number(getArg('wait', 700));
const clickSel = getArg('click', null);
const tapSel = getArg('tap', null);
const evalJs = getArg('js', null);

const TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.mjs': 'text/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.woff2': 'font/woff2',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.webp': 'image/webp',
  '.ico': 'image/x-icon',
  '.txt': 'text/plain; charset=utf-8',
};

const BROWSERS = [
  'C:/Program Files/Google/Chrome/Application/chrome.exe',
  'C:/Program Files (x86)/Google/Chrome/Application/chrome.exe',
  'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe',
  'C:/Program Files/Microsoft/Edge/Application/msedge.exe',
  '/usr/bin/google-chrome',
  '/usr/bin/chromium',
  '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
];

function findBrowser() {
  const explicit = getArg('browser', null);
  if (explicit) return explicit;
  for (const b of BROWSERS) if (existsSync(b)) return b;
  throw new Error('no Chrome or Edge found; pass --browser <path>');
}

const dist = resolve(root, rootDir);
const server = createServer(async (req, res) => {
  try {
    const clean = decodeURIComponent((req.url || '/').split('?')[0]);
    let p = join(dist, clean === '/' ? 'index.html' : clean);
    if (existsSync(p) && statSync(p).isDirectory()) p = join(p, 'index.html');
    if (!existsSync(p) && existsSync(join(p, 'index.html'))) p = join(p, 'index.html');
    if (!existsSync(p) && existsSync(`${p}.html`)) p = `${p}.html`;
    if (!existsSync(p)) {
      res.writeHead(404, { 'content-type': 'text/plain' });
      res.end('not found');
      return;
    }
    const body = await readFile(p);
    res.writeHead(200, { 'content-type': TYPES[extname(p)] || 'application/octet-stream' });
    res.end(body);
  } catch (err) {
    res.writeHead(500, { 'content-type': 'text/plain' });
    res.end(String(err));
  }
});

await new Promise((r) => server.listen(port, '127.0.0.1', r));
const pageUrl = `http://127.0.0.1:${port}/${urlPath === 'index' ? '' : urlPath}`;

const profile = join(tmpdir(), `tgt-shoot-${process.pid}`);
const target = pdfPath ? resolve(root, pdfPath) : resolve(root, out);
await mkdir(dirname(target), { recursive: true });

const chromeArgs = [
  '--headless=new',
  '--disable-gpu',
  '--hide-scrollbars',
  '--no-first-run',
  '--no-default-browser-check',
  '--disable-extensions',
  '--force-device-scale-factor=1',
  `--user-data-dir=${profile}`,
  `--window-size=${width},${height}`,
];
if (!pdfPath) chromeArgs.push(`--screenshot=${target}`);
if (pdfPath) {
  chromeArgs.push(
    '--print-to-pdf-no-header',
    `--print-to-pdf=${target}`,
    '--no-pdf-header-footer',
    `--virtual-time-budget=${waitMs + 2500}`,
  );
}

const browser = findBrowser();
const child = spawn(browser, [...chromeArgs, pageUrl], { stdio: 'ignore' });

const timeout = setTimeout(() => child.kill('SIGKILL'), 45000);
await new Promise((r) => child.on('exit', r));
clearTimeout(timeout);

// Full-page capture needs the CDP path: the CLI screenshot is viewport-only.
// Kept in a second call so the common case stays one browser launch.
if (fullPage && !pdfPath) {
  const cdp = await import('./cdp.mjs');
  await cdp.captureFull({ browser, url: pageUrl, width, height, out: target, waitMs, clickSel, tapSel, evalJs, profile: `${profile}-full` });
} else if (clickSel || tapSel || evalJs) {
  const cdp = await import('./cdp.mjs');
  await cdp.runAndShoot({ browser, url: pageUrl, width, height, out: target, waitMs, clickSel, tapSel, evalJs, profile: `${profile}-act` });
}

server.close();
console.log(`ok ${pdfPath ? 'pdf' : 'png'} ${pdfPath ?? out}`);
