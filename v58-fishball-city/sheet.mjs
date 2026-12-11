// Pictures of chosen moments of the video, to check them.
//   node --no-warnings --experimental-strip-types v58-fishball-city\sheet.mjs <folder> [seconds,seconds,...]
import fs from 'node:fs';
import path from 'node:path';
import {openRenderer} from './render.mjs';
import {buildTimeline} from '../v58-fishball/timeline.ts';

const dir = path.resolve(process.argv[2]);
fs.mkdirSync(dir, {recursive: true});
const tl = buildTimeline(JSON.parse(fs.readFileSync(new URL('../v58-fishball/speech.json', import.meta.url), 'utf8')));
const times = process.argv[3] ? process.argv[3].split(',').map(Number) : tl.scenes.flatMap(s => [s.from + (s.to - s.from) * .35, s.to - .5]);
const r = await openRenderer();
for (const [i, t] of times.entries()) await r.still('Fishball-City', Math.round(t * 30), path.join(dir, `f${String(i).padStart(2, '0')}.png`));
console.log('ok ' + times.length);
