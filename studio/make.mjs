// Makes a video from its folder in videos/ and your recording.
//   node --no-warnings --experimental-strip-types studio\make.mjs <video name> "<voice.mp3>" [--hd] [--speech <speech.json>]
import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {openVideo} from './engine/videos.mjs';
import {openRenderer} from './engine/render.mjs';
import {buildTimeline} from './engine/timeline.ts';
import {buildSound} from './engine/sound.mjs';
import {toWav, samples, wordTimes} from './engine/voice.mjs';
import {safeExec} from './lib/proc.mjs';
import {directVideo} from './audio/director.mjs';

const RATE = 44100;
const args = process.argv.slice(2), hd = args.includes('--hd');
const speechAt = args.indexOf('--speech'), speechFile = speechAt < 0 ? undefined : args[speechAt + 1];
const [name, voiceFile] = args.filter((a, i) => !a.startsWith('--') && (speechAt < 0 || i !== speechAt + 1));
const stop = message => {console.error(message); process.exit(2);};
if (!name || !voiceFile) stop('use: make.mjs <video name> "<voice.mp3>" [--hd] [--speech <speech.json>]');
const video = await openVideo(name).catch(e => stop(e.message));
for (const f of [voiceFile, speechFile]) if (f !== undefined && !fs.existsSync(f)) stop(`file not found: ${f}`);

const dir = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', 'out', `studio-${name}-${hd ? 'hd' : 'preview'}-${Date.now()}`);
fs.mkdirSync(dir, {recursive: true});
console.log(dir);
const wav = path.join(dir, 'voice.wav');
toWav(path.resolve(voiceFile), wav, RATE);
if (!speechFile) console.log('finding the time of each word (a few minutes)...');
const speech = speechFile ? JSON.parse(fs.readFileSync(speechFile, 'utf8')) : wordTimes(wav, dir, video.script);
fs.writeFileSync(path.join(dir, 'speech.json'), JSON.stringify(speech, null, 1));
const tl = buildTimeline(video.story, speech);

const picture = path.join(dir, 'picture.mp4'), out = path.join(dir, `${name}.mp4`);
// A video with a cue sheet (or directions for one) gets the Cinematic Audio Director's mix; others keep the old sound.
const directed = ['audio-cues.json', 'audio-direction.json'].some(f => fs.existsSync(path.join(video.dir, f)));
let sound, encode;
if (directed) {
  const {cues, sheet} = await directVideo(name, {speech});
  if (Math.abs(cues.seconds - tl.seconds) > .5) stop(`${sheet} was timed for another recording: run studio/audio/director.mjs ${name} --redirect`);
  const stems = path.join(dir, 'audio');
  safeExec('python', [path.join(path.dirname(fileURLToPath(import.meta.url)), 'audio', 'mix.py'), sheet, path.resolve(voiceFile), stems]);
  sound = ['-i', path.join(stems, 'mix.wav')];
  encode = ['-c:a', 'aac', '-b:a', '192k'];
} else {
  const pcm = path.join(dir, 'sound.pcm');
  fs.writeFileSync(pcm, Buffer.from(buildSound(video.story, tl, samples(wav, path.join(dir, 'voice.pcm'), RATE), RATE, speech.words, video.sfx).buffer));
  sound = ['-f', 's16le', '-ar', String(RATE), '-ac', '1', '-i', pcm];
  // 128k: this FFmpeg's AAC encoder can hang on mono audio at 192k (see CLAUDE.md)
  encode = ['-af', 'volume=6dB,alimiter=limit=0.87:level=false', '-c:a', 'aac', '-b:a', '128k'];
}
let shown = -1;
await (await openRenderer(video.dir, {speech})).video(picture, {scale: hd ? 2 : 1,
  onProgress: ({progress}) => {const p = Math.floor(progress * 10) * 10; if (p > shown) {shown = p; console.log(`${p}%`);}}});
safeExec('ffmpeg', ['-v', 'error', '-i', picture, ...sound, '-map', '0:v', '-map', '1:a', '-c:v', 'copy', ...encode, '-shortest', out]);
if (hd) safeExec('ffmpeg', ['-v', 'error', '-i', out, '-vf', 'scale=720:1280', '-c:v', 'libx264', '-preset', 'medium', '-crf', '24', '-c:a', 'copy', '-movflags', '+faststart', path.join(dir, `${name}-small.mp4`)]);
console.log('done: ' + out);
