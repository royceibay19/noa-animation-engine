// Renders preview stills of every V5.4 family (wide + medium, empty sets) into a contact sheet.
//   node v54/tools/env-stills.mjs [outDir]
import fs from 'node:fs';
import path from 'node:path';
import {createRequire} from 'node:module';
import {spawnSync} from 'node:child_process';
import {fileURLToPath} from 'node:url';
import {FAMILIES} from '../env/families.ts';

const V54 = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..'), ROOT = path.resolve(V54, '..');
const V4NM = path.resolve(ROOT, '..', 'noa-engine', 'node_modules'), CHROME = 'C:/Program Files/Google/Chrome/Application/chrome.exe';
const out = path.resolve(process.argv[2] ?? path.join(V54, 'tmp', 'stills')); fs.mkdirSync(out, {recursive: true});
const TAN = Math.tan(20 * Math.PI / 180);
const shots = [];
for (const f of FAMILIES) {
  const t = Object.values(f.def.subjects)[0] ?? [0, 1.1, 0], c = f.def.marks.center.pos, look = [c[0], 1.15, c[2] - .3];
  const ctx = f.id === 'flooded_street' ? {timeOfDay: 'day', weather: 'flood', lighting: 'storm'} : f.id === 'barangay_street' ? {timeOfDay: 'night', weather: 'clear', lighting: 'dramatic'} : {timeOfDay: 'day', weather: 'clear', lighting: f.outdoor ? 'neutral' : 'warm'};
  for (const [size, h] of [['WS', 4.2], ['MS', 2.1]]) {const d = h / (2 * TAN); shots.push({key: f.key, seed: 1234, ...ctx, pos: [look[0], look[1] + (size === 'WS' ? .5 : .1), look[2] + d], look, fov: 40, label: `${f.key} ${size}`});}
  void t;
}
fs.writeFileSync(path.join(V54, 'data', 'preview.json'), JSON.stringify({shots, per: 1}));
const req = createRequire(path.join(V4NM, 'noop.js'));
const {bundle} = req('@remotion/bundler'), {selectComposition, renderStill} = req('@remotion/renderer');
const serveUrl = await bundle({entryPoint: path.join(V54, 'render', 'index.ts'), publicDir: path.join(ROOT, 'v53', 'public'), enableCaching: false, webpackOverride: c => ({...c, resolve: {...c.resolve, modules: [V4NM, 'node_modules']}})});
const comp = await selectComposition({serveUrl, id: 'EnvPreview', browserExecutable: CHROME});
const files = [];
for (let i = 0; i < shots.length; i++) {const f = path.join(out, `s${String(i).padStart(2, '0')}.png`); const t0 = Date.now(); await renderStill({composition: comp, serveUrl, frame: i, output: f, browserExecutable: CHROME, scale: .4}); files.push(f); console.log(shots[i].label, ((Date.now() - t0) / 1000).toFixed(1) + 's');}
const cols = 8;
spawnSync('ffmpeg', ['-y', '-v', 'error', ...files.flatMap(f => ['-i', f]), '-filter_complex', `${files.map((_, i) => `[${i}:v]scale=216:384[v${i}]`).join(';')};${files.map((_, i) => `[v${i}]`).join('')}xstack=inputs=${files.length}:layout=${files.map((_, i) => `${(i % cols) * 216}_${Math.floor(i / cols) * 384}`).join('|')}`, path.join(out, 'sheet.png')]);
console.log('sheet', path.join(out, 'sheet.png'));
