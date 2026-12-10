// node v53/tools/regress/pixel-regress.mjs <v53 run folder with built-in characters only>: renders the same frames of the
// run's final props (v53/data/render.json) with the V5.2 player and the V5.3 player and compares them (ffmpeg PSNR; inf = identical).
import fs from 'node:fs';
import path from 'node:path';
import {createRequire} from 'node:module';
import {spawnSync} from 'node:child_process';
import {fileURLToPath} from 'node:url';
const HERE = path.dirname(fileURLToPath(import.meta.url)), ROOT = path.resolve(HERE, '..', '..', '..');
const V4NM = path.resolve(ROOT, '..', 'noa-engine', 'node_modules'), CHROME = 'C:/Program Files/Google/Chrome/Application/chrome.exe';
const run = path.resolve(process.argv[2]), out = path.join(run, 'regress-v52-vs-v53'); fs.mkdirSync(out, {recursive: true});
const item = JSON.parse(fs.readFileSync(path.join(ROOT, 'v53', 'data', 'render.json'), 'utf8'))[0];
if (Object.values(item.story.castProfiles ?? {}).some(x => x.profile.kind === 'custom')) throw new Error('needs a run with built-in characters only (V5.2 cannot draw custom ones)');
const req = createRequire(path.join(V4NM, 'noop.js'));
const {bundle} = req('@remotion/bundler'), {selectComposition, renderStill} = req('@remotion/renderer');
const serveUrl = await bundle({entryPoint: path.join(HERE, 'index.tsx'), publicDir: path.join(ROOT, 'v53', 'public'), enableCaching: false, webpackOverride: c => ({...c, resolve: {...c.resolve, modules: [V4NM, 'node_modules']}})});
const h = item.hook, S = item.story.shots, frames = [5, h.offset + 20, h.hookEnd + 30, ...S.map(s => h.offset + Math.round((s.startFrame + s.endFrame) / 2)).filter(f => f > h.hookEnd && f < h.comment.from), h.comment.from + 15, h.outroPlan.from + 20];
const res = [];
for (const id of ['P52', 'P53']) {
  const comp = {...(await selectComposition({serveUrl, id, inputProps: item, browserExecutable: CHROME})), durationInFrames: h.total};
  for (const f of frames) await renderStill({composition: comp, serveUrl, frame: f, output: path.join(out, `${id}-f${f}.png`), inputProps: item, browserExecutable: CHROME});
}
for (const f of frames) {
  const r = spawnSync('ffmpeg', ['-hide_banner', '-i', path.join(out, `P52-f${f}.png`), '-i', path.join(out, `P53-f${f}.png`), '-lavfi', 'psnr', '-f', 'null', '-'], {encoding: 'utf8'});
  res.push({frame: f, psnr: (r.stderr.match(/average:(\S+)/) ?? [])[1]});
}
fs.writeFileSync(path.join(out, 'result.json'), JSON.stringify(res, null, 1)); console.log(JSON.stringify(res));
