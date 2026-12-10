// M6 renderer with automatic quality control.
//   node m6/render-m6.mjs [storyId ...] [--hook-seconds=auto|3..6] [--dry] [--stills-only]
// 1. hook selection (M5 candidates + history + visual-repetition penalties), 3-6 s hook, comment CTA near the end
// 2. PRE-RENDER QC: framing corrections for every frame (captions / banner / CTA zones, cut faces, subject on
//    screen, camera inside characters), split-screen layout, continuity checks
// 3. PIXEL QC on rendered QC stills: exposure / contrast / clipping per shot -> exposure corrections, lighting
//    jumps inside a scene, visual repetition (dHash) inside the video and against other stories' history
// 4. final render, then POST-RENDER QC on the MP4 (black / frozen frames, per-shot lighting, repetition, audio)
// History (hooks + visual hashes) is appended only when the render has no QC errors.
// Remotion is loaded READ-ONLY from V4's node_modules; public assets are read from m5/public (approved narration).
import fs from 'node:fs';
import path from 'node:path';
import {createRequire} from 'node:module';
import {spawnSync} from 'node:child_process';
import {fileURLToPath} from 'node:url';
import {selectHook6, historyEntry6} from './rig/hook6.ts';
import {planQC} from './qc/plan.ts';
import {light, lightingIssues, exposureFor, contrastFor, dhash, hamming, frameDiff, repetition, LIGHT, NEAR_DUP} from './qc/pixels.ts';
import {runAt} from './rig/sceneState.ts';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(HERE, '..');
const V4NM = path.resolve(ROOT, '..', 'noa-engine', 'node_modules');
const CHROME = 'C:/Program Files/Google/Chrome/Application/chrome.exe';
const HISTORY = path.join(HERE, 'history', 'hooks.json'), VHISTORY = path.join(HERE, 'history', 'visual.json');
const args = process.argv.slice(2), flag = k => args.includes(`--${k}`);
const opt = k => (args.find(a => a.startsWith(`--${k}=`)) ?? '').split('=')[1];
const ids = args.filter(a => !a.startsWith('--'));
const hookSeconds = opt('hook-seconds') && opt('hook-seconds') !== 'auto' ? Number(opt('hook-seconds')) : 'auto';
const readJson = (f, d) => fs.existsSync(f) ? JSON.parse(fs.readFileSync(f, 'utf8')) : d;

const stories = readJson(path.join(ROOT, 'm4', 'data', 'stories.json'), []).filter(s => !ids.length || ids.includes(s.id));
// --no-history: ignore (and never write) the hook/visual history, e.g. to preview the hook a story picks first
const history = flag('no-history') ? [] : readJson(HISTORY, []), vhistory = flag('no-history') ? [] : readJson(VHISTORY, []);
const inputOf = s => ({story: s.id, sentences: s.sentences, words: s.words, names: s.names, planShots: s.planShots, clipShots: s.shots, clipFrames: s.durationInFrames, narrationEnd: s.narration.endFrame});
const log = (...a) => console.log(...a);

// ------------------------------------------------------------------ 1+2: hook + pre-render QC
const working = [...history], items = [];
const plan = (s, penalties = {}) => {
  const hook = selectHook6(inputOf(s), working, {hookSeconds, extraPenalty: penalties});
  const qc = planQC(s, hook);
  return {story: {...s, corrections: qc.corrections}, hook, qcFull: qc, qc: {hookCorr: qc.hookCorr, hookZoom: qc.hookZoom, split: qc.split}};
};
for (const s of stories) {
  const it = plan(s);
  working.push(historyEntry6(s.id, it.hook, inputOf(s), 'pending'));
  items.push(it);
  log(`\n== ${s.id}: ${it.hook.template} + ${it.hook.music} (score ${it.hook.score}), hook ${it.hook.hookSeconds} s, total ${(it.hook.total / 30).toFixed(2)} s`);
  log('   why: ' + it.hook.reasons.join(' | '));
  log(`   comment CTA ${(it.hook.comment.from / 30).toFixed(2)}-${(it.hook.comment.to / 30).toFixed(2)} s, end card ${(it.hook.outroPlan.from / 30).toFixed(2)} s`);
  for (const x of it.qcFull.findings) log(`   [${x.level}] ${x.check} ${x.at}: ${x.detail}`);
}
const writeData = () => fs.writeFileSync(path.join(HERE, 'data', 'render.json'), JSON.stringify(items.map(({story, hook, qc}) => ({story, hook, qc}))));
fs.mkdirSync(path.join(HERE, 'data'), {recursive: true});
writeData();
if (flag('dry')) process.exit(0);

// ------------------------------------------------------------------ render helpers
const req = createRequire(path.join(V4NM, 'noop.js'));
const {bundle} = req('@remotion/bundler');
const {selectComposition, renderMedia, renderStill} = req('@remotion/renderer');
const runDir = path.join(ROOT, 'out', `m6-${Date.now()}`);
fs.mkdirSync(runDir, {recursive: true});
const t0 = Date.now();
const serveUrl = await bundle({entryPoint: path.join(HERE, 'render', 'index.ts'), publicDir: path.join(ROOT, 'm5', 'public'), enableCaching: false,
  webpackOverride: c => ({...c, resolve: {...c.resolve, modules: [V4NM, 'node_modules']}})});
log(`\nbundle ${((Date.now() - t0) / 1000).toFixed(1)} s`);
const GW = 90, GH = 160;
const grayOf = file => {const r = spawnSync('ffmpeg', ['-v', 'error', '-i', file, '-vf', `scale=${GW}:${GH},format=gray`, '-f', 'rawvideo', '-'], {maxBuffer: 1 << 26}); return {w: GW, h: GH, px: new Uint8Array(r.stdout)};};
const videoGray = file => {
  const r = spawnSync('ffmpeg', ['-v', 'error', '-i', file, '-vf', `scale=${GW}:${GH},format=gray`, '-f', 'rawvideo', '-'], {maxBuffer: 1 << 30});
  const n = GW * GH, frames = []; for (let i = 0; i + n <= r.stdout.length; i += n) frames.push({w: GW, h: GH, px: new Uint8Array(r.stdout.subarray(i, i + n))}); return frames;
};
async function qcStill(comp, props, frame, file) {await renderStill({composition: comp, serveUrl, frame, output: file, inputProps: props, browserExecutable: CHROME, scale: .25}); return grayOf(file);}

// ------------------------------------------------------------------ 3: pixel QC on stills (before the final render)
const report = {run: runDir, hookSeconds, stories: []};
for (const it of items) {
  const {story} = it, dir = path.join(runDir, story.id, 'qc'); fs.mkdirSync(dir, {recursive: true});
  const R = {id: story.id, findings: [...it.qcFull.findings], shots: [], hook: null};
  const measure = async label => {
    const comp = await selectComposition({serveUrl, id: `QC-${story.id}`, inputProps: {story: it.story}, browserExecutable: CHROME});
    const out = {};
    for (const sh of story.shots) {
      const fs_ = [Math.round(sh.startFrame + (sh.endFrame - sh.startFrame) * .25), Math.round((sh.startFrame + sh.endFrame) / 2), Math.round(sh.startFrame + (sh.endFrame - sh.startFrame) * .8)];
      const gs = []; for (const f of fs_) gs.push(await qcStill(comp, {story: it.story}, f, path.join(dir, `${label}-${sh.id}-f${f}.png`)));
      const ls = gs.map(light);
      out[sh.id] = {mean: +(ls.reduce((a, b) => a + b.mean, 0) / ls.length).toFixed(4), std: Math.min(...ls.map(l => l.std)), dark: Math.max(...ls.map(l => l.dark)), bright: Math.max(...ls.map(l => l.bright)), sharp: Math.min(...ls.map(l => l.sharp)), hash: dhash(gs[1])};
    }
    return out;
  };
  let m = await measure('a');
  // exposure: shots outside the readable band, then lighting jumps inside one continuous scene
  const exp = {}, con = {};
  for (const sh of story.shots) {
    const issues = lightingIssues(m[sh.id]);
    if (issues.length || m[sh.id].mean < LIGHT.target[0] || m[sh.id].mean > LIGHT.target[1]) exp[sh.id] = exposureFor(m[sh.id]);
    if (contrastFor(m[sh.id]) !== 1) con[sh.id] = contrastFor(m[sh.id]);
    if (issues.length) R.findings.push({level: 'info', check: 'lighting (measured)', at: sh.id, detail: issues.join(', ') + (exp[sh.id] && exp[sh.id] !== 1 ? ` -> exposure x${exp[sh.id]}` : '') + (con[sh.id] ? ` -> contrast x${con[sh.id]}` : '')});
  }
  for (let i = 1; i < story.shots.length; i++) {
    const A = story.shots[i - 1], B = story.shots[i];
    if (runAt(story, A.endFrame - 1).key !== runAt(story, B.startFrame).key) continue;
    const ma = m[A.id].mean * (exp[A.id] ?? 1), mb = m[B.id].mean * (exp[B.id] ?? 1);
    if (Math.abs(ma - mb) > LIGHT.maxJump) {
      const k = +Math.max(.8, Math.min(1.45, (exp[B.id] ?? 1) * (ma + Math.sign(mb - ma) * LIGHT.maxJump * .8) / mb)).toFixed(3);
      R.findings.push({level: 'info', check: 'lighting jump (measured)', at: `${A.id}->${B.id}`, detail: `brightness ${ma.toFixed(2)} -> ${mb.toFixed(2)} inside one scene -> exposure x${k} on ${B.id}`});
      exp[B.id] = k;
    }
  }
  if (Object.keys(exp).some(k => exp[k] !== 1) || Object.keys(con).length) {
    for (const [id, k] of Object.entries(exp)) it.story.corrections[id] = {...it.story.corrections[id], exposure: k};
    for (const [id, k] of Object.entries(con)) it.story.corrections[id] = {...it.story.corrections[id], contrast: k};
    m = await measure('b');   // verify on fresh pixels
  }
  for (const sh of story.shots) {
    const issues = lightingIssues(m[sh.id]);
    for (const x of issues) R.findings.push({level: 'warning', check: 'lighting (after correction)', at: sh.id, detail: x});
    R.shots.push({id: sh.id, exposure: it.story.corrections[sh.id]?.exposure ?? 1, contrast: it.story.corrections[sh.id]?.contrast ?? 1, correction: it.story.corrections[sh.id], ...m[sh.id]});
  }
  for (let i = 1; i < story.shots.length; i++) {
    const A = story.shots[i - 1], B = story.shots[i];
    if (runAt(story, A.endFrame - 1).key === runAt(story, B.startFrame).key && Math.abs(m[A.id].mean - m[B.id].mean) > LIGHT.maxJump) R.findings.push({level: 'warning', check: 'lighting jump (after correction)', at: `${A.id}->${B.id}`, detail: `${m[A.id].mean} -> ${m[B.id].mean}`});
  }
  // hook source frame keeps the exposure of its shot
  const srcShot = story.shots.find(s => s.id === it.hook.visual.shot);
  const tone = id => ({exposure: it.story.corrections[id]?.exposure ?? 1, contrast: it.story.corrections[id]?.contrast ?? 1});
  it.qc.hookCorr = {...it.qc.hookCorr, ...tone(srcShot.id)};
  if (it.qc.split) for (const h of [it.qc.split.left, it.qc.split.right]) {const sh = story.shots.find(s => h.src >= s.startFrame && h.src < s.endFrame); h.corr = {...h.corr, ...tone(sh.id)};}
  // visual repetition: inside this video, and against other stories in the visual history
  const shotsH = story.shots.map(s => ({key: `${story.id}/${s.id}`, hash: m[s.id].hash, story: story.id}));
  const rep = repetition(shotsH, vhistory.filter(v => v.kind === 'shot'));
  for (const [a, b, d] of rep.within) R.findings.push({level: 'warning', check: 'visual repetition (inside video)', at: `${a} ~ ${b}`, detail: `${64 - d}/64 hash bits equal`});
  for (const [a, b, d] of rep.across) R.findings.push({level: 'warning', check: 'visual repetition (other video)', at: `${a} ~ ${b}`, detail: `${64 - d}/64 hash bits equal`});
  // hook picture vs previous hooks of other stories: a near-identical opening picture is penalised and re-selected
  const hookHash = m[it.hook.visual.shot].hash;
  const clash = vhistory.filter(v => v.kind === 'hook' && v.story !== story.id && hamming(v.hash, hookHash) <= NEAR_DUP);
  if (clash.length) {
    R.findings.push({level: 'info', check: 'hook visual repetition', at: it.hook.template, detail: `opening picture matches ${clash[0].key}: re-selecting`});
    const again = plan(it.story, {[it.hook.template]: {p: .6, why: `opening picture looks like ${clash[0].key}`}});
    again.story.corrections = it.story.corrections; Object.assign(it, {hook: again.hook, qc: {...again.qc, hookCorr: {...again.qc.hookCorr, ...tone(again.hook.visual.shot)}}});
  }
  R.hook = {template: it.hook.template, hookSeconds: it.hook.hookSeconds, hash: m[it.hook.visual.shot].hash};
  report.stories.push(R);
}
writeData();
if (flag('stills-only')) {
  // hook preview stills (real M6 frames: trap, banner, comment, end card)
  for (const it of items) {
    const props = {story: it.story, hook: it.hook, qc: it.qc}, h = it.hook;
    const comp = await selectComposition({serveUrl, id: `M6-${it.story.id}`, inputProps: props, browserExecutable: CHROME});
    for (const f of [4, h.teaser - 6, h.offset + 10, h.comment.from + 12, h.outroPlan.press + 8]) await renderStill({composition: comp, serveUrl, frame: f, output: path.join(runDir, it.story.id, `m6-f${String(f).padStart(3, '0')}.png`), inputProps: props, browserExecutable: CHROME, scale: .5});
  }
  fs.writeFileSync(path.join(runDir, 'qc-report.json'), JSON.stringify(report, null, 2)); log('stills only: ' + runDir); process.exit(0);
}

// ------------------------------------------------------------------ 4: final render + post-render QC
let errors = 0;
for (const it of items) {
  const {story, hook} = it, R = report.stories.find(r => r.id === story.id), dir = path.join(runDir, story.id);
  const props = {story: it.story, hook: it.hook, qc: it.qc};
  const comp = await selectComposition({serveUrl, id: `M6-${story.id}`, inputProps: props, browserExecutable: CHROME});
  const out = path.join(dir, `${story.id}-m6.mp4`), r0 = Date.now();
  await renderMedia({composition: comp, serveUrl, codec: 'h264', outputLocation: out, inputProps: props, concurrency: 2, browserExecutable: CHROME});
  R.video = out; R.renderSeconds = (Date.now() - r0) / 1000; R.bytes = fs.statSync(out).size;
  // ---- post-render QC on the actual video
  const P = [];
  const probe = spawnSync('ffprobe', ['-v', 'error', '-show_entries', 'format=duration:stream=codec_name,width,height', '-of', 'json', out], {encoding: 'utf8'});
  const pj = JSON.parse(probe.stdout), dur = +pj.format.duration;
  R.probe = {duration: dur, streams: pj.streams.map(s => s.codec_name + (s.width ? ` ${s.width}x${s.height}` : ''))};
  if (Math.abs(dur - hook.total / 30) > .1) P.push({level: 'error', check: 'duration', at: 'video', detail: `${dur} s vs planned ${(hook.total / 30).toFixed(2)} s`});
  const frames = videoGray(out);
  const L = frames.map(light);
  // planned fades from black (plan transitionIn) are allowed for their first 10 frames
  const fading = f => story.shots.some(sh => /fade/.test(sh.transitionIn) && f >= hook.offset + sh.startFrame && f < hook.offset + sh.startFrame + 10);
  for (let f = 6; f < frames.length; f++) if (L[f].mean < .03 && !fading(f)) {P.push({level: 'error', check: 'black frame', at: `f${f}`, detail: `mean ${L[f].mean}`}); break;}
  let still = 0, worst = 0;
  for (let f = hook.offset + 1; f < hook.outroPlan.from; f++) {const d = frameDiff(frames[f], frames[f - 1]); still = d < .0015 ? still + 1 : 0; worst = Math.max(worst, still);}
  if (worst >= 45) P.push({level: 'warning', check: 'frozen picture', at: 'story', detail: `${worst} consecutive frames without visible change`});
  R.post = {longestStill: worst, shots: []};
  const vh = [];
  for (const sh of story.shots) {
    const a = hook.offset + sh.startFrame, z = hook.offset + sh.endFrame, mid = Math.round((a + z) / 2);
    const seg = L.slice(a + (/fade/.test(sh.transitionIn) ? 10 : 2), z - 1), mean = seg.reduce((x, y) => x + y.mean, 0) / Math.max(1, seg.length);
    const std = Math.min(...seg.map(x => x.std));
    R.post.shots.push({id: sh.id, mean: +mean.toFixed(3), minStd: +std.toFixed(3)});
    if (mean < LIGHT.minMean || mean > LIGHT.maxMean) P.push({level: 'error', check: 'lighting (video)', at: sh.id, detail: `mean ${mean.toFixed(3)}`});
    if (std < LIGHT.minStd * .8) P.push({level: 'warning', check: 'contrast (video)', at: sh.id, detail: `min contrast ${std.toFixed(3)}`});
    vh.push({key: `${story.id}/${sh.id}`, hash: dhash(frames[mid]), story: story.id});
  }
  for (const [x, y, d] of repetition(vh).within) P.push({level: 'warning', check: 'visual repetition (video)', at: `${x} ~ ${y}`, detail: `${64 - d}/64 hash bits equal`});
  const sil = (String(spawnSync('ffmpeg', ['-hide_banner', '-i', out, '-af', 'silencedetect=noise=-40dB:d=0.3', '-f', 'null', '-'], {encoding: 'utf8'}).stderr).match(/silence_start/g) || []).length;
  const peak = +(String(spawnSync('ffmpeg', ['-hide_banner', '-i', out, '-af', 'volumedetect', '-f', 'null', '-'], {encoding: 'utf8'}).stderr).match(/max_volume: (-?[\d.]+)/) || [])[1];
  R.audio = {silences: sil, peakDb: peak};
  if (sil) P.push({level: 'error', check: 'audio', at: 'video', detail: `${sil} silence(s) >= 0.3 s`});
  if (!(peak < -.3)) P.push({level: 'error', check: 'audio', at: 'video', detail: `peak ${peak} dB (clipping)`});
  R.findings.push(...P);
  R.visual = vh;
  errors += R.findings.filter(x => x.level === 'error').length;
  // contact sheet from the real video (for human review)
  const pick = [4, hook.teaser - 6, hook.offset + 8, hook.hookEnd - 8, ...story.shots.map(s => hook.offset + Math.round((s.startFrame + s.endFrame) / 2)), hook.comment.from + 12, hook.outroPlan.from + 10, hook.outroPlan.press + 8, hook.total - 3];
  spawnSync('ffmpeg', ['-y', '-v', 'error', '-i', out, '-vf', `select='${pick.map(f => `eq(n\\,${f})`).join('+')}',scale=216:384,tile=${pick.length}x1:padding=4:color=white`, '-frames:v', '1', '-fps_mode', 'vfr', path.join(runDir, `${story.id}-sheet.png`)]);
  log(`\n== ${story.id}: ${(R.renderSeconds).toFixed(1)} s render, ${(R.bytes / 1e6).toFixed(1)} MB, ${R.probe.streams.join(' + ')}, ${dur.toFixed(2)} s, silences ${sil}, peak ${peak} dB, longest still ${worst} f`);
  for (const x of R.findings.filter(x => x.level !== 'info')) log(`   [${x.level}] ${x.check} ${x.at}: ${x.detail}`);
  log(`   info: ${R.findings.filter(x => x.level === 'info').length} automatic fixes / notes`);
}

// ------------------------------------------------------------------ report + history
const md = ['# M6 quality-control report', '', `Run: ${runDir}`, ''];
for (const R of report.stories) {
  md.push(`## ${R.id}`, '', `Hook: ${R.hook.template}, ${R.hook.hookSeconds} s. Video: ${R.video ? path.basename(R.video) : '-'}`, '', '| level | check | where | detail |', '|---|---|---|---|');
  for (const x of R.findings) md.push(`| ${x.level} | ${x.check} | ${x.at} | ${String(x.detail).replace(/\|/g, '/')} |`);
  md.push('', '| shot | exposure x | contrast x | measured mean | measured contrast | framing correction |', '|---|---|---|---|---|---|');
  for (const s of R.shots) md.push(`| ${s.id} | ${s.exposure} | ${s.contrast} | ${s.mean} | ${s.std} | ${(s.correction?.why ?? []).join('; ') || '-'} |`);
  md.push('');
}
fs.writeFileSync(path.join(runDir, 'qc-report.json'), JSON.stringify(report, null, 2));
fs.writeFileSync(path.join(runDir, 'qc-report.md'), md.join('\n'));
if (!errors && !flag('no-history')) {
  const stamp = new Date().toISOString();
  fs.writeFileSync(HISTORY, JSON.stringify([...history, ...items.map(it => historyEntry6(it.story.id, it.hook, inputOf(it.story), stamp))], null, 2));
  const add = report.stories.flatMap(R => [...R.visual.map(v => ({...v, kind: 'shot', at: stamp})), {key: `${R.id}/hook`, hash: R.hook.hash, story: R.id, kind: 'hook', at: stamp}]);
  fs.writeFileSync(VHISTORY, JSON.stringify([...vhistory, ...add], null, 2));
  log(`\nQC passed (0 errors). History: hooks ${history.length} -> ${history.length + items.length}, visual ${vhistory.length} -> ${vhistory.length + add.length}`);
} else log(`\nQC FAILED: ${errors} error(s) - history not updated`);
log('Run folder: ' + runDir);
process.exit(errors ? 1 : 0);
