// V5.8 Phase 6 full preview = Phase 5 pipeline (4F look + semantic sync + narrator timing + Foley) for ANY prepared story, with
// bounded logged repair (repair6), Phase 6 QA + classification (qa6) and production safety:
//   unique output folder v58-phase6-<story>-<ts>; RUNNING.json written first, COMPLETE.json written atomically (tmp + rename) last;
//   any earlier v58-phase6-* folder left with RUNNING.json by a dead process is marked INTERRUPTED.json (never deleted);
//   render concurrency from free RAM; ffprobe validation of both mp4s; explicit exit codes:
//   0 = complete, 2 = usage / input error, 3 = blocking QC failure (no render), 4 = render / encode error, 5 = output validation failed.
// Writes ONLY inside v58-phase6/ (render/preview.json) and the new out folder; story folders are read only.
// node --no-warnings --experimental-strip-types v58-phase6/preview6.mjs <story folder> [--plan-only] [--no-repair] [--no-foley] [--quality off|low|high] [--lang en|tl] [--stills-only f,f] [--before <render dir>]
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import {createRequire} from 'node:module';
import {safeExec as execFileSync, TIMEOUT, aacFallbacks} from './tools/proc6.mjs';
import {fileURLToPath} from 'node:url';
const here = path.dirname(fileURLToPath(import.meta.url)), root = path.resolve(here, '..'), require = createRequire(import.meta.url);
const argv = process.argv.slice(2), flag = k => argv.includes(k), val = k => {const i = argv.indexOf(k); return i >= 0 ? argv[i + 1] : undefined;};
const folder = argv[0] && !argv[0].startsWith('--') ? path.resolve(argv[0]) : null;
const EXIT = {ok: 0, usage: 2, qc: 3, render: 4, validate: 5};
if (!folder || !fs.existsSync(path.join(folder, 'story-final.json')) || !fs.existsSync(path.join(folder, 'narration.wav')) || !fs.existsSync(path.join(folder, 'speech.json'))) {
  console.error('Usage: preview-6-v58.cmd <story folder with story-final.json + narration.wav + speech.json> [--plan-only] [--no-repair] [--no-foley] [--quality off|low|high]\n  (prepare a new story first: node --no-warnings --experimental-strip-types v58-phase6/tools/prepare6.mjs --from <out dir> [--cast <cast.json>])');
  process.exit(EXIT.usage);
}
const quality = val('--quality') ?? 'high'; if (!['off', 'low', 'high'].includes(quality)) {console.error('--quality off|low|high'); process.exit(EXIT.usage);}
const planOnly = flag('--plan-only'), noRepair = flag('--no-repair'), noFoley = flag('--no-foley');
const writeAtomic = (f, obj) => {fs.writeFileSync(f + '.tmp', JSON.stringify(obj, null, 1)); fs.renameSync(f + '.tmp', f);};
const alive = pid => {try {process.kill(pid, 0); return true;} catch (e) {return e.code === 'EPERM';}};

// ---- 0. interrupted-render recovery (mark, never delete)
const outRoot = path.join(root, 'out'), recovered = [];
for (const d of fs.readdirSync(outRoot).filter(d => d.startsWith('v58-phase6-') && !d.startsWith('v58-phase6-story-'))) {
  const run = path.join(outRoot, d, 'RUNNING.json'), done = ['COMPLETE.json', 'FAILED.json', 'INTERRUPTED.json'].some(f => fs.existsSync(path.join(outRoot, d, f)));
  if (fs.existsSync(run) && !done) {const info = JSON.parse(fs.readFileSync(run, 'utf8')); if (!alive(info.pid)) {writeAtomic(path.join(outRoot, d, 'INTERRUPTED.json'), {detectedAt: new Date().toISOString(), by: process.pid, running: info, note: 'the process that wrote RUNNING.json is gone: outputs here are incomplete (kept as evidence, not deleted)'}); recovered.push(d);}}
}
if (recovered.length) console.log('marked interrupted (kept): ' + recovered.join(', '));

const story0 = JSON.parse(fs.readFileSync(path.join(folder, 'story-final.json'), 'utf8')), tag = (story0.phase6 ? path.basename(folder).replace(/^v58-phase6-story-/, '').replace(/-\d+$/, '') : path.basename(folder).replace(/-\d{8}-\d{6}$/, '')).slice(0, 40);
const out = path.join(outRoot, `v58-phase6-${tag}-${quality === 'high' ? '' : quality + '-'}${Date.now()}`); fs.mkdirSync(out);
writeAtomic(path.join(out, 'RUNNING.json'), {pid: process.pid, started: new Date().toISOString(), story: path.relative(root, folder), args: argv});
const fail = (code, why) => {writeAtomic(path.join(out, 'FAILED.json'), {exitCode: code, why, at: new Date().toISOString()}); console.error('FAILED (' + code + '): ' + why + '\n  ' + out); process.exit(code);};
process.on('uncaughtException', e => fail(EXIT.render, String(e?.stack ?? e).slice(0, 2000)));
process.on('unhandledRejection', e => fail(EXIT.render, String(e?.stack ?? e).slice(0, 2000)));

// ---- 1. plan: semantic plan -> compile -> sync -> bounded repair -> QC
const {build4f} = await import('./tools/story4f.mjs'), {repairSync} = await import('./tools/repair6.mjs');
const opts = val('--lang') ? {lang: val('--lang')} : {}, t0 = Date.now();
const rep = noRepair ? {r: await build4f(folder, opts), lead: {}, log: [], before: null, after: null} : await repairSync(o => build4f(folder, o), opts);
const r = rep.r, O = {...opts, lead: rep.lead}, B = () => build4f(folder, O), narrationPath = path.join(folder, 'narration.wav');
const plan = fs.existsSync(path.join(folder, 'semantic-events-6.json')) ? JSON.parse(fs.readFileSync(path.join(folder, 'semantic-events-6.json'), 'utf8')) : null;
const {runQC4f} = await import('./tools/qc4f.mjs'), qc = await runQC4f(r, B);
const {planLook, lookQC} = await import('./tools/look4f-plan.mjs'), look = planLook(r, quality), lq = lookQC(r, look, narrationPath); for (const c of lq.checks) qc.push(c);
const {syncQC, syncManifest} = await import('./tools/syncqc5.mjs'); for (const c of await syncQC(r, B, narrationPath)) qc.push(c);
const {qa6Checks, audioBalance, probe, classify} = await import('./tools/qa6.mjs'); for (const c of qa6Checks(r, plan)) qc.push(c);
const UNSUPPORTED = [
  {effect: 'depth of field', why: 'no post-processing pipeline in the Remotion ThreeCanvas render path; atmospheric fog only'},
  {effect: 'screen-space ambient occlusion', why: 'painted contact AO footprints instead'},
  {effect: 'motion blur', why: 'the performer is integer-frame indexed; frame blending would be duplicated-frame ghosting'},
  {effect: 'slow motion / speed ramps', why: 'would move verified contact events off their frames'},
  {effect: '1080x1920 production render', why: 'Phase 7 target; 540x960 here'},
];
const planningSeconds = +((Date.now() - t0) / 1000).toFixed(1);
fs.writeFileSync(path.join(out, 'semantic-manifest-6.json'), JSON.stringify(plan ?? {planner: 'approved Phase 2 contextual events (contextual-events-v58.json)', events: r.ctx.events}, null, 1));
fs.writeFileSync(path.join(out, 'sync-manifest-6.json'), JSON.stringify({language: r.lang, fps: r.fps, words: r.speech.length, events: r.ctx.events.length, leads: rep.lead, narrator: {refinedWordsAdopted: r.narrTiming.adopted, agreementRaw: r.narrTiming.before, agreementRefined: r.narrTiming.after, blinks: r.narrator56.blinks5}, beats: r.sync, events: syncManifest(r)}, null, 1));
fs.writeFileSync(path.join(out, 'repair-log-6.json'), JSON.stringify({policy: 'bounded motivated cut leads (repair6.mjs); every attempt recompiled + re-verified; accepted only if exception error falls, no synced beat is lost and no new physical defect appears', bounds: rep.bounds ?? null, leads: rep.lead, before: rep.before, after: rep.after, attempts: rep.log}, null, 1));
fs.writeFileSync(path.join(out, 'shots-6.json'), JSON.stringify(r.reports, null, 1));
const {envManifest} = await import('./tools/envqc4f.mjs'); fs.writeFileSync(path.join(out, 'env-manifest-6.json'), JSON.stringify(envManifest(r), null, 1));
const writeQA = (extra = []) => {const all = qc.concat(extra), cls = classify(all, {sync: r.sync, plan, unsupportedFx: UNSUPPORTED});
  fs.writeFileSync(path.join(out, 'qc-6.json'), JSON.stringify(all, null, 1)); fs.writeFileSync(path.join(out, 'qa-report-6.json'), JSON.stringify(cls, null, 1)); return cls;};
let cls = writeQA();
for (const c of qc) console.log((c.pass ? (c.advisory ? 'NOTE ' : 'PASS ') : (c.advisory ? 'WARN ' : 'FAIL ')) + c.name + '\n      ' + String(c.detail).slice(0, 600));
const synced = r.sync.filter(s => s.status === 'synced').length, anchored = r.sync.filter(s => s.status !== 'merged').length;
console.log(`\nplanning + QC ${planningSeconds} s; beats ${r.sync.length}, anchored ${anchored}, synced ${synced}, exceptions ${r.sync.filter(s => s.status === 'exception').length}, merged ${r.sync.filter(s => s.status === 'merged').length}; leads ${JSON.stringify(rep.lead)}; QC ${cls.counts.passed}/${cls.counts.checks} (blocking ${cls.counts.blocking}, n/a ${cls.counts.notApplicable})`);
if (planOnly) {writeAtomic(path.join(out, 'COMPLETE.json'), {mode: 'plan-only', planningSeconds, qa: cls.counts, at: new Date().toISOString()}); console.log('Plan only: ' + out); process.exit(cls.counts.blocking ? EXIT.qc : EXIT.ok);}
if (cls.counts.blocking) fail(EXIT.qc, 'blocking QC failures: ' + cls.blocking.map(b => b.name).join(' | '));

// ---- 2. render (540x960, 30 fps) with RAM-based concurrency
const {story, comp, subs} = r;
const shots = subs.map(s => ({...comp.shots[s.parentIdx], id: s.id, startFrame: s.start, endFrame: s.end, lighting: s.plan.lighting, transitionIn: s.k === 0 ? comp.shots[s.parentIdx].transitionIn : 'cut', camera: {...comp.shots[s.parentIdx].camera, size: s.result.size}}));
const runs = subs.map(s => {const x = structuredClone(s.run); x.key = s.id; delete x.fx; return x;});
const {verifyPerformance} = await import('./tools/perf4f.mjs');
fs.writeFileSync(path.join(out, 'performance-6.json'), JSON.stringify(comp.runs.map((run, i) => ({shot: comp.shots[i].id, kind: comp.boards[i].kind, ...verifyPerformance(run, r.fps)})), null, 1));
fs.writeFileSync(path.join(out, 'narrator-6.json'), JSON.stringify({shots: r.narrator56.shots, segments: r.narrator56.inset.segments, gestures: r.narratorGestures, words: r.speech.length}, null, 1));
const preview = {...story, id: path.basename(out), lang: r.lang, narrator56: r.narrator56, shots, runs, cast: [...story.cast.filter(c => !comp.castExtra.find(x => x.role === c.role)), ...comp.castExtra], env54: r.env54, fx4b: r.fx4b, cam4f: r.cam4f, look4f: look, insert58: [], wardrobe53: [], camera51: {}, corrections: {}};
const moduleDir = path.join(here, 'render'), publicDir = path.join(here, 'public');
if (!fs.existsSync(path.join(publicDir, story.narration.file))) fail(EXIT.usage, 'narration not in ' + publicDir + ': ' + story.narration.file);
fs.writeFileSync(path.join(moduleDir, 'preview.json'), JSON.stringify(preview));
const nm = path.resolve(root, '../noa-engine/node_modules'), req = createRequire(path.join(nm, 'noop.js'));
const {bundle} = req('@remotion/bundler'), {selectComposition, renderMedia, renderStill} = req('@remotion/renderer');
const freeMB = Math.round(os.freemem() / 2 ** 20), concurrency = Math.max(1, Math.min(3, Math.floor((freeMB - 2500) / 1500)));   // each Chrome renderer tab ~1.2-1.5 GB at 540x960; keep 2.5 GB for the system
console.log(`free RAM ${freeMB} MB -> render concurrency ${concurrency}`);
const t1 = Date.now(), mem = {minFreeMB: Infinity, maxNodeRssMB: 0, totalMB: Math.round(os.totalmem() / 2 ** 20), startFreeMB: freeMB, concurrency};
const memTimer = setInterval(() => {mem.minFreeMB = Math.min(mem.minFreeMB, Math.round(os.freemem() / 2 ** 20)); mem.maxNodeRssMB = Math.max(mem.maxNodeRssMB, Math.round(process.memoryUsage().rss / 2 ** 20));}, 1000);
const serveUrl = await bundle({entryPoint: path.join(moduleDir, 'index.tsx'), publicDir, enableCaching: false, webpackOverride: c => ({...c, resolve: {...c.resolve, modules: [nm, 'node_modules']}})});
const browserExecutable = 'C:/Program Files/Google/Chrome/Application/chrome.exe', inputProps = {story: preview};
const composition = await selectComposition({serveUrl, id: 'V58-Preview', inputProps, browserExecutable});
if (val('--stills-only')) {const ds = path.join(out, 'stills'); fs.mkdirSync(ds);
  for (const f of val('--stills-only').split(',').map(Number)) await renderStill({composition, serveUrl, inputProps, frame: f, output: path.join(ds, 'f' + String(f).padStart(4, '0') + '.png'), browserExecutable});
  clearInterval(memTimer); writeAtomic(path.join(out, 'COMPLETE.json'), {mode: 'stills-only', at: new Date().toISOString()}); console.log('stills: ' + ds); process.exit(EXIT.ok);}
const video = path.join(out, 'preview-6.mp4'), rawVideo = path.join(out, 'preview-6-render.mp4'); let last = -1;
try {
  await renderMedia({composition, serveUrl, inputProps, codec: 'h264', outputLocation: rawVideo, concurrency, browserExecutable, onProgress: ({progress}) => {const p = Math.floor(progress * 10) * 10; if (p !== last) {last = p; console.log('render ' + p + '%  ' + ((Date.now() - t1) / 1000).toFixed(0) + 's');}}});
  execFileSync('ffmpeg', ['-v', 'error', '-y', '-i', rawVideo, '-i', narrationPath, '-map', '0:v', '-map', '1:a', '-c:v', 'copy', '-c:a', 'aac', '-b:a', '192k', video]);   // narration remuxed from the source WAV (the renderer's AAC decodes ~43 ms late)
} catch (e) {clearInterval(memTimer); fail(EXIT.render, 'render / encode: ' + String(e?.message ?? e).slice(0, 1000));}
clearInterval(memTimer); const renderSeconds = +((Date.now() - t1) / 1000).toFixed(1);
console.log('Saved ' + video + '  (render ' + (renderSeconds / 60).toFixed(1) + ' min)');
const {sample} = await import('./tools/frames4f.mjs'); console.log(JSON.stringify(sample(out)));

// ---- 3. audio: narration-only (above) + optional Foley mix; numerical audio QC
const {verifyAudio} = await import('./tools/audio5.mjs'), audio = {narrationOnly: path.basename(video)}; let levels = null;
const srcWav = (await import('./tools/narr5.mjs')).readWav(narrationPath), mixNarr = srcWav.sr === 44100 ? narrationPath : path.join(out, 'narration-44100.wav');   // the Foley mixer works at 44.1 kHz: a resampled WORKING COPY in the out folder (source untouched, hash checked on the source)
if (mixNarr !== narrationPath) {execFileSync('ffmpeg', ['-v', 'error', '-y', '-i', narrationPath, '-ar', '44100', '-ac', '1', '-c:a', 'pcm_s16le', mixNarr]); audio.resampledFrom = srcWav.sr;}
if (!noFoley) {
  const {renderSound} = await import('./tools/foley5.mjs'), snd = renderSound(r, mixNarr, out), mixVideo = path.join(out, 'preview-6-mix.mp4');
  execFileSync('ffmpeg', ['-v', 'error', '-y', '-i', video, '-i', path.join(out, 'mix.wav'), '-map', '0:v', '-map', '1:a', '-c:v', 'copy', '-c:a', 'aac', '-b:a', '192k', mixVideo]);
  fs.writeFileSync(path.join(out, 'foley-cues-6.json'), JSON.stringify({note: 'locally synthesized (seeded noise / sine DSP): no samples, no downloads, no music', counts: snd.counts, levels: snd.levels, safetyScale: snd.scale, gatedSamples: snd.gatedSamples, cues: snd.cues}, null, 1));
  Object.assign(audio, {mixed: path.basename(mixVideo), cues: snd.cues.length, levels: snd.levels}); levels = snd.levels;
}
const want = story.narration?.sha256 ?? 'b5bd946b0155', aq = verifyAudio(out, mixNarr, story.durationInFrames, !noFoley, want, narrationPath);
fs.writeFileSync(path.join(out, 'audio-qc-6.json'), JSON.stringify({...audio, checks: aq}, null, 1));
const wav = (await import('./tools/narr5.mjs')).readWav(narrationPath), spec = {w: 540, h: 960, fps: 30, frames: story.durationInFrames, audio: wav.duration};
const outChecks = [...aq, ...audioBalance(levels), probe(video, spec), ...(noFoley ? [] : [probe(path.join(out, 'preview-6-mix.mp4'), spec)])];
for (const c of outChecks) console.log((c.pass ? 'PASS ' : 'FAIL ') + c.name + '\n      ' + c.detail);
cls = writeQA(outChecks);
const bef = val('--before'); const {anchorSheets} = await import('./tools/anchors5.mjs');
try {console.log(JSON.stringify(anchorSheets(out, bef && fs.existsSync(bef) ? bef : null)));} catch (e) {console.log('anchor sheets failed (reported): ' + String(e.message).slice(0, 300)); fs.writeFileSync(path.join(out, 'anchors-error.txt'), String(e.stack));}
const runtime = {planningSeconds, renderSeconds, quality, memory: {...mem, note: 'system free RAM minimum + this Node process RSS peak, sampled every 1 s during bundling + rendering (Chrome processes only through free RAM)'}};
runtime.subprocess = {timeoutsMs: TIMEOUT, aacFallbacks};   // proc6: any AAC bitrate fallback after an encoder hang is recorded here
fs.writeFileSync(path.join(out, 'runtime.json'), JSON.stringify(runtime, null, 1));
if (cls.counts.blocking) fail(EXIT.validate, 'output validation: ' + cls.blocking.map(b => b.name).join(' | '));
writeAtomic(path.join(out, 'COMPLETE.json'), {at: new Date().toISOString(), story: path.relative(root, folder), outputs: [path.basename(video), audio.mixed].filter(Boolean), qa: cls.counts, runtime});
console.log('COMPLETE ' + out); process.exit(EXIT.ok);
