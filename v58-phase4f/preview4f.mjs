// Phase 4F full preview (cinematic look: lighting rig, grade, contact shadows / AO, surface detail, motivated effects): director -> safe trajectories -> QC (+determinism) -> render 540x960 30 fps with the approved narration -> sampled frames.
// node --no-warnings --experimental-strip-types v58-phase4f/preview4f.mjs <out folder> [--plan-only] [--lang en|tl] [--quality off|low|high] [--stills1080]
import fs from 'node:fs';
import path from 'node:path';
import {createRequire} from 'node:module';
import {execFileSync} from 'node:child_process';
import {fileURLToPath} from 'node:url';
const here = path.dirname(fileURLToPath(import.meta.url)), root = path.resolve(here, '..'), require = createRequire(import.meta.url);
const folder = process.argv[2], planOnly = process.argv.includes('--plan-only'), li = process.argv.indexOf('--lang');
if (!folder) throw Error('Usage: preview4f.mjs <out folder> [--plan-only] [--lang en|tl]');
const opts = li > 0 ? {lang: process.argv[li + 1]} : {}, qi = process.argv.indexOf('--quality'), quality = qi > 0 ? process.argv[qi + 1] : 'high', stills1080 = process.argv.includes('--stills1080');
if (!['off', 'low', 'high'].includes(quality)) throw Error('--quality off|low|high');
const {build4f} = await import('./tools/story4f.mjs');
/** Effects requested by the 4F brief that the renderer CANNOT do with the installed packages (three 0.170 + R3F 8, no postprocessing / motion-blur packages); reported, not faked. */
const UNSUPPORTED = [
  {effect: 'depth of field', why: 'no post-processing pipeline in the Remotion ThreeCanvas render path (no @react-three/postprocessing / postprocessing package); background softness is approximated only by atmospheric fog'},
  {effect: 'screen-space ambient occlusion', why: 'same reason; replaced by painted contact AO footprints under every grounded collider (aoFrom) and actor contact shadows'},
  {effect: 'motion blur', why: 'the performer is integer-frame indexed (poseAt at a fractional frame is invalid), so true sub-frame samples are impossible; blending neighbouring frames would be duplicated-frame ghosting, which the brief forbids'},
  {effect: 'slow motion / speed ramps', why: 'every shot carries contact events (pen, bills, hand-overs) and word-timed narration on the same timeline; retiming inside a shot would move contacts off their verified frames; no shot is retimed'},
  {effect: 'bloom / lens effects', why: 'not implemented on purpose (brief: avoid excessive bloom and lens effects); light shafts and glows are additive geometry'},
];
const {runQC4f} = await import('./tools/qc4f.mjs');
const t0 = Date.now(), r = await build4f(folder, opts);
const qc = await runQC4f(r, () => build4f(folder, opts));
const {planLook, lookQC} = await import('./tools/look4f-plan.mjs'), look = planLook(r, quality), lq = lookQC(r, look, path.join(path.resolve(folder), 'narration.wav'));
for (const c of lq.checks) qc.push(c);
const out = path.join(root, 'out', 'v58-phase4f-' + (quality === 'high' ? '' : quality + '-') + Date.now()); fs.mkdirSync(out);
fs.writeFileSync(path.join(out, 'effects-manifest-4f.json'), JSON.stringify({quality, unsupported: UNSUPPORTED, envs: Object.fromEntries(Object.entries(look.envs).map(([k, v]) => [k, {aoPatches: v.ao.length, decals: v.decals.length}])), shots: Object.entries(look.shots).map(([id, s]) => ({shot: id, env: s.env, timeOfDay: s.tod, mood: s.mood, role: s.role, metaphor: s.metaphor, rig: s.rig.name, key: s.rig.key, practicals: s.rig.practicals.length, grade: s.grade, effects: s.fx.map(e => ({type: e.type, decor: !!e.decor, params: e.params})), leadHeight: lq.size[id]}))}, null, 1));
fs.writeFileSync(path.join(out, 'shots-4f.json'), JSON.stringify(r.reports, null, 2));
fs.writeFileSync(path.join(out, 'qc-4f.json'), JSON.stringify(qc, null, 2));
const {envManifest} = await import('./tools/envqc4f.mjs'); fs.writeFileSync(path.join(out, 'env-manifest-4f.json'), JSON.stringify(envManifest(r), null, 1));
for (const c of qc) console.log((c.pass ? 'PASS ' : (c.advisory ? 'WARN ' : 'FAIL ')) + c.name + '\n      ' + c.detail);
const counts = qc.find(c => c.counts)?.counts; console.log('\nplanning + QC: ' + ((Date.now() - t0) / 1000).toFixed(0) + ' s', JSON.stringify(counts));
if (qc.some(c => !c.pass && !c.advisory)) console.log('\nQC has FAILURES - see ' + out);
if (planOnly) {console.log('Plan only: ' + out); process.exit(0);}
const {story, comp, subs} = r;
const shots = subs.map(s => ({...comp.shots[s.parentIdx], id: s.id, startFrame: s.start, endFrame: s.end, lighting: s.plan.lighting, transitionIn: s.k === 0 ? comp.shots[s.parentIdx].transitionIn : 'cut', camera: {...comp.shots[s.parentIdx].camera, size: s.result.size}}));
const runs = subs.map(s => {const x = structuredClone(s.run); x.key = s.id; delete x.fx; return x;});
const {verifyPerformance} = await import('./tools/perf4f.mjs');
const perfReport = comp.runs.map((run, i) => ({shot: comp.shots[i].id, kind: comp.boards[i].kind, ...verifyPerformance(run, r.fps)}));
fs.writeFileSync(path.join(out, 'performance-4f.json'), JSON.stringify(perfReport, null, 1));
fs.writeFileSync(path.join(out, 'narrator-4f.json'), JSON.stringify({shots: r.narrator56.shots, segments: r.narrator56.inset.segments, gestures: r.narratorGestures, words: r.speech.length}, null, 1));
const preview = {...story, id: path.basename(out), lang: r.lang, narrator56: r.narrator56, shots, runs, cast: [...story.cast.filter(c => !comp.castExtra.find(x => x.role === c.role)), ...comp.castExtra], env54: r.env54, fx4b: r.fx4b, cam4f: r.cam4f, look4f: look, insert58: [], wardrobe53: [], camera51: {}, corrections: {}};
const moduleDir = path.join(root, 'v58-phase4f/render');
fs.writeFileSync(path.join(moduleDir, 'preview.json'), JSON.stringify(preview));
const nm = path.resolve(root, '../noa-engine/node_modules'), req = require('node:module').createRequire(path.join(nm, 'noop.js'));
const {bundle} = req('@remotion/bundler'), {selectComposition, renderMedia} = req('@remotion/renderer');
if (!qc.every(c => c.pass || c.advisory)) {console.log('QC failed: not rendering'); process.exit(1);}
const t1 = Date.now(), os = await import('node:os'), mem = {minFreeMB: Infinity, maxNodeRssMB: 0, totalMB: Math.round(os.totalmem() / 2 ** 20)};
const memTimer = setInterval(() => {mem.minFreeMB = Math.min(mem.minFreeMB, Math.round(os.freemem() / 2 ** 20)); mem.maxNodeRssMB = Math.max(mem.maxNodeRssMB, Math.round(process.memoryUsage().rss / 2 ** 20));}, 1000);
const serveUrl = await bundle({entryPoint: path.join(moduleDir, 'index.tsx'), publicDir: path.join(root, 'v57/public'), enableCaching: false, webpackOverride: c => ({...c, resolve: {...c.resolve, modules: [nm, 'node_modules']}})});
const browserExecutable = 'C:/Program Files/Google/Chrome/Application/chrome.exe', inputProps = {story: preview};
const composition = await selectComposition({serveUrl, id: 'V58-Preview', inputProps, browserExecutable});
const so = process.argv.indexOf('--stills-only');
if (so > 0) {   // quick look check: render only the listed frames (540x960) into <out>/stills, no video
  const {renderStill} = req('@remotion/renderer'), ds = path.join(out, 'stills'); fs.mkdirSync(ds, {recursive: true});
  for (const f of process.argv[so + 1].split(',').map(Number)) await renderStill({composition, serveUrl, inputProps, frame: f, output: path.join(ds, 'f' + String(f).padStart(4, '0') + '.png'), browserExecutable});
  console.log('stills: ' + ds); process.exit(0);
}
const video = path.join(out, 'preview-4f.mp4'); let last = -1;
await renderMedia({composition, serveUrl, inputProps, codec: 'h264', outputLocation: video, concurrency: 3, browserExecutable, onProgress: ({progress}) => {const p = Math.floor(progress * 10) * 10; if (p !== last) {last = p; console.log('render ' + p + '%  ' + ((Date.now() - t1) / 1000).toFixed(0) + 's');}}});
clearInterval(memTimer); const runtime = (Date.now() - t1) / 1000; fs.writeFileSync(path.join(out, 'runtime.json'), JSON.stringify({renderSeconds: +runtime.toFixed(1), planningSeconds: +((t1 - t0) / 1000).toFixed(1), quality, memory: {...mem, note: 'system free RAM minimum and this Node process RSS peak, sampled every 1 s during bundling + rendering (Chrome renderer processes are included only through the system free RAM figure)'}}));
console.log('Saved ' + video + '  (render ' + (runtime / 60).toFixed(1) + ' min)');
const {sample} = await import('./tools/frames4f.mjs'); console.log(JSON.stringify(sample(out)));
if (stills1080) {   // representative 1080x1920 frames (scale 2 of the 540x960 composition): scaling test only, NOT production integration
  const {renderStill} = req('@remotion/renderer'), dirS = path.join(out, 'stills-1080'); fs.mkdirSync(dirS, {recursive: true});
  const pick = {}; for (const s of subs) {const L = look.shots[s.id], k = L.env + '/' + L.tod + (L.metaphor ? '/' + L.metaphor : ''); if (!pick[k]) pick[k] = s;}
  const res = [];
  for (const [k, s] of Object.entries(pick)) {const f = Math.round((s.start + s.end) / 2), file = path.join(dirS, `${s.id}_${f}.png`), ts = Date.now();
    await renderStill({composition, serveUrl, inputProps, frame: f, output: file, scale: 2, browserExecutable});
    const dim = execFileSync('ffprobe', ['-v', 'error', '-select_streams', 'v', '-show_entries', 'stream=width,height', '-of', 'csv=p=0', file]).toString().trim();
    res.push({what: k, shot: s.id, frame: f, file: path.basename(file), size: dim, seconds: +((Date.now() - ts) / 1000).toFixed(1)});}
  fs.writeFileSync(path.join(dirS, 'stills-1080.json'), JSON.stringify(res, null, 1)); console.log(JSON.stringify(res));
}
