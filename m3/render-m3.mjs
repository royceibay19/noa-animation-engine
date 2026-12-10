// M3 renderer.  node m3/render-m3.mjs --identity | [--stills-only] [--gl=angle] [--concurrency=N] [clipId...]
// Remotion is loaded READ-ONLY from V4's node_modules (no install, bundle cache off, bundle in OS temp).
import fs from 'node:fs';
import path from 'node:path';
import {createRequire} from 'node:module';
import {execFileSync, spawnSync} from 'node:child_process';
import {fileURLToPath} from 'node:url';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(HERE, '..');
const V4NM = path.resolve(ROOT, '..', 'noa-engine', 'node_modules');
const req = createRequire(path.join(V4NM, 'noop.js'));
const {bundle} = req('@remotion/bundler');
const {selectComposition, renderMedia, renderStill} = req('@remotion/renderer');
const CHROME = 'C:/Program Files/Google/Chrome/Application/chrome.exe';

const args = process.argv.slice(2);
const opt = k => args.find(a => a.startsWith(`--${k}=`))?.split('=')[1];
const gl = opt('gl');
const concurrency = Number(opt('concurrency') ?? process.env.NOA_CONCURRENCY ?? 2);
const chromiumOptions = gl ? {gl} : {};

async function main() {
  const runDir = path.join(ROOT, 'out', `m3-${Date.now()}`);
  fs.mkdirSync(runDir, {recursive: true});
  const t0 = Date.now();
  const serveUrl = await bundle({
    entryPoint: path.join(HERE, 'render', 'index.ts'), publicDir: path.join(HERE, 'public'), enableCaching: false,
    webpackOverride: c => ({...c, resolve: {...c.resolve, modules: [V4NM, 'node_modules']}}),
  });
  const report = {run: runDir, bundleSeconds: (Date.now() - t0) / 1000, gl: gl ?? 'default', concurrency, results: []};

  if (args.includes('--identity')) {
    for (const c of ['noa', 'sam', 'mia', 'alex']) {
      const composition = await selectComposition({serveUrl, id: `M3-identity-${c}`, browserExecutable: CHROME});
      const png = path.join(runDir, `identity-${c}.png`);
      await renderStill({composition, serveUrl, frame: 0, output: png, browserExecutable: CHROME});
      execFileSync('ffmpeg', ['-hide_banner', '-y', '-loglevel', 'error', '-i', png, '-filter_complex', '[0:v]split[x][y];[x]crop=800:1200:0:0[a];[y]crop=800:1200:800:0[b];[a][b]blend=all_mode=difference,eq=contrast=6', path.join(runDir, `identity-${c}-diff.png`)]);
      report.results.push({character: c, png});
    }
    // ffmpeg prints metrics on stderr; rerun capturing stderr.
    for (const r of report.results) {
      const out = spawnStderr(['-hide_banner', '-i', r.png, '-filter_complex', '[0:v]split[x][y];[x]crop=800:1200:0:0[a];[y]crop=800:1200:800:0[b];[a][b]ssim', '-f', 'null', '-']);
      const out2 = spawnStderr(['-hide_banner', '-i', r.png, '-filter_complex', '[0:v]split[x][y];[x]crop=800:1200:0:0[a];[y]crop=800:1200:800:0[b];[a][b]psnr', '-f', 'null', '-']);
      r.ssim = (out.match(/All:([\d.]+)/) || [])[1]; r.psnr = (out2.match(/average:([\d.inf]+)/) || [])[1];
      console.log(`identity ${r.character}: SSIM ${r.ssim}  PSNR ${r.psnr} dB`);
    }
  } else {
    const {CLIPS} = await import('./build-clips.mjs');
    const only = args.filter(a => !a.startsWith('--'));
    for (const clip of CLIPS.filter(c => !only.length || only.includes(c.id))) {
      const id = `M3-${clip.id}`;
      const composition = await selectComposition({serveUrl, id, browserExecutable: CHROME, chromiumOptions});
      const dir = path.join(runDir, clip.id); fs.mkdirSync(path.join(dir, 'stills'), {recursive: true});
      const entry = {id: clip.id, frames: composition.durationInFrames};
      const s0 = Date.now();
      for (const f of clip.qaFrames(composition.durationInFrames)) await renderStill({composition, serveUrl, frame: f, output: path.join(dir, 'stills', `f${String(f).padStart(3, '0')}.png`), browserExecutable: CHROME, scale: .5, chromiumOptions});
      entry.stillSeconds = (Date.now() - s0) / 1000;
      if (!args.includes('--stills-only')) {
        const r0 = Date.now(), out = path.join(dir, `${clip.id}-m3.mp4`);
        const frameRange = opt('frames') ? opt('frames').split('-').map(Number) : undefined;
        await renderMedia({composition, serveUrl, codec: 'h264', outputLocation: out, concurrency, browserExecutable: CHROME, chromiumOptions, frameRange});
        entry.video = out; entry.bytes = fs.statSync(out).size; entry.renderSeconds = (Date.now() - r0) / 1000;
      }
      report.results.push(entry); console.log(JSON.stringify(entry));
    }
  }
  fs.writeFileSync(path.join(runDir, 'report.json'), JSON.stringify(report, null, 2));
  console.log('Run folder: ' + runDir);
}
function spawnStderr(a) {
  return String(spawnSync('ffmpeg', a, {encoding: 'utf8'}).stderr ?? '');
}
main().catch(e => {console.error(e); process.exitCode = 1;});
