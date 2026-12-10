// V5.2 single-language production (fork of v51/produce51.mjs; V5.1 untouched). Normally started by v52/make52.mjs
// (make-video-v52.cmd), which handles topic, language choice and script approval. Direct use:
//   node v52/produce52.mjs <script.txt> --lang=en|tl --approved=<approved.json> [--plan-script=<approved English script> (tl)]
//        [--voice-wav=<recording> --voice-speech=<transcript>] [--voice-from=<earlier V5.2 run of the same text>] + all V5.1 options
// English: V5.1 behaviour (approved Chatterbox Noa voice, small.en timing). Tagalog: storyboard planned from the
// approved English script (shared semantic storyboard), timing from the Tagalog narration (faster-whisper medium, tl),
// Tagalog captions / hook text / CTA / outro. No approved Tagalog voice engine exists: a Tagalog run needs a recording
// (--voice-wav, language-checked) or stops before writing anything.
// V5.1 notes:
//   make-video-v51.cmd <narration.txt> [--camera=auto|legacy|hold|SHOT:family[@intensity],...] [--camera-intensity=0.3..1.5]
//                      [--hook-seconds=auto|3..9] [--plan-only] [--no-history]
//                      [--voice-from=<earlier M7/V5.1 run folder>] [--voice-wav=<approved wav> --voice-speech=<its transcript json>]
// Same pipeline as M7 plus the V5.1 cinematic camera: after staging, every shot gets a story-aware camera move
// (v51/rig/select51.ts, rule-based), which the V5.1 pre-render QC verifies on every frame with the renderer's camera
// and reduces or replaces with a hold when unsafe (v51/qc/plan51.ts). Writes ONLY into out/v51-<story>-<time>/ plus
// v51/public/narration, v51/data and v51/history.
// M7 notes:
// raw English narration text -> approved Chatterbox voice -> Whisper word timing -> automatic storyboard (rule-based,
// checked by the unchanged M1 validator) -> full-length automatic staging (M4) -> adaptive hook + history (M7/M5/M6)
// -> framing / continuity / sign / occlusion QC (M7 fork of M6) -> pixel QC -> render -> post-render QC + audio sync.
// Writes ONLY into a new unique folder out/m7-<story>-<time>/ plus m7/public/narration, m7/data and m7/history.
// V4, the approved recordings and M1-M6 sources/outputs are only read.
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import {createRequire} from 'node:module';
import {spawnSync} from 'node:child_process';
import {fileURLToPath} from 'node:url';
import {autoPlan, repairPlan} from '../m7/planner/autoPlan.ts';
import {stage} from '../m4/rig/stage.ts';
import {selectHook7} from '../m7/rig/hook7.ts';
import {historyEntry6} from '../m6/rig/hook6.ts';
import {planQC} from './qc/plan52.ts';
import {renderAll} from './render52.mjs';
import {selectCameras, parseCameraArg} from '../v51/rig/select51.ts';
import {parity} from './lang/parity.ts';
import {alignTagalog, sharedTiming, tlWords} from './lang/timing-tl.ts';
import {nfc, sentencesOf, wordsOf} from './lang/tl.ts';
import {commentLines, tagalogCommentKind} from './lang/strings.ts';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(HERE, '..');
const V4 = path.resolve(ROOT, '..', 'noa-engine');
const require = createRequire(import.meta.url);
const {SCHEMA} = require('../src/schema-check.cjs');
const {analyzeScript} = require('../src/analyzer.cjs');
const {alignToNarration} = require('../src/timing.cjs');
const {validatePlan} = require('../src/validate.cjs');
const CAPS = require('../capabilities/v4-capabilities.json');
// The M1 schema lists planner providers claude-json / local-llm / human. M7's planner is neither, so the enum is
// extended IN MEMORY ONLY (the schema file is not modified) - the plan says honestly that it is rule-based.
if (!SCHEMA.properties.planner.properties.provider.enum.includes('rule-based')) SCHEMA.properties.planner.properties.provider.enum.push('rule-based');

const FPS = 30, TAIL_S = .8;
const args = process.argv.slice(2), flag = k => args.includes(`--${k}`), opt = k => (args.find(a => a.startsWith(`--${k}=`)) ?? '').slice(k.length + 3);
const input = args.find(a => !a.startsWith('--'));
const LANG = opt('lang') || 'en';
const ENGINES = JSON.parse(fs.readFileSync(path.join(path.dirname(fileURLToPath(import.meta.url)), 'voice', 'engines.json'), 'utf8'));
const sha = f => crypto.createHash('sha256').update(fs.readFileSync(f)).digest('hex');
class UserError extends Error {}

// ------------------------------------------------------------------ input validation (before anything is written)
function validateInput(file) {
  if (!file) throw new UserError('usage: make-video-v51.cmd <narration.txt> [--camera=auto|legacy|hold|SHOT:family[@intensity],...] [--camera-intensity=0.3..1.5] [--hook-seconds=auto|3..9] [--plan-only]');
  const p = path.resolve(file);
  if (!fs.existsSync(p) || !fs.statSync(p).isFile()) throw new UserError(`input file not found: ${p}`);
  if (path.extname(p).toLowerCase() !== '.txt') throw new UserError('input must be a .txt file with English narration');
  const size = fs.statSync(p).size;
  if (size < 20 || size > 20000) throw new UserError(`input size ${size} bytes: expected 20 B - 20 KB of narration text`);
  let text;
  try {text = new TextDecoder('utf-8', {fatal: true}).decode(fs.readFileSync(p));} catch {throw new UserError('input is not valid UTF-8 text');}
  text = text.replace(/^﻿/, '');
  if (/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/.test(text)) throw new UserError('input contains control characters (binary file?)');
  const letters = text.match(/\p{L}/gu) ?? [], ascii = letters.filter(c => /[A-Za-zñÑ]/.test(c));
  if (letters.length < 40 || ascii.length / letters.length < .95) throw new UserError(`input does not look like ${LANG === 'tl' ? 'Tagalog / Filipino' : 'English'} narration (needs mostly Latin letters, 40+)`);
  if (!['en', 'tl'].includes(LANG)) throw new UserError(`--lang must be en or tl (got "${LANG}")`);
  // approval: the exact script bytes must be recorded in the approval file
  const apf = opt('approved');
  if (!apf || !fs.existsSync(path.resolve(apf))) throw new UserError('missing --approved=<approved.json>: scripts must be approved first (make-video-v52.cmd)');
  const appr = JSON.parse(fs.readFileSync(path.resolve(apf), 'utf8'));
  if (appr.scripts?.[LANG]?.sha256 !== sha(p)) throw new UserError(`${LANG} script is not the approved one (sha256 differs from ${apf}); re-approve it`);
  if (LANG === 'tl') text = nfc(text);
  if (LANG === 'tl') {
    const ps = opt('plan-script');
    if (!ps || !fs.existsSync(path.resolve(ps))) throw new UserError('Tagalog needs --plan-script=<approved English script>: the storyboard is planned from the English script and shared');
    if (appr.scripts?.en?.sha256 !== sha(path.resolve(ps))) throw new UserError('the English planning script is not the approved one');
    if (appr.tlStrings?.status !== 'approved') throw new UserError('the Tagalog on-screen texts (v52/lang/strings.ts, drafts) are not approved yet: approve them with --approve-tl-strings or in the menu');
    const par = parity(fs.readFileSync(path.resolve(ps), 'utf8'), text);
    const errs = par.issues.filter(i => i.level === 'error');
    if (errs.length) throw new UserError('English / Tagalog scripts do not match (nothing rendered):\n  - ' + errs.map(i => `sentence ${i.sentence + 1} ${i.check}: ${i.detail}`).join('\n  - '));
    if (!opt('voice-wav') && !opt('voice-from') && ENGINES.tl.status !== 'approved') throw new UserError('no approved Tagalog voice engine (v52/voice/engines.json; see v52/VOICE-tl.md). Provide a Tagalog narration recorded by a person with --voice-wav=<file.wav> --voice-speech=auto, or approve an engine first. Nothing was written.');
  }
  const words = LANG === 'tl' ? wordsOf(text) : text.trim().split(/\s+/);
  if (words.length < 15 || words.length > 400) throw new UserError(`narration has ${words.length} words: expected 15-400 (about 10 s - 3 min of speech)`);
  const sentences = LANG === 'tl' ? sentencesOf(text) : text.trim().split(/(?<=[.!?])\s+/);
  if (sentences.length < 2) throw new UserError('narration needs at least 2 sentences ending in . ! or ?');
  const long = sentences.find(s => s.split(/\s+/).length > 45);
  if (long) throw new UserError(`sentence too long for one shot of speech (>45 words): "${long.slice(0, 60)}..."`);
  if (/https?:\/\/|<\s*\w+[^>]*>/.test(text)) throw new UserError('remove URLs / markup from the narration text');
  const hs = opt('hook-seconds');
  if (hs && hs !== 'auto' && !(Number(hs) >= 3 && Number(hs) <= 9)) throw new UserError('--hook-seconds must be auto or a number from 3 to 9');
  const cam = opt('camera');
  if (cam && !['auto', 'legacy', 'hold'].includes(cam)) {const e = parseCameraArg(cam, cam.split(',').map(x => x.split(':')[0])).errors; if (e.length) throw new UserError('--camera: ' + e.join('; '));}
  const ci = opt('camera-intensity');
  if (ci && !(Number(ci) >= .3 && Number(ci) <= 1.5)) throw new UserError('--camera-intensity must be a number from 0.3 to 1.5');
  if (!!opt('voice-wav') !== !!opt('voice-speech')) throw new UserError('--voice-wav and --voice-speech must be given together (--voice-speech=auto transcribes it)');
  for (const k of ['voice-wav', 'voice-speech']) if (opt(k) && opt(k) !== 'auto' && !fs.existsSync(path.resolve(opt(k)))) throw new UserError(`--${k} file not found: ${opt(k)}`);
  if (opt('voice-from')) {const rj = path.join(path.resolve(opt('voice-from')), 'report.json'); const l = fs.existsSync(rj) ? (JSON.parse(fs.readFileSync(rj, 'utf8')).lang ?? 'en') : 'en'; if (l !== LANG) throw new UserError(`--voice-from run is ${l}, this run is ${LANG}: voices are never mixed`);}
  const id = path.basename(p, '.txt').replace(/\.(en|tl)$/i, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 40) || 'story';
  return {path: p, text, id, words: words.length, sentences: sentences.length};
}

// ------------------------------------------------------------------ run
const T0 = Date.now(), stages = {};
let tlState = null;
let runDir = null, logFile = null, lock = null;
const log = (...a) => {const line = a.join(' '); console.log(line); if (logFile) fs.appendFileSync(logFile, line + '\n');};
const step = async (name, fn) => {const t = Date.now(); log(`\n[${name}]`); const r = await fn(); stages[name] = +((Date.now() - t) / 1000).toFixed(1); log(`  (${stages[name]} s)`); return r;};
const run = (exe, a, opts = {}) => {
  const r = spawnSync(exe, a, {encoding: 'utf8', maxBuffer: 1 << 26, env: {...process.env, HF_HUB_OFFLINE: '1', TRANSFORMERS_OFFLINE: '1', PYTHONWARNINGS: 'ignore'}, ...opts});
  if (logFile) fs.appendFileSync(logFile, (r.stdout ?? '') + (r.stderr ?? '').split('\n').filter(l => !/it\/s\]|%\|/.test(l)).join('\n') + '\n');
  if (r.error || r.status !== 0) throw new Error(`${path.basename(exe)} ${a.map(x => path.basename(String(x))).join(' ')} failed (exit ${r.status}): ${(r.stderr ?? '').trim().split('\n').slice(-3).join(' | ')}`);
  return r.stdout;
};
const report = {status: 'failed', input: null, started: new Date().toISOString(), stages, decisions: [], qc: null, outputs: {}};

try {
  const inp = validateInput(input);
  report.input = {file: inp.path, words: inp.words, sentences: inp.sentences, sha256: sha(inp.path)};
  const stamp = new Date().toISOString().replace(/[-:]/g, '').replace(/\..*/, '').replace('T', '-');
  runDir = path.join(ROOT, 'out', `v52-${inp.id}-${LANG}-${stamp}${opt('camera') === 'legacy' ? '-legacycam' : ''}`);
  fs.mkdirSync(runDir, {recursive: false});                       // unique: fails if it already exists
  logFile = path.join(runDir, 'log.txt');
  lock = path.join(HERE, '.production-lock');
  try {fs.writeFileSync(lock, String(process.pid), {flag: 'wx'});} catch {lock = null; throw new UserError('another V5.2 production is running (v52/.production-lock); wait for it or delete the lock if it is stale');}
  fs.copyFileSync(inp.path, path.join(runDir, 'narration.txt'));
  report.lang = LANG;
  log(`V5.2 production [${LANG}]: ${inp.path}\n  ${inp.words} words, ${inp.sentences} sentences -> ${runDir}`);
  const runId = path.basename(runDir);

  // 1. voice (approved settings) - or re-use the voice of an earlier M7 run of the SAME text
  const wav = path.join(runDir, 'narration.wav'), speechFile = path.join(runDir, 'speech.json');
  await step('1 voice (Chatterbox, approved Noa settings)', () => {
    if (opt('voice-wav')) {   // an existing approved recording + its transcript (no new voice generation)
      fs.copyFileSync(path.resolve(opt('voice-wav')), wav);
      // language check of the recording itself (never mix voices): multilingual Whisper detection
      const lc = spawnSync(path.join(V4, '.venv-sync', 'Scripts', 'python.exe'), [path.join(HERE, 'voice', 'v52_transcribe.py'), wav, path.join(runDir, 'langcheck.json'), LANG, '--detect-only'], {encoding: 'utf8', env: {...process.env, HF_HUB_OFFLINE: '1', PYTHONWARNINGS: 'ignore'}});
      if (logFile) fs.appendFileSync(logFile, lc.stdout + lc.stderr);
      if (lc.status === 3) throw new UserError('the multilingual Whisper model is not installed locally (faster-whisper medium); nothing generated');
      const lastLine = lc.stdout.trim().split(/\r?\n/).at(-1);
      if (lc.status === 4) {const r = JSON.parse(lastLine); throw new UserError(`the recording is not ${LANG}: detected "${r.detected}" (p=${r.detectedProbability}), ${LANG} p=${r.requestedProbability}. Voices are never mixed.`);}
      if (lc.status !== 0) throw new Error('language check failed: ' + lc.stderr.slice(-300));
      fs.writeFileSync(path.join(runDir, 'langcheck.json'), lastLine);
      if (opt('voice-speech') === 'auto') {log(`  recording ${path.resolve(opt('voice-wav'))} (sha256 ${sha(wav).slice(0, 16)}...) passed the ${LANG} language check`); report.voice = {source: 'recording', file: path.resolve(opt('voice-wav'))}; return;}
      fs.copyFileSync(path.resolve(opt('voice-speech')), speechFile);
      report.voice = {source: 'recording', file: path.resolve(opt('voice-wav'))};
      log(`  re-used approved recording ${path.resolve(opt('voice-wav'))} (sha256 ${sha(wav).slice(0, 16)}...) and transcript ${path.resolve(opt('voice-speech'))}`); return;
    }
    const from = opt('voice-from');
    if (from) {
      const src = path.resolve(from);
      if (sha(path.join(src, 'narration.txt')) !== sha(inp.path)) throw new UserError('--voice-from run has a different narration text');
      for (const f of ['narration.wav', 'voice.json', 'voice-raw.wav']) if (fs.existsSync(path.join(src, f))) fs.copyFileSync(path.join(src, f), path.join(runDir, f));
      log(`  re-used voice from ${src}`); return;
    }
    if (LANG !== 'en') throw new UserError('no approved Tagalog voice engine');
    report.voice = {source: 'chatterbox-noa-approved'};
    run(path.join(V4, '.venv-chatterbox', 'Scripts', 'python.exe'), ['-W', 'ignore', path.join(ROOT, 'm7', 'voice', 'm7_voice.py'), inp.path, runDir, path.join(V4, 'noa-permanent-profile.json')]);
    const v = JSON.parse(fs.readFileSync(path.join(runDir, 'voice.json'), 'utf8'));
    log(`  settings ${JSON.stringify(v.settings)}; ${v.chunks.length} generation chunk(s)`);
  });
  report.outputs.narration = wav;
  await step(`2 transcription (${LANG === 'tl' ? 'faster-whisper medium, language tl' : 'faster-whisper small.en'})`, () => {
    if (opt('voice-speech') && opt('voice-speech') !== 'auto') {log('  re-used transcript'); return;}
    if (LANG === 'tl' && !(opt('voice-from') && fs.existsSync(path.join(path.resolve(opt('voice-from')), 'speech.json')))) {
      run(path.join(V4, '.venv-sync', 'Scripts', 'python.exe'), [path.join(HERE, 'voice', 'v52_transcribe.py'), wav, speechFile, 'tl']);
      return;
    }
    if (opt('voice-from') && fs.existsSync(path.join(path.resolve(opt('voice-from')), 'speech.json'))) {fs.copyFileSync(path.join(path.resolve(opt('voice-from')), 'speech.json'), speechFile); log('  re-used transcript'); return;}
    run(path.join(V4, '.venv-sync', 'Scripts', 'python.exe'), [path.join(ROOT, 'm7', 'voice', 'm7_transcribe.py'), wav, speechFile]);
  });
  const speech = JSON.parse(fs.readFileSync(speechFile, 'utf8'));

  // 3. analysis + alignment
  const {analysis, timing} = await step('3 script analysis + word alignment', () => {
    let analysis, timing;
    if (LANG === 'tl') {
      analysis = analyzeScript(fs.readFileSync(path.resolve(opt('plan-script')), 'utf8'));
      const tl = alignTagalog(inp.text, speech);
      timing = sharedTiming(analysis.sentences, tl);
      tlState = tl;
      fs.writeFileSync(path.join(runDir, 'timing-tl.json'), JSON.stringify({alignment: tl.alignment, wordTimes: tl.wordTimes}, null, 1));
      log(`  storyboard planned from the approved English script (${analysis.sentences.length} sentences); timing from the Tagalog narration`);
    } else {analysis = analyzeScript(inp.text); timing = alignToNarration(analysis.sentences, speech);}
    const a = timing.alignment;
    log(`  ${analysis.sentences.length} sentences; ${(a.matchRate * 100).toFixed(1)}% of script words matched the transcript; audio ${speech.duration.toFixed(2)} s`);
    if (a.matchRate < .85) throw new UserError(`the generated voice does not match the text (${(a.matchRate * 100).toFixed(0)}% of words recognised). Re-run, or simplify unusual words.`);
    for (const ins of a.insertions) log(`  WARNING unscripted speech ${ins.start.toFixed(2)}-${ins.end.toFixed(2)} s: "${ins.text}"`);
    report.alignment = {matchRate: a.matchRate, insertions: a.insertions};
    return {analysis, timing};
  });

  // 4. automatic storyboard
  const {plan, valid, names} = await step('4 automatic storyboard + M1 validation', () => {
    const r = autoPlan(inp.id, analysis, timing);
    report.decisions = r.decisions;
    if (r.errors.length) throw new UserError('UNSUPPORTED CONTENT (nothing rendered, no substitute scene used):\n  - ' + r.errors.join('\n  - '));
    let res;
    for (let it = 0; it < 15; it++) {res = validatePlan(r.plan, analysis, timing, CAPS); if (res.ok || !repairPlan(r.plan, res.errors, r.decisions)) break;}
    fs.writeFileSync(path.join(runDir, 'plan.json'), JSON.stringify(r.plan, null, 1));
    fs.writeFileSync(path.join(runDir, 'validation.json'), JSON.stringify({ok: res.ok, errors: res.errors, warnings: res.warnings, unsupported: res.unsupported, notes: res.notes}, null, 1));
    if (!res.ok) throw new UserError('the automatic storyboard failed validation:\n  - ' + res.errors.map(e => `${e.code} ${e.shot ?? ''}: ${e.msg}`).join('\n  - '));
    log(`  ${r.plan.shots.length} shots, locations ${r.plan.locations.map(l => l.id).join(', ')}, cast ${r.plan.cast.map(c => `${c.role}=${c.character}`).join(', ')}`);
    log(`  validator: ok, ${res.warnings.length} warning(s)`);
    for (const d of r.decisions.filter(d => d.level === 'warning')) log(`  WARNING ${d.at}: ${d.text}`);
    return {plan: r.plan, valid: res, names: r.names};
  });
  if (flag('plan-only')) {report.status = 'planned'; throw Object.assign(new Error('plan-only'), {planOnly: true});}

  // 5. full-length staging
  const story = await step('5 full-length automatic staging (M4)', () => {
    const lastWord = timing.wordTimes.at(-1).at(-1).end;
    const frames = Math.min(Math.ceil(speech.duration * FPS), Math.round((lastWord + TAIL_S) * FPS));
    // unscripted speech AFTER the last scripted word (a voice-model artifact) is cut: the narration track ends before it
    const trailing = (timing.alignment?.insertions ?? []).filter(x => x.start >= lastWord);
    const narrEnd = Math.min(Math.round(lastWord * FPS) + 6, ...trailing.map(x => Math.floor(x.start * FPS) - 2));
    for (const x of trailing) log(`  cut unscripted speech after the script: "${x.text}" at ${x.start.toFixed(2)} s (narration ends at ${(narrEnd / FPS).toFixed(2)} s)`);
    const inner = (timing.alignment?.insertions ?? []).filter(x => x.start < lastWord);
    if (inner.length) report.warnings = [...(report.warnings ?? []), ...inner.map(x => `unscripted speech inside the narration at ${x.start.toFixed(2)} s: "${x.text}" - listen before publishing`)];
    const shots = valid.shots.filter(s => s.startFrame < frames).map(s => ({...s.shot, startFrame: s.startFrame, endFrame: Math.min(frames, s.endFrame)}));
    shots.at(-1).endFrame = frames;
    const staged = stage({story: inp.id, cast: plan.cast, shots});
    const rep = staged.report;
    if (rep.unsupported.length || rep.unmappedVerbs.length || rep.placeholders.length)
      throw new UserError('staging cannot draw part of this story (nothing rendered):\n  - ' + [...rep.unsupported, ...rep.unmappedVerbs.map(v => `verb ${v}`), ...rep.placeholders].join('\n  - '));
    log(`  ${staged.runs.length} scene run(s), ${staged.runs.reduce((n, r) => n + r.scene.actors.reduce((m, a) => m + a.actions.length, 0), 0)} performed actions, ${rep.adjustments.length} automatic adjustment(s)`);
    fs.mkdirSync(path.join(HERE, 'public', 'narration'), {recursive: true});
    const pub = path.join(HERE, 'public', 'narration', `${runId}.wav`);
    fs.copyFileSync(wav, pub);
    const words = [];
    if (LANG === 'tl') words.push(...tlWords(tlState));
    else analysis.sentences.forEach((s, k) => s.words.forEach((w, i) => words.push({text: w, start: timing.wordTimes[k][i].start, end: timing.wordTimes[k][i].end, s: k, i})));
    const st = {id: inp.id, fps: FPS, durationInFrames: frames,
      narration: {file: `narration/${runId}.wav`, source: path.relative(ROOT, wav).replace(/\\/g, '/'), sha256: sha(wav), endFrame: narrEnd, lastSentence: analysis.sentences.length - 1},
      words, cast: plan.cast, shots, runs: staged.runs, report: rep,
      // narration-language text (captions / hook titles); meaning flags from the approved English planning sentence
      sentences: analysis.sentences.map((s, k) => ({id: s.id, text: LANG === 'tl' ? tlState.sentences[k].text : s.text, words: LANG === 'tl' ? tlState.sentences[k].words : s.words, claimHint: s.claimHint, negations: s.negations.map(n => ({cue: n.cue})), mustQualify: s.mustQualify})),
      lang: LANG,
      names,   // cleaned by the planner (possessive "Name's" -> Name)
      planShots: plan.shots.map(s => ({id: s.id, beat: s.beat, meaning: {sourceNeeded: !!s.meaning.sourceNeeded}, overlay: s.overlay ? {text: s.overlay.text} : undefined, location: s.location, actions: s.actions, camera: s.camera}))};
    fs.writeFileSync(path.join(runDir, 'story.json'), JSON.stringify(st));
    report.staging = {adjustments: rep.adjustments};
    return st;
  });

  // 5b. V5.1 camera selection (story-aware, rule-based; verified in step 6)
  await step('5b camera selection (V5.1, rule-based)', () => {
    const parsed = parseCameraArg(opt('camera') || 'auto', story.shots.map(s => s.id));
    if (parsed.errors.length) throw new UserError('--camera: ' + parsed.errors.join('; '));
    const sel = selectCameras(story, {mode: parsed.mode, overrides: parsed.overrides, intensityScale: Number(opt('camera-intensity') || 1)});
    story.camera51 = Object.fromEntries(sel.map(x => [x.shot, x.move]));
    fs.writeFileSync(path.join(runDir, 'camera-selection.json'), JSON.stringify(sel, null, 1));
    log(`  mode ${parsed.mode}${Object.keys(parsed.overrides).length ? `, overrides ${JSON.stringify(parsed.overrides)}` : ''}`);
    for (const x of sel) log(`  ${x.shot} ${(x.features.seconds).toFixed(1)} s: ${x.move.family}${x.move.family === 'hold' || x.move.family === 'legacy' ? '' : `@${x.move.intensity} dir ${x.move.dir}`} <- ${x.move.reasons.join('; ')}${x.move.source === 'auto' ? ` | next: ${x.candidates.slice(1, 3).map(c => `${c.family} ${c.score}`).join(', ')}` : ''}`);
    report.camera = {mode: parsed.mode, overrides: parsed.overrides, selected: sel.map(x => ({shot: x.shot, family: x.move.family, intensity: x.move.intensity, reasons: x.move.reasons}))};
  });

  // 6. hook (history + repetition) and pre-render QC
  const HIST = path.join(HERE, 'history', LANG, 'hooks.json'), VHIST = path.join(HERE, 'history', LANG, 'visual.json');
  fs.mkdirSync(path.dirname(HIST), {recursive: true});
  // V5.2 history per language; English starts as a COPY of V5.1's, Tagalog starts empty (V5.1 files are only read)
  for (const [f, seed] of [[HIST, LANG === 'en' ? path.join(ROOT, 'v51', 'history', 'hooks.json') : ''], [VHIST, LANG === 'en' ? path.join(ROOT, 'v51', 'history', 'visual.json') : '']]) if (!fs.existsSync(f)) fs.writeFileSync(f, fs.existsSync(seed) ? fs.readFileSync(seed) : '[]');
  const history = JSON.parse(fs.readFileSync(HIST, 'utf8')), vhistory = JSON.parse(fs.readFileSync(VHIST, 'utf8'));
  const hookInput = {story: story.id, sentences: story.sentences, words: story.words, names: story.names, planShots: story.planShots, clipShots: story.shots, clipFrames: story.durationInFrames, narrationEnd: story.narration.endFrame};
  const hs = opt('hook-seconds'), hookOpt = {hookSeconds: hs && hs !== 'auto' ? Number(hs) : 'auto', ...(LANG === 'tl' ? {extraPenalty: {contrast_split: {p: 5, why: 'split labels come from English sign text (not localised)'}}} : {})};
  // comment CTA in the narration language (English: unchanged M7 lines)
  const localiseHook = h => {
    if (LANG === 'en') return h;
    const k = tagalogCommentKind(story.sentences.at(-1).text), lines = commentLines(LANG, k.kind, k.why ? 'WHY' : 'WHAT');
    return {...h, comment: {...h.comment, kind: k.kind, ...lines}};
  };
  const item = await step('6 hook selection + camera safety + framing/continuity/sign/occlusion QC', () => {
    const hook = localiseHook(selectHook7(hookInput, history, hookOpt));
    const q = planQC(story, hook);
    for (const d of q.cameraDecisions) log(`  camera ${d.shot}: ${d.requested.family}@${d.requested.intensity} -> ${d.final.family}${['hold', 'legacy'].includes(d.final.family) ? '' : '@' + d.final.intensity} (${d.outcome}${['accepted', 'legacy', 'hold'].includes(d.outcome) ? '' : ': ' + d.reason})`);
    fs.writeFileSync(path.join(runDir, 'camera-qc.json'), JSON.stringify(q.cameraDecisions, null, 1));
    report.cameraQC = q.cameraDecisions.map(d => ({shot: d.shot, requested: d.requested, final: {family: d.final.family, intensity: d.final.intensity, dir: d.final.dir}, outcome: d.outcome, reason: d.reason}));
    log(`  hook: ${hook.template} (score ${hook.score}), ${hook.hookSeconds} s; narration starts at ${(hook.offset / FPS).toFixed(1)} s; music ${hook.music}`);
    log(`  why: ${hook.reasons.join(' | ')}`);
    log(`  comment CTA ${(hook.comment.from / FPS).toFixed(1)}-${(hook.comment.to / FPS).toFixed(1)} s of ${(hook.total / FPS).toFixed(1)} s; TheQuietWhy end card at ${(hook.outroPlan.from / FPS).toFixed(1)} s`);
    for (const x of q.findings.filter(x => x.level !== 'info')) log(`  [${x.level}] ${x.check} ${x.at}: ${x.detail}`);
    log(`  ${q.findings.filter(x => x.level === 'info').length} automatic correction(s) / note(s)`);
    return {story: {...story, corrections: q.corrections, camera51: q.camera51}, hook, qcFull: q, qc: {hookCorr: q.hookCorr, hookZoom: q.hookZoom, split: q.split}};
  });

  // 7-9. render with pixel QC, post-render QC, audio sync
  const R = await step('7 render + pixel/post-render QC + audio sync', () => renderAll({item, runDir, vhistory, log, hookInput, history, hookOpt, localiseHook, concurrency: Number(process.env.NOA_CONCURRENCY ?? 2)}));
  report.qc = R;
  report.outputs.video = R.video;
  const errors = R.findings.filter(x => x.level === 'error');
  // history only grows when the video passed QC (and not for --no-history comparison renders)
  if (!errors.length && flag('no-history')) {report.status = 'rendered'; log('\n  --no-history: hook / visual history not updated');}
  else if (!errors.length) {
    const stampH = new Date().toISOString();
    fs.writeFileSync(HIST, JSON.stringify([...history, historyEntry6(story.id, item.hook, hookInput, stampH)], null, 2));
    fs.writeFileSync(VHIST, JSON.stringify([...vhistory, ...R.visual.map(v => ({...v, kind: 'shot', at: stampH})), {key: `${story.id}/hook`, hash: R.hookHash, story: story.id, kind: 'hook', at: stampH}], null, 2));
    const next = selectHook7(hookInput, [...history, historyEntry6(story.id, item.hook, hookInput, stampH)], hookOpt);
    report.historyCheck = {entriesBefore: history.length, entriesAfter: history.length + 1, thisHook: item.hook.template, nextRunWouldPick: next.template};
    log(`\n  hook history ${history.length} -> ${history.length + 1}; re-running this story would pick "${next.template}" (repetition avoided: ${next.template !== item.hook.template})`);
    report.status = 'rendered';
  } else {report.status = 'qc-failed'; log(`\nQC FAILED (${errors.length} error(s)) - video kept for review, history not updated`);}
} catch (e) {
  if (e.planOnly) log('\nplan only: stopped before staging');
  else {report.error = e instanceof UserError ? e.message : String(e.stack ?? e); log(`\nERROR: ${report.error}`); process.exitCode = e instanceof UserError ? 2 : 1;}
} finally {
  report.elapsedSeconds = +((Date.now() - T0) / 1000).toFixed(1);
  if (runDir) {
    fs.writeFileSync(path.join(runDir, 'report.json'), JSON.stringify(report, null, 2));
    log(`\nstatus: ${report.status}; total ${report.elapsedSeconds} s; stages ${JSON.stringify(stages)}\nreport: ${path.join(runDir, 'report.json')}`);
  }
  if (lock) try {fs.unlinkSync(lock);} catch {}
  if (report.status === 'qc-failed') process.exitCode = 3;
}
