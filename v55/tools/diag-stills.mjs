// Renders frames of a diagnostic composition into a contact sheet.  node v55/tools/diag-stills.mjs <compId> <out.png> f1,f2,...
import fs from 'node:fs';
import path from 'node:path';
import {createRequire} from 'node:module';
import {spawnSync} from 'node:child_process';
import {fileURLToPath} from 'node:url';
const V55 = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..'), ROOT = path.resolve(V55, '..');
const V4NM = path.resolve(ROOT, '..', 'noa-engine', 'node_modules'), CHROME = 'C:/Program Files/Google/Chrome/Application/chrome.exe';
const [id, out, list] = process.argv.slice(2), frames = list.split(',').map(Number);
const req = createRequire(path.join(V4NM, 'noop.js'));
const {bundle} = req('@remotion/bundler'), {selectComposition, renderStill} = req('@remotion/renderer');
const serveUrl = await bundle({entryPoint: path.join(V55, 'render', 'index.ts'), publicDir: path.join(ROOT, 'v54', 'public'), enableCaching: false, webpackOverride: c => ({...c, resolve: {...c.resolve, modules: [V4NM, 'node_modules']}})});
const comp = await selectComposition({serveUrl, id, browserExecutable: CHROME});
const dir = path.join(V55, 'tmp', 'stills'); fs.mkdirSync(dir, {recursive: true});
const files = [];
for (const f of frames) {const p = path.join(dir, `${id}-${f}.png`); await renderStill({composition: comp, serveUrl, frame: f, output: p, browserExecutable: CHROME, scale: .3}); files.push(p);}
const cols = Math.min(8, files.length);
spawnSync('ffmpeg', ['-y', '-v', 'error', ...files.flatMap(f => ['-i', f]), '-filter_complex', `${files.map((_, i) => `[${i}:v]crop=324:330:0:246[v${i}]`).join(';')};${files.map((_, i) => `[v${i}]`).join('')}xstack=inputs=${files.length}:layout=${files.map((_, i) => `${(i % cols) * 324}_${Math.floor(i / cols) * 330}`).join('|')}`, out]);
console.log(out);
