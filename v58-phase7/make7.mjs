// V5.8 Phase 7 - FULL PRODUCTION: one command from an approved narration to vertical 1080x1920 30 fps H.264 / AAC videos.
// Pipeline (all earlier phases, unchanged code paths): semantic plan -> timed words -> scene compile -> physical actions -> camera
// direction -> living environments -> cinematic look -> narrator lip sync -> bounded sync repair -> QC / QA -> render -> narration-only
// + Foley mix -> audio / video verification -> sheets -> publish.
// Production safety: unique run folder out\v58-phase7-<name>-<mode>-<ts>; RUNNING.json first, COMPLETE.json written atomically LAST;
// FAILED.json with the reason; dead runs marked INTERRUPTED.json (never deleted) and RESUMABLE (--resume): every stage records its
// input / output sha256 and is skipped only when both still match. Videos are written as *.unverified.mp4 and renamed to their final
// names only after every check passed (a failed or partial run never publishes a final-looking file). One render at a time (lock).
// Every ffmpeg / ffprobe call: tools/proc6.mjs (no inherited stdin, finite timeouts, one logged 128k AAC fallback). Cleanup kills only
// processes in THIS run's own process tree.
// Exit codes: 0 complete | 2 usage / input | 3 blocking QC (nothing rendered) | 4 render / encode | 5 output validation |
//             6 voice approval required / no narration | 130 interrupted (Ctrl+C)
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import crypto from 'node:crypto';
import {createRequire} from 'node:module';
import {fileURLToPath} from 'node:url';
import {safeExec as execFileSync, TIMEOUT, aacFallbacks, setTimeouts, killOwnedTree, treeStats} from './tools/proc6.mjs';
const here = path.dirname(fileURLToPath(import.meta.url)), root = path.resolve(here, '..'), outRoot = path.join(root, 'out');
const EXIT = {ok: 0, usage: 2, qc: 3, render: 4, validate: 5, voice: 6, interrupted: 130};
const REGISTER = path.join(here, 'approvals', 'voices.json');

// ------------------------------------------------------------------------------------------------ arguments
const BOOL = new Set(['help', 'plan-only', 'preview', 'no-foley', 'test-voice', 'yes', 'no-repair', 'h']);
function parseArgs(raw) {
  const A = {_: []};
  for (let i = 0; i < raw.length; i++) {
    const t = raw[i];
    if (t === '-h' || t === '/?') {A.help = true; continue;}
    if (!t.startsWith('--')) {A._.push(t); continue;}
    const eq = t.indexOf('='), k = eq > 0 ? t.slice(2, eq) : t.slice(2);
    if (eq > 0) A[k] = t.slice(eq + 1);
    else if (BOOL.has(k)) A[k] = true;
    else {const v = raw[i + 1]; if (v === undefined || v.startsWith('--')) {A.bad = `--${k} needs a value`; continue;} A[k] = v; i++;}
  }
  return A;
}
const HELP = `NOA make-video-v58  (V5.8 Phase 7 production)

  make-video-v58.cmd --story "<prepared story folder>" [options]
  make-video-v58.cmd --script "<script.txt>" --wav "<narration.wav>" --cast "<cast.json>" --lang=en|tl [--speech "<speech.json>"] [options]
  make-video-v58.cmd --resume "<run folder>"
  make-video-v58.cmd approve-voice --wav "<narration.wav>" --lang=en|tl --by "<your name>" --yes [--script "<script.txt>"]
  make-video-v58.cmd list-voices

Stickman videos (V5.9)
  make-video-v58.cmd --scenes "<story.json>" --voice "<recording.wav or voice folder>" [--preview] [--seconds N] [--name x] [--test-voice]
  make-video-v58.cmd stick-voice --scenes "<story.json>"          rough draft voice from the internet (not Noa)

Inputs
  --story    a prepared story folder (story-final.json + narration.wav + speech.json), e.g. the approved debt story
  --script   the narration text (one file, UTF-8)          --wav     the recorded narration (WAV, never modified)
  --cast     cast.json: {"lang","names":[lead name],"cast":[{"role","character","aliases"}]} (approved V5.3 characters)
  --speech   optional timed words (speech.json). Without it the words are aligned locally (faster-whisper medium, offline)
  --lang     en or tl                                       --name    short name for the output folder

Modes
  (default)    full HD: 1080x1920 30 fps narration-only + mix, plus a 540x960 preview copy of the mix
  --preview    540x960 only (fast check, about 3 minutes)    --plan-only   plan + all QC, no render
Options
  --no-foley   narration only (no sound effects)            --quality off|low|high   cinematic look (default high)
  --concurrency N   render tabs (default from free RAM: 1-2 full HD, 1-3 preview)
  --test-voice      allow a narration that is NOT approved; outputs are named TEST-VOICE-... and marked not publishable
  --before "<run folder>"   add before/after anchor sheets against an earlier render

Voice approval: a WAV is publishable only if its sha256 is in v58-phase7\\approvals\\voices.json. Listen first, then run approve-voice.
Exit codes: 0 done, 2 input error, 3 blocking QC, 4 render error, 5 output check failed, 6 voice approval needed, 130 interrupted.
Outputs: out\\v58-phase7-<name>-<mode>-<time>\\ (videos, reports, sheets). See README-V58.md.`;

const A0 = parseArgs(process.argv.slice(2));
const say = (...x) => console.log(...x);
const sha = f => crypto.createHash('sha256').update(fs.readFileSync(f)).digest('hex');
const shaStr = s => crypto.createHash('sha256').update(s).digest('hex');
const readJSON = f => JSON.parse(fs.readFileSync(f, 'utf8').replace(/^\uFEFF/, ''));
const writeAtomic = (f, obj) => {fs.writeFileSync(f + '.tmp', JSON.stringify(obj, null, 1)); fs.renameSync(f + '.tmp', f);};
const alive = pid => {try {process.kill(pid, 0); return true;} catch (e) {return e.code === 'EPERM';}};
const usage = msg => {console.error('INPUT ERROR: ' + msg + '\n(make-video-v58.cmd --help for usage)'); process.exit(EXIT.usage);};
const register = () => fs.existsSync(REGISTER) ? readJSON(REGISTER) : {voices: []};

if (A0.help || A0._[0] === 'help' || (!process.argv.slice(2).length)) {say(HELP); process.exit(A0.help || A0._[0] === 'help' ? EXIT.ok : EXIT.usage);}
if (A0.bad) usage(A0.bad);

// ------------------------------------------------------------------------------------------------ V5.9 stickman videos (separate pipeline, v58-phase7/stick)
if (A0.scenes || A0._[0] === 'stick-voice') {const {runStick} = await import('./stick/run.mjs'); process.exit(await runStick(A0));}

// ------------------------------------------------------------------------------------------------ voice register commands
if (A0._[0] === 'list-voices') {for (const v of register().voices) say(`${v.sha256.slice(0, 16)}  ${v.lang}  ${v.voice ?? ''}  ${v.file}  approved by ${v.approvedBy} (${v.approvedAt})`); process.exit(EXIT.ok);}
if (A0._[0] === 'approve-voice') {
  const wav = A0.wav && path.resolve(process.env.NOA_CWD || root, A0.wav);
  if (!wav || !fs.existsSync(wav)) usage('approve-voice needs --wav "<narration.wav>" (an existing file)');
  if (!['en', 'tl'].includes(A0.lang)) usage('approve-voice needs --lang=en or --lang=tl');
  if (!A0.by) usage('approve-voice needs --by "<your name>" (who listened and approved)');
  const {readWav} = await import('./tools/narr5.mjs'), w = readWav(wav), h = sha(wav), reg = register();
  say(`narration: ${wav}\n  sha256 ${h}\n  ${w.duration.toFixed(2)} s, ${w.sr} Hz`);
  if (reg.voices.some(v => v.sha256 === h)) {say('already approved: nothing to do'); process.exit(EXIT.ok);}
  if (!A0.yes) {say('NOT approved yet. Listen to the whole narration, then run the same command with --yes to approve it.'); process.exit(EXIT.voice);}
  const script = A0.script && path.resolve(process.env.NOA_CWD || root, A0.script);
  reg.voices.push({sha256: h, file: path.relative(root, wav), lang: A0.lang, script: script ? path.relative(root, script) : null, scriptSha256: script && fs.existsSync(script) ? sha(script) : null,
    durationSeconds: +w.duration.toFixed(3), sampleRate: w.sr, approvedBy: A0.by, approvedAt: new Date().toISOString(), registeredBy: 'make-video-v58 approve-voice'});
  fs.mkdirSync(path.dirname(REGISTER), {recursive: true}); writeAtomic(REGISTER, reg);
  say('APPROVED and registered (the WAV itself was not changed): ' + REGISTER); process.exit(EXIT.ok);
}
if (A0._.length) usage('unknown command "' + A0._[0] + '"');

// ------------------------------------------------------------------------------------------------ interrupted-run recovery (mark, never delete)
const recovered = [];
for (const d of fs.readdirSync(outRoot).filter(d => d.startsWith('v58-phase7-') && !/^v58-phase7-(story|semantic)-/.test(d))) {
  const run = path.join(outRoot, d, 'RUNNING.json'), done = ['COMPLETE.json', 'FAILED.json', 'INTERRUPTED.json'].some(f => fs.existsSync(path.join(outRoot, d, f)));
  if (fs.existsSync(run) && !done) {const info = readJSON(run); if (!alive(info.pid)) {writeAtomic(path.join(outRoot, d, 'INTERRUPTED.json'), {detectedAt: new Date().toISOString(), by: process.pid, running: info, note: 'the process that wrote RUNNING.json is gone: outputs here are incomplete (kept, not deleted). Resume: make-video-v58.cmd --resume "' + path.join('out', d) + '"'}); recovered.push(d);}}
}
for (const d of recovered) say(`marked interrupted (kept, resumable): out\\${d}   ->   make-video-v58.cmd --resume "out\\${d}"`);

// ------------------------------------------------------------------------------------------------ run folder: new or resumed
let A = A0, dir, attempt = 1;
if (A0.resume) {
  dir = path.resolve(process.env.NOA_CWD || root, A0.resume);
  if (!fs.existsSync(path.join(dir, 'run.json'))) usage('--resume needs a Phase 7 run folder (with run.json): ' + dir);
  if (fs.existsSync(path.join(dir, 'COMPLETE.json'))) {say('already COMPLETE: ' + dir); process.exit(EXIT.ok);}
  const R = path.join(dir, 'RUNNING.json'); if (fs.existsSync(R) && !fs.existsSync(path.join(dir, 'FAILED.json')) && !fs.existsSync(path.join(dir, 'INTERRUPTED.json')) && alive(readJSON(R).pid)) usage('that run is still running (pid ' + readJSON(R).pid + ')');
  const runInfo = readJSON(path.join(dir, 'run.json')); A = {...runInfo.args, ...(A0.concurrency ? {concurrency: A0.concurrency} : {})};
  fs.mkdirSync(path.join(dir, 'attempts'), {recursive: true}); attempt = fs.readdirSync(path.join(dir, 'attempts')).filter(f => f.startsWith('RUNNING-')).length + 2;
  for (const f of ['RUNNING.json', 'FAILED.json', 'INTERRUPTED.json']) if (fs.existsSync(path.join(dir, f))) fs.renameSync(path.join(dir, f), path.join(dir, 'attempts', f.replace('.json', `-${attempt - 1}.json`)));   // archived, not deleted
  say(`resuming ${dir} (attempt ${attempt})`);
}

// inputs
const mode = A['plan-only'] ? 'plan' : A.preview ? 'preview' : 'fullhd', scale = mode === 'fullhd' ? 2 : 1, W = 540 * scale, H = 960 * scale;
const quality = A.quality ?? 'high'; if (!['off', 'low', 'high'].includes(quality)) usage('--quality off|low|high');
const abs = p => p ? path.resolve(process.env.NOA_CWD || root, p) : null, need = (p, what) => {if (!p || !fs.existsSync(p)) usage(`${what} not found: ${p ?? '(missing)'}`); return p;};   // relative paths: from where the user typed the command (the .cmd passes it)
const storyMode = !!A.story, cfg = {mode, scale, quality, foley: !A['no-foley'], repair: !A['no-repair']};
if (storyMode) {
  cfg.story = need(abs(A.story), '--story folder');
  for (const f of ['story-final.json', 'narration.wav', 'speech.json']) need(path.join(cfg.story, f), f + ' in the story folder');
  cfg.wav = path.join(cfg.story, 'narration.wav'); cfg.speech = path.join(cfg.story, 'speech.json');
} else {
  if (!A.wav) {console.error(`NO NARRATION: make-video-v58 needs a recorded narration WAV (--wav "<file>").
  Automatic voice generation is NOT part of production: no approved synthetic voice exists for Noa.
  - Record or obtain the narration, listen to it, then approve it:  make-video-v58.cmd approve-voice --wav "<file>" --lang=tl --by "<name>" --yes
  - For a clearly labelled TEST video only (Tagalog), a local test voice exists (ZONOS3, NOT approved, not Noa):
      ..\\engines\\zonos3-venv\\Scripts\\python.exe v58-phase6\\voice\\tl_testvoice6.py "<script.txt>" "<out folder>"   then add --test-voice`);
    process.exit(EXIT.voice);}
  if (!A.script) usage('--script "<script.txt>" is required with --wav (the narration text, used for alignment and the semantic plan)');
  if (!A.cast) usage('--cast "<cast.json>" is required with --script (who is in the story; approved V5.3 characters)');
  if (!['en', 'tl'].includes(A.lang)) usage('--lang=en or --lang=tl is required with --script');
  cfg.script = need(abs(A.script), '--script'); cfg.wav = need(abs(A.wav), '--wav'); cfg.cast = need(abs(A.cast), '--cast'); cfg.speech = A.speech ? need(abs(A.speech), '--speech') : null; cfg.lang = A.lang;
  try {readJSON(cfg.cast).cast.length || usage('cast.json has an empty "cast" list');} catch (e) {usage('cast.json is not valid JSON with a "cast" list: ' + e.message);}
}
if (!/\.wav$/i.test(cfg.wav)) usage('the narration must be a .wav file: ' + cfg.wav);
const wavSha = sha(cfg.wav), approved = register().voices.find(v => v.sha256 === wavSha && (!cfg.lang || !v.lang || v.lang === cfg.lang));
if (!approved && !A['test-voice']) {console.error(`VOICE NOT APPROVED: ${cfg.wav}
  sha256 ${wavSha.slice(0, 16)}... is not in ${path.relative(root, REGISTER)}.
  - If this is the approved narration: listen to it, then  make-video-v58.cmd approve-voice --wav "${path.relative(root, cfg.wav)}" --lang=${cfg.lang ?? 'tl'} --by "<your name>" --yes
  - For a clearly labelled TEST video (not publishable): add --test-voice
  No other voice is substituted.`); process.exit(EXIT.voice);}
const voice = approved ? {status: 'approved', publishable: true, register: approved} : {status: 'TEST VOICE - not approved', publishable: false};
const name = (A.name ?? (storyMode ? path.basename(cfg.story).replace(/^v58-phase\d-story-/, '').replace(/-\d{8}-\d{6}$|-\d{13}$/, '') : path.basename(cfg.script).replace(/\.[^.]+$/, ''))).toLowerCase().replace(/[^a-z0-9-]+/g, '-').slice(0, 40);
const prefix = (voice.publishable ? '' : 'TEST-VOICE-') + name;
const inputs = Object.fromEntries(Object.entries({wav: cfg.wav, script: cfg.script, speech: cfg.speech, cast: cfg.cast, storyFinal: storyMode ? path.join(cfg.story, 'story-final.json') : null}).filter(([, f]) => f).map(([k, f]) => [k, {file: path.relative(root, f), sha256: sha(f)}]));
if (!A0.resume) {
  dir = path.join(outRoot, `v58-phase7-${name}-${mode}-${Date.now()}`); fs.mkdirSync(dir);
  writeAtomic(path.join(dir, 'run.json'), {created: new Date().toISOString(), args: Object.fromEntries(Object.entries(A0).filter(([k]) => k !== '_')), cfg, inputs, voice, name, prefix});
} else {
  const before = readJSON(path.join(dir, 'run.json')).inputs;
  for (const [k, v] of Object.entries(inputs)) if (before[k]?.sha256 !== v.sha256) {console.error(`INPUT CHANGED since this run started (${k}: ${v.file}); start a new run instead of --resume.`); process.exit(EXIT.usage);}
}
writeAtomic(path.join(dir, 'RUNNING.json'), {pid: process.pid, started: new Date().toISOString(), attempt, args: process.argv.slice(2)});
say(`run folder: ${dir}\nmode ${mode} (${W}x${H}), voice: ${voice.status}`);

// ------------------------------------------------------------------------------------------------ failure / interruption handling
let lockHeld = false; const LOCK = path.join(here, 'render', '.render.lock');
const cleanup = () => {let killed = []; try {killed = killOwnedTree(process.pid);} catch {} if (lockHeld) {try {fs.unlinkSync(LOCK);} catch {} lockHeld = false;} return killed;};
const fail = (code, why) => {const killed = cleanup(); writeAtomic(path.join(dir, 'FAILED.json'), {exitCode: code, why, at: new Date().toISOString(), killedOwnedProcesses: killed, resume: `make-video-v58.cmd --resume "${path.relative(root, dir)}"`});
  console.error(`FAILED (${code}): ${why}\n  ${dir}\n  resume after fixing: make-video-v58.cmd --resume "${path.relative(root, dir)}"`); process.exit(code);};
process.on('uncaughtException', e => fail(EXIT.render, String(e?.stack ?? e).slice(0, 2000)));
process.on('unhandledRejection', e => fail(EXIT.render, String(e?.stack ?? e).slice(0, 2000)));
process.on('SIGINT', () => {const killed = cleanup(); writeAtomic(path.join(dir, 'INTERRUPTED.json'), {at: new Date().toISOString(), why: 'interrupted by the user (Ctrl+C)', killedOwnedProcesses: killed, resume: `make-video-v58.cmd --resume "${path.relative(root, dir)}"`}); console.error('interrupted: ' + dir); process.exit(EXIT.interrupted);});

// ------------------------------------------------------------------------------------------------ verified, resumable stages
fs.mkdirSync(path.join(dir, 'stages'), {recursive: true});
const timings = {};
async function stage(id, deps, outputs, fn, {always = false} = {}) {
  const f = path.join(dir, 'stages', id + '.json'), rec = fs.existsSync(f) ? readJSON(f) : null;
  const okOut = rec && rec.outputs.every(o => fs.existsSync(path.join(dir, o.file)) && sha(path.join(dir, o.file)) === o.sha256);
  if (!always && rec && JSON.stringify(rec.deps) === JSON.stringify(deps) && okOut) {say(`stage ${id}: verified (inputs + ${rec.outputs.length} outputs unchanged), skipped`); timings[id] = {skipped: true, seconds: rec.seconds}; return rec.result;}
  const t = Date.now(); say(`stage ${id} ...`);
  const result = await fn(), outs = (typeof outputs === 'function' ? outputs(result) : outputs).map(o => ({file: o, sha256: sha(path.join(dir, o))}));
  const seconds = +((Date.now() - t) / 1000).toFixed(1); timings[id] = {seconds};
  writeAtomic(f, {id, deps, outputs: outs, result, seconds, at: new Date().toISOString()}); return result;
}

// resource monitor (whole run): system free RAM, CPU (all cores), this Node RSS, the owned process tree (Chrome renderers) every 15 s
const mon = {minFreeMB: Infinity, maxNodeRssMB: 0, cpuAvg: 0, cpuPeak: 0, ownedTreePeakMB: 0, ownedTreePeakCount: 0, samples: 0, totalMB: Math.round(os.totalmem() / 2 ** 20), cpus: os.cpus().length, cpuModel: os.cpus()[0].model.trim()};
let lastCpu = os.cpus(), tick = 0;
const monTimer = setInterval(() => {
  const now = os.cpus(); let idle = 0, tot = 0; now.forEach((c, i) => {const p = lastCpu[i].times, q = c.times; const d = k => q[k] - p[k]; idle += d('idle'); tot += d('user') + d('nice') + d('sys') + d('idle') + d('irq');}); lastCpu = now;
  const cpu = tot ? 100 * (1 - idle / tot) : 0; mon.samples++; mon.cpuAvg += (cpu - mon.cpuAvg) / mon.samples; mon.cpuPeak = Math.max(mon.cpuPeak, cpu);
  mon.minFreeMB = Math.min(mon.minFreeMB, Math.round(os.freemem() / 2 ** 20)); mon.maxNodeRssMB = Math.max(mon.maxNodeRssMB, Math.round(process.memoryUsage().rss / 2 ** 20));
  if (++tick % 15 === 0 && mon.watchTree) {try {const t = treeStats(); mon.ownedTreePeakMB = Math.max(mon.ownedTreePeakMB, t.workingSetMB); mon.ownedTreePeakCount = Math.max(mon.ownedTreePeakCount, t.count);} catch {}}
}, 1000);
if (mode === 'fullhd') setTimeouts({ffmpeg: 1200000, ffprobe: 300000});   // finite, sized for 1080x1920 decodes (20 / 5 min)

// ---- 1. narration + timed words (local alignment when no speech.json was given)
const story = storyMode ? cfg.story : path.join(dir, 'story');
const inDir = path.join(dir, 'input');
const align = await stage('1-inputs-align', {inputs}, r => r.files, async () => {
  if (storyMode) return {files: [], speech: 'story folder', words: readJSON(cfg.speech).words.length};
  fs.mkdirSync(inDir, {recursive: true});
  fs.copyFileSync(cfg.wav, path.join(inDir, 'narration.wav')); if (sha(path.join(inDir, 'narration.wav')) !== wavSha) throw Error('narration copy differs from the source');
  fs.copyFileSync(cfg.script, path.join(inDir, 'narration.txt'));
  const files = ['input/narration.wav', 'input/narration.txt'];
  if (cfg.speech) {fs.copyFileSync(cfg.speech, path.join(inDir, 'speech.json')); files.push('input/speech.json'); return {files, speech: 'given', words: readJSON(cfg.speech).words.length};}
  const py = path.resolve(root, '../noa-engine/.venv-sync/Scripts/python.exe'), tr = path.join(here, 'voice', 'transcribe7.py');
  if (!fs.existsSync(py)) throw Object.assign(Error(`no --speech given and the local aligner is missing (${py}). Provide timed words with --speech "<speech.json>".`), {usage: true});
  say('aligning words locally (faster-whisper medium, offline) ...'); const t = Date.now();
  try {execFileSync(py, [tr, path.join(inDir, 'narration.wav'), path.join(inDir, 'whisper.json'), cfg.lang], {timeout: 1800000, env: {...process.env, HF_HUB_OFFLINE: '1', PYTHONWARNINGS: 'ignore'}, maxBuffer: 1 << 24});}
  catch (e) {throw Object.assign(Error('local alignment failed (exit ' + (e.status ?? e.code) + '): ' + String(e.stderr ?? e.message).slice(0, 600) + (e.status === 4 ? ' [the recording language does not match --lang]' : e.status === 3 ? ' [whisper model not available offline]' : '')), {usage: true});}
  const {alignScript} = await import('./voice/align6.mjs'), Wj = readJSON(path.join(inDir, 'whisper.json')), al = alignScript(fs.readFileSync(cfg.script, 'utf8'), Wj.words);
  if (al.charMatch < .8) throw Object.assign(Error(`the narration does not match the script well enough (character match ${al.charMatch} < 0.80): check that --script is the text that was recorded`), {usage: true});
  fs.writeFileSync(path.join(inDir, 'speech.json'), JSON.stringify({ready: true, duration: Wj.duration, words: al.words, language: cfg.lang, model: Wj.model + ' + script alignment (align6)', alignment: {charMatch: al.charMatch, scriptChars: al.scriptChars, whisperChars: al.whisperChars}}, null, 1));
  return {files: [...files, 'input/whisper.json', 'input/speech.json'], speech: 'aligned locally', words: al.words.length, charMatch: al.charMatch, seconds: +((Date.now() - t) / 1000).toFixed(1)};
}).catch(e => fail(e.usage ? EXIT.usage : EXIT.render, 'inputs / alignment: ' + e.message));
say(`timed words: ${align.words} (${align.speech}${align.charMatch ? ', script character match ' + align.charMatch : ''})`);

// ---- 2. prepare the story inside the run folder (script mode)
if (!storyMode) await stage('2-prepare', {inputs, align: align.files}, ['story/story-final.json', 'story/semantic-events-6.json', 'story/narration.wav'], async () => {
  const {prepare} = await import('./tools/prepare6.mjs');
  const p = await prepare({from: inDir, cast: cfg.cast, lang: cfg.lang, name, outDir: story, id: path.basename(dir), voiceStatus: voice.status});
  return {events: p.plan.events.length, stats: p.plan.stats};
}).catch(e => fail(EXIT.usage, 'prepare: ' + e.message));

// ---- 3. plan + sync + bounded repair + all QC (deterministic; always recomputed, verified against the render input hash)
const {build4f} = await import('./tools/story4f.mjs'), {repairSync} = await import('./tools/repair6.mjs');
const opts = storyMode && A.lang ? {lang: A.lang} : {}, t0 = Date.now();
const rep = !cfg.repair ? {r: await build4f(story, opts), lead: {}, log: [], before: null, after: null} : await repairSync(o => build4f(story, o), opts);
const r = rep.r, O = {...opts, lead: rep.lead}, B = () => build4f(story, O), narrationPath = path.join(story, 'narration.wav');
const plan = fs.existsSync(path.join(story, 'semantic-events-6.json')) ? readJSON(path.join(story, 'semantic-events-6.json')) : null;
const {runQC4f} = await import('./tools/qc4f.mjs'), qc = await runQC4f(r, B);
const {planLook, lookQC} = await import('./tools/look4f-plan.mjs'), look = planLook(r, quality), lq = lookQC(r, look, narrationPath); for (const c of lq.checks) qc.push(c);
const {syncQC, syncManifest} = await import('./tools/syncqc5.mjs'); for (const c of await syncQC(r, B, narrationPath)) qc.push(c);
const {qa6Checks, audioBalance, probe, classify} = await import('./tools/qa6.mjs'); for (const c of qa6Checks(r, plan)) qc.push(c);
const UNSUPPORTED = [
  {effect: 'depth of field', why: 'no post-processing pipeline in the Remotion ThreeCanvas render path; atmospheric fog only'},
  {effect: 'screen-space ambient occlusion', why: 'painted contact AO footprints instead'},
  {effect: 'motion blur', why: 'the performer is integer-frame indexed; frame blending would be duplicated-frame ghosting'},
  {effect: 'slow motion / speed ramps', why: 'would move verified contact events off their frames; natural action speed kept'},
  {effect: 'true 3D character rig', why: 'characters are the approved flat 2D billboards (one depth plane for contacts)'},
];
const LIMITS = ['Noa is an INSET narrator only (corner circle; left out of shots where it would cover a key object; never in the 3D set)', 'narrator gaze is not directed', 'lip sync = letter visemes on refined word windows (not phoneme-accurate)', 'characters reach only inside their own depth plane'];
const planningSeconds = +((Date.now() - t0) / 1000).toFixed(1);
const W7 = (f, o) => fs.writeFileSync(path.join(dir, f), JSON.stringify(o, null, 1));
W7('semantic-manifest-7.json', plan ?? {planner: 'approved Phase 2 contextual events (contextual-events-v58.json)', events: r.ctx.events});
W7('sync-manifest-7.json', {language: r.lang, fps: r.fps, words: r.speech.length, events: r.ctx.events.length, leads: rep.lead, narrator: {refinedWordsAdopted: r.narrTiming.adopted, agreementRaw: r.narrTiming.before, agreementRefined: r.narrTiming.after, blinks: r.narrator56.blinks5}, beats: r.sync, events: syncManifest(r)});
W7('repair-log-7.json', {policy: 'bounded: motivated cut leads (own cut) + tail extension (next cut later); every attempt recompiled + re-verified; accepted only if exception error falls, no synced beat is lost and no new physical defect appears', bounds: rep.bounds ?? null, leads: rep.lead, before: rep.before, after: rep.after, attempts: rep.log});
W7('shots-7.json', r.reports);
const {envManifest} = await import('./tools/envqc4f.mjs'); W7('env-manifest-7.json', envManifest(r));
const writeQA = (extra = []) => {const all = qc.concat(extra), cls = classify(all, {sync: r.sync, plan, unsupportedFx: UNSUPPORTED}); W7('qc-7.json', all); W7('qa-report-7.json', {...cls, limitations: LIMITS}); return cls;};
let cls = writeQA();
for (const c of qc) say((c.pass ? (c.advisory ? 'NOTE ' : 'PASS ') : (c.advisory ? 'WARN ' : 'FAIL ')) + c.name + '\n      ' + String(c.detail).slice(0, 400));
const synced = r.sync.filter(s => s.status === 'synced').length, anchored = r.sync.filter(s => s.status !== 'merged').length, exc = r.sync.filter(s => s.status === 'exception');
say(`\nplanning + QC ${planningSeconds} s; beats ${r.sync.length}, anchored ${anchored}, synced ${synced}, exceptions ${exc.length}${exc.length ? ' (' + exc.map(s => `${s.shot} ${s.errFrames > 0 ? '+' : ''}${s.errFrames} f = ${s.errMs} ms`).join(', ') + ')' : ''}, merged ${r.sync.filter(s => s.status === 'merged').length}; leads ${JSON.stringify(rep.lead)}; QC ${cls.counts.passed}/${cls.counts.checks} (blocking ${cls.counts.blocking})`);
const summary = () => ({name, mode, size: `${W}x${H}`, voice: voice.status, publishable: voice.publishable, beats: r.sync.length, anchored, synced, merged: r.sync.filter(s => s.status === 'merged').length,
  exceptions: exc.map(s => ({shot: s.shot, kind: s.kind, word: s.word, errFrames: s.errFrames, errMs: s.errMs, why: s.why})), maxSyncedErrFrames: Math.max(0, ...r.sync.filter(s => s.status === 'synced').map(s => Math.abs(s.errFrames))), leads: rep.lead,
  planner: plan?.stats ? {continuationRate: plan.stats.continuationRate, meaningfulCoverage: plan.stats.meaningfulWordCoverage, ruleBacked: plan.stats.ruleBackedWordCoverage, fallbackBeats: plan.stats.fallbackBeats, uncertainBeats: plan.stats.uncertain, unsupported: plan.stats.unsupported, merged: plan.events.filter(e => e.merged).map(e => ({id: e.id, merged: e.merged})), genericProps: plan.events.filter(e => /parcel|bought goods/.test(e.slots.item?.noun ?? e.slots.prop?.noun ?? '') || e.uncertain.some(u => /drawn as a parcel/.test(u))).map(e => e.id)} : 'approved Phase 2 events',
  qa: cls.counts, planningSeconds, limitations: LIMITS});
W7('summary-7.json', summary());
if (mode === 'plan') {clearInterval(monTimer); writeAtomic(path.join(dir, 'COMPLETE.json'), {mode: 'plan-only', planningSeconds, qa: cls.counts, voice, at: new Date().toISOString()}); say('PLAN ONLY complete: ' + dir); process.exit(cls.counts.blocking ? EXIT.qc : EXIT.ok);}
if (cls.counts.blocking) fail(EXIT.qc, 'blocking QC failures (nothing rendered): ' + cls.blocking.map(b => b.name).join(' | '));

// render input (deterministic): its hash decides whether an existing render can be reused on --resume
const {story: S7, comp, subs} = r;
const shots = subs.map(s => ({...comp.shots[s.parentIdx], id: s.id, startFrame: s.start, endFrame: s.end, lighting: s.plan.lighting, transitionIn: s.k === 0 ? comp.shots[s.parentIdx].transitionIn : 'cut', camera: {...comp.shots[s.parentIdx].camera, size: s.result.size}}));
const runs = subs.map(s => {const x = structuredClone(s.run); x.key = s.id; delete x.fx; return x;});
const {verifyPerformance} = await import('./tools/perf4f.mjs');
W7('performance-7.json', comp.runs.map((run, i) => ({shot: comp.shots[i].id, kind: comp.boards[i].kind, ...verifyPerformance(run, r.fps)})));
W7('narrator-7.json', {shots: r.narrator56.shots, segments: r.narrator56.inset.segments, gestures: r.narratorGestures, words: r.speech.length, limitations: LIMITS});
const preview = {...S7, id: path.basename(dir), lang: r.lang, narrator56: r.narrator56, shots, runs, cast: [...S7.cast.filter(c => !comp.castExtra.find(x => x.role === c.role)), ...comp.castExtra], env54: r.env54, fx4b: r.fx4b, cam4f: r.cam4f, look4f: look, insert58: [], wardrobe53: [], camera51: {}, corrections: {}};
const previewJSON = JSON.stringify(preview), previewSha = shaStr(previewJSON); fs.writeFileSync(path.join(dir, 'render-input.json'), previewJSON);
const publicDir = path.join(here, 'public'); if (!fs.existsSync(path.join(publicDir, S7.narration.file))) fail(EXIT.usage, 'narration not in ' + publicDir + ': ' + S7.narration.file);
const frames = S7.durationInFrames, rawName = `raw-render-${W}x${H}.mp4`;

// ---- 4. render (one at a time: lock), bounded retry, stall watchdog, owned-tree cleanup
const nm = path.resolve(root, '../noa-engine/node_modules'), req = createRequire(path.join(nm, 'noop.js'));
const freeMB0 = Math.round(os.freemem() / 2 ** 20);
const autoConc = mode === 'fullhd' ? Math.max(1, Math.min(2, Math.floor((freeMB0 - 3000) / 3500))) : Math.max(1, Math.min(3, Math.floor((freeMB0 - 2500) / 1500)));
const conc0 = A.concurrency ? Math.max(1, Math.min(4, +A.concurrency || 1)) : autoConc;
const renderRes = await stage('4-render', {previewSha, scale, quality, narration: wavSha}, [rawName, 'parity/p0.png', 'parity/p1.png', 'parity/p2.png'], async () => {
  if (fs.existsSync(LOCK)) {const L = readJSON(LOCK); if (alive(L.pid) && L.pid !== process.pid) throw Error(`another render is running (pid ${L.pid}, ${L.run}); one heavy render at a time`); say(`stale render lock from pid ${L.pid} (gone): taken over`);}
  fs.writeFileSync(LOCK, JSON.stringify({pid: process.pid, run: dir, at: new Date().toISOString()})); lockHeld = true;
  fs.writeFileSync(path.join(here, 'render', 'preview.json'), previewJSON);   // the composition reads its length from this at bundle time
  const {bundle} = req('@remotion/bundler'), {selectComposition, renderMedia, renderStill, makeCancelSignal} = req('@remotion/renderer');
  const browserExecutable = 'C:/Program Files/Google/Chrome/Application/chrome.exe', inputProps = {story: preview};
  const serveUrl = await bundle({entryPoint: path.join(here, 'render', 'index.tsx'), publicDir, enableCaching: false, webpackOverride: c => ({...c, resolve: {...c.resolve, modules: [nm, 'node_modules']}})});
  const composition = await selectComposition({serveUrl, id: 'V58-Preview', inputProps, browserExecutable});
  const tries = [...new Set([conc0, 1])], log = []; mon.watchTree = true;
  const STALL_MS = mode === 'fullhd' ? 15 * 60000 : 8 * 60000, partial = path.join(dir, rawName.replace('.mp4', '.partial.mp4'));
  let done = false;
  for (const concurrency of tries) {
    const t1 = Date.now(); let last = -1, lastAt = Date.now(), stalled = false; const {cancelSignal, cancel} = makeCancelSignal();
    const wd = setInterval(() => {if (Date.now() - lastAt > STALL_MS) {stalled = true; cancel();}}, 10000);
    say(`render ${W}x${H} (scale ${scale}), concurrency ${concurrency}, free RAM ${Math.round(os.freemem() / 2 ** 20)} MB`);
    try {
      await renderMedia({composition, serveUrl, inputProps, codec: 'h264', scale, outputLocation: partial, concurrency, browserExecutable, cancelSignal, timeoutInMilliseconds: mode === 'fullhd' ? 120000 : 60000,
        onProgress: ({progress}) => {lastAt = Date.now(); const p = Math.floor(progress * 20) * 5; if (p !== last) {last = p; say(`render ${p}%  ${((Date.now() - t1) / 1000).toFixed(0)} s`);}}});
      clearInterval(wd); fs.renameSync(partial, path.join(dir, rawName)); log.push({concurrency, ok: true, seconds: +((Date.now() - t1) / 1000).toFixed(1)}); done = true; break;
    } catch (e) {
      clearInterval(wd); const killed = killOwnedTree(process.pid);
      log.push({concurrency, ok: false, stalled, seconds: +((Date.now() - t1) / 1000).toFixed(1), error: String(e?.message ?? e).slice(0, 500), killedOwnedProcesses: killed.length});
      say(`render attempt failed (${stalled ? 'stalled ' + STALL_MS / 60000 + ' min' : String(e?.message ?? e).slice(0, 200)}); owned processes stopped: ${killed.length}`);
    }
  }
  mon.watchTree = false;
  if (!done) throw Error('render failed after ' + tries.length + ' bounded attempts: ' + JSON.stringify(log).slice(0, 800));
  // composition parity: the same frames rendered at scale 1 (540x960) -> compared with the downscaled full-HD frames in stage 6
  const pf = [Math.round(frames * .25), Math.round(frames * .5), Math.round(frames * .75)]; fs.mkdirSync(path.join(dir, 'parity'), {recursive: true});
  for (const [i, f] of pf.entries()) await renderStill({composition, serveUrl, inputProps, frame: f, scale: 1, output: path.join(dir, 'parity', `p${i}.png`), browserExecutable});
  fs.unlinkSync(LOCK); lockHeld = false;
  const ok = log.find(x => x.ok);
  return {attempts: log, concurrency: ok.concurrency, renderSeconds: ok.seconds, parityFrames: pf};
}).catch(e => fail(EXIT.render, 'render: ' + String(e?.message ?? e).slice(0, 1500)));
say(`render: ${renderRes.renderSeconds} s at concurrency ${renderRes.concurrency}`);

// ---- 5. encode: narration-only (remuxed from the source WAV), Foley mix, 540x960 preview copy (all *.unverified until stage 6 passes)
const U = f => f.replace(/\.mp4$/, '.unverified.mp4'), sizeTag = `${W}x${H}`;
const names = {narration: `${prefix}-${sizeTag}-narration.mp4`, mix: cfg.foley ? `${prefix}-${sizeTag}-mix.mp4` : null, preview: mode === 'fullhd' ? `${prefix}-540x960-preview${cfg.foley ? '-mix' : ''}.mp4` : null};
const {readWav} = await import('./tools/narr5.mjs'), srcWav = readWav(narrationPath), mixNarr = srcWav.sr === 44100 ? narrationPath : path.join(dir, 'narration-44100.wav');
const enc = await stage('5-encode', {raw: renderRes, rawSha: sha(path.join(dir, rawName)), foley: cfg.foley, narration: wavSha}, x => x.files, async () => {
  const raw = path.join(dir, rawName), files = [];
  execFileSync('ffmpeg', ['-v', 'error', '-y', '-i', raw, '-i', narrationPath, '-map', '0:v', '-map', '1:a', '-c:v', 'copy', '-c:a', 'aac', '-b:a', '192k', path.join(dir, U(names.narration))]); files.push(U(names.narration));
  if (mixNarr !== narrationPath) {execFileSync('ffmpeg', ['-v', 'error', '-y', '-i', narrationPath, '-ar', '44100', '-ac', '1', '-c:a', 'pcm_s16le', mixNarr]); files.push(path.basename(mixNarr));}
  let foley = null;
  if (cfg.foley) {
    const {renderSound} = await import('./tools/foley5.mjs'), snd = renderSound(r, mixNarr, dir);
    execFileSync('ffmpeg', ['-v', 'error', '-y', '-i', path.join(dir, U(names.narration)), '-i', path.join(dir, 'mix.wav'), '-map', '0:v', '-map', '1:a', '-c:v', 'copy', '-c:a', 'aac', '-b:a', '192k', path.join(dir, U(names.mix))]); files.push(U(names.mix), 'mix.wav', 'foley-bus.wav');
    W7('foley-cues-7.json', {note: 'locally synthesized (seeded noise / sine DSP): no samples, no downloads, no music', counts: snd.counts, levels: snd.levels, safetyScale: snd.scale, gatedSamples: snd.gatedSamples, cues: snd.cues}); files.push('foley-cues-7.json');
    foley = {cues: snd.cues.length, levels: snd.levels};
  }
  if (names.preview) {execFileSync('ffmpeg', ['-v', 'error', '-y', '-i', path.join(dir, U(cfg.foley ? names.mix : names.narration)), '-vf', 'scale=540:960:flags=lanczos', '-c:v', 'libx264', '-preset', 'medium', '-crf', '18', '-pix_fmt', 'yuv420p', '-c:a', 'copy', path.join(dir, U(names.preview))]); files.push(U(names.preview));}
  return {files, foley, aacFallbacks: [...aacFallbacks]};
}).catch(e => fail(EXIT.render, 'encode: ' + String(e?.message ?? e).slice(0, 1500)));

// ---- 6. verify: sampled frames + contact / cut frames, EVERY frame non-blank, full-HD parity, audio (hash, offset, duration, frames,
//         clipping, mix = narration), ffprobe of every output, anchor sheets, full-resolution frames for text legibility
const vStart = Date.now(), checks = [];
const add = (name, pass, detail, advisory = false) => checks.push({name, pass, detail, ...(advisory ? {advisory: true} : {})});
const sampleVideo = names.preview ? U(names.preview) : U(names.narration);
const {sample} = await import('./tools/frames4f.mjs'); const smp = sample(dir, {video: sampleVideo, shots: 'shots-7.json', perf: 'performance-7.json'});
say('sampled frames: ' + JSON.stringify(smp));
// every frame: decode at 54x96 grey, a frame is blank if almost flat or black (same rule as the sampled check)
{const raw = execFileSync('ffmpeg', ['-v', 'error', '-i', path.join(dir, U(names.narration)), '-vf', 'scale=54:96,format=gray', '-f', 'rawvideo', '-'], {maxBuffer: 1 << 28}), n = 54 * 96, cnt = raw.length / n, blank = [];
  for (let k = 0; k < cnt; k++) {let s = 0, s2 = 0; for (let i = k * n; i < (k + 1) * n; i++) {s += raw[i]; s2 += raw[i] * raw[i];} const m = s / n, sd = Math.sqrt(Math.max(0, s2 / n - m * m)); if (sd < 6 || m < 8) blank.push(k);}
  add(`[7 video] every frame decoded and non-blank (${cnt} of ${frames} frames, 54x96 grey: flat sd < 6 or mean < 8 = blank)`, cnt === frames && !blank.length, `${cnt} frames decoded, ${blank.length} blank${blank.length ? ': ' + blank.slice(0, 10).join(', ') : ''}`);}
// full-HD parity: the 1080x1920 frame, downscaled, must be the same picture as the 540x960 render of that frame (composition, labels,
// safe areas and lead sizes are measured at 540x960: they carry over exactly at scale 2)
if (scale === 2) {
  const ss = renderRes.parityFrames.map((f, i) => {const hd = path.join(dir, 'parity', `hd${i}.png`);
    execFileSync('ffmpeg', ['-v', 'error', '-y', '-i', path.join(dir, U(names.narration)), '-vf', `select=eq(n\\,${f})`, '-frames:v', '1', '-fps_mode', 'passthrough', hd]);
    execFileSync('ffmpeg', ['-v', 'error', '-i', `hd${i}.png`, '-i', `p${i}.png`, '-lavfi', `[0]scale=540:960:flags=area[a];[a][1]ssim=stats_file=ssim${i}.log`, '-f', 'null', '-'], {cwd: path.join(dir, 'parity')});
    return {frame: f, ssim: +(/All:([\d.]+)/.exec(fs.readFileSync(path.join(dir, 'parity', `ssim${i}.log`), 'utf8'))?.[1] ?? NaN)};});
  add('[7 hd] full-HD composition parity: 1080x1920 frames downscaled match the 540x960 render of the same frame (SSIM >= 0.85; layout / labels / safe areas measured at 540x960 scale exactly x2)', ss.every(x => x.ssim >= .85), ss.map(x => `f${x.frame} SSIM ${x.ssim}`).join(', '));
}
const want = S7.narration?.sha256 ?? wavSha;
const {verifyAudio} = await import('./tools/audio5.mjs');
for (const c of verifyAudio(dir, mixNarr, frames, cfg.foley, want, narrationPath, {narration: U(names.narration), mix: cfg.foley ? U(names.mix) : null})) checks.push(c);
// clipping created by the encode (decoded output at full scale where the source is not)
{const dec = f => {const b = execFileSync('ffmpeg', ['-v', 'error', '-i', f, '-vn', '-ac', '1', '-ar', String(srcWav.sr), '-f', 's16le', '-'], {maxBuffer: 1 << 30}); let c = 0; for (let i = 0; i < b.length; i += 2) if (Math.abs(b.readInt16LE(i)) >= 32767) c++; return c;};
  let src = 0; for (const v of srcWav.x) if (Math.abs(Math.round(v * 32768)) >= 32767) src++;
  for (const f of [names.narration, names.mix].filter(Boolean)) {const c = dec(path.join(dir, U(f))); add(`[7 audio] ${f}: no clipping added by the AAC encode (decoded full-scale samples vs the source WAV)`, c <= src + 32, `${c} full-scale samples decoded, source has ${src}`, true);}}
const specHD = {w: W, h: H, fps: 30, frames, audio: srcWav.duration};
for (const f of [names.narration, names.mix].filter(Boolean)) checks.push(probe(path.join(dir, U(f)), specHD));
if (names.preview) checks.push(probe(path.join(dir, U(names.preview)), {...specHD, w: 540, h: 960}));
for (const c of audioBalance(enc.foley?.levels ?? null)) checks.push(c);
// full-resolution frames for text legibility (text-carrying shots first, then evenly spread)
{const fdir = path.join(dir, 'hd-frames'); fs.mkdirSync(fdir, {recursive: true});
  const textShots = subs.filter(s => s.run.visuals?.some(v => /sign|title|board|piles|card/.test(v.visual))).map(s => Math.round((s.start + s.end) / 2));
  const even = Array.from({length: 6}, (_, i) => Math.round(frames * (i + .5) / 6)), pick = [...new Set([...textShots.slice(0, 4), ...even])].slice(0, 10).sort((a, b) => a - b);
  execFileSync('ffmpeg', ['-v', 'error', '-y', '-i', path.join(dir, U(names.narration)), '-vf', `select='${pick.map(f => `eq(n\\,${f})`).join('+')}'`, '-fps_mode', 'passthrough', '-q:v', '2', path.join(fdir, 'f-%02d.jpg')]);
  fs.writeFileSync(path.join(fdir, 'index.json'), JSON.stringify(pick.map((f, i) => ({file: `f-${String(i + 1).padStart(2, '0')}.jpg`, frame: f, text: textShots.includes(f)})), null, 1));}
const bef = A.before && fs.existsSync(abs(A.before)) ? abs(A.before) : null; const {anchorSheets} = await import('./tools/anchors5.mjs');
try {const a = anchorSheets(dir, bef, {video: U(names.narration), manifest: 'sync-manifest-7.json'}); say(JSON.stringify(a)); add(`[7 sheets] anchor sheets built (anchor-8 / anchor / +8 for every anchored beat${bef ? ', before | after' : ''})`, a.sheets > 0 && (!bef || a.before), `${a.sheets} sheets, ${a.anchors} anchors, before ${a.before}`, true);}
catch (e) {fs.writeFileSync(path.join(dir, 'anchors-error.txt'), String(e.stack)); add('[7 sheets] anchor sheets built', false, 'failed (anchors-error.txt): ' + String(e.message).slice(0, 300), true);}
const verifySeconds = +((Date.now() - vStart) / 1000).toFixed(1);
for (const c of checks) say((c.pass ? 'PASS ' : (c.advisory ? 'WARN ' : 'FAIL ')) + c.name + '\n      ' + c.detail);
cls = writeQA(checks);
W7('audio-qc-7.json', {narration: names.narration, mix: names.mix, cues: enc.foley?.cues ?? 0, levels: enc.foley?.levels ?? null, checks: checks.filter(c => /audio/.test(c.name))});
clearInterval(monTimer);
const runtime = {mode, size: `${W}x${H}`, planningSeconds, stages: timings, renderSeconds: renderRes.renderSeconds, renderAttempts: renderRes.attempts, concurrency: renderRes.concurrency, verifySeconds,
  machine: {cpu: mon.cpuModel, threads: mon.cpus, totalRamMB: mon.totalMB, gpu: 'RX 580 (not used by the renderer path: Chrome WebGL / software)'},
  measured: {minFreeRamMB: mon.minFreeMB, nodeRssPeakMB: mon.maxNodeRssMB, ownedTreePeakMB: mon.ownedTreePeakMB, ownedTreePeakProcesses: mon.ownedTreePeakCount, cpuAvgPct: +mon.cpuAvg.toFixed(1), cpuPeakPct: +mon.cpuPeak.toFixed(1),
    note: 'system free RAM minimum, this Node RSS peak and the CPU of all cores sampled every 1 s over the whole run; owned process tree (Chrome renderers) working set sampled every 15 s while rendering'},
  subprocess: {timeoutsMs: {...TIMEOUT}, aacFallbacks: [...aacFallbacks]}};
W7('runtime.json', runtime); W7('summary-7.json', {...summary(), qa: cls.counts, runtime: {planningSeconds, renderSeconds: renderRes.renderSeconds, verifySeconds, concurrency: renderRes.concurrency, ...runtime.measured}});
if (cls.counts.blocking) fail(EXIT.validate, 'output validation (videos left as *.unverified.mp4, not published): ' + cls.blocking.map(b => b.name).join(' | '));

// ---- 7. publish: rename the verified videos to their final names, then COMPLETE.json (atomic, last)
const outputs = [];
for (const f of Object.values(names).filter(Boolean)) {fs.renameSync(path.join(dir, U(f)), path.join(dir, f)); outputs.push({file: f, sha256: sha(path.join(dir, f)), bytes: fs.statSync(path.join(dir, f)).size});}
writeAtomic(path.join(dir, 'COMPLETE.json'), {at: new Date().toISOString(), mode, size: `${W}x${H}`, voice: voice.status, publishable: voice.publishable, outputs, qa: cls.counts, runtime: runtime.measured, renderSeconds: renderRes.renderSeconds,
  note: voice.publishable ? 'approved narration: still needs human visual + audio approval before release' : 'TEST VOICE: not publishable'});
say(`\nCOMPLETE ${dir}`); for (const o of outputs) say('  ' + path.join(dir, o.file)); process.exit(EXIT.ok);
