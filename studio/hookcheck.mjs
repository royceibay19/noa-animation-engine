// Checks the first seconds of a video: is there a face at once, and does the picture change early?
//   node --no-warnings --experimental-strip-types studio\hookcheck.mjs <video name> <speech.json> <folder>
// Makes <folder>\opening.png (a picture every half second) and prints warnings. Exit 1 when there are any.
import fs from 'node:fs';
import path from 'node:path';
import {openVideo} from './engine/videos.mjs';
import {openRenderer} from './engine/render.mjs';
import {safeExec} from './lib/proc.mjs';
import {faceShare, changeBetween, judge, FACE_BY} from './lib/opening.ts';

const [name, speechFile, folder] = process.argv.slice(2);
if (!name || !speechFile || !folder) {console.error('use: hookcheck.mjs <video name> <speech.json> <folder>'); process.exit(2);}
const video = await openVideo(name), speech = JSON.parse(fs.readFileSync(speechFile, 'utf8'));
const dir = path.resolve(folder), frames = path.join(dir, 'frames');
fs.mkdirSync(frames, {recursive: true});
const r = await openRenderer(video.dir, {speech});
const raw = png => {
  const out = png.replace(/\.png$/, '.rgb');
  safeExec('ffmpeg', ['-v', 'error', '-y', '-i', png, '-vf', 'scale=108:192', '-f', 'rawvideo', '-pix_fmt', 'rgb24', out]);
  return fs.readFileSync(out);
};
const shot = async (t, tag, props) => {
  const file = path.join(frames, `${tag}${String(Math.round(t * 10)).padStart(2, '0')}.png`);
  await r.still(t, file, {props});
  return raw(file);
};
const samples = [];
let before;
for (let i = 0; i <= 30; i++) {
  const t = i / 10, picture = await shot(t, 'p');
  const face = t <= FACE_BY ? faceShare(await shot(t, 'a', {probe: '#ff00ff'}), await shot(t, 'b', {probe: '#00ff00'})) : 0;
  samples.push({t, face, change: before ? changeBetween(before, picture) : 0});
  before = picture;
}
const strip = [0, 5, 10, 15, 20, 25, 30].flatMap(i => ['-i', path.join(frames, `p${String(i).padStart(2, '0')}.png`)]);
safeExec('ffmpeg', ['-v', 'error', '-y', ...strip, '-filter_complex', `${[0, 1, 2, 3, 4, 5, 6].map(i => `[${i}]scale=270:480[s${i}]`).join(';')};[s0][s1][s2][s3][s4][s5][s6]hstack=7`, '-frames:v', '1', path.join(dir, 'opening.png')]);
console.log('biggest head in the first half second: ' + (Math.max(...samples.map(s => s.face)) * 100).toFixed(1) + '% of the picture');
console.log('biggest change by 1.5 s: ' + Math.max(...samples.filter(s => s.t > 0 && s.t <= 1.5).map(s => s.change)).toFixed(1));
const found = judge(samples);
console.log(found.length ? found.map(f => 'WARNING: ' + f).join('\n') : 'opening OK');
console.log(path.join(dir, 'opening.png'));
process.exitCode = found.length ? 1 : 0;
