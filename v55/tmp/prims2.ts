import fs from 'node:fs';
import {layoutFor} from '../../v54/env/layoutCache.ts';
const s = JSON.parse(fs.readFileSync(process.argv[2], 'utf8')); const run = s.runs[1]; const e = s.env54.runs[run.key];
const L: any = layoutFor(run.location, e.seed, {timeOfDay: e.timeOfDay, weather: e.weather});
const a = run.animals[0].path.at(-1), spot = run.animals[0].path[1];
for (const q of [spot, run.scene.actors[0].path[0]]) {
  console.log('at', q.x, q.z);
  for (const p of L.prims) if (p.p && p.s && Math.abs(q.x - p.p[0]) < p.s[0] / 2 + .1 && Math.abs(q.z - p.p[2]) < p.s[2] / 2 + .05 && p.p[1] - p.s[1] / 2 < .3 && p.p[1] + p.s[1] / 2 > .005) console.log('  top', (p.p[1] + p.s[1] / 2).toFixed(3), JSON.stringify(p.p.map((v: number) => +v.toFixed(2))), JSON.stringify(p.s), p.color ?? p.c);
}
