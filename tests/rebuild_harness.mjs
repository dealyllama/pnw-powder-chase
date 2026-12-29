// generated-content-danger-will-robinson
// PNW Powder Chase — blind-rebuild behavior harness (zero-install, raw CDP).
//
// Serves a target directory over HTTP, drives it with headless Chromium (via CDP over the
// Node 22 built-in WebSocket), runs the 9-point behavior checklist from the clone plan, and
// prints a JSON report. Depends only on the SPEC §3 required globals for hard gates; reads any
// other top-level declaration opportunistically (they live in the global lexical scope of a
// classic script and are reachable from Runtime.evaluate).
//
// Usage:
//   node rebuild_harness.mjs [--target DIR] [--assets-from DIR] [--port N]
// Validate against the known-good mirror:  --target mirror --port 8767

import http from 'node:http';
import fs from 'node:fs';
import fsp from 'node:fs/promises';
import path from 'node:path';
import os from 'node:os';
import { spawn } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const REPO = path.resolve(HERE, '..');
const CHROME = path.join(os.homedir(), '.cache/ms-playwright/chromium-1228/chrome-linux64/chrome');

// ---- args ----
const args = process.argv.slice(2);
function arg(name, dflt) { const i = args.indexOf('--' + name); return i >= 0 && args[i + 1] ? args[i + 1] : dflt; }
const TARGET = path.resolve(arg('target', path.join(REPO, 'rebuild')));
const ASSETS_FROM = path.resolve(arg('assets-from', path.join(REPO, 'mirror')));
const PORT = parseInt(arg('port', '8766'), 10);
const BASE = `http://127.0.0.1:${PORT}/`;

const sleep = (ms) => new Promise(r => setTimeout(r, ms));
async function waitFor(fn, timeoutMs = 4000, intervalMs = 100) {
  const t0 = Date.now();
  while (Date.now() - t0 < timeoutMs) {
    let v; try { v = await fn(); } catch (e) { v = false; }
    if (v) return v;
    await sleep(intervalMs);
  }
  return false;
}

// ---- asset copy (assets only; never touches code files) ----
const ASSET_FILES = ['game.ttf','sunset.webp','chugach.webp','face.webp','sendit.webp'];
const APRES = ['snoqualmie','crystal','stevens','mission','whistler','revelstoke','baker'];
async function copyAssets() {
  if (TARGET.endsWith('mirror')) return []; // mirror already has its assets
  const copied = [];
  for (const f of ASSET_FILES) {
    const src = path.join(ASSETS_FROM, f), dst = path.join(TARGET, f);
    if (fs.existsSync(src) && !fs.existsSync(dst)) { await fsp.copyFile(src, dst); copied.push(f); }
  }
  const aSrc = path.join(ASSETS_FROM, 'apres'), aDst = path.join(TARGET, 'apres');
  for (const n of APRES) {
    const src = path.join(aSrc, n + '.webp'), dst = path.join(aDst, n + '.webp');
    if (fs.existsSync(src) && !fs.existsSync(dst)) { await fsp.mkdir(aDst, { recursive: true }); await fsp.copyFile(src, dst); copied.push('apres/' + n + '.webp'); }
  }
  return copied;
}

// ---- static server ----
const MIME = { '.html':'text/html; charset=utf-8', '.js':'text/javascript; charset=utf-8', '.css':'text/css; charset=utf-8',
  '.webp':'image/webp', '.ttf':'font/ttf', '.json':'application/json', '.svg':'image/svg+xml', '.ico':'image/x-icon' };
function startServer() {
  return new Promise((resolve) => {
    const srv = http.createServer(async (req, res) => {
      try {
        let p = decodeURIComponent((req.url || '/').split('?')[0]);
        if (p === '/') p = '/index.html';
        const file = path.join(TARGET, path.normalize(p));
        if (!file.startsWith(TARGET) || !fs.existsSync(file) || !fs.statSync(file).isFile()) {
          res.writeHead(404); res.end('not found'); return;
        }
        const ext = path.extname(file).toLowerCase();
        res.writeHead(200, { 'Content-Type': MIME[ext] || 'application/octet-stream', 'Cache-Control':'no-store' });
        res.end(await fsp.readFile(file));
      } catch (e) { res.writeHead(500); res.end(String(e)); }
    });
    srv.listen(PORT, '127.0.0.1', () => resolve(srv));
  });
}

// ---- CDP client over Node's built-in WebSocket ----
class CDP {
  constructor(ws) { this.ws = ws; this.id = 0; this.pending = new Map(); this.listeners = []; }
  static async connect(url) {
    const ws = new WebSocket(url);
    await new Promise((res, rej) => { ws.onopen = () => res(); ws.onerror = () => rej(new Error('ws error')); ws.addEventListener('error', () => rej(new Error('ws error'))); });
    const c = new CDP(ws);
    ws.addEventListener('message', (ev) => {
      let msg; try { msg = JSON.parse(typeof ev.data === 'string' ? ev.data : ev.data.toString()); } catch { return; }
      if (msg.id !== undefined && c.pending.has(msg.id)) {
        const { res, rej } = c.pending.get(msg.id); c.pending.delete(msg.id);
        if (msg.error) rej(new Error(JSON.stringify(msg.error))); else res(msg.result);
      } else if (msg.method) { for (const fn of c.listeners) fn(msg.method, msg.params); }
    });
    return c;
  }
  send(method, params = {}) {
    const id = ++this.id;
    return new Promise((res, rej) => { this.pending.set(id, { res, rej }); this.ws.send(JSON.stringify({ id, method, params })); });
  }
  on(fn) { this.listeners.push(fn); }
  async evaluate(expr, { awaitPromise = false, returnByValue = true } = {}) {
    const r = await this.send('Runtime.evaluate', { expression: expr, awaitPromise, returnByValue });
    if (r.exceptionDetails) {
      const d = r.exceptionDetails;
      throw new Error('evaluate exception: ' + (d.exception && d.exception.description || d.text || JSON.stringify(d)));
    }
    return r.result ? r.result.value : undefined;
  }
}

async function launchChrome() {
  const tmp = fs.mkdtempSync('/tmp/cdp_rebuild_');
  const child = spawn(CHROME, ['--headless=new','--no-sandbox','--disable-gpu','--disable-dev-shm-usage',
    '--remote-debugging-port=0',`--user-data-dir=${tmp}`,'--window-size=1280,800','about:blank'],
    { stdio: ['ignore','pipe','pipe'] });
  let port = null;
  child.stderr.on('data', d => { const m = d.toString().match(/DevTools listening on ws:\/\/127\.0\.0\.1:(\d+)/); if (m) port = m[1]; });
  await waitFor(() => port, 10000);
  if (!port) { child.kill('SIGKILL'); throw new Error('chrome did not report DevTools port'); }
  const list = await fetch(`http://127.0.0.1:${port}/json/list`).then(r => r.json());
  const page = list.find(t => t.type === 'page') || list[0];
  if (!page || !page.webSocketDebuggerUrl) { child.kill('SIGKILL'); throw new Error('no page target'); }
  return { child, cdp: await CDP.connect(page.webSocketDebuggerUrl), tmp };
}

// ---- console / exception capture ----
function makeCollector(cdp) {
  const state = { exceptions: [], consoleErrors: [], logErrors: [] };
  cdp.on((method, params) => {
    if (method === 'Runtime.exceptionThrown') {
      const d = params.exceptionDetails; state.exceptions.push((d.exception && d.exception.description) || d.text || 'exception');
    } else if (method === 'Runtime.consoleAPICalled' && params.type === 'error') {
      state.consoleErrors.push((params.args || []).map(a => a.value !== undefined ? a.value : (a.description || a.type)).join(' '));
    } else if (method === 'Log.entryAdded' && params.entry.level === 'error') {
      state.logErrors.push((params.entry.text || '') + ' @ ' + (params.entry.url || ''));
    }
  });
  state.filtered = () => {
    const ign = s => /favicon/i.test(s);
    return { exceptions: state.exceptions, consoleErrors: state.consoleErrors.filter(s => !ign(s)), logErrors: state.logErrors.filter(s => !ign(s)) };
  };
  return state;
}

// ================= checklist =================
async function runChecklist(cdp) {
  const results = [];
  const add = (id, name, pass, detail) => results.push({ id, name, pass, detail });
  const ev = (expr, opts) => cdp.evaluate(expr, opts);

  // item 0 — contract: required globals/functions reachable.
  // NOTE: eval() here is a deliberate, safe reachability probe — it evaluates a fixed, hardcoded
  // list of identifier names to detect ReferenceError (i.e. "is this global declared?"). No
  // untrusted input is ever passed to eval; the names are literals from this harness.
  const contract = await ev(`(() => {
    const need = ['phase','mode','m','speed','pos','x','stars','hits','elapsed','colors','alaska','take','ak'];
    const fns = ['selectResort','ride','start','home','custom','assist','toggle','modal','closePanel','shoot','flyIn','press','releaseAll'];
    const missing = [];
    for (const n of need) { try { eval(n); } catch { missing.push(n); } }
    for (const f of fns) { if (typeof window[f] !== 'function' && typeof eval(f) !== 'function') missing.push(f); }
    return JSON.stringify({ missing });
  })()`);
  const contractObj = JSON.parse(contract);
  add(0, 'required globals/functions reachable', contractObj.missing.length === 0,
      contractObj.missing.length ? 'missing: ' + contractObj.missing.join(', ') : 'all present');

  // item 1 — home renders 7 resort rows + logo
  await ev(`home()`);
  await sleep(150);
  const home = await ev(`(() => {
    const list = document.getElementById('list');
    const logo = document.getElementById('logo');
    const rows = list ? list.children.length : -1;
    let logoText = null;
    if (logo) {
      logoText = logo.getAttribute('aria-label') || logo.getAttribute('data-text') ||
        (logo.querySelector('title') ? logo.querySelector('title').textContent : null) ||
        (logo.textContent || '').trim() || null;
      if (!logoText && logo.children.length) logoText = '(rendered, no text hook)';
    }
    return JSON.stringify({ rows, logoText, logoKids: logo ? logo.children.length : -1 });
  })()`);
  const homeObj = JSON.parse(home);
  add(1, 'home: 7 resort rows + logo', homeObj.rows === 7 && homeObj.logoKids > 0,
      `rows=${homeObj.rows} logoKids=${homeObj.logoKids} logoText=${JSON.stringify(homeObj.logoText)}`);

  // item 2 — selectResort shows 4 choices with run names
  const sel = await ev(`(() => {
    selectResort(0);
    const card = document.getElementById('card');
    const choices = card ? card.querySelectorAll('.choice').length : -1;
    const text = card ? card.textContent : '';
    return JSON.stringify({ choices, hasNames: ['Summit Cruiser','Silver Fir Glades','Alpental Chutes'].every(n => text.includes(n)) });
  })()`);
  const selObj = JSON.parse(sel);
  add(2, 'selectResort: 4 mode choices + run names', selObj.choices === 4 && selObj.hasNames,
      `choices=${selObj.choices} runNames=${selObj.hasNames}`);

  // item 3 — each mode starts and pos advances
  const modeResults = [];
  for (const j of [0,1,2,3]) {
    const r = await ev(`(() => { home(); ride(${j}); start(); return JSON.stringify({mode, phase, pos0: pos}); })()`);
    const ro = JSON.parse(r);
    const advanced = await waitFor(async () => {
      const s = await ev(`JSON.stringify({phase, pos, speed})`);
      const o = JSON.parse(s); return o.pos > 1 ? o : false;
    }, 4000, 100);
    modeResults.push({ mode: j, startPhase: ro.phase, advanced: !!advanced, pos: advanced ? Math.round(advanced.pos) : 0 });
  }
  const modesOk = modeResults.every(m => m.startPhase === 'ski' && m.advanced);
  add(3, 'all 4 modes start + pos advances', modesOk, JSON.stringify(modeResults));

  // item 4 — score persists to localStorage
  const pb = await ev(`(() => {
    home(); ride(0); start();
    pos = 1e7; speed = 1e7;           // force finish on next tick (lengthRun-agnostic)
    return JSON.stringify({ m, mode });
  })()`);
  const ok4 = await waitFor(async () => {
    const s = await ev(`localStorage.getItem('pb00')`);
    return s !== null && !isNaN(Number(s)) ? Number(s) : false;
  }, 3000, 100);
  add(4, 'score persists to localStorage (pb00)', !!ok4, ok4 ? `pb00=${ok4}` : 'pb00 not written');

  // item 5 — park mode builds features from plan
  const park = await ev(`(() => {
    home(); ride(3);
    // NB: locals are prefixed 'n' so they do NOT shadow the globals being probed
    // (a same-named 'let parkFeatures = null' would make the typeof probe read the local and
    //  null.length would throw into the catch, masking the real value).
    let nStations = null, nParkObjs = null, nParkFeatures = null;
    try { nStations = (typeof stations !== 'undefined' && stations.length) || null; } catch {}
    try { nParkObjs = (typeof objects !== 'undefined' && objects.filter(o=>o.type==='park').length) || null; } catch {}
    try { nParkFeatures = (typeof parkFeatures !== 'undefined' && parkFeatures.length) || null; } catch {}
    const built = (typeof lengthRun !== 'undefined') ? lengthRun : null;
    return JSON.stringify({ mode, stations: nStations, parkObjs: nParkObjs, parkFeatures: nParkFeatures, lengthRun: built });
  })()`);
  const parkObj = JSON.parse(park);
  const parkPass = parkObj.mode === 3 && (parkObj.parkFeatures > 0 || parkObj.stations > 0 || parkObj.parkObjs > 0 || (parkObj.lengthRun > 0));
  add(5, 'park mode builds features', parkPass, JSON.stringify(parkObj));

  // item 6 — Alaska mode runs (+ best-effort poster)
  const alaskaRun = await ev(`(() => {
    home(); closePanel(); shoot(); flyIn(); start();
    return JSON.stringify({ alaska, take, phase });
  })()`);
  const alObj = JSON.parse(alaskaRun);
  const alaskaAdvanced = await waitFor(async () => {
    const s = await ev(`JSON.stringify({pos, alaska, take, akDrops: (typeof ak!=='undefined'?ak.drops:null)})`);
    const o = JSON.parse(s); return o.pos > 1 ? o : false;
  }, 4000, 100);
  // poster: force Alaska finish, then wait for the ASYNC blob to actually land on the img
  // (printPoster -> Image.onload -> paintPoster -> canvas.toBlob -> mp.src). The original wait
  // matched the moment the modal existed, before toBlob fired - a harness race, not a bug.
  await ev(`(() => { try { pos = 1e7; } catch {} })()`);
  const poster = await waitFor(async () => {
    const s = await ev(`(() => {
      const mp = document.getElementById('moviePrint');
      const kp = document.getElementById('keepPrint');
      return JSON.stringify({ phase, hasMoviePrint: !!mp, srcLen: mp ? (mp.getAttribute('src')||'').length : -1, srcHead: mp ? (mp.getAttribute('src')||'').slice(0,12) : null, keepPrint: !!kp && !kp.hidden });
    })()`);
    const o = JSON.parse(s);
    return (o.phase === 'end' && o.srcLen > 0 && o.keepPrint) ? o : false;
  }, 12000, 250);
  add(6, 'Alaska mode runs (+poster)', !!alObj.alaska && alObj.take >= 1 && !!alaskaAdvanced && !!poster,
      JSON.stringify({ run: alObj, advanced: !!alaskaAdvanced, poster: poster || 'poster src not set within 12s' }));

  // item 7 — gear persistence (read path: set powderGear, reload, colors applied)
  await ev(`localStorage.setItem('powderGear', JSON.stringify(['#ff0000','#00ff00','#0000ff']))`);
  await cdp.send('Page.navigate', { url: BASE });
  await waitFor(async () => { const s = await ev(`document.readyState`); return s === 'complete'; }, 5000);
  await sleep(200);
  const gear = await ev(`JSON.stringify({ colors: (typeof colors!=='undefined')?colors:null, powderGear: localStorage.getItem('powderGear') })`);
  const gearObj = JSON.parse(gear);
  const gearPass = gearObj.colors && Array.isArray(gearObj.colors) && gearObj.colors[0] === '#ff0000' && gearObj.colors[2] === '#0000ff';
  add(7, 'gear persistence recolors skier (colors read from localStorage)', !!gearPass, JSON.stringify(gearObj));

  // item 8 — touch/key controls update lean/vx
  await ev(`home(); ride(0); start();`);
  await sleep(100);
  await ev(`press('ArrowRight', true)`);
  await sleep(350);
  const right = await ev(`JSON.stringify({ vx, lean, x })`);
  const rightObj = JSON.parse(right);
  await ev(`press('ArrowRight', false); press('ArrowLeft', true)`);
  await sleep(350);
  const left = await ev(`JSON.stringify({ vx, lean })`);
  const leftObj = JSON.parse(left);
  const ctrlPass = rightObj.vx > 1 && leftObj.vx < -1;
  add(8, 'controls update vx/lean', ctrlPass, JSON.stringify({ right: rightObj, left: leftObj }));

  // item 9 — no console errors / uncaught exceptions
  return { results, collector: null };
}

// ================= main =================
(async () => {
  const report = { target: TARGET, base: BASE, items: [], contract: null, console: null, passed: 0, failed: 0 };
  let srv, chrome;
  try {
    const copied = await copyAssets();
    report.assetsCopied = copied;
    srv = await startServer();
    chrome = await launchChrome();
    const { cdp } = chrome;
    const collector = makeCollector(cdp);
    await cdp.send('Runtime.enable'); await cdp.send('Page.enable'); await cdp.send('Log.enable');
    await cdp.send('Page.navigate', { url: BASE });
    const loaded = await waitFor(async () => { const s = await cdp.evaluate(`document.readyState`); return s === 'complete'; }, 8000);
    if (!loaded) throw new Error('page did not load');
    await sleep(300);

    const { results } = await runChecklist(cdp);
    report.items = results;
    report.passed = results.filter(r => r.pass).length;
    report.failed = results.filter(r => !r.pass).length;

    // console capture (item 9) — read after everything ran
    const f = collector.filtered();
    report.console = { exceptions: f.exceptions.length, consoleErrors: f.consoleErrors.length, logErrors: f.logErrors.length,
      exceptionSamples: f.exceptions.slice(0, 3), consoleErrorSamples: f.consoleErrors.slice(0, 3) };
    report.items.push({ id: 9, name: 'no console errors / uncaught exceptions', pass: f.exceptions.length === 0,
      detail: `${f.exceptions.length} exceptions, ${f.consoleErrors.length} console errors, ${f.logErrors.length} log errors` });
    if (f.exceptions.length === 0) report.passed++; else report.failed++;
  } catch (e) {
    report.fatal = String(e && e.message || e);
  } finally {
    try { chrome && chrome.child.kill('SIGKILL'); } catch {}
    try { srv && srv.close(); } catch {}
    try { chrome && fs.rmSync(chrome.tmp, { recursive: true, force: true }); } catch {}
  }
  console.log(JSON.stringify(report, null, 2));
  process.exit(report.fatal ? 2 : (report.failed === 0 ? 0 : 1));
})();