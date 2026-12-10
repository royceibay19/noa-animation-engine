import fs from 'node:fs';
import {frameViolations} from '../qc/framing51.ts';
const s = JSON.parse(fs.readFileSync(process.argv[2], 'utf8')), id = process.argv[3], fam = process.argv[4] ?? 'legacy';
const sh = s.shots.find(x => x.id === id), mv = {family: fam, dir: 1, intensity: 1, window: [0, 1], source: 'legacy', reasons: []};
const kinds = {};
for (let f = sh.startFrame; f < sh.endFrame; f++) for (const v of frameViolations(s, f, {}, [], 1, mv)) {kinds[v.kind] = kinds[v.kind] ?? {n: 0, eg: v.detail}; kinds[v.kind].n++;}
console.log(id, fam, sh.camera, JSON.stringify(kinds));
