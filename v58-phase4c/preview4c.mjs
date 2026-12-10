// Phase 4C full preview: director -> safe trajectories -> QC (+determinism) -> render 540x960 30 fps with the approved narration -> sampled frames.
// node --no-warnings --experimental-strip-types v58-phase4c/preview4c.mjs <out folder> [--plan-only] [--lang en|tl]
import fs from 'node:fs';
import path from 'node:path';
import {createRequire} from 'node:module';
import {fileURLToPath} from 'node:url';
const here = path.dirname(fileURLToPath(import.meta.url)), root = path.resolve(here, '..'), require = createRequire(import.meta.url);
const folder = process.argv[2], planOnly = process.argv.includes('--plan-only'), li = process.argv.indexOf('--lang');
if (!folder) throw Error('Usage: preview4c.mjs <out folder> [--plan-only] [--lang en|tl]');
const opts = li > 0 ? {lang: process.argv[li + 1]} : {};
const {build4c} = await import('./tools/story4c.mjs');
const {runQC4c} = await import('./tools/qc4c.mjs');
const t0 = Date.now(), r = await build4c(folder, opts);
const qc = await runQC4c(r, () => build4c(folder, opts));
const out = path.join(root, 'out', 'v58-phase4c-' + Date.now()); fs.mkdirSync(out);
fs.writeFileSync(path.join(out, 'shots-4c.json'), JSON.stringify(r.reports, null, 2));
fs.writeFileSync(path.join(out, 'qc-4c.json'), JSON.stringify(qc, null, 2));
for (const c of qc) console.log((c.pass ? 'PASS ' : (c.advisory ? 'WARN ' : 'FAIL ')) + c.name + '\n      ' + c.detail);
const counts = qc.find(c => c.counts)?.counts; console.log('\nplanning + QC: ' + ((Date.now() - t0) / 1000).toFixed(0) + ' s', JSON.stringify(counts));
if (qc.some(c => !c.pass && !c.advisory)) console.log('\nQC has FAILURES - see ' + out);
if (planOnly) {console.log('Plan only: ' + out); process.exit(0);}
const {story, comp, subs} = r;
const shots = subs.map(s => ({...comp.shots[s.parentIdx], id: s.id, startFrame: s.start, endFrame: s.end, lighting: s.plan.lighting, transitionIn: s.k === 0 ? comp.shots[s.parentIdx].transitionIn : 'cut', camera: {...comp.shots[s.parentIdx].camera, size: s.result.size}}));
const runs = subs.map(s => {const x = structuredClone(s.run); x.key = s.id; delete x.fx; return x;});
const preview = {...story, id: path.basename(out), lang: r.lang, shots, runs, cast: [...story.cast.filter(c => !comp.castExtra.find(x => x.role === c.role)), ...comp.castExtra], env54: r.env54, fx4b: r.fx4b, cam4c: r.cam4c, insert58: [], wardrobe53: [], camera51: {}, corrections: {}};
const moduleDir = path.join(root, 'v58-phase4c/render');
fs.writeFileSync(path.join(moduleDir, 'preview.json'), JSON.stringify(preview));
const nm = path.resolve(root, '../noa-engine/node_modules'), req = require('node:module').createRequire(path.join(nm, 'noop.js'));
const {bundle} = req('@remotion/bundler'), {selectComposition, renderMedia} = req('@remotion/renderer');
const t1 = Date.now();
const serveUrl = await bundle({entryPoint: path.join(moduleDir, 'index.tsx'), publicDir: path.join(root, 'v57/public'), enableCaching: false, webpackOverride: c => ({...c, resolve: {...c.resolve, modules: [nm, 'node_modules']}})});
const browserExecutable = 'C:/Program Files/Google/Chrome/Application/chrome.exe', inputProps = {story: preview};
const composition = await selectComposition({serveUrl, id: 'V58-Preview', inputProps, browserExecutable});
const video = path.join(out, 'preview-4c.mp4'); let last = -1;
await renderMedia({composition, serveUrl, inputProps, codec: 'h264', outputLocation: video, concurrency: 3, browserExecutable, onProgress: ({progress}) => {const p = Math.floor(progress * 10) * 10; if (p !== last) {last = p; console.log('render ' + p + '%  ' + ((Date.now() - t1) / 1000).toFixed(0) + 's');}}});
const runtime = (Date.now() - t1) / 1000; fs.writeFileSync(path.join(out, 'runtime.json'), JSON.stringify({renderSeconds: +runtime.toFixed(1), planningSeconds: +((t1 - t0) / 1000).toFixed(1)}));
console.log('Saved ' + video + '  (render ' + (runtime / 60).toFixed(1) + ' min)');
const {sample} = await import('./tools/frames4c.mjs'); console.log(JSON.stringify(sample(out)));
