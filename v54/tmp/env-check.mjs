import {FAMILIES, buildLayout, LOCATIONS54} from '../env/families.ts';
for (const f of FAMILIES) {
  const a = buildLayout(f.key, 11, {timeOfDay: 'day', weather: 'clear'}), b = buildLayout(f.key, 11, {timeOfDay: 'day', weather: 'clear'}), c = buildLayout(f.key, 12, {timeOfDay: 'night', weather: 'rain'});
  const bad = a.prims.filter(p => [...p.p, ...p.s].some(v => !Number.isFinite(v)));
  const same = JSON.stringify(a) === JSON.stringify(b), diff = JSON.stringify(a.prims) !== JSON.stringify(c.prims);
  // marks must not be inside a collider (characters must be able to stand there)
  const inside = Object.entries(f.def.marks).filter(([k]) => k !== 'offscreen').filter(([, m]) => a.colliders.some(q => q.kind !== 'tree' && m.pos[0] > q.min[0] && m.pos[0] < q.max[0] && m.pos[2] > q.min[2] && m.pos[2] < q.max[2] && q.min[1] < 1)).map(([k, m]) => `${k}:${a.colliders.find(q => m.pos[0] > q.min[0] && m.pos[0] < q.max[0] && m.pos[2] > q.min[2] && m.pos[2] < q.max[2] && q.min[1] < 1).name}`);
  console.log(f.key.padEnd(28), 'prims', String(a.prims.length).padStart(4), 'signs', a.signs.length, 'lights', a.lights.length, 'anims', a.anims.length, 'colliders', a.colliders.length, 'paths', a.paths.length, 'lanes', a.lanes.length, 'det', same, 'seedvar', diff, bad.length ? 'NaN!' : '', inside.length ? 'MARK IN COLLIDER ' + inside.join(',') : '');
}
console.log(Object.keys(LOCATIONS54).length, 'staging locations');
