// M7 render benchmark (measured, not assumed): renders the same 120 frames of the last produced story with
// different Chrome GL backends and concurrency, on this PC (Ryzen 5 5500, RX 580 2048SP, 16 GB).
//   node m7/bench.mjs [frames=120]
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import {createRequire} from 'node:module';
import {fileURLToPath} from 'node:url';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(HERE, '..');
const V4NM = path.resolve(ROOT, '..', 'noa-engine', 'node_modules');
const CHROME = 'C:/Program Files/Google/Chrome/Application/chrome.exe';
const N = Number(process.argv[2] ?? 120);
const items = JSON.parse(fs.readFileSync(path.join(HERE, 'data', 'render.json'), 'utf8'));
if (!items.length) throw Error('run make-video-v5.cmd first (m7/data/render.json is empty)');
const it = items[0];
const req = createRequire(path.join(V4NM, 'noop.js'));
const {bundle} = req('@remotion/bundler');
const {selectComposition, renderMedia} = req('@remotion/renderer');
const serveUrl = await bundle({entryPoint: path.join(HERE, 'render', 'index.ts'), publicDir: path.join(HERE, 'public'), enableCaching: false,
  webpackOverride: c => ({...c, resolve: {...c.resolve, modules: [V4NM, 'node_modules']}})});
const configs = [
  {gl: null, concurrency: 1}, {gl: null, concurrency: 2}, {gl: null, concurrency: 3}, {gl: null, concurrency: 4},
  {gl: 'angle', concurrency: 2}, {gl: 'vulkan', concurrency: 2}, {gl: 'swiftshader', concurrency: 2},
];
const start = it.hook.offset;   // story frames (3D scene + rig), not the end card
const out = {machine: {cpu: os.cpus()[0].model, cores: os.cpus().length, ramGB: Math.round(os.totalmem() / 2 ** 30)}, story: it.story.id, frames: N, frameRange: [start, start + N - 1], results: []};
const dir = path.join(HERE, 'bench'); fs.mkdirSync(dir, {recursive: true});
for (const c of configs) {
  const t = Date.now();
  try {
    const comp = await selectComposition({serveUrl, id: `M7-${it.story.id}`, inputProps: it, browserExecutable: CHROME, chromiumOptions: c.gl ? {gl: c.gl} : {}});
    await renderMedia({composition: comp, serveUrl, codec: 'h264', outputLocation: path.join(dir, 'bench-tmp.mp4'), inputProps: it, concurrency: c.concurrency, frameRange: [start, start + N - 1], browserExecutable: CHROME, chromiumOptions: c.gl ? {gl: c.gl} : {}});
    const s = (Date.now() - t) / 1000;
    out.results.push({...c, gl: c.gl ?? 'default', seconds: +s.toFixed(1), fps: +(N / s).toFixed(2)});
  } catch (e) {out.results.push({...c, gl: c.gl ?? 'default', error: String(e.message ?? e).split('\n')[0].slice(0, 160)});}
  console.log(JSON.stringify(out.results.at(-1)));
}
fs.rmSync(path.join(dir, 'bench-tmp.mp4'), {force: true});
const ok = out.results.filter(r => r.fps);
out.best = ok.reduce((a, b) => b.fps > a.fps ? b : a);
fs.writeFileSync(path.join(dir, 'bench.json'), JSON.stringify(out, null, 2));
console.log('best:', JSON.stringify(out.best));
