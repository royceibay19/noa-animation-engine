// NOA Animation Engine V5.8 - release manifest (packaging only; no rendering, no network, writes nothing outside release-v58/).
//   node --no-warnings release-v58\manifest-v58.mjs --build     write release-v58\MANIFEST-V58.json (source sha256 + dependencies + outputs)
//   node --no-warnings release-v58\manifest-v58.mjs             VERIFY: re-hash the source, check every dependency / model / asset /
//                                                               output listed in the manifest; exit 0 = all OK, 1 = something differs
// Read-only for everything except release-v58\MANIFEST-V58.json (and only with --build).
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import {execFileSync} from 'node:child_process';
import {fileURLToPath} from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..'), parent = path.resolve(root, '..');
const MANIFEST = path.join(root, 'release-v58', 'MANIFEST-V58.json');
const sha = f => crypto.createHash('sha256').update(fs.readFileSync(f)).digest('hex');
const rel = f => path.relative(root, f).split(path.sep).join('/');
const SKIP_DIRS = new Set(['out', 'node_modules']);
const SKIP_FILES = new Set(['release-v58/MANIFEST-V58.json', 'v58-phase7/render/.render.lock']);

function walk(d, acc = []) {
  for (const e of fs.readdirSync(d, {withFileTypes: true})) {
    const p = path.join(d, e.name);
    if (e.isDirectory()) {if (!SKIP_DIRS.has(e.name)) walk(p, acc);}
    else if (!SKIP_FILES.has(rel(p))) acc.push(p);
  }
  return acc;
}
const tryRun = (cmd, args) => {try {return execFileSync(cmd, args, {encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'], timeout: 60000}).trim();} catch {return null;}};
const pkgVersion = p => {try {return JSON.parse(fs.readFileSync(path.join(parent, 'noa-engine/node_modules', p, 'package.json'), 'utf8')).version;} catch {return null;}};

// ------------------------------------------------------------------ dependencies (external: NOT copied into the backup; recorded here)
function dependencies() {
  const whisper = path.join(process.env.USERPROFILE ?? '', '.cache/huggingface/hub/models--Systran--faster-whisper-medium');
  const snap = fs.existsSync(path.join(whisper, 'snapshots')) ? fs.readdirSync(path.join(whisper, 'snapshots'))[0] : null;
  const venvSync = path.join(parent, 'noa-engine/.venv-sync/Scripts/python.exe'), zonos = path.join(parent, 'engines/zonos3-venv/Scripts/python.exe');
  const chrome = 'C:/Program Files/Google/Chrome/Application/chrome.exe';
  return {
    node: {required: '>= 22.6 (runs TypeScript with --experimental-strip-types)', found: process.version, usedBy: 'make-video-v58.cmd (on PATH)'},
    ffmpeg: {required: 'ffmpeg + ffprobe on PATH (built and tested with 9.1 full_build, gyan.dev)', found: (tryRun('ffmpeg', ['-version']) ?? 'MISSING').split('\n')[0], ffprobe: !!tryRun('ffprobe', ['-version'])},
    chrome: {required: 'Google Chrome at ' + chrome + ' (Remotion browserExecutable, hard-coded in v58-phase7/make7.mjs)', found: fs.existsSync(chrome)},
    remotion: {location: '../noa-engine/node_modules (V4 project, used read-only)', packages: Object.fromEntries(['remotion', '@remotion/bundler', '@remotion/renderer', '@remotion/three', 'three', 'react', '@react-three/fiber'].map(p => [p, pkgVersion(p)]))},
    alignmentPython: {location: '../noa-engine/.venv-sync (V4 venv, used read-only)', found: fs.existsSync(venvSync), detail: fs.existsSync(venvSync) ? tryRun(venvSync, ['-c', 'import sys,faster_whisper,ctranslate2;print(sys.version.split()[0],"faster_whisper",faster_whisper.__version__,"ctranslate2",ctranslate2.__version__)']) : null,
      usedBy: 'only when --speech is NOT given (local word timing)'},
    whisperModel: {name: 'Systran/faster-whisper-medium (offline, HF_HUB_OFFLINE=1, never downloaded by the launcher)', location: whisper, found: !!snap, snapshot: snap,
      modelBinSha256: snap && fs.existsSync(path.join(whisper, 'snapshots', snap, 'model.bin')) ? sha(path.join(whisper, 'snapshots', snap, 'model.bin')) : null},
    testVoiceOnly: {name: 'ZONOS3-Mini Tagalog TEST voice (NOT approved, NOT Noa, not used by the launcher)', location: '../engines/zonos3-venv + ../engines/ZONOS3-Mini', found: fs.existsSync(zonos),
      script: 'v58-phase6/voice/tl_testvoice6.py'},
    paidApis: 'none (no network calls in v58-phase7; no API keys)',
  };
}

// ------------------------------------------------------------------ protected assets and release outputs
const ASSETS = [
  {what: 'approved narration (Noa, Tagalog, V5.7) - never edit', file: 'out/v57-escape-debt-tl-tl-20261130-103720/narration.wav'},
  {what: 'approved debt story timed words', file: 'out/v57-escape-debt-tl-tl-20261130-103720/speech.json'},
  {what: 'approved debt story (prepared)', file: 'out/v57-escape-debt-tl-tl-20261130-103720/story-final.json'},
  {what: 'voice approval register', file: 'v58-phase7/approvals/voices.json'},
];
const RUNS = ['out/v58-phase7-debt-tl-fullhd-1796284343232', 'out/v58-phase7-unfinished-bridge-en-fullhd-1796284809527', 'out/v58-phase7-lola-ben-tl-fullhd-1796285015504'];

function build() {
  const files = walk(root).map(f => ({file: rel(f), bytes: fs.statSync(f).size, sha256: sha(f)})).sort((a, b) => a.file.localeCompare(b.file));
  const characters = fs.readdirSync(path.join(root, 'v53/characters/library')).map(n => ({file: 'v53/characters/library/' + n, sha256: sha(path.join(root, 'v53/characters/library', n))}));
  const m = {
    product: 'NOA Animation Engine', version: fs.readFileSync(path.join(root, 'VERSION'), 'utf8').split('\n')[0].trim(), builtAt: new Date().toISOString(),
    approval: 'PENDING - human visual + audio approval not given; V58B-04 (-5 frames) not accepted yet. See RELEASE-NOTES-V58.md.',
    launcher: {file: 'make-video-v58.cmd', entry: 'v58-phase7/make7.mjs'},
    backup: '../noa-v58-release-backup-20261203/source (project without out/ and node_modules, taken before the release files were added)',
    dependencies: dependencies(),
    assets: ASSETS.map(a => ({...a, sha256: sha(path.join(root, a.file))})),
    characters,
    releaseOutputs: RUNS.map(r => {const c = JSON.parse(fs.readFileSync(path.join(root, r, 'COMPLETE.json'), 'utf8')); return {run: r, voice: c.voice, publishable: c.publishable, qa: c.qa, outputs: c.outputs.map(o => ({file: r + '/' + o.file, sha256: o.sha256, bytes: o.bytes}))};}),
    source: {count: files.length, excluded: 'out/, node_modules/, the render lock, this manifest', files},
  };
  fs.writeFileSync(MANIFEST, JSON.stringify(m, null, 1));
  console.log(`MANIFEST written: ${rel(MANIFEST)}  (${files.length} source files, ${characters.length} character profiles, ${m.releaseOutputs.length} runs)`);
}

function verify() {
  if (!fs.existsSync(MANIFEST)) {console.error('no manifest: run with --build first'); process.exit(1);}
  const m = JSON.parse(fs.readFileSync(MANIFEST, 'utf8')), bad = [], ok = s => console.log('OK   ' + s), no = s => {bad.push(s); console.log('FAIL ' + s);};
  // source
  const now = new Map(walk(root).map(f => [rel(f), f]));
  let changed = 0, missing = 0;
  for (const e of m.source.files) {const f = now.get(e.file); if (!f) {missing++; no('source missing: ' + e.file);} else if (sha(f) !== e.sha256) {changed++; no('source changed: ' + e.file);} now.delete(e.file);}
  const added = [...now.keys()];
  for (const a of added) console.log('NOTE new file not in the manifest: ' + a);
  if (!changed && !missing) ok(`source: ${m.source.files.length} files identical to the manifest` + (added.length ? ` (${added.length} new files, listed above)` : ''));
  // assets / characters / outputs
  for (const a of [...m.assets, ...m.characters]) {const f = path.join(root, a.file); if (!fs.existsSync(f)) no('missing: ' + a.file); else if (sha(f) !== a.sha256) no('changed: ' + a.file); else ok((a.what ?? 'character profile') + ': ' + a.file);}
  for (const r of m.releaseOutputs) for (const o of r.outputs) {const f = path.join(root, o.file); if (!fs.existsSync(f)) no('missing output: ' + o.file); else if (sha(f) !== o.sha256) no('changed output: ' + o.file); else ok(`output (${r.publishable ? 'publishable after human approval' : 'TEST voice, not publishable'}): ${o.file}`);}
  // dependencies (presence + versions; not hashed except the whisper model)
  const d = dependencies(), D = m.dependencies;
  (/^v(2[2-9]|[3-9]\d)\./.test(d.node.found) ? ok : no)('node ' + d.node.found);
  (d.ffmpeg.found.startsWith('ffmpeg version') && d.ffmpeg.ffprobe ? ok : no)(d.ffmpeg.found + (d.ffmpeg.ffprobe ? ' + ffprobe' : ' (ffprobe MISSING)'));
  (d.chrome.found ? ok : no)('chrome: ' + d.chrome.required);
  for (const [p, v] of Object.entries(D.remotion.packages)) (d.remotion.packages[p] === v ? ok : no)(`${p} ${d.remotion.packages[p] ?? 'MISSING'} (manifest ${v})`);
  (d.alignmentPython.found && d.alignmentPython.detail === D.alignmentPython.detail ? ok : no)('alignment venv: ' + (d.alignmentPython.detail ?? 'MISSING'));
  (d.whisperModel.found && d.whisperModel.modelBinSha256 === D.whisperModel.modelBinSha256 ? ok : no)('faster-whisper medium model: ' + (d.whisperModel.snapshot ?? 'MISSING'));
  console.log((d.testVoiceOnly.found ? 'OK   ' : 'NOTE ') + 'test voice env (optional, labelled tests only): ' + (d.testVoiceOnly.found ? 'present' : 'missing'));
  console.log(bad.length ? `\nVERIFY FAILED: ${bad.length} problem(s)` : `\nVERIFY OK (approval status: ${m.approval})`);
  process.exit(bad.length ? 1 : 0);
}

process.argv.includes('--build') ? build() : verify();
