// The stickman command: scene list + recording -> vertical video. Called by make7.mjs for `--scenes` and `stick-voice`.
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import crypto from 'node:crypto';
import {execFileSync} from 'node:child_process';
import {fileURLToPath} from 'node:url';
import {safeExec, killOwnedTree} from '../tools/proc6.mjs';
import {loadScenes, timeScenes, scriptText, SceneError} from './scenes.mjs';

const here = path.dirname(fileURLToPath(import.meta.url)), engine = path.resolve(here, '..'), root = path.resolve(engine, '..'), outRoot = path.join(root, 'out');
const REGISTER = path.join(engine, 'approvals', 'voices.json'), LOCK = path.join(engine, 'render', '.render.lock');
const EXIT = {ok: 0, usage: 2, render: 4, voice: 6, interrupted: 130};

class Stop extends Error {constructor(code, message) {super(message); this.code = code;}}
const abs = p => path.resolve(process.env.NOA_CWD || root, p);
const sha = f => crypto.createHash('sha256').update(fs.readFileSync(f)).digest('hex');
const readJSON = f => JSON.parse(fs.readFileSync(f, 'utf8').replace(/^﻿/, ''));
const writeJSON = (f, o) => {fs.writeFileSync(f + '.tmp', JSON.stringify(o, null, 1)); fs.renameSync(f + '.tmp', f);};
const alive = pid => {try {process.kill(pid, 0); return true;} catch (e) {return e.code === 'EPERM';}};

function readStory(A) {
  if (!A.scenes) throw new Stop(EXIT.usage, 'INPUT ERROR: --scenes "<story.json>" is required');
  const file = abs(A.scenes);
  return {file, list: loadScenes(file)};
}

/** A voice is a folder (narration.wav + speech.json) or just a recorded .wav, whose words are then timed locally. */
function findVoice(A) {
  if (!A.voice) throw new Stop(EXIT.usage, `INPUT ERROR: --voice is required: your recording (a .wav file) or a voice folder.
  For a rough draft voice (needs internet, not Noa):  make-video-v58.cmd stick-voice --scenes "${A.scenes ?? '<story.json>'}"`);
  const given = abs(A.voice);
  if (!fs.existsSync(given)) throw new Stop(EXIT.usage, 'INPUT ERROR: --voice not found: ' + given);
  if (fs.statSync(given).isFile()) {
    if (!/\.wav$/i.test(given)) throw new Stop(EXIT.usage, 'INPUT ERROR: the recording must be a .wav file: ' + given);
    return {wav: given, speech: null};
  }
  const wav = path.join(given, 'narration.wav'), speech = path.join(given, 'speech.json');
  for (const f of [wav, speech]) if (!fs.existsSync(f)) throw new Stop(EXIT.usage, `INPUT ERROR: ${path.basename(f)} is missing in ${given}`);
  return {wav, speech};
}

function checkApproval(wav, test) {
  const register = fs.existsSync(REGISTER) ? readJSON(REGISTER) : {voices: []};
  if (register.voices.some(v => v.sha256 === sha(wav))) return true;
  if (test) return false;
  throw new Stop(EXIT.voice, `VOICE NOT APPROVED: ${wav}
  Listen to the whole recording, then approve it:  make-video-v58.cmd approve-voice --wav "${wav}" --lang=tl --by "<your name>" --yes
  Or, for a test video that must not be published, add --test-voice`);
}

/** Times a bare recording against the scene list, offline (faster-whisper + the Phase 6 aligner). */
async function alignRecording(wav, list, dir) {
  const python = path.resolve(root, '../noa-engine/.venv-sync/Scripts/python.exe');
  if (!fs.existsSync(python)) throw new Stop(EXIT.usage, 'the local word timer is not installed: ' + python);
  const heard = path.join(dir, 'whisper.json');
  console.log('listening to the recording to time each word (about a minute) ...');
  try {execFileSync(python, [path.join(engine, 'voice', 'transcribe7.py'), wav, heard, 'tl'], {timeout: 1800000, env: {...process.env, HF_HUB_OFFLINE: '1', PYTHONWARNINGS: 'ignore'}, stdio: ['ignore', 'pipe', 'pipe']});}
  catch (e) {throw new Stop(EXIT.usage, 'the recording could not be timed: ' + String(e.stderr || e.message).trim().slice(-500) + (e.status === 4 ? '\n(it does not sound like Tagalog)' : ''));}
  const {alignScript} = await import('../voice/align6.mjs'), W = readJSON(heard), a = alignScript(scriptText(list), W.words);
  if (a.charMatch < .8) throw new Stop(EXIT.usage, `the recording does not match the story well enough (match ${a.charMatch}, needs 0.80). Check that you read this story's script.`);
  const speech = {ready: true, duration: W.duration, words: a.words, language: 'tl', model: W.model + ' + script alignment', alignment: {charMatch: a.charMatch}};
  writeJSON(path.join(dir, 'speech.json'), speech);
  return speech;
}

async function render(A) {
  const story = readStory(A), voice = findVoice(A), approved = checkApproval(voice.wav, A['test-voice']);
  // a ready-made voice folder is matched against the story before anything is created
  let speech = voice.speech ? readJSON(voice.speech) : null;
  let scenes = speech ? timeScenes(story.list, speech.words, speech.duration) : null;
  const seconds = A.seconds === undefined ? null : Number(A.seconds);
  if (seconds !== null && !(seconds > 0)) throw new Stop(EXIT.usage, 'INPUT ERROR: --seconds must be a number above 0');

  const mode = A.preview ? 'preview' : 'fullhd', scale = A.preview ? 1 : 2;
  const name = String(A.name ?? path.basename(story.file).replace(/\.[^.]+$/, '')).toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'story';
  const dir = path.join(outRoot, `stick-${name}-${mode}-${Date.now()}`); fs.mkdirSync(dir, {recursive: true});
  const wavSha = sha(voice.wav);
  writeJSON(path.join(dir, 'RUNNING.json'), {pid: process.pid, started: new Date().toISOString(), scenes: story.file, voice: voice.wav, voiceSha256: wavSha});
  console.log(`run folder: ${dir}`);

  let locked = false;
  const unlock = () => {if (locked) {try {fs.unlinkSync(LOCK);} catch {} locked = false;}};
  const interrupted = () => {try {killOwnedTree(process.pid);} catch {} unlock(); writeJSON(path.join(dir, 'INTERRUPTED.json'), {at: new Date().toISOString()}); process.exit(EXIT.interrupted);};
  process.once('SIGINT', interrupted);
  try {
    if (!speech) {speech = await alignRecording(voice.wav, story.list, dir); scenes = timeScenes(story.list, speech.words, speech.duration);}
    const video = {scenes, frames: scenes.at(-1).to, spelling: story.list.spelling};
    writeJSON(path.join(dir, 'video.json'), video);

    if (fs.existsSync(LOCK)) {const L = readJSON(LOCK); if (alive(L.pid)) throw Error(`another video is being rendered (process ${L.pid}); wait for it to finish`);}
    fs.writeFileSync(LOCK, JSON.stringify({pid: process.pid, run: dir, at: new Date().toISOString()})); locked = true;
    const freeMB = os.freemem() / 2 ** 20;
    const auto = scale === 2 ? Math.max(1, Math.min(2, Math.floor((freeMB - 3000) / 3500))) : Math.max(1, Math.min(3, Math.floor((freeMB - 2500) / 1500)));
    const concurrency = A.concurrency ? Math.max(1, Math.min(4, +A.concurrency || 1)) : auto;
    const frames = seconds === null ? video.frames : Math.min(video.frames, Math.round(seconds * 30));
    console.log(`rendering ${frames} frames at ${540 * scale}x${960 * scale} ...`);
    const {openRenderer} = await import('./render.mjs'), r = await openRenderer(), silent = path.join(dir, 'picture.mp4');
    let shown = -1;
    await r.video({video, audio: null}, silent, {scale, concurrency, frameRange: [0, frames - 1], onProgress: ({progress}) => {const p = Math.floor(progress * 10) * 10; if (p !== shown) {shown = p; console.log(`render ${p}%`);}}});
    unlock();

    // sound is added from the original recording; the recording itself is only read
    const out = path.join(dir, `${approved ? '' : 'TEST-VOICE-'}${name}-${540 * scale}x${960 * scale}.mp4`);
    safeExec('ffmpeg', ['-v', 'error', '-y', '-i', silent, '-i', voice.wav, '-map', '0:v:0', '-map', '1:a:0', '-c:v', 'copy', '-af', 'apad', '-c:a', 'aac', '-b:a', '192k', '-t', (frames / 30).toFixed(3), out]);
    if (sha(voice.wav) !== wavSha) throw Error('the recording changed while rendering');
    fs.renameSync(path.join(dir, 'RUNNING.json'), path.join(dir, 'started.json'));
    writeJSON(path.join(dir, 'COMPLETE.json'), {video: path.basename(out), frames, voiceSha256: wavSha, publishable: approved && seconds === null, finished: new Date().toISOString()});
    console.log('DONE: ' + out);
    return EXIT.ok;
  } catch (e) {
    unlock();
    writeJSON(path.join(dir, 'FAILED.json'), {at: new Date().toISOString(), reason: String(e.message ?? e).slice(0, 2000)});
    throw e instanceof Stop || e instanceof SceneError ? e : new Stop(EXIT.render, 'FAILED: ' + (e.message ?? e));
  } finally {process.removeListener('SIGINT', interrupted);}
}

async function draftVoice(A) {
  const story = readStory(A), {makeVoice} = await import('./voice.mjs');
  const dir = path.join(outRoot, `stick-voice-${Date.now()}`);
  const v = await makeVoice({scenesFile: story.file, outDir: dir}).catch(e => {throw e instanceof SceneError ? e : new Stop(EXIT.render, e.message);});
  console.log(`draft voice (${v.seconds.toFixed(1)} s): ${dir}\nIt is not an approved voice: add --test-voice when you render with it.`);
  return EXIT.ok;
}

export async function runStick(A) {
  try {return await (A._[0] === 'stick-voice' ? draftVoice(A) : render(A));}
  catch (e) {
    if (e instanceof SceneError) {console.error('INPUT ERROR: ' + e.message); return EXIT.usage;}
    if (e instanceof Stop) {console.error(e.message); return e.code;}
    throw e;
  }
}
