'use strict';
// Phase 3C.2 corrected preview: environment-aware staging + camera + expressions for the first eight beats.
// node --experimental-strip-types v58-phase3c2/preview.cjs --render <out folder> [--plan-only]
const fs = require('node:fs'), path = require('node:path'), crypto = require('node:crypto');
const hash = f => crypto.createHash('sha256').update(fs.readFileSync(f)).digest('hex');
const { buildShots } = require('./tools/build-shots.cjs');

async function render(folder, planOnly) {
  const root = path.resolve(__dirname, '..'), dir = path.resolve(folder);
  const { planShot } = await import('./rig/planner.ts');
  const { preview, meta, bake } = await buildShots(dir);
  const { poseAt } = await import('../v55/rig/performer55.ts');
  const wav = path.join(root, 'v57/public', preview.narration.file);
  if (!fs.existsSync(wav) || hash(wav) !== hash(path.join(dir, 'narration.wav'))) throw Error('Approved public narration missing or different; no render');
  const plans = []; let prev;
  preview.shots.forEach((s, k) => { const pl = planShot(preview.runs[k], s.camera.size, prev); plans.push(pl); if (pl.staging !== 'as-staged') prev = pl.staging; });
  preview.runs = plans.map(p => p.run);
  preview.cam58 = {}; preview.insert58 = [];
  plans.forEach((p, k) => { const id = preview.shots[k].id; preview.cam58[id] = p.cam; if (p.insert) preview.insert58.push(id); preview.runs[k].subjects = { [id]: Object.values(p.run.subjects)[0] }; });
  // the planner's restaged runs carry their own keys; the renderer resolves the run of a frame by from/to, so re-key them to the shot id
  preview.runs.forEach((r, k) => { r.key = preview.shots[k].id; });
  // animation diagnostics of the final runs (same check as 3C.1)
  const report = plans.map((p, k) => { const b = bake(preview.runs[k].scene), d = new Set(b.diagnostics); for (let f = preview.runs[k].from; f < preview.runs[k].to; f++) for (const a of preview.runs[k].scene.actors) for (const x of poseAt(b, a.id, f).diagnostics) d.add(x); return { shot: p.id, kind: meta[k].kind, status: p.status, staging: p.staging, insert: p.insert, requested: p.requested, camera: p.cam.from, candidates: `${p.passing}/${p.candidates}`, before: p.before, after: p.chosen, notes: p.notes, diagnostics: [...d] }; });
  const output = path.join(root, 'out', 'v58-phase3c2-' + Date.now());
  fs.mkdirSync(output); fs.writeFileSync(path.join(output, 'camera-plan-3c2.json'), JSON.stringify(report, null, 2));
  console.table(report.map(x => ({ shot: x.shot, kind: x.kind, status: x.status, staging: x.staging, face: +x.after.minFace.toFixed(2), hand: +x.after.minHand.toFixed(2), prop: +x.after.minProp.toFixed(2), fg: +x.after.fgCover.toFixed(2), diag: x.diagnostics.length })));
  if (report.some(x => x.status !== 'ok')) console.log('WARNING: not every shot passed environment QC - see camera-plan-3c2.json');
  if (planOnly) { console.log('Plan only: ' + output); return; }
  preview.id = path.basename(output);
  const moduleDir = path.join(root, 'v58-phase3c2/render');
  fs.writeFileSync(path.join(moduleDir, 'preview.json'), JSON.stringify(preview));
  const nm = path.resolve(root, '../noa-engine/node_modules'), req = require('node:module').createRequire(path.join(nm, 'noop.js'));
  const { bundle } = req('@remotion/bundler'), { selectComposition, renderMedia } = req('@remotion/renderer');
  const serveUrl = await bundle({ entryPoint: path.join(moduleDir, 'index.tsx'), publicDir: path.join(root, 'v57/public'), enableCaching: false, webpackOverride: c => ({ ...c, resolve: { ...c.resolve, modules: [nm, 'node_modules'] } }) });
  const browserExecutable = 'C:/Program Files/Google/Chrome/Application/chrome.exe', inputProps = { story: preview };
  const composition = await selectComposition({ serveUrl, id: 'V58-Preview', inputProps, browserExecutable });
  const video = path.join(output, 'preview.mp4');
  await renderMedia({ composition, serveUrl, inputProps, codec: 'h264', outputLocation: video, concurrency: 2, browserExecutable, onProgress: ({ progress }) => { if (Math.floor(progress * 100) % 10 === 0) process.stdout.write('\rRendering ' + Math.floor(progress * 100) + '%   '); } });
  console.log('\nSaved ' + video);
}
(async () => { if (process.argv[2] === '--render') await render(process.argv[3], process.argv.includes('--plan-only')); else throw Error('Usage: --render <out folder> [--plan-only]'); })().catch(e => { console.error(e.stack); process.exitCode = 1; });
