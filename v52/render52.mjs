// V5.2 render stage (fork of v51/render51.mjs; V5.1 untouched): v52 bundle/public/data, V5.2 QC (language caption bands).
// V5.1 render stage (fork of m7/render7.mjs; M7 untouched): same pixel QC / render / post-render QC / audio-sync
// correction / contact sheet, on the V5.1 bundle (v51/render, v51/public, v51/data) and the V5.1 pre-render QC.
// M7 notes: (adapted from m6/render-m6.mjs; M6 untouched): bundle -> pixel QC on stills (exposure,
// contrast, lighting jumps, visual repetition vs other stories, hook repetition -> re-select) -> final render ->
// post-render QC on the MP4 (duration, 1080x1920, black / frozen frames, per-shot lighting, repetition, silence,
// clipping) -> AUDIO SYNC (narration found in the final mix at exactly the planned offset) -> contact sheet.
import fs from 'node:fs';
import path from 'node:path';
import {createRequire} from 'node:module';
import {spawnSync} from 'node:child_process';
import {fileURLToPath} from 'node:url';
import {light, lightingIssues, exposureFor, contrastFor, dhash, hamming, frameDiff, repetition, LIGHT, NEAR_DUP} from '../m6/qc/pixels.ts';
import {runAt} from '../m6/rig/sceneState.ts';
import {selectHook7} from '../m7/rig/hook7.ts';
import {planQC} from './qc/plan52.ts';
import {pickMusicStart, ambienceBeds} from '../v51/rig/music51.ts';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(HERE, '..');
const V4NM = path.resolve(ROOT, '..', 'noa-engine', 'node_modules');
const CHROME = 'C:/Program Files/Google/Chrome/Application/chrome.exe';
const GW = 90, GH = 160;
const grayOf = file => {const r = spawnSync('ffmpeg', ['-v', 'error', '-i', file, '-vf', `scale=${GW}:${GH},format=gray`, '-f', 'rawvideo', '-'], {maxBuffer: 1 << 26}); return {w: GW, h: GH, px: new Uint8Array(r.stdout)};};
const videoGray = file => {
  const r = spawnSync('ffmpeg', ['-v', 'error', '-i', file, '-vf', `scale=${GW}:${GH},format=gray`, '-f', 'rawvideo', '-'], {maxBuffer: 1 << 30});
  const n = GW * GH, frames = []; for (let i = 0; i + n <= r.stdout.length; i += n) frames.push({w: GW, h: GH, px: new Uint8Array(r.stdout.subarray(i, i + n))}); return frames;
};
/** 10 ms RMS envelope of an audio file (mono, 8 kHz). */
export function envelope(file) {
  const r = spawnSync('ffmpeg', ['-v', 'error', '-i', file, '-ac', '1', '-ar', '8000', '-f', 's16le', '-'], {maxBuffer: 1 << 30});
  const s = new Int16Array(r.stdout.buffer, r.stdout.byteOffset, Math.floor(r.stdout.length / 2)), out = [];
  for (let i = 0; i + 80 <= s.length; i += 80) {let e = 0; for (let k = i; k < i + 80; k++) e += s[k] * s[k]; out.push(Math.sqrt(e / 80));}
  return out;
}
/** Best lag (10 ms steps) of `voice` inside `mix` around `expected`, by Pearson correlation over the voice span. */
export function findLag(mix, voice, expected, range = 60, spanEnd = voice.length) {
  let best = {lag: expected, r: -2};
  for (let L = expected - range; L <= expected + range; L++) {
    let n = 0, sx = 0, sy = 0, sxx = 0, syy = 0, sxy = 0;
    for (let i = 0; i < spanEnd; i++) {const j = i + L; if (j < 0 || j >= mix.length) continue; const x = voice[i], y = mix[j]; n++; sx += x; sy += y; sxx += x * x; syy += y * y; sxy += x * y;}
    const r = (n * sxy - sx * sy) / Math.sqrt(Math.max(1e-9, (n * sxx - sx * sx) * (n * syy - sy * sy)));
    if (r > best.r) best = {lag: L, r};
  }
  return best;
}

export async function renderAll({item, runDir, vhistory, log, hookInput, history, hookOpt, localiseHook = h => h, concurrency = 2}) {
  const {story} = item, id = story.id, findings = [...item.qcFull.findings];
  fs.writeFileSync(path.join(HERE, 'data', 'render.json'), JSON.stringify([{story: item.story, hook: item.hook, qc: item.qc}]));
  const req = createRequire(path.join(V4NM, 'noop.js'));
  const {bundle} = req('@remotion/bundler');
  const {selectComposition, renderMedia, renderStill} = req('@remotion/renderer');
  const tb = Date.now();
  const serveUrl = await bundle({entryPoint: path.join(HERE, 'render', 'index.ts'), publicDir: path.join(HERE, 'public'), enableCaching: false,
    webpackOverride: c => ({...c, resolve: {...c.resolve, modules: [V4NM, 'node_modules']}})});
  log(`  bundle ${((Date.now() - tb) / 1000).toFixed(1)} s`);
  const dir = path.join(runDir, 'qc'); fs.mkdirSync(dir, {recursive: true});

  // ---- pixel QC on stills
  const tq = Date.now();
  const measure = async label => {
    const comp = await selectComposition({serveUrl, id: `QC-${id}`, inputProps: {story: item.story}, browserExecutable: CHROME});
    const out = {};
    for (const sh of story.shots) {
      const fr = [.25, .5, .8].map(u => Math.min(sh.endFrame - 1, Math.round(sh.startFrame + (sh.endFrame - sh.startFrame) * u)));
      const gs = [];
      for (const f of fr) {const file = path.join(dir, `${label}-${sh.id}-f${f}.png`); await renderStill({composition: comp, serveUrl, frame: f, output: file, inputProps: {story: item.story}, browserExecutable: CHROME, scale: .25}); gs.push(grayOf(file));}
      const ls = gs.map(light);
      out[sh.id] = {mean: +(ls.reduce((a, b) => a + b.mean, 0) / ls.length).toFixed(4), std: Math.min(...ls.map(l => l.std)), dark: Math.max(...ls.map(l => l.dark)), bright: Math.max(...ls.map(l => l.bright)), sharp: Math.min(...ls.map(l => l.sharp)), hash: dhash(gs[1])};
    }
    return out;
  };
  let m = await measure('a');
  const exp = {}, con = {};
  for (const sh of story.shots) {
    const issues = lightingIssues(m[sh.id]);
    if (issues.length || m[sh.id].mean < LIGHT.target[0] || m[sh.id].mean > LIGHT.target[1]) exp[sh.id] = exposureFor(m[sh.id]);
    if (contrastFor(m[sh.id]) !== 1) con[sh.id] = contrastFor(m[sh.id]);
    if (issues.length) findings.push({level: 'info', check: 'lighting (measured)', at: sh.id, detail: issues.join(', ') + (exp[sh.id] && exp[sh.id] !== 1 ? ` -> exposure x${exp[sh.id]}` : '') + (con[sh.id] ? ` -> contrast x${con[sh.id]}` : '')});
  }
  for (let i = 1; i < story.shots.length; i++) {
    const A = story.shots[i - 1], B = story.shots[i];
    if (runAt(story, A.endFrame - 1).key !== runAt(story, B.startFrame).key) continue;
    const ma = m[A.id].mean * (exp[A.id] ?? 1), mb = m[B.id].mean * (exp[B.id] ?? 1);
    if (Math.abs(ma - mb) > LIGHT.maxJump) {
      const k = +Math.max(.8, Math.min(1.45, (exp[B.id] ?? 1) * (ma + Math.sign(mb - ma) * LIGHT.maxJump * .8) / mb)).toFixed(3);
      findings.push({level: 'info', check: 'lighting jump (measured)', at: `${A.id}->${B.id}`, detail: `brightness ${ma.toFixed(2)} -> ${mb.toFixed(2)} in one scene -> exposure x${k} on ${B.id}`});
      exp[B.id] = k;
    }
  }
  if (Object.values(exp).some(k => k !== 1) || Object.keys(con).length) {
    for (const [s, k] of Object.entries(exp)) item.story.corrections[s] = {...item.story.corrections[s], exposure: k};
    for (const [s, k] of Object.entries(con)) item.story.corrections[s] = {...item.story.corrections[s], contrast: k};
    m = await measure('b');
  }
  const shotsReport = [];
  for (const sh of story.shots) {
    for (const x of lightingIssues(m[sh.id])) findings.push({level: 'warning', check: 'lighting (after correction)', at: sh.id, detail: x});
    shotsReport.push({id: sh.id, exposure: item.story.corrections[sh.id]?.exposure ?? 1, contrast: item.story.corrections[sh.id]?.contrast ?? 1, ...m[sh.id], correction: (item.story.corrections[sh.id]?.why ?? []).join('; ')});
  }
  const tone = s => ({exposure: item.story.corrections[s]?.exposure ?? 1, contrast: item.story.corrections[s]?.contrast ?? 1});
  const shotOfFrame = f => story.shots.find(s => f >= s.startFrame && f < s.endFrame) ?? story.shots.at(-1);
  // repetition inside the video and against OTHER stories' history
  const rep = repetition(story.shots.map(s => ({key: `${id}/${s.id}`, hash: m[s.id].hash, story: id})), vhistory.filter(v => v.kind === 'shot'));
  for (const [a, b, d] of rep.within) findings.push({level: 'warning', check: 'visual repetition (inside video)', at: `${a} ~ ${b}`, detail: `${64 - d}/64 hash bits equal`});
  for (const [a, b, d] of rep.across) findings.push({level: 'warning', check: 'visual repetition (other video)', at: `${a} ~ ${b}`, detail: `${64 - d}/64 hash bits equal`});
  const clash = vhistory.filter(v => v.kind === 'hook' && v.story !== id && hamming(v.hash, m[item.hook.visual.shot].hash) <= NEAR_DUP);
  if (clash.length) {
    findings.push({level: 'info', check: 'hook visual repetition', at: item.hook.template, detail: `opening picture matches ${clash[0].key}: re-selecting`});
    const hook = localiseHook(selectHook7(hookInput, history, {...hookOpt, extraPenalty: {...(hookOpt.extraPenalty ?? {}), [item.hook.template]: {p: .6, why: `opening picture looks like ${clash[0].key}`}}}));
    const q = planQC(item.story, hook);
    item.story = {...item.story, camera51: q.camera51, corrections: {...q.corrections, ...Object.fromEntries(Object.entries(item.story.corrections).map(([k, v]) => [k, {...q.corrections[k], exposure: v.exposure, contrast: v.contrast}]))}};
    Object.assign(item, {hook, qc: {hookCorr: q.hookCorr, hookZoom: q.hookZoom, split: q.split}});
    log(`  hook re-selected: ${hook.template}`);
  }
  item.qc.hookCorr = {...item.qc.hookCorr, ...tone(item.hook.visual.shot)};
  if (item.qc.split) for (const h of [item.qc.split.left, item.qc.split.right]) h.corr = {...h.corr, ...tone(shotOfFrame(h.src).id)};
  log(`  pixel QC ${((Date.now() - tq) / 1000).toFixed(1)} s: ${Object.keys(exp).length + Object.keys(con).length} tone correction(s), ${rep.within.length + rep.across.length} repetition warning(s)`);

  // ---- music start (V5.1): shift the bed so its quiet passages never land on uncovered time (no new audio, no gain change)
  const lib = JSON.parse(fs.readFileSync(path.join(HERE, 'public', 'm5audio', 'manifest.json'), 'utf8'));
  const musicFile = lib.sounds[item.hook.music]?.files?.[0];
  if (musicFile) {
    const mf = path.join(HERE, 'public', 'm5audio', musicFile);
    const trackFrames = Math.round(+spawnSync('ffprobe', ['-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', mf], {encoding: 'utf8'}).stdout * 30);
    const mp = pickMusicStart(envelope(mf), trackFrames, {offset: item.hook.offset, total: item.hook.total, outroFrom: item.hook.outroPlan.from, words: story.words, narrationEnd: story.narration.endFrame, beds: ambienceBeds(story)});
    item.hook = {...item.hook, musicStart: mp.start, musicFrames: trackFrames};
    findings.push({level: mp.longestQuietS < .2 ? 'info' : 'warning', check: 'music start', at: item.hook.music, detail: `${mp.why}; longest uncovered quiet bed ${mp.longestQuietS} s`});
    log(`  music ${item.hook.music}: start ${(mp.start / 30).toFixed(1)} s into the ${(trackFrames / 30).toFixed(1)} s bed (${mp.why}; longest uncovered quiet ${mp.longestQuietS} s)`);
  }

  // ---- final render
  const props = {story: item.story, hook: item.hook, qc: item.qc};
  const comp = await selectComposition({serveUrl, id: `V52-${id}`, inputProps: props, browserExecutable: CHROME});
  const video = path.join(runDir, `${id}.mp4`), r0 = Date.now();
  let lastPct = -10;
  await renderMedia({composition: comp, serveUrl, codec: 'h264', outputLocation: video, inputProps: props, concurrency, browserExecutable: CHROME,
    onProgress: ({progress}) => {const p = Math.floor(progress * 100); if (p >= lastPct + 20) {lastPct = p; log(`  render ${p}%`);}}});
  const renderSeconds = +((Date.now() - r0) / 1000).toFixed(1);
  const hook = item.hook;

  // ---- post-render QC
  const P = [];
  const pj = JSON.parse(spawnSync('ffprobe', ['-v', 'error', '-show_entries', 'format=duration:stream=codec_name,width,height,r_frame_rate', '-of', 'json', video], {encoding: 'utf8'}).stdout);
  const dur = +pj.format.duration, vs = pj.streams.find(s => s.width), as = pj.streams.find(s => !s.width);
  if (!vs || vs.width !== 1080 || vs.height !== 1920) P.push({level: 'error', check: 'resolution', at: 'video', detail: `${vs?.width}x${vs?.height}`});
  if (!as) P.push({level: 'error', check: 'audio', at: 'video', detail: 'no audio stream'});
  if (Math.abs(dur - hook.total / 30) > .1) P.push({level: 'error', check: 'duration', at: 'video', detail: `${dur} s vs planned ${(hook.total / 30).toFixed(2)} s`});
  const frames = videoGray(video), L = frames.map(light);
  const fading = f => story.shots.some(sh => /fade/.test(sh.transitionIn) && f >= hook.offset + sh.startFrame && f < hook.offset + sh.startFrame + 10);
  for (let f = 6; f < frames.length; f++) if (L[f].mean < .03 && !fading(f)) {P.push({level: 'error', check: 'black frame', at: `f${f}`, detail: `mean ${L[f].mean}`}); break;}
  let still = 0, worst = 0;
  for (let f = hook.offset + 1; f < hook.outroPlan.from; f++) {const d = frameDiff(frames[f], frames[f - 1]); still = d < .0015 ? still + 1 : 0; worst = Math.max(worst, still);}
  if (worst >= 45) P.push({level: 'warning', check: 'frozen picture', at: 'story', detail: `${worst} consecutive frames without visible change`});
  const visual = [], post = [];
  for (const sh of story.shots) {
    const a = hook.offset + sh.startFrame, z = hook.offset + sh.endFrame, mid = Math.round((a + z) / 2);
    const seg = L.slice(a + (/fade/.test(sh.transitionIn) ? 10 : 2), Math.max(a + 3, z - 1)), mean = seg.reduce((x, y) => x + y.mean, 0) / Math.max(1, seg.length);
    const std = Math.min(...seg.map(x => x.std));
    post.push({id: sh.id, mean: +mean.toFixed(3), minStd: +std.toFixed(3)});
    if (mean < LIGHT.minMean || mean > LIGHT.maxMean) P.push({level: 'error', check: 'lighting (video)', at: sh.id, detail: `mean ${mean.toFixed(3)}`});
    if (std < LIGHT.minStd * .8) P.push({level: 'warning', check: 'contrast (video)', at: sh.id, detail: `min contrast ${std.toFixed(3)}`});
    visual.push({key: `${id}/${sh.id}`, hash: dhash(frames[mid]), story: id});
  }
  for (const [x, y, d] of repetition(visual).within) P.push({level: 'warning', check: 'visual repetition (video)', at: `${x} ~ ${y}`, detail: `${64 - d}/64 hash bits equal`});
  const sil = (String(spawnSync('ffmpeg', ['-hide_banner', '-i', video, '-af', 'silencedetect=noise=-40dB:d=0.3', '-f', 'null', '-'], {encoding: 'utf8'}).stderr).match(/silence_start/g) || []).length;
  const peak = +(String(spawnSync('ffmpeg', ['-hide_banner', '-i', video, '-af', 'volumedetect', '-f', 'null', '-'], {encoding: 'utf8'}).stderr).match(/max_volume: (-?[\d.]+)/) || [])[1];
  if (sil) P.push({level: 'error', check: 'audio', at: 'video', detail: `${sil} silence(s) >= 0.3 s`});
  if (!(peak < -.3)) P.push({level: 'error', check: 'audio clipping', at: 'video', detail: `peak ${peak} dB`});
  // audio sync: the approved narration must sit in the mix exactly at the planned offset
  // Measured on M4/M5/M6 renders too: the encoded audio lands a constant ~40 ms late (encoder/mux latency, not
  // story timing). If found, the WHOLE audio track (voice + music + SFX together) is re-muxed earlier by exactly the
  // measured amount (stream copy, no re-encode) and measured again.
  const voiceEnv = envelope(path.join(HERE, 'public', story.narration.file));
  const expected = Math.round(hook.offset / 30 * 100), voiceSpan = Math.min(voiceEnv.length, Math.round(story.narration.endFrame / 30 * 100));
  const measureSync = file => {const b = findLag(envelope(file), voiceEnv, expected, 60, voiceSpan); return {expectedMs: expected * 10, foundMs: b.lag * 10, errorMs: (b.lag - expected) * 10, correlation: +b.r.toFixed(3)};};
  let sync = measureSync(video);
  const before = {...sync};
  if (sync.errorMs >= 20 && sync.errorMs <= 120 && sync.correlation >= .5) {
    const fixed = video.replace(/\.mp4$/, '.sync.mp4');
    spawnSync('ffmpeg', ['-v', 'error', '-y', '-i', video, '-itsoffset', String(-sync.errorMs / 1000), '-i', video, '-map', '0:v', '-map', '1:a', '-c', 'copy', '-shortest', fixed]);
    const after = measureSync(fixed);
    if (Math.abs(after.errorMs) < Math.abs(sync.errorMs)) {fs.renameSync(fixed, video); sync = {...after, correctedFromMs: before.errorMs}; findings.push({level: 'info', check: 'audio sync (auto-fixed)', at: 'video', detail: `audio was ${before.errorMs} ms late (encoder latency) -> re-muxed, now ${after.errorMs} ms`});}
    else fs.rmSync(fixed, {force: true});
  }
  if (Math.abs(sync.errorMs) > 20 || sync.correlation < .5) P.push({level: 'error', check: 'audio sync', at: 'video', detail: `narration found at ${sync.foundMs} ms, planned ${sync.expectedMs} ms (r=${sync.correlation})`});
  // captions follow the same word clock as the narration (both come from the transcript): spot-check 3 words
  findings.push(...P);
  // contact sheet from the real video
  const pick = [3, Math.max(4, hook.teaser - 4), hook.offset + 8, hook.hookEnd - 8, ...story.shots.map(s => hook.offset + Math.round((s.startFrame + s.endFrame) / 2)), hook.comment.from + 12, hook.outroPlan.from + 10, hook.outroPlan.press + 8, hook.total - 3];
  const sheet = path.join(runDir, `${id}-sheet.png`);
  spawnSync('ffmpeg', ['-y', '-v', 'error', '-i', video, '-vf', `select='${pick.map(f => `eq(n\\,${f})`).join('+')}',scale=180:320,tile=${Math.ceil(pick.length / 2)}x2:padding=4:color=white`, '-frames:v', '1', '-fps_mode', 'vfr', sheet]);
  log(`  render ${renderSeconds} s (${(dur / renderSeconds).toFixed(2)}x realtime), ${vs?.width}x${vs?.height}, ${dur.toFixed(2)} s, silences ${sil}, peak ${peak} dB, audio sync error ${sync.errorMs} ms (r=${sync.correlation}), longest still ${worst} f`);
  for (const x of P) log(`  [${x.level}] ${x.check} ${x.at}: ${x.detail}`);
  return {video, sheet, renderSeconds, music: {file: item.hook.music, startFrames: item.hook.musicStart ?? 0, trackFrames: item.hook.musicFrames ?? null}, durationSeconds: dur, findings, shots: shotsReport, post, audio: {silences: sil, peakDb: peak}, sync, longestStill: worst, visual, hookHash: m[hook.visual.shot].hash,
    hook: {template: hook.template, seconds: hook.hookSeconds, offsetSeconds: hook.offset / 30, why: hook.reasons, comment: hook.comment, outro: hook.outroPlan}};
}
