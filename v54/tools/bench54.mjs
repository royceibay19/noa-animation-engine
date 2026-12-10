// V5.4 performance benchmark (measured): quality presets x concurrency on the same 150 story frames of a real V5.4
// run (scene only: environment, extras, vehicles, characters). CPU % and RAM sampled during each render.
//   node v54/tools/bench54.mjs <v54 run folder> [frames=150]
import fs from 'node:fs';
import path from 'node:path';
import {createRequire} from 'node:module';
import {fileURLToPath} from 'node:url';
import {attachEnvironment} from '../world/attach54.ts';
import {resolve as resolveCharacter} from '../../v53/characters/registry.ts';
import {startMonitor} from './perfmon.mjs';

const V54 = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..'), ROOT = path.resolve(V54, '..');
const V4NM = path.resolve(ROOT, '..', 'noa-engine', 'node_modules'), CHROME = 'C:/Program Files/Google/Chrome/Application/chrome.exe';
const run = path.resolve(process.argv[2]), N = Number(process.argv[3] ?? 150);
const base = JSON.parse(fs.readFileSync(path.join(run, 'story.json'), 'utf8'));
for (const r of base.runs) r.scene.actors = r.scene.actors.filter(a => !a.id.startsWith('extra'));
const variant = (preset) => {const s = JSON.parse(JSON.stringify(base)); attachEnvironment(s, {mode: 'v54', preset, seed: base.env54.seed, resolveCharacter, log: () => {}}); return s;};
const stories = {draft: variant('draft'), standard: variant('standard'), high: variant('high')};
// QC compositions (scene only) for the three variants; ids are unique per preset
const items = Object.entries(stories).map(([k, s]) => ({story: {...s, id: `${s.id}-${k}`}, hook: {total: s.durationInFrames}, qc: {}}));
const dataFile = path.join(V54, 'data', 'render.json'), keep = fs.readFileSync(dataFile, 'utf8');
fs.writeFileSync(dataFile, JSON.stringify(items));
const req = createRequire(path.join(V4NM, 'noop.js'));
const {bundle} = req('@remotion/bundler'), {selectComposition, renderMedia} = req('@remotion/renderer');
let serveUrl;
try {serveUrl = await bundle({entryPoint: path.join(V54, 'render', 'index.ts'), publicDir: path.join(V54, 'public'), enableCaching: false, webpackOverride: c => ({...c, resolve: {...c.resolve, modules: [V4NM, 'node_modules']}})});}
finally {fs.writeFileSync(dataFile, keep);}
// the window with the most background activity (extras + vehicles) of the standard variant
const r0 = stories.standard.runs.reduce((a, b) => ((b.scene.actors.length + (stories.standard.env54.runs[b.key].vehicles.length)) > (a.scene.actors.length + stories.standard.env54.runs[a.key].vehicles.length) ? b : a));
const from = r0.from, to = Math.min(r0.to - 1, from + N - 1);
const cfg = [['draft', 2], ['standard', 2], ['high', 2], ['standard', 1], ['standard', 3], ['standard', 4]];
const results = [];
for (const [preset, conc] of cfg) {
  const id = `QC-${base.id}-${preset}`, comp = await selectComposition({serveUrl, id, browserExecutable: CHROME});
  const out = path.join(V54, 'tmp', 'bench.mp4'), t = Date.now(), mon = startMonitor();
  await renderMedia({composition: comp, serveUrl, codec: 'h264', outputLocation: out, concurrency: conc, frameRange: [from, to], browserExecutable: CHROME, muted: true});
  const perf = mon.stop(), s = (Date.now() - t) / 1000, ex = stories[preset].runs.find(r => r.key === r0.key);
  results.push({preset, concurrency: conc, frames: to - from + 1, seconds: +s.toFixed(1), fps: +((to - from + 1) / s).toFixed(2), extras: ex.scene.actors.filter(a => a.id.startsWith('extra')).length, vehicles: stories[preset].env54.runs[r0.key].vehicles.length, cpuAvgPct: perf.cpuAvgPct, cpuPeakPct: perf.cpuPeakPct, ramPeakGB: perf.ramPeakGB, ramAddedPeakGB: perf.ramAddedPeakGB, freeMinGB: perf.freeMinGB});
  console.log(JSON.stringify(results.at(-1)));
}
fs.rmSync(path.join(V54, 'tmp', 'bench.mp4'), {force: true});
fs.mkdirSync(path.join(V54, 'bench'), {recursive: true});
fs.writeFileSync(path.join(V54, 'bench', 'bench54.json'), JSON.stringify({run, scene: r0.location, frameRange: [from, to], machine: {cpu: 'AMD Ryzen 5 5500 (6C/12T)', gpu: 'RX 580 2048SP (Chrome default GL backend)', ramGB: 16}, results}, null, 2));
