'use strict';
// M2 renderer: node m2/render-m2.cjs [--stills-only] [clipId...]
// Uses Remotion from V4's node_modules READ-ONLY (no install, bundle cache disabled, bundle in OS temp).
const fs = require('fs');
const path = require('path');
const {build, CLIPS} = require('./build-clips.cjs');

const ROOT = path.resolve(__dirname, '..');
const V4NM = path.resolve(ROOT, '..', 'noa-engine', 'node_modules');
const {bundle} = require(path.join(V4NM, '@remotion', 'bundler'));
const {selectComposition, renderMedia, renderStill} = require(path.join(V4NM, '@remotion', 'renderer'));
const CHROME = 'C:/Program Files/Google/Chrome/Application/chrome.exe';

async function main() {
  const args = process.argv.slice(2);
  const stillsOnly = args.includes('--stills-only');
  const only = args.filter(a => !a.startsWith('--'));
  const clips = CLIPS.filter(c => !only.length || only.includes(c.id)).map(build);
  const runDir = path.join(ROOT, 'out', `m2-${Date.now()}`);
  fs.mkdirSync(runDir, {recursive: true});
  const t0 = Date.now();
  const serveUrl = await bundle({
    entryPoint: path.join(__dirname, 'render', 'index.ts'),
    publicDir: path.join(__dirname, 'public'),
    enableCaching: false,
    webpackOverride: c => ({...c, resolve: {...c.resolve, modules: [V4NM, 'node_modules']}}),
  });
  const report = {run: runDir, bundleSeconds: (Date.now() - t0) / 1000, clips: []};
  for (const clip of clips) {
    const id = `M2-${clip.id}`;
    const inputProps = {clip};
    const composition = await selectComposition({serveUrl, id, inputProps, browserExecutable: CHROME});
    const dir = path.join(runDir, clip.id);
    fs.mkdirSync(path.join(dir, 'stills'), {recursive: true});
    const s0 = Date.now();
    for (const shot of clip.shots) {
      const len = shot.endFrame - shot.startFrame;
      for (const [tag, f] of [['a', shot.startFrame + 2], ['b', shot.startFrame + Math.floor(len / 2)], ['c', shot.endFrame - 2]]) {
        await renderStill({composition, serveUrl, frame: f, output: path.join(dir, 'stills', `${shot.id}-${tag}-f${f}.png`), inputProps, browserExecutable: CHROME, scale: .5});
      }
    }
    const entry = {id: clip.id, shots: clip.shots.map(s => `${s.id} ${s.startFrame}-${s.endFrame}`), stillSeconds: (Date.now() - s0) / 1000};
    if (!stillsOnly) {
      const r0 = Date.now();
      const out = path.join(dir, `${clip.id}-8s.mp4`);
      await renderMedia({composition, serveUrl, codec: 'h264', outputLocation: out, inputProps, concurrency: Number(process.env.NOA_CONCURRENCY || 2), browserExecutable: CHROME});
      entry.video = out; entry.bytes = fs.statSync(out).size; entry.renderSeconds = (Date.now() - r0) / 1000;
    }
    report.clips.push(entry);
    console.log(JSON.stringify(entry));
  }
  fs.writeFileSync(path.join(runDir, 'report.json'), JSON.stringify(report, null, 2));
  console.log('Run folder: ' + runDir);
}
main().catch(e => {console.error(e); process.exitCode = 1;});
