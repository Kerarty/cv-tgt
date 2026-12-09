// DevTools Protocol driver for the cases the CLI cannot do: full-page capture,
// clicking something before the shot, and reading a value back out of the page.
// No dependencies: the WebSocket handshake is small enough to write here.
import { spawn } from 'node:child_process';
import { mkdir, writeFile } from 'node:fs/promises';
import { dirname } from 'node:path';

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

async function connect(browser, profile, width, height, url) {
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
    const t = setTimeout(() => reject(new Error('devtools endpoint never appeared')), 15000);
    child.stderr.on('data', (d) => {
      buf += String(d);
      const m = buf.match(/ws:\/\/[^\s]+/);
      if (m) {
        clearTimeout(t);
        resolve(m[0]);
      }
    });
    child.on('exit', () => reject(new Error('browser exited before the endpoint appeared')));
  });

  const target = await new Promise(async (resolve, reject) => {
    const t = setTimeout(() => reject(new Error('no page target')), 10000);
    for (let i = 0; i < 40; i += 1) {
      try {
        const base = wsUrl.replace(/^ws:\/\//, 'http://').replace(/\/devtools\/browser\/.*$/, '');
        const res = await fetch(`${base}/json/list`);
        const list = await res.json();
        const page = list.find((p) => p.type === 'page');
        if (page) {
          clearTimeout(t);
          resolve(page);
          return;
        }
      } catch {
        /* the endpoint is not up yet */
      }
      await sleep(250);
    }
    reject(new Error('no page target'));
  });

  const ws = new WebSocket(target.webSocketDebuggerUrl);
  await new Promise((resolve, reject) => {
    ws.onopen = resolve;
    ws.onerror = reject;
  });

  let id = 0;
  const pending = new Map();
  ws.onmessage = (e) => {
    const msg = JSON.parse(String(e.data));
    if (msg.id && pending.has(msg.id)) {
      const { resolve, reject } = pending.get(msg.id);
      pending.delete(msg.id);
      if (msg.error) reject(new Error(msg.error.message));
      else resolve(msg.result);
    }
  };

  const send = (method, params = {}) =>
    new Promise((resolve, reject) => {
      const mid = ++id;
      pending.set(mid, { resolve, reject });
      ws.send(JSON.stringify({ id: mid, method, params }));
    });

  return {
    send,
    close: () => {
      try {
        ws.close();
      } catch {
        /* already gone */
      }
      child.kill('SIGKILL');
    },
  };
}

async function prepare(page) {
  await page.send('Page.enable');
  await page.send('Runtime.enable');
  await page.send('Emulation.setEmulatedMedia', {
    features: [{ name: 'prefers-reduced-motion', value: 'no-preference' }],
  });
}

export async function captureFull({ browser, url, width, height, out, waitMs, clickSel, tapSel, evalJs, profile }) {
  const page = await connect(browser, profile, width, height, url);
  try {
    await prepare(page);
    await sleep(waitMs);
    if (evalJs) await page.send('Runtime.evaluate', { expression: evalJs, awaitPromise: true });
    if (tapSel) {
      await page.send('Runtime.evaluate', {
        expression: `(()=>{const el=document.querySelector(${JSON.stringify(tapSel)});el&&el.click();return !!el})()`,
      });
      await sleep(450);
    }
    if (clickSel) {
      await page.send('Runtime.evaluate', {
        expression: `(()=>{const el=document.querySelector(${JSON.stringify(clickSel)});el&&el.click();return !!el})()`,
      });
      await sleep(450);
    }
    const metrics = await page.send('Page.getLayoutMetrics');
    const w = Math.ceil(metrics.cssContentSize.width);
    const h = Math.ceil(metrics.cssContentSize.height);
    const shot = await page.send('Page.captureScreenshot', {
      format: 'png',
      captureBeyondViewport: true,
      clip: { x: 0, y: 0, width: w, height: h, scale: 1 },
    });
    await mkdir(dirname(out), { recursive: true });
    await writeFile(out, Buffer.from(shot.data, 'base64'));
    console.log(`full ${w}x${h} -> ${out}`);
  } finally {
    page.close();
  }
}

export async function runAndShoot({ browser, url, width, height, out, waitMs, clickSel, tapSel, evalJs, profile }) {
  const page = await connect(browser, profile, width, height, url);
  try {
    await prepare(page);
    await sleep(waitMs);
    if (evalJs) await page.send('Runtime.evaluate', { expression: evalJs, awaitPromise: true });
    if (tapSel) {
      await page.send('Runtime.evaluate', {
        expression: `(()=>{const el=document.querySelector(${JSON.stringify(tapSel)});el&&el.click();return !!el})()`,
      });
      await sleep(450);
    }
    if (clickSel) {
      await page.send('Runtime.evaluate', {
        expression: `(()=>{const el=document.querySelector(${JSON.stringify(clickSel)});el&&el.click();return !!el})()`,
      });
      await sleep(450);
    }
    const shot = await page.send('Page.captureScreenshot', { format: 'png' });
    await mkdir(dirname(out), { recursive: true });
    await writeFile(out, Buffer.from(shot.data, 'base64'));
    console.log(`shot -> ${out}`);
  } finally {
    page.close();
  }
}
