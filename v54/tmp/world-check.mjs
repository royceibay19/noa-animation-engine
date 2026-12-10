import {FAMILIES, buildLayout} from '../env/families.ts';
import {planWorld, PRESETS} from '../world/world.ts';
for (const f of FAMILIES) {
  const L = buildLayout(f.key, 99, {timeOfDay: 'day', weather: 'clear'});
  const marksZ = Math.min(...['left', 'center', 'right'].map(k => f.def.marks[k].pos[2]));
  const story = [{id: 'hero', character: 'noa', path: [{f: 0, x: f.def.marks.center.pos[0], z: f.def.marks.center.pos[2]}]}];
  const bad = L.paths.filter(p => p.pts.some(q => L.colliders.some(c => c.min[1] < 1 && q[0] > c.min[0] && q[0] < c.max[0] && q[2] > c.min[2] && q[2] < c.max[2])));
  const w = planWorld({family: f.id, layout: L, seed: 99, from: 0, to: 300, preset: PRESETS.high, storyActors: story, usedDesigns: ['noa'], marksZ, marksX: ['left', 'center', 'right'].map(k => f.def.marks[k].pos[0])});
  console.log(f.key.padEnd(28), 'extras', w.extras.length, 'vehicles', w.vehicles.length, bad.length ? 'PATH THROUGH COLLIDER ' + bad.map(b => b.name) : '', '|', w.log.join(' ; ').slice(0, 230));
}
