// Reference Video Analysis & Recreation Module V1.0.  Run without arguments for the commands.
// Visual understanding is done by Claude from the sample pictures; this file measures, records, and guards.
import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {execFileSync} from 'node:child_process';
import {safeExec} from './lib/proc.mjs';
import {PHRASE, referencesDir, hashOf, isApprovalPhrase, readState, blueprintFile, assertApproved} from './reference/gate.mjs';
import {check, revise, compare} from './reference/blueprint.mjs';
import {template, checkObservations, fullReport, blueprintText} from './reference/report.mjs';

const here = path.dirname(fileURLToPath(import.meta.url));
const WHISPER = path.resolve(here, '../../noa-engine/.venv-sync/Scripts/python.exe');
const IMAGES = ['.png', '.jpg', '.jpeg', '.webp'];

const USAGE = `use: node --no-warnings --experimental-strip-types studio/reference.mjs <command>
  analyze <name> [--video file.mp4] [--url link] [--download] [--image pic]... [--notes "text"] [--no-speech]
  report <name>                         understanding report (needs observations.json filled)
  blueprint <name> <blueprint.json>     save the first proposed recreation
  show <name> [--version n]             SHOW RECREATION BLUEPRINT
  revise <name> <changes.json> --said "the user's words"    REVISE BLUEPRINT
  restore <name> <version>              go back to an earlier version (saved as a new one)
  history <name>
  compare <name>                        COMPARE WITH REFERENCE
  limits <name>                         SHOW ENGINE LIMITATIONS
  approve <name> "${PHRASE}"
  produce <name> <video name>           only after approval: opens videos/<video name>
  status <name>
  reset <name>                          RESET REFERENCE PROJECT (moved aside, never deleted)`;

const json = file => JSON.parse(fs.readFileSync(file, 'utf8').replace(/^﻿/, ''));
const save = (file, data) => fs.writeFileSync(file, typeof data === 'string' ? data : JSON.stringify(data, null, 1));

function options(args) {
  const flags = {image: []}, rest = [];
  for (let i = 0; i < args.length; i++) {
    const a = args[i];
    if (['--download', '--no-speech'].includes(a)) flags[a.slice(2)] = true;
    else if (a.startsWith('--')) {
      const value = args[++i];
      if (value === undefined) throw Error(`${a} needs a value`);
      if (a === '--image') flags.image.push(value); else flags[a.slice(2)] = value;
    } else rest.push(a);
  }
  return {flags, rest};
}

const projectDir = name => {
  if (!/^[a-z0-9][a-z0-9-]{0,40}$/i.test(name ?? '') ) throw Error('give a short project name (letters, numbers, dashes)');
  return path.join(referencesDir(), name);
};
const open = name => {
  const dir = projectDir(name);
  if (!fs.existsSync(path.join(dir, 'state.json'))) throw Error(`there is no reference project called "${name}"`);
  return {dir, state: readState(dir)};
};
const log = (dir, entry) => fs.appendFileSync(path.join(dir, 'decisions.jsonl'), JSON.stringify({at: new Date().toISOString(), ...entry}) + '\n');
const current = (dir, state) => {
  if (!state.version) throw Error('there is no blueprint yet (use: blueprint <name> <file.json>)');
  return json(blueprintFile(dir, state.version));
};
function commit(dir, state, blueprint, entry) {
  state.version += 1;
  save(blueprintFile(dir, state.version), blueprint);
  state.approval = null; // any change needs a new approval
  save(path.join(dir, 'state.json'), state);
  log(dir, {version: state.version, ...entry});
}

/** title and description only, without cookies and without downloading the video */
function pageInfo(url) {
  try {
    const out = execFileSync('yt-dlp', ['--ignore-config', '--skip-download', '--no-playlist', '--dump-single-json', '--', url], {stdio: ['ignore', 'pipe', 'pipe'], timeout: 90000, maxBuffer: 1 << 26});
    const j = JSON.parse(out);
    return {ok: true, text: [j.uploader, j.title, j.description].filter(Boolean).join(' | ').slice(0, 600), duration: j.duration};
  } catch (e) {
    return {ok: false, error: String(e.stderr || e.message).trim().split('\n').pop().slice(0, 200)};
  }
}

function transcribe(dir) {
  const wav = path.join(dir, 'analysis', 'audio.wav'), out = path.join(dir, 'analysis', 'heard.json');
  const py = (lang, ...more) => execFileSync(WHISPER, ['-I', path.join(here, 'engine', 'transcribe.py'), wav, out, lang, ...more],
    {stdio: ['ignore', 'pipe', 'pipe'], timeout: 40 * 60000, env: {...process.env, HF_HUB_OFFLINE: '1'}, encoding: 'utf8'});
  // ask which language it is first: the transcriber refuses a language that does not match
  let lang = 'tl';
  try {py('tl', '--detect-only');} catch (e) {
    if (e.status !== 4) throw e;
    lang = JSON.parse(String(e.stdout).trim().split('\n').pop()).detected;
  }
  py(lang);
  const h = json(out), lines = [];
  for (const w of h.words) {
    const last = lines.at(-1);
    if (last && w.start - last.end < 0.45 && !/[.!?]$/.test(last.text) && w.start - last.start < 6) {last.text += ' ' + w.text; last.end = w.end;}
    else lines.push({start: w.start, end: w.end, text: w.text});
  }
  save(path.join(dir, 'analysis', 'transcript.json'), {language: lang, model: h.model, lines});
  return lines.length;
}

function analyze(name, flags) {
  const dir = projectDir(name);
  if (fs.existsSync(path.join(dir, 'state.json'))) throw Error(`"${name}" already exists. Use another name, or: reset ${name}`);
  let {video, url, download} = flags;
  if (!video && !url && !flags.image.length) throw Error('give --video, --url or --image');
  if (video && !fs.existsSync(video)) throw Error(`file not found: ${video}`);
  for (const f of flags.image) {
    if (!fs.existsSync(f)) throw Error(`file not found: ${f}`);
    if (!IMAGES.includes(path.extname(f).toLowerCase())) throw Error(`not a picture: ${f}`);
  }
  if (url && !/^https:\/\//i.test(url)) throw Error('the URL must start with https://');
  if (!video && url && !download) throw Error('a URL alone needs the video downloaded. Ask the user first, then add --download (or give --video).');
  const analysis = path.join(dir, 'analysis');
  fs.mkdirSync(analysis, {recursive: true});
  const source = {url, notes: flags.notes, images: []};
  if (url) {
    const info = pageInfo(url);
    if (info.ok) source.page = info.text; else source.urlProblem = info.error;
  }
  if (!video && url) {
    const inbox = path.join(dir, 'download');
    fs.mkdirSync(inbox, {recursive: true});
    execFileSync('yt-dlp', ['--ignore-config', '--no-playlist', '--restrict-filenames', '--max-filesize', '500M', '--merge-output-format', 'mp4', '-o', path.join(inbox, 'reference.%(ext)s'), '--', url], {stdio: ['ignore', 'inherit', 'inherit'], timeout: 15 * 60000});
    const got = fs.readdirSync(inbox).find(f => f.endsWith('.mp4'));
    if (!got) throw Error('the download did not give a video');
    video = path.join(inbox, got);
  }
  flags.image.forEach((f, i) => {
    const to = `image${i + 1}${path.extname(f).toLowerCase()}`;
    fs.copyFileSync(f, path.join(analysis, to));
    source.images.push(to);
  });
  if (video) {
    source.file = path.resolve(video);
    source.sha256 = hashOf(video);
    console.log('measuring the video...');
    execFileSync('python', ['-E', '-P', path.join(here, 'reference', 'analyze.py'), source.file, analysis], {stdio: ['ignore', 'inherit', 'inherit'], timeout: 40 * 60000});
  }
  const state = {project: name, created: new Date().toISOString(), source, version: 0, approval: null, speech: 'none'};
  const measured = video ? json(path.join(analysis, 'measured.json')) : undefined;
  if (measured?.sound.present && !flags['no-speech']) {
    console.log('writing down the speech (a few minutes)...');
    try {console.log(`speech lines: ${transcribe(dir)}`); state.speech = 'ok';}
    catch (e) {state.speech = 'failed: ' + String(e.stderr || e.message).trim().split('\n').pop().slice(0, 200); console.log('speech not transcribed: ' + state.speech);}
  }
  save(path.join(dir, 'state.json'), state);
  if (measured) save(path.join(dir, 'observations.json'), template(measured));
  if (source.urlProblem) console.log('URL not readable: ' + source.urlProblem);
  console.log(`done: ${dir}\nnext: look at analysis\\sheet*.jpg, fill observations.json, then: blueprint and report`);
}

function material(dir, state) {
  const file = f => path.join(dir, f);
  if (!fs.existsSync(file('analysis/measured.json'))) throw Error('this project has no analysed video');
  const transcript = fs.existsSync(file('analysis/transcript.json')) ? json(file('analysis/transcript.json')) : undefined;
  return {measured: json(file('analysis/measured.json')), observations: checkObservations(json(file('observations.json'))), transcript, source: state.source};
}

const commands = {
  analyze,
  report(name) {
    const {dir, state} = open(name);
    const blueprint = state.version ? current(dir, state) : undefined;
    const out = path.join(dir, 'REPORT.md');
    save(out, fullReport({...material(dir, state), blueprint, version: state.version, approval: state.approval}));
    console.log(out);
  },
  blueprint(name, flags, [file]) {
    const {dir, state} = open(name);
    if (state.version) throw Error('a blueprint already exists; change it with: revise');
    commit(dir, state, check(json(file)), {action: 'blueprint', said: flags.said});
    console.log('saved blueprint v1 (not approved)');
  },
  show(name, flags) {
    const {dir, state} = open(name);
    const version = flags.version ? Number(flags.version) : state.version;
    const blueprint = version === state.version ? current(dir, state) : json(blueprintFile(dir, version));
    console.log(blueprintText(blueprint, version, state.approval));
  },
  revise(name, flags, [file]) {
    const {dir, state} = open(name);
    if (!flags.said) throw Error('add --said "the user\'s words", so the decision is recorded');
    const {blueprint, diff} = revise(current(dir, state), json(file));
    commit(dir, state, blueprint, {action: 'revise', said: flags.said, diff});
    for (const d of diff) console.log(`${d.op} ${d.path}: ${JSON.stringify(d.before)} -> ${JSON.stringify(d.after)}`);
    console.log(`saved blueprint v${state.version} (needs approval). Everything else is unchanged.`);
  },
  restore(name, flags, [version]) {
    const {dir, state} = open(name);
    const old = json(blueprintFile(dir, Number(version)));
    commit(dir, state, old, {action: `restore v${version}`, said: flags.said});
    console.log(`v${version} restored as v${state.version} (needs approval)`);
  },
  history(name) {
    const {dir} = open(name), file = path.join(dir, 'decisions.jsonl');
    if (!fs.existsSync(file)) return console.log('nothing yet');
    for (const line of fs.readFileSync(file, 'utf8').trim().split('\n')) {
      const e = JSON.parse(line);
      console.log(`${e.at}  v${e.version}  ${e.action}${e.said ? `  "${e.said}"` : ''}${e.diff ? `  [${e.diff.map(d => d.path).join(', ')}]` : ''}`);
    }
  },
  compare(name) {
    const {dir, state} = open(name), m = material(dir, state);
    const r = compare(current(dir, state), m.observations, (m.transcript?.lines ?? []).map(l => l.text).join(' '));
    for (const row of r.rows) console.log(`${row.id}\n  reference: ${row.reference}\n  planned:   ${row.planned}`);
    if (r.dropped.length) console.log('reference scenes left out: ' + r.dropped.join(', '));
    console.log(`lines copied from the reference: ${Math.round(r.copied * 100)}%`);
    console.log(r.warnings.length ? r.warnings.map(w => 'WARNING: ' + w).join('\n') : 'no copying warnings');
  },
  limits(name) {
    const {dir, state} = open(name), {observations} = material(dir, state);
    for (const c of observations.capabilities) console.log(`[${c.noa}] ${c.need}: ${c.note}`);
    console.log('not verifiable: ' + observations.unverified.join('; '));
  },
  approve(name, flags, [phrase]) {
    const {dir, state} = open(name);
    current(dir, state);
    if (!isApprovalPhrase(phrase)) throw Error(`not approved. The user must say exactly: ${PHRASE}`);
    state.approval = {version: state.version, sha256: hashOf(blueprintFile(dir, state.version)), at: new Date().toISOString(), said: phrase};
    save(path.join(dir, 'state.json'), state);
    log(dir, {version: state.version, action: 'approve', said: phrase});
    console.log(`blueprint v${state.version} approved`);
  },
  produce(name, flags, [video]) {
    const {dir, state} = open(name);
    assertApproved(name);
    if (!/^[a-z0-9][a-z0-9-]{0,40}$/i.test(video ?? '')) throw Error('give the new video a short name');
    const to = path.join(here, 'videos', video);
    if (fs.existsSync(to)) throw Error(`videos/${video} already exists`);
    const blueprint = current(dir, state);
    fs.mkdirSync(to, {recursive: true});
    save(path.join(to, 'reference.json'), {project: name, version: state.version});
    save(path.join(to, 'blueprint.json'), blueprint);
    save(path.join(to, 'record.txt'), blueprint.scenes.map(s => s.dialogue).filter(Boolean).join('\n\n') + '\n');
    log(dir, {version: state.version, action: `produce videos/${video}`});
    console.log(`videos/${video} is ready. Next, as CATALOG.md says: script.txt, story.ts, scenes.tsx, the voice recording, then make.mjs.`);
  },
  status(name) {
    const {state} = open(name);
    console.log(JSON.stringify({version: state.version, approved: state.approval?.version === state.version, speech: state.speech, source: state.source.file ?? state.source.url}, null, 1));
  },
  reset(name) {
    const {dir} = open(name);
    const to = path.join(referencesDir(), '_reset', `${name}-${Date.now()}`);
    fs.mkdirSync(path.dirname(to), {recursive: true});
    fs.renameSync(dir, to);
    console.log(`reset. The old project is kept in ${to}. Videos already made from it can no longer render until approved again.`);
  },
};

const [command, ...args] = process.argv.slice(2);
try {
  if (!Object.hasOwn(commands, command ?? '')) {console.error(USAGE); process.exit(2);}
  const {flags, rest: [name, ...more]} = options(args);
  commands[command](name, flags, more);
} catch (e) {
  console.error(e.message);
  process.exit(1);
}
