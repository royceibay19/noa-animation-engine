// Test clip for the movement check: Noa walks in, turns to the camera, shows six faces, then walks away.
// Run: node --no-warnings --experimental-strip-types v58-phase7/stick/tools/motion-clip.mjs [--stills]
import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {openRenderer} from '../render.mjs';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../..');
const dir = path.join(root, 'out', `stick-motion-${Date.now()}`); fs.mkdirSync(dir, {recursive: true});
const base = {say: '', place: 'street', time: 'day', action: 'idle', view: 'front', face: 'neutral', prop: null, camera: 'push-in', transition: 'cut', effects: [], card: null, split: null, words: []};
const video = parts => {let at = 0; const scenes = parts.map(([len, over]) => {const s = {...base, ...over, from: at, to: at + len}; at += len; return s;}); return {scenes, frames: at};};
const r = await openRenderer();

if (process.argv.includes('--street')) {
  const v = video([[75, {place: 'kalsada', action: 'walk-in', view: 'side'}], [90, {place: 'kalsada', face: 'happy', action: 'point', camera: 'pull-out'}], [75, {place: 'kalsada', face: 'worried', camera: 'drift-left'}]]);
  await r.video({video: v, audio: null}, path.join(dir, 'kalsada.mp4'), {scale: 2, onProgress: () => {}});
} else if (process.argv.includes('--look')) {
  const combos = [['work', 'day'], ['store', 'day'], ['street', 'day'], ['home', 'day'], ['home', 'evening'], ['home', 'night'], ['store', 'evening'], ['work', 'night'], ['mind', 'day']];
  const v = video([...combos.map(([place, time]) => [30, {place, time}]), [30, {place: 'home', split: {place: 'store', face: 'happy', action: 'point'}, face: 'sad'}], [30, {place: 'work', transition: 'whip'}], [30, {place: 'mind', transition: 'dissolve'}]]);
  const frames = [...v.scenes.slice(0, 10).map(s => s.from + 20), v.scenes[10].from + 1, v.scenes[11].from + 5];
  for (let i = 0; i < frames.length; i++) await r.still({video: v, audio: null}, frames[i], path.join(dir, `still-${String(i + 1).padStart(2, '0')}.png`));
} else if (process.argv.includes('--stills')) {
  const places = ['work', 'home', 'store', 'street', 'office', 'mind'];
  const shots = [...places.map(place => [30, {place, face: 'happy'}]), [30, {view: 'side'}], [30, {view: 'back'}], [30, {place: 'home', action: 'sit', prop: 'paper', face: 'sad'}], [30, {place: 'store', action: 'give', prop: 'bill'}]];
  const v = video(shots);
  for (let i = 0; i < shots.length; i++) await r.still({video: v, audio: null}, v.scenes[i].from + 20, path.join(dir, `still-${String(i + 1).padStart(2, '0')}.png`));
} else {
  const faces = ['neutral', 'happy', 'sad', 'worried', 'shocked', 'angry'];
  const v = video([[75, {action: 'walk-in', view: 'side'}], ...faces.map(face => [30, {face}]), [45, {action: 'point', face: 'happy'}], [60, {action: 'walk-out', view: 'side'}], [30, {view: 'back'}]]);
  await r.video({video: v, audio: null}, path.join(dir, 'noa-moves.mp4'), {onProgress: () => {}});
}
console.log(dir);
