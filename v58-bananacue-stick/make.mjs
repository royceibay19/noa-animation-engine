// Makes the Banana Cue video.
//   node --no-warnings --experimental-strip-types v58-bananacue-stick\make.mjs                 preview without a voice (540x960)
//   node --no-warnings --experimental-strip-types v58-bananacue-stick\make.mjs --voice "<narration.wav>" --speech "<speech.json>" --hd
// speech.json holds the time of every spoken word: {"duration": seconds, "words": [{"text", "start", "end"}]}.
import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {openRenderer} from './render.mjs';
import {estimateSpeech, buildTimeline} from '../v58-bananacue/timeline.ts';
import {buildSound} from '../v58-bananacue/sound.mjs';
import {safeExec} from '../v58-phase7/tools/proc6.mjs';

const here = path.dirname(fileURLToPath(import.meta.url)), RATE = 44100;
const option = name => {const i = process.argv.indexOf(name); return i < 0 ? null : process.argv[i + 1];};
const voiceFile = option('--voice'), speechFile = option('--speech'), hd = process.argv.includes('--hd');
if (voiceFile && !speechFile) throw Error('a voice also needs --speech with the word times');
const speech = speechFile ? JSON.parse(fs.readFileSync(speechFile, 'utf8')) : estimateSpeech(fs.readFileSync(path.join(here, '..', 'v58-bananacue', 'script.txt'), 'utf8'));
const tl = buildTimeline(speech);
const dir = path.join(here, '..', 'out', `bananacue-stick-${voiceFile ? '' : 'novoice-'}${hd ? 'hd' : 'preview'}-${Date.now()}`);
fs.mkdirSync(dir, {recursive: true});
console.log(dir);

let voice = null;
if (voiceFile) {
  const raw = path.join(dir, 'voice.pcm');
  safeExec('ffmpeg', ['-v', 'error', '-i', path.resolve(voiceFile), '-ar', String(RATE), '-ac', '1', '-f', 's16le', raw]);
  const b = fs.readFileSync(raw);
  voice = new Int16Array(b.buffer, b.byteOffset, b.length / 2);
}
const sound = path.join(dir, 'sound.pcm'), picture = path.join(dir, 'picture.mp4'), out = path.join(dir, 'banana-cue.mp4');
fs.writeFileSync(sound, Buffer.from(buildSound(tl, voice, RATE).buffer));
let shown = -1;
await (await openRenderer()).video('BananaCue-Video', picture, {inputProps: {speech}, scale: hd ? 2 : 1,
  onProgress: ({progress}) => {const p = Math.floor(progress * 10) * 10; if (p > shown) {shown = p; console.log(`${p}%`);}}});
// 128k: this FFmpeg's AAC encoder can hang on mono audio at 192k (see CLAUDE.md)
safeExec('ffmpeg', ['-v', 'error', '-i', picture, '-f', 's16le', '-ar', String(RATE), '-ac', '1', '-i', sound, '-map', '0:v', '-map', '1:a', '-c:v', 'copy', '-c:a', 'aac', '-b:a', '128k', '-shortest', out]);
console.log('done: ' + out);
