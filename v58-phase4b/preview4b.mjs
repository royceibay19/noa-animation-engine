// Phase 4B full preview: compile 23 events -> plan -> QC -> render (540x960, approved narration) -> sampled-frame sheets.
// node --no-warnings --experimental-strip-types v58-phase4b/preview4b.mjs <out folder> [--plan-only] [--lang en|tl]
import fs from 'node:fs';
import path from 'node:path';
import {createRequire} from 'node:module';
import {fileURLToPath} from 'node:url';
import {execFileSync} from 'node:child_process';
const here = path.dirname(fileURLToPath(import.meta.url)), root = path.resolve(here, '..'), require = createRequire(import.meta.url);
const folder = process.argv[2], planOnly = process.argv.includes('--plan-only'), li = process.argv.indexOf('--lang');
if (!folder) throw Error('Usage: preview4b.mjs <out folder> [--plan-only] [--lang en|tl]');
const {build} = await import('./tools/story4b.mjs');
const {runQC} = await import('./tools/qc4b.mjs');
const {dir, story, ctx, comp, plans, lang} = await build(folder, li > 0 ? {lang: process.argv[li + 1]} : {});
// final runs: planner output (possibly restaged), re-keyed to the shot id (renderer resolves runs by frame range)
const runs = plans.map((p, i) => {const r = structuredClone(p.run); r.key = comp.shots[i].id; return r;});
const qc = await runQC({comp, plans, story, events: ctx.events, dir, runs});
const out = path.join(root, 'out', 'v58-phase4b-' + Date.now()); fs.mkdirSync(out);
const cam58 = {}, insert58 = []; plans.forEach((p, i) => {cam58[comp.shots[i].id] = p.cam; if (p.insert) insert58.push(comp.shots[i].id);});
const preview = {...story, id: path.basename(out), lang, shots: comp.shots, runs, cast: [...story.cast.filter(c => !comp.castExtra.find(x => x.role === c.role)), ...comp.castExtra], env54: comp.env54, fx4b: comp.fx4b, cam58, insert58, wardrobe53: [], camera51: {}, corrections: {}};
fs.writeFileSync(path.join(out, 'storyboard-4b.json'), JSON.stringify({meta: comp.meta, boards: comp.boards}, null, 2));
fs.writeFileSync(path.join(out, 'camera-plan-4b.json'), JSON.stringify(plans.map((p, i) => ({shot: p.id, kind: comp.boards[i].kind, status: p.status, move: p.move, requested: p.requested, staging: p.staging, cam: p.cam, metrics: p.chosen, before: p.before, candidates: `${p.passing}/${p.candidates}`, notes: p.notes})), null, 2));
fs.writeFileSync(path.join(out, 'qc-prerender-4b.json'), JSON.stringify(qc, null, 2));
for (const c of qc) console.log((c.pass ? 'PASS ' : (c.advisory ? 'WARN ' : 'FAIL ')) + c.name + '\n      ' + c.detail);
if (qc.some(c => !c.pass && !c.advisory)) console.log('\nPre-render QC has FAILURES - see ' + out);
if (planOnly) {console.log('\nPlan only: ' + out); process.exit(0);}
const moduleDir = path.join(root, 'v58-phase4b/render');
fs.writeFileSync(path.join(moduleDir, 'preview.json'), JSON.stringify(preview));
const nm = path.resolve(root, '../noa-engine/node_modules'), req = require('node:module').createRequire(path.join(nm, 'noop.js'));
const {bundle} = req('@remotion/bundler'), {selectComposition, renderMedia} = req('@remotion/renderer');
const t0 = Date.now();
const serveUrl = await bundle({entryPoint: path.join(moduleDir, 'index.tsx'), publicDir: path.join(root, 'v57/public'), enableCaching: false, webpackOverride: c => ({...c, resolve: {...c.resolve, modules: [nm, 'node_modules']}})});
const browserExecutable = 'C:/Program Files/Google/Chrome/Application/chrome.exe', inputProps = {story: preview};
const composition = await selectComposition({serveUrl, id: 'V58-Preview', inputProps, browserExecutable});
const video = path.join(out, 'preview-4b.mp4'); let last = -1;
await renderMedia({composition, serveUrl, inputProps, codec: 'h264', outputLocation: video, concurrency: 3, browserExecutable, onProgress: ({progress}) => {const p = Math.floor(progress * 10) * 10; if (p !== last) {last = p; console.log('render ' + p + '%  ' + ((Date.now() - t0) / 1000).toFixed(0) + 's');}}});
console.log('Saved ' + video + '  (' + ((Date.now() - t0) / 60000).toFixed(1) + ' min)');
