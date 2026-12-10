import fs from 'node:fs';
import {layoutFor} from '../../v54/env/layoutCache.ts';
const s = JSON.parse(fs.readFileSync(process.argv[2], 'utf8')); const run = s.runs[1]; const e = s.env54.runs[run.key];
const L: any = layoutFor(e.key, e.seed, {timeOfDay: e.timeOfDay, weather: e.weather});
const near = L.prims.filter((p: any) => p.p && p.p[2] > .3 && p.p[2] < 4 && Math.abs(p.p[0]) < 2.5 && p.s);
for (const p of near.slice(0, 25)) console.log(JSON.stringify({k: p.kind ?? p.geo, p: p.p, s: p.s, c: p.color}));
console.log('actor', JSON.stringify(run.scene.actors[0].path), 'animal', JSON.stringify(run.animals[0].path.slice(0, 3)), 'marks y?', run.scene.actors[0].surface);
