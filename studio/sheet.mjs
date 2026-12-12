// Pictures of chosen moments, to check a video before the full render.
//   node --no-warnings --experimental-strip-types studio\sheet.mjs <video name> <speech.json> <folder> [seconds,seconds,...]
import fs from 'node:fs';
import path from 'node:path';
import {openVideo} from './engine/videos.mjs';
import {openRenderer} from './engine/render.mjs';
import {buildTimeline} from './engine/timeline.ts';

const [name, speechFile, folder, list] = process.argv.slice(2);
const video = await openVideo(name), speech = JSON.parse(fs.readFileSync(speechFile, 'utf8'));
const dir = path.resolve(folder);
fs.mkdirSync(dir, {recursive: true});
const tl = buildTimeline(video.story, speech);
const times = list ? list.split(',').map(Number) : tl.scenes.flatMap(s => [s.from + (s.to - s.from) * .35, s.to - .5]);
const r = await openRenderer(video.dir, {speech});
for (const [i, t] of times.entries()) await r.still(t, path.join(dir, `f${String(i).padStart(2, '0')}.png`));
console.log('ok ' + times.length);
