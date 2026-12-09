// Serves the static export under a base path, the way GitHub Pages does for a
// project site. Needed to test anything a basePath changes (asset URLs, fonts)
// before deploying, because a local `next start` at / hides the difference.
//
//   node scripts/serve-basepath.mjs --base /cv-tgt --port 8799
import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { extname, join, resolve } from 'node:path';
import { existsSync, statSync } from 'node:fs';

const args = process.argv.slice(2);
const getArg = (n, d) => {
  const i = args.indexOf(`--${n}`);
  return i === -1 ? d : args[i + 1];
};

const dist = resolve(process.cwd(), getArg('root', 'out'));
const base = getArg('base', '/cv-tgt').replace(/\/$/, '');
const port = Number(getArg('port', 8799));

const TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.woff2': 'font/woff2',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.pdf': 'application/pdf',
};

createServer(async (req, res) => {
  let path = decodeURIComponent((req.url || '/').split('?')[0]);
  if (path.startsWith(base)) path = path.slice(base.length);
  let file = join(dist, path === '/' || path === '' ? 'index.html' : path);
  if (existsSync(file) && statSync(file).isDirectory()) file = join(file, 'index.html');
  if (!existsSync(file) && existsSync(join(file, 'index.html'))) file = join(file, 'index.html');
  if (!existsSync(file)) {
    res.writeHead(404, { 'content-type': 'text/plain' });
    res.end('not found');
    return;
  }
  res.writeHead(200, { 'content-type': TYPES[extname(file)] || 'application/octet-stream' });
  res.end(await readFile(file));
}).listen(port, '127.0.0.1', () => {
  console.log(`http://127.0.0.1:${port}${base}/`);
});
