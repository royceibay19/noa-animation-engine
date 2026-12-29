// Proves that every camera and light control changes the rendered picture: renders one frame for each and measures how much of it changed.
//   node --no-warnings --experimental-strip-types studio\cinematic\check-controls.mjs [<scene file> <scene number>]
import fs from 'node:fs';
import path from 'node:path';
import {spawnSync} from 'node:child_process';
import {fileURLToPath} from 'node:url';
import {openCinema} from './render.mjs';
import {problems} from './format.ts';
import {LIGHTS} from './names.ts';
import {MOVES, VIEWS} from './view.ts';

const [id = 'sample-champorado', number = '2'] = process.argv.slice(2), LEAST = .8;
const {doc, renderer} = await openCinema(id), n = Number(number) - 1, own = doc.scenes[n], who = own.actors.at(-1).id;
const out = path.join(path.dirname(fileURLToPath(import.meta.url)), '../../out', `cinematic-controls-${Date.now()}`);
fs.mkdirSync(out, {recursive: true});
const length = own.endFrame - own.startFrame, still = Math.min(170, length - 30), late = length - 20;
// [name, settings, compared with, frame]
const view = (name, v, against = 'nothing', frame = still) => [name, {view: {view: 'video', ...v}}, against, frame], light = (name, l) => [name, {light: {...own.light, ...l}}, 'nothing', still];
const jobs = [
  ['nothing', {}, null, still], ['nothing again', {}, 'nothing', still], ['nothing, late', {}, null, late],
  ...VIEWS.filter(v => v !== 'video').map(v => view(`view ${v}`, {view: v})),
  view('look at one', {focus: who}), view('distance', {distance: 1.5}), view('turn', {turn: 25}), view('height', {tilt: 20}), view('lens', {fov: 60}),
  view('target x', {shift: [.5, 0, 0]}), view('target y', {shift: [0, .5, 0]}), view('target z', {shift: [0, 0, .8]}),
  ...MOVES.filter(m => m !== 'still').map(m => view(`move ${m}`, {move: m, strength: 40}, 'nothing, late', late)), view('strength', {move: 'orbit', strength: 90}, 'move orbit', late),
  ...LIGHTS.filter(l => l !== own.light.preset).map(l => light(`light ${l}`, {preset: l})),
  light('main light', {main: .3}), light('ambient', {ambient: .2}), light('shadows off', {shadows: 0}),
];
const file = name => path.join(out, `${name.replace(/[ ,]+/g, '-')}.png`), queue = [...jobs];
await Promise.all([1, 2, 3].map(async () => {
  for (let job; (job = queue.shift());) {
    const [name, change, , frame] = job, changed = {...doc, scenes: doc.scenes.map((s, i) => i === n ? {...s, ...change} : s)}, wrong = problems(changed);
    if (wrong.length) throw Error(`${name}: ${wrong}`);
    await renderer.still((own.startFrame + frame) / 30, file(name), {scale: .5, props: {doc: changed}});
  }
}));
const pixels = name => spawnSync('ffmpeg', ['-v', 'error', '-nostdin', '-i', file(name), '-f', 'rawvideo', '-pix_fmt', 'gray', '-'], {timeout: 60000, maxBuffer: 1e8}).stdout;
let bad = 0;
for (const [name, , against] of jobs) {
  if (!against) continue;
  const a = pixels(name), b = pixels(against);
  let sum = 0;
  for (let i = 0; i < a.length; i++) sum += Math.abs(a[i] - b[i]);
  const change = sum / a.length, good = a.length > 0 && a.length === b.length && (name === 'nothing again' ? change === 0 : change >= LEAST);
  if (!good) bad++;
  console.log(`${good ? 'ok   ' : 'WRONG'} ${name.padEnd(16)} changed by ${change.toFixed(2)}`);
}
console.log(out);
process.exit(bad ? 1 : 0);
