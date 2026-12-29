// Proves the live preview and the final render are the same picture: photographs the real page in Chrome and compares it with renderer stills.
//   node --no-warnings --experimental-strip-types studio\cinematic\check-preview.mjs [<scene file> <frame>[,<frame>]]
import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';
import {spawnSync} from 'node:child_process';
import {fileURLToPath} from 'node:url';
import {openChrome} from './chrome.mjs';
import {startServer} from './serve.mjs';
import {openDoc} from './render.mjs';
import {loadScene} from './load.mjs';

const LEAST = .999;
const [only, frames] = process.argv.slice(2);
const jobs = only ? [[only, (frames ?? '60').split(',').map(Number)]] : [['sample-champorado', [60, 300, 560]], ['v4:episode.json', [80, 720]], ['wide', [60, 300, 560]], ['wide-v4', [80, 720]]];
// the same two files as wide videos, in a folder of their own
const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'noa-preview-')), scenes = path.join(path.dirname(fileURLToPath(import.meta.url)), 'scenes');
for (const f of fs.readdirSync(scenes)) if (f.endsWith('.json')) fs.copyFileSync(path.join(scenes, f), path.join(dir, f));
for (const [name, id] of [['wide', 'sample-champorado'], ['wide-v4', 'v4:episode.json']]) if (!fs.existsSync(path.join(dir, `${name}.json`))) fs.writeFileSync(path.join(dir, `${name}.json`), JSON.stringify({...loadScene(id).doc, frame: '16:9'}));
const out = path.join(path.dirname(fileURLToPath(import.meta.url)), '../../out', `cinematic-check-${Date.now()}`);
fs.mkdirSync(out, {recursive: true});
const wait = ms => new Promise(ok => setTimeout(ok, ms));
const {url, close} = await startServer(0, dir);
const chrome = await openChrome();

async function photograph(id, frame, file) {
  const {call, close: shut} = await chrome.page(`${url}/?scene=${encodeURIComponent(id)}&frame=${frame}`, [1700, 1500]);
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
  await shut();
  if (same < 4) throw Error(`the preview of ${id} at frame ${frame} never settled`);
  fs.writeFileSync(file, Buffer.from(last, 'base64'));
}
let bad = 0;
try {
  for (const [id, list] of jobs) {
    const {doc, words} = loadScene(id, dir), renderer = await openDoc(doc, words), name = id.replace(/[^\w-]+/g, '-');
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
  await chrome.close(); await close();
}
console.log(out);
process.exit(bad ? 1 : 0);
