// Renders Noa's story with your recording. Add --stills for one picture per beat instead of the video.
// Run: node --no-warnings --experimental-strip-types v58-phase7/stick/tools/narrated.mjs "<narration.wav>" [--stills]
// --picture=<picture.mp4 from an earlier run> only redoes the sound (seconds instead of minutes).
import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {openRenderer} from '../render.mjs';
import {buildStory, cues} from '../narrated.ts';
import {mixSounds} from '../sfx.mjs';
import {addMusic, moodSections} from '../music.mjs';
import {safeExec} from '../../tools/proc6.mjs';

const here = path.dirname(fileURLToPath(import.meta.url)), root = path.resolve(here, '../../..');
const read = f => JSON.parse(fs.readFileSync(path.join(here, '../stories', f), 'utf8'));
const story = buildStory(read('kuwento-ni-jun.json'), read('noa-kuwento-ni-jun.speech.json'));
const stills = process.argv.includes('--stills');
const wav = process.argv.slice(2).find(a => !a.startsWith('--'));
const picture = process.argv.find(a => a.startsWith('--picture='))?.slice('--picture='.length);
if (!stills && !(wav && fs.existsSync(wav))) throw Error('give the narration .wav file');
const dir = path.join(root, 'out', `stick-kuwento-${stills ? 'stills-' : ''}${Date.now()}`); fs.mkdirSync(dir, {recursive: true});
console.log(dir);
if (stills) {
  const r = await openRenderer();
  // late enough in each beat for the camera to have arrived
  const beats = story.scenes.flatMap(s => s.beats.map((b, i) => Math.min(b.start + .9, (s.beats[i + 1]?.start ?? s.to) - .08)));
  for (const [i, t] of beats.entries()) await r.still({}, Math.round(t * 30), path.join(dir, `still-${String(i).padStart(2, '0')}.png`), {id: 'NOA-Kuwento', scale: 1});
} else {
  // sound: your voice, the small effects, and music underneath
  const raw = path.join(dir, 'voice.pcm'), mixed = path.join(dir, 'sound.pcm'), silent = picture ? path.resolve(picture) : path.join(dir, 'picture.mp4');
  safeExec('ffmpeg', ['-v', 'error', '-i', path.resolve(wav), '-af', `apad=whole_dur=${story.seconds.toFixed(3)}`, '-ar', '44100', '-ac', '1', '-f', 's16le', raw]);
  const b = fs.readFileSync(raw), voice = new Int16Array(b.buffer, b.byteOffset, b.length / 2);
  fs.writeFileSync(mixed, Buffer.from(mixSounds(addMusic(voice, moodSections(story), 44100), cues(story), 44100).buffer));
  let shown = -1;
  if (!picture) await (await openRenderer()).video({}, silent, {id: 'NOA-Kuwento', scale: 2, onProgress: ({progress}) => {const p = Math.floor(progress * 10) * 10; if (p > shown) {shown = p; console.log(`${p}%`);}}});
  // 128k: this FFmpeg's AAC encoder can hang on mono audio at 192k (see CLAUDE.md)
  safeExec('ffmpeg', ['-v', 'error', '-i', silent, '-f', 's16le', '-ar', '44100', '-ac', '1', '-i', mixed, '-map', '0:v', '-map', '1:a', '-c:v', 'copy', '-c:a', 'aac', '-b:a', '128k', '-shortest', path.join(dir, 'kuwento-ni-jun.mp4')]);
  console.log('done: ' + path.join(dir, 'kuwento-ni-jun.mp4'));
}
