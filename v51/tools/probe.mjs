import fs from 'node:fs';
import {frameState51} from '../rig/sceneState51.ts';
import {occluders, segmentHits} from '../qc/framing51.ts';
const r = JSON.parse(fs.readFileSync(process.argv[2], 'utf8')), story = JSON.parse(fs.readFileSync(r.source, 'utf8'));
const seg = JSON.parse(fs.readFileSync('v51/data/demo.json', 'utf8'))[0].segments.find(s => s.family === process.argv[3]);
const st = {...story, camera51: {[seg.shot]: seg.move}};
for (const f of [seg.srcFrom, Math.round((seg.srcFrom + seg.srcTo) / 2), seg.srcTo - 1]) {
  const s = frameState51(st, f, seg.corr);
  for (const id of s.ids) {
    const a = s.b.actors[id], h = s.heads[id], R = .4 * a.scale * a.height;
    const pts = {eyes: [h[0], h[1] + R * .05, h[2] + .02], mouth: [h[0], h[1] - R * .45, h[2] + .02], chin: [h[0], h[1] - R * .8, h[2] + .02]};
    const boxes = occluders(st, f);
    console.log(f, id, 'cam', s.cam.pos.map(v => v.toFixed(2)).join(','), Object.entries(pts).map(([k, p]) => {const b = boxes[0]; const t = (s.cam.pos[2] - b.max[2]) / (s.cam.pos[2] - p[2]); return `${k} y${p[1].toFixed(2)} yAtFront ${(s.cam.pos[1] + t * (p[1] - s.cam.pos[1])).toFixed(3)} hit ${boxes.some(bx => segmentHits(s.cam.pos, p, bx))}`;}).join(' | '), JSON.stringify(boxes.map(b => [b.name, b.max])));
  }
}
