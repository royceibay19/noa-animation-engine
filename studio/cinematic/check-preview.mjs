// Proves the live preview and the final render are the same picture: photographs the real page in Chrome and compares it with renderer stills.
//   node --no-warnings --experimental-strip-types studio\cinematic\check-preview.mjs [<scene file> <frame>[,<frame>]]
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import {spawn, spawnSync} from 'node:child_process';
import {fileURLToPath} from 'node:url';
import {startServer} from './serve.mjs';
import {openCinema} from './render.mjs';

const CHROME = 'C:/Program Files/Google/Chrome/Application/chrome.exe', LEAST = .99;
const [only, frames] = process.argv.slice(2);
const jobs = only ? [[only, frames.split(',').map(Number)]] : [['sample-champorado', [60, 300, 560]], ['v4:episode.json', [80, 720]]];
const out = path.join(path.dirname(fileURLToPath(import.meta.url)), '../../out', `cinematic-check-${Date.now()}`), profile = fs.mkdtempSync(path.join(os.tmpdir(), 'noa-check-'));
fs.mkdirSync(out, {recursive: true});
const wait = ms => new Promise(ok => setTimeout(ok, ms));
const {url, close} = await startServer(0);
const chrome = spawn(CHROME, ['--headless=new', '--remote-debugging-port=0', `--user-data-dir=${profile}`, '--use-angle=default', '--window-size=1400,1400', '--hide-scrollbars', 'about:blank'], {stdio: ['ignore', 'ignore', 'pipe']});
const port = await new Promise((ok, no) => {let text = ''; const late = setTimeout(() => no(Error('Chrome did not start')), 20000);
  chrome.stderr.on('data', d => {text += d; const m = /ws:\/\/127\.0\.0\.1:(\d+)/.exec(text); if (m) {clearTimeout(late); ok(m[1]);}});});

async function photograph(id, frame, file) {
  const tab = await (await fetch(`http://127.0.0.1:${port}/json/new?about:blank`, {method: 'PUT'})).json(), ws = new WebSocket(tab.webSocketDebuggerUrl), waiting = new Map();
  await new Promise(ok => {ws.onopen = ok;});
  let n = 0;
  ws.onmessage = e => {const m = JSON.parse(e.data); if (m.id) {waiting.get(m.id)(m.result); waiting.delete(m.id);}};
  const call = (method, params = {}) => new Promise(ok => {waiting.set(++n, ok); ws.send(JSON.stringify({id: n, method, params}));});
  await call('Emulation.setDeviceMetricsOverride', {width: 1400, height: 1300, deviceScaleFactor: 1, mobile: false});
  await call('Page.enable');
  await call('Page.navigate', {url: `${url}/?scene=${encodeURIComponent(id)}&frame=${frame}`});
  const look = `(() => {const v = document.querySelector('.view'); if (!v || !v.querySelector('canvas')) return null; const r = v.getBoundingClientRect(); return {x: r.x, y: r.y, width: r.width, height: r.height};})()`;
  // drawings on characters load a moment after the scene: wait until the picture has stopped changing
  let last = '', same = 0;
  for (let i = 0; i < 80 && same < 4; i++) {
    await wait(250);
    const box = (await call('Runtime.evaluate', {expression: look, returnByValue: true})).result.value;
    if (!box) continue;
    const {data} = await call('Page.captureScreenshot', {format: 'png', clip: {...box, scale: 1}});
    same = data === last ? same + 1 : 0; last = data;
  }
  ws.close(); await fetch(`http://127.0.0.1:${port}/json/close/${tab.id}`);
  if (same < 4) throw Error(`the preview of ${id} at frame ${frame} never settled`);
  fs.writeFileSync(file, Buffer.from(last, 'base64'));
}
let bad = 0;
try {
  for (const [id, list] of jobs) {
    const {renderer} = await openCinema(id), name = id.replace(/[^\w-]+/g, '-');
    for (const f of list) {
      const [a, b] = ['preview', 'render'].map(k => path.join(out, `${name}-${f}-${k}.png`));
      await photograph(id, f, a); await renderer.still(f / 30, b);
      const said = spawnSync('ffmpeg', ['-hide_banner', '-nostdin', '-i', a, '-i', b, '-lavfi', '[0]format=rgb24[x];[1]format=rgb24[y];[x][y]ssim', '-f', 'null', '-'], {encoding: 'utf8', timeout: 60000}).stderr;
      const score = Number(/All:([\d.]+)/.exec(said)?.[1] ?? NaN), good = score >= LEAST;
      if (!good) bad++;
      console.log(`${good ? 'same     ' : 'DIFFERENT'} ${id} frame ${f}: ${score}`);
    }
  }
} finally {
  chrome.kill(); await close(); await wait(500);
  try {fs.rmSync(profile, {recursive: true, force: true});} catch { /* Chrome may still hold a file in its temporary profile */ }
}
console.log(out);
process.exit(bad ? 1 : 0);
