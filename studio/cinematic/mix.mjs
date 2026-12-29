// The finished sound of a scene file, as one WAV. The page plays this file and the finished video is made with it.
import crypto from 'node:crypto';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import {execFile} from 'node:child_process';
import {fileURLToPath} from 'node:url';
import {promisify} from 'node:util';
import {fileOf} from './load.mjs';
import {fromCues, planOf, soundProblems} from './sound.ts';
import {direct} from '../audio/director.mjs';

const here = path.dirname(fileURLToPath(import.meta.url)), LIBRARY = path.join(here, '../audio/library'), run = promisify(execFile);
const KEPT = path.join(os.tmpdir(), 'noa-cinematic-sound'), NAME = /^[0-9a-f]{24}\.wav$/, MOST = 16;
export const catalog = () => JSON.parse(fs.readFileSync(path.join(LIBRARY, 'catalog.json'), 'utf8'));
/** The recording behind a name in the library. */
export function recordingFile(name) {
  if (!Object.hasOwn(catalog(), name)) throw Error(`there is no sound called "${name}"`);
  return path.join(LIBRARY, `${name}.wav`);
}
export const mixFile = key => NAME.test(`${key}.wav`) && fs.existsSync(path.join(KEPT, `${key}.wav`)) ? path.join(KEPT, `${key}.wav`) : null;

const running = new Map();
/** Mixes the sound of a file, or finds the one made before. Gives back {key, file, report}. */
export async function mixOf(doc) {
  const wrong = doc.sound ? soundProblems(doc.sound, catalog()) : [];
  if (wrong.length) throw Error(wrong.join('\n'));
  const plan = planOf(doc), sources = [];
  const source = (name, kind) => {const f = fileOf(name, kind); sources.push(f); return f;};
  if (plan.voice) plan.voice = source(plan.voice, 'voice');
  if (plan.wet.some(([, w]) => w)) {plan.rain = source('v4:rain.mp3', 'sound'); plan.thunder = source('v4:thunder.mp3', 'sound');}
  for (const c of [...plan.music, ...plan.ambience, ...plan.effects]) sources.push(recordingFile(c.sound));
  sources.push(path.join(here, 'mix.py'), path.join(here, '../audio/mix.py'));
  const stamp = [...new Set(sources)].map(f => [f, fs.statSync(f).size, fs.statSync(f).mtimeMs]);
  const key = crypto.createHash('sha256').update(JSON.stringify([plan, stamp])).digest('hex').slice(0, 24), file = path.join(KEPT, `${key}.wav`), note = path.join(KEPT, `${key}.json`);
  if (fs.existsSync(file) && fs.existsSync(note)) {const now = new Date(); fs.utimesSync(file, now, now); return {key, file, report: JSON.parse(fs.readFileSync(note, 'utf8'))};}
  if (!running.has(key)) running.set(key, (async () => {
    fs.mkdirSync(KEPT, {recursive: true});
    const work = path.join(KEPT, `${key}-${process.pid}`), part = `${work}.part.wav`;
    try {
      fs.writeFileSync(`${work}.plan.json`, JSON.stringify(plan));
      const {stdout} = await run('python', [path.join(here, 'mix.py'), `${work}.plan.json`, part], {timeout: 180000, windowsHide: true, maxBuffer: 1e7}).catch(e => {throw Error(`The sound could not be mixed: ${String(e.stderr || e.message).trim().split('\n').pop()}`);});
      const report = JSON.parse(stdout);
      fs.renameSync(part, file); fs.writeFileSync(note, JSON.stringify(report));
      // the newest few are kept: undo and redo then find theirs at once
      const all = fs.readdirSync(KEPT).filter(f => NAME.test(f)).map(f => ({f, at: fs.statSync(path.join(KEPT, f)).mtimeMs})).sort((a, b) => b.at - a.at);
      for (const {f} of all.slice(MOST)) for (const old of [f, f.replace('.wav', '.json')]) fs.rmSync(path.join(KEPT, old), {force: true});
      return {key, file, report};
    } finally {for (const f of [`${work}.plan.json`, part]) fs.rmSync(f, {force: true}); running.delete(key);}
  })());
  return running.get(key);
}

/** How loud a recording is over time: 60 numbers a second, 0 to 100. For drawing it. */
export async function peaksOf(file) {
  const {stdout} = await run('ffmpeg', ['-v', 'error', '-nostdin', '-i', file, '-ac', '1', '-ar', '6000', '-f', 's16le', '-'], {encoding: 'buffer', timeout: 60000, windowsHide: true, maxBuffer: 2e8});
  const x = new Int16Array(stdout.buffer, stdout.byteOffset, stdout.length >> 1), out = [];
  for (let i = 0; i < x.length; i += 100) {let top = 0; for (let j = i; j < Math.min(i + 100, x.length); j++) top = Math.max(top, Math.abs(x[j])); out.push(top);}
  const most = Math.max(1, ...out);
  return out.map(v => Math.round(v / most * 100));
}

const SAD = new Set(['sad', 'tear', 'worried', 'guilty', 'sweat', 'angry']), GLAD = new Set(['happy', 'weep', 'laugh', 'cheer', 'smug']);
/** What the audio director would put under this narration. */
export function suggest(doc, words) {
  const said = words.filter(w => w.start < doc.durationInFrames / doc.fps);
  if (!said.length) throw Error('There is no narration to go by.');
  const mood = s => {const faces = [s.light.mood, ...s.actors.flatMap(a => [a.emotion, ...(a.keys ?? []).map(k => k.face)])]; return faces.filter(f => SAD.has(f)).length > faces.filter(f => GLAD.has(f)).length ? 'worried' : 'hopeful';};
  const usage = path.join(LIBRARY, 'usage.json'), history = {};
  // read only: this is a suggestion, not a finished video
  if (fs.existsSync(usage)) for (const list of Object.values(JSON.parse(fs.readFileSync(usage, 'utf8')))) for (const a of list) history[a] = (history[a] ?? 0) + 1;
  const cues = direct({words: said, scenes: doc.scenes.map(s => ({id: s.id, from: s.startFrame / doc.fps, to: s.endFrame / doc.fps, mood: mood(s)})), seconds: doc.durationInFrames / doc.fps, catalog: catalog(), direction: {style: 'acoustic'}, history});
  return fromCues(cues, doc.fps, doc.durationInFrames);
}
