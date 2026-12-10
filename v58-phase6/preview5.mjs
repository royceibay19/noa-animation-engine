// Phase 5 full preview = Phase 4F pipeline + semantic narration-to-action synchronization (sync5), narrator timing (narr5), sync QC + manifest (syncqc5),
// optional synthesized Foley / ambience mix (foley5, audio5) and anchor sheets (anchors5). Phase 4F full preview (cinematic look: lighting rig, grade, contact shadows / AO, surface detail, motivated effects): director -> safe trajectories -> QC (+determinism) -> render 540x960 30 fps with the approved narration -> sampled frames.
// node --no-warnings --experimental-strip-types v58-phase5/preview5.mjs <out folder> [--plan-only] [--lang en|tl] [--quality off|low|high] [--stills1080] [--no-foley] [--before <4F render dir>]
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
const {syncQC, syncManifest} = await import('./tools/syncqc5.mjs'); for (const c of await syncQC(r, () => build4f(folder, opts), path.join(path.resolve(folder), 'narration.wav'))) qc.push(c);   // Phase 5: synchronization QC
const out = path.join(root, 'out', 'v58-phase5-' + (quality === 'high' ? '' : quality + '-') + Date.now()); fs.mkdirSync(out);
fs.writeFileSync(path.join(out, 'effects-manifest-5.json'), JSON.stringify({quality, unsupported: UNSUPPORTED, envs: Object.fromEntries(Object.entries(look.envs).map(([k, v]) => [k, {aoPatches: v.ao.length, decals: v.decals.length}])), shots: Object.entries(look.shots).map(([id, s]) => ({shot: id, env: s.env, timeOfDay: s.tod, mood: s.mood, role: s.role, metaphor: s.metaphor, rig: s.rig.name, key: s.rig.key, practicals: s.rig.practicals.length, grade: s.grade, effects: s.fx.map(e => ({type: e.type, decor: !!e.decor, params: e.params})), leadHeight: lq.size[id]}))}, null, 1));
fs.writeFileSync(path.join(out, 'sync-manifest-5.json'), JSON.stringify({language: r.lang, fps: r.fps, words: r.speech.length, events: r.ctx.events.length, narrator: {refinedWordsAdopted: r.narrTiming.adopted, agreementRaw: r.narrTiming.before, agreementRefined: r.narrTiming.after, medianShiftMs: r.narrTiming.medianShiftMs, blinks: r.narrator56.blinks5}, beats: r.sync, events: syncManifest(r)}, null, 1));
fs.writeFileSync(path.join(out, 'shots-5.json'), JSON.stringify(r.reports, null, 2));
fs.writeFileSync(path.join(out, 'qc-5.json'), JSON.stringify(qc, null, 2));
const {envManifest} = await import('./tools/envqc4f.mjs'); fs.writeFileSync(path.join(out, 'env-manifest-5.json'), JSON.stringify(envManifest(r), null, 1));
for (const c of qc) console.log((c.pass ? 'PASS ' : (c.advisory ? 'WARN ' : 'FAIL ')) + c.name + '\n      ' + c.detail);
const counts = qc.find(c => c.counts)?.counts; console.log('\nplanning + QC: ' + ((Date.now() - t0) / 1000).toFixed(0) + ' s', JSON.stringify(counts));
if (qc.some(c => !c.pass && !c.advisory)) console.log('\nQC has FAILURES - see ' + out);
if (planOnly) {console.log('Plan only: ' + out); process.exit(0);}
const {story, comp, subs} = r;
const shots = subs.map(s => ({...comp.shots[s.parentIdx], id: s.id, startFrame: s.start, endFrame: s.end, lighting: s.plan.lighting, transitionIn: s.k === 0 ? comp.shots[s.parentIdx].transitionIn : 'cut', camera: {...comp.shots[s.parentIdx].camera, size: s.result.size}}));
const runs = subs.map(s => {const x = structuredClone(s.run); x.key = s.id; delete x.fx; return x;});
const {verifyPerformance} = await import('./tools/perf4f.mjs');
const perfReport = comp.runs.map((run, i) => ({shot: comp.shots[i].id, kind: comp.boards[i].kind, ...verifyPerformance(run, r.fps)}));
fs.writeFileSync(path.join(out, 'performance-5.json'), JSON.stringify(perfReport, null, 1));
fs.writeFileSync(path.join(out, 'narrator-5.json'), JSON.stringify({shots: r.narrator56.shots, segments: r.narrator56.inset.segments, gestures: r.narratorGestures, words: r.speech.length}, null, 1));
const preview = {...story, id: path.basename(out), lang: r.lang, narrator56: r.narrator56, shots, runs, cast: [...story.cast.filter(c => !comp.castExtra.find(x => x.role === c.role)), ...comp.castExtra], env54: r.env54, fx4b: r.fx4b, cam4f: r.cam4f, look4f: look, insert58: [], wardrobe53: [], camera51: {}, corrections: {}};
const moduleDir = path.join(root, 'v58-phase5/render');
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
const video = path.join(out, 'preview-5.mp4'), rawVideo = path.join(out, 'preview-5-render.mp4'); let last = -1;   // Phase 5: the renderer's own AAC decodes ~43 ms late (encoder delay, also in the 4E / 4F previews); the narration is remuxed from the approved WAV
await renderMedia({composition, serveUrl, inputProps, codec: 'h264', outputLocation: rawVideo, concurrency: 3, browserExecutable, onProgress: ({progress}) => {const p = Math.floor(progress * 10) * 10; if (p !== last) {last = p; console.log('render ' + p + '%  ' + ((Date.now() - t1) / 1000).toFixed(0) + 's');}}});
clearInterval(memTimer); execFileSync('ffmpeg', ['-v', 'error', '-y', '-i', rawVideo, '-i', path.join(path.resolve(folder), 'narration.wav'), '-map', '0:v', '-map', '1:a', '-c:v', 'copy', '-c:a', 'aac', '-b:a', '192k', video]); const runtime = (Date.now() - t1) / 1000; fs.writeFileSync(path.join(out, 'runtime.json'), JSON.stringify({renderSeconds: +runtime.toFixed(1), planningSeconds: +((t1 - t0) / 1000).toFixed(1), quality, memory: {...mem, note: 'system free RAM minimum and this Node process RSS peak, sampled every 1 s during bundling + rendering (Chrome renderer processes are included only through the system free RAM figure)'}}));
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
// ---- Phase 5 audio: optional locally synthesized Foley + ambience (narration-only preview is the render above; the mix is a SECOND file)
const {verifyAudio} = await import('./tools/audio5.mjs');
const noFoley = process.argv.includes('--no-foley'), narrationPath = path.join(path.resolve(folder), 'narration.wav'), audio = {narrationOnly: path.basename(video)};
if (!noFoley) {
  const {renderSound} = await import('./tools/foley5.mjs'), snd = renderSound(r, narrationPath, out), mixVideo = path.join(out, 'preview-5-mix.mp4');
  execFileSync('ffmpeg', ['-v', 'error', '-y', '-i', video, '-i', path.join(out, 'mix.wav'), '-map', '0:v', '-map', '1:a', '-c:v', 'copy', '-c:a', 'aac', '-b:a', '192k', mixVideo]);
  fs.writeFileSync(path.join(out, 'foley-cues-5.json'), JSON.stringify({note: 'locally synthesized (seeded noise / sine DSP in tools/foley5.mjs): no samples, no downloads, no music', counts: snd.counts, levels: snd.levels, safetyScale: snd.scale, cues: snd.cues}, null, 1));
  Object.assign(audio, {mixed: path.basename(mixVideo), cues: snd.cues.length, levels: snd.levels});
}
const aq = verifyAudio(out, narrationPath, story.durationInFrames, !noFoley); fs.writeFileSync(path.join(out, 'audio-qc-5.json'), JSON.stringify({...audio, checks: aq}, null, 1));
for (const c of aq) console.log((c.pass ? 'PASS ' : 'FAIL ') + c.name + '\n      ' + c.detail);
const {anchorSheets} = await import('./tools/anchors5.mjs'); const bi = process.argv.indexOf('--before'), before = bi > 0 ? process.argv[bi + 1] : path.join(root, 'out', 'v58-phase4f-1796255100873');   // default: the approved 4F render (same story)
console.log(JSON.stringify(anchorSheets(out, fs.existsSync(before) ? before : null)));
