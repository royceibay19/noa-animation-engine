// Makes the city version of the fish ball video (same recording, same sounds).
//   node --no-warnings --experimental-strip-types v58-fishball-city\make.mjs "<narration.wav>" [--hd]
// The word times are in speech.json next to this file (they belong to the recording of 11 Dec 2026).
import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {openRenderer} from './render.mjs';
import {buildTimeline} from '../v58-fishball/timeline.ts';
import {buildSound} from '../v58-fishball/sound.mjs';
import {safeExec} from '../v58-phase7/tools/proc6.mjs';

const here = path.dirname(fileURLToPath(import.meta.url)), RATE = 44100;
const voiceFile = process.argv[2], hd = process.argv.includes('--hd');
if (!voiceFile || voiceFile.startsWith('--')) throw Error('give the narration WAV');
const speech = JSON.parse(fs.readFileSync(path.join(here, '../v58-fishball/speech.json'), 'utf8'));
const tl = buildTimeline(speech);
const dir = path.join(here, '..', 'out', `fishball-city-${hd ? 'hd' : 'preview'}-${Date.now()}`);
fs.mkdirSync(dir, {recursive: true});
console.log(dir);

const raw = path.join(dir, 'voice.pcm');
safeExec('ffmpeg', ['-v', 'error', '-i', path.resolve(voiceFile), '-ar', String(RATE), '-ac', '1', '-f', 's16le', raw]);
const b = fs.readFileSync(raw);
const sound = path.join(dir, 'sound.pcm'), picture = path.join(dir, 'picture.mp4'), out = path.join(dir, 'fishball-city.mp4');
fs.writeFileSync(sound, Buffer.from(buildSound(tl, new Int16Array(b.buffer, b.byteOffset, b.length / 2), RATE).buffer));
let shown = -1;
await (await openRenderer()).video('Fishball-City', picture, {inputProps: {speech}, scale: hd ? 2 : 1,
  onProgress: ({progress}) => {const p = Math.floor(progress * 10) * 10; if (p > shown) {shown = p; console.log(`${p}%`);}}});
// 128k: this FFmpeg's AAC encoder can hang on mono audio at 192k (see CLAUDE.md)
safeExec('ffmpeg', ['-v', 'error', '-i', picture, '-f', 's16le', '-ar', String(RATE), '-ac', '1', '-i', sound, '-map', '0:v', '-map', '1:a', '-c:v', 'copy', '-c:a', 'aac', '-b:a', '128k', '-shortest', out]);
console.log('done: ' + out);
