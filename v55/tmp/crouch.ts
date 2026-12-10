import fs from 'node:fs';
import {bake, poseAt} from '../rig/performer55.ts';
const d = JSON.parse(fs.readFileSync('v55/data/animalshow.json', 'utf8'));
const seg = d.segments.find((s: any) => s.label.includes('petting'));
console.log(JSON.stringify(seg.humans[0].actions));
const b = bake({fps: 30, frames: seg.frames, actors: seg.humans, props: seg.props});
for (const f of [40, 60, 100, 140]) {const p = poseAt(b, 'p', f); console.log(f, 'dy', p.xf.dy.toFixed(1), 'handL', p.arms.L.end.x.toFixed(0), p.arms.L.end.y.toFixed(0), 'diag', p.diagnostics.join('|'));}
