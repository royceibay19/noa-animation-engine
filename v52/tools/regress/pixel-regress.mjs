// node v52/tools/regress/pixel-regress.mjs <v52 English run folder>: renders the same frames of the run's final props
// with the V5.1 player and the V5.2 player and compares them pixel by pixel (ffmpeg PSNR; "inf" = identical).
import fs from 'node:fs';
import path from 'node:path';
import {createRequire} from 'node:module';
import {spawnSync} from 'node:child_process';
import {fileURLToPath} from 'node:url';
const HERE = path.dirname(fileURLToPath(import.meta.url)), ROOT = path.resolve(HERE, '..', '..', '..');
const V4NM = path.resolve(ROOT, '..', 'noa-engine', 'node_modules'), CHROME = 'C:/Program Files/Google/Chrome/Application/chrome.exe';
const run = path.resolve(process.argv[2]), out = path.join(run, 'regress-v51-vs-v52'); fs.mkdirSync(out, {recursive: true});
const item = JSON.parse(fs.readFileSync(path.join(ROOT, 'v52', 'data', 'render.json'), 'utf8'))[0];
if (item.story.lang !== 'en') throw new Error('needs an English item');
const props = {...item, story: {...item.story}}; delete props.story.lang;   // V5.1 never had a lang field
const req = createRequire(path.join(V4NM, 'noop.js'));
const {bundle} = req('@remotion/bundler'), {selectComposition, renderStill} = req('@remotion/renderer');
const serveUrl = await bundle({entryPoint: path.join(HERE, 'index.tsx'), publicDir: path.join(ROOT, 'v52', 'public'), enableCaching: false, webpackOverride: c => ({...c, resolve: {...c.resolve, modules: [V4NM, 'node_modules']}})});
const h = item.hook, frames = [5, h.offset + 20, h.hookEnd + 30, Math.round((h.hookEnd + h.comment.from) / 2), h.comment.from + 15, h.outroPlan.from + 20, h.outroPlan.press + 10];
const res = [];
for (const [id, p] of [['P51', props], ['P52', item]]) {
  const comp = {...(await selectComposition({serveUrl, id, inputProps: p, browserExecutable: CHROME})), durationInFrames: h.total};
  for (const f of frames) await renderStill({composition: comp, serveUrl, frame: f, output: path.join(out, `${id}-f${f}.png`), inputProps: p, browserExecutable: CHROME});
}
for (const f of frames) {
  const r = spawnSync('ffmpeg', ['-hide_banner', '-i', path.join(out, `P51-f${f}.png`), '-i', path.join(out, `P52-f${f}.png`), '-lavfi', 'psnr', '-f', 'null', '-'], {encoding: 'utf8'});
  res.push({frame: f, psnr: (r.stderr.match(/average:(\S+)/) ?? [])[1]});
}
fs.writeFileSync(path.join(out, 'result.json'), JSON.stringify(res, null, 1)); console.log(JSON.stringify(res));
