// V5.8 Phase 4B - occlusion catalog from the REAL V5.4 environment layouts (Layout.colliders are world-space AABBs), so the
// 3C.2 visibility QC works for every family, not only the two legacy sets. Registered under the key 'fam:<family key>'.
import {buildLayout} from '../../v54/env/families.ts';
import {OCCLUDERS} from '../../v58-phase3c2/rig/occlusion.ts';
import {ROOM} from './planner4e.ts';

const ROLE: Record<string, 'surface' | 'storage'> = {furniture: 'surface'};
export function registerFamily(key: string, seed: number, ctx = {timeOfDay: 'day', weather: 'clear'}) {
  const L = buildLayout(key, seed, ctx), id = 'fam:' + key;
  const boxes = L.colliders
    .filter(c => !c.name.startsWith('canopy') && (c.min[0] + c.max[0]) / 2 > -7 && (c.min[0] + c.max[0]) / 2 < 7 && (c.min[2] + c.max[2]) / 2 > -6 && (c.min[2] + c.max[2]) / 2 < 6)
    .map(c => ({name: c.name, c: [(c.min[0] + c.max[0]) / 2, (c.min[1] + c.max[1]) / 2, (c.min[2] + c.max[2]) / 2] as [number, number, number], s: [c.max[0] - c.min[0], c.max[1] - c.min[1], c.max[2] - c.min[2]] as [number, number, number], role: ROLE[c.kind] ?? 'storage' as 'surface' | 'storage'}));
  // solid primitives the colliders omit (chairs, window grilles, shelves, crates): boxes/cylinders tall enough to hide a hand or prop
  for (const p of L.prims) {
    if (p.t === 'sph' || p.shadow === false || p.glow) continue;
    const top = p.p[1] + p.s[1] / 2, bot = p.p[1] - p.s[1] / 2, cx = p.p[0], cz = p.p[2];
    if (top < .25 || bot > 2.4 || Math.min(p.s[0], p.s[2]) < .015 || Math.max(p.s[0], p.s[1], p.s[2]) > 9 || cx < -7 || cx > 7 || cz < -6 || cz > 6) continue;
    boxes.push({name: 'prim@' + p.p.map(x => +x.toFixed(2)).join(','), c: [...p.p] as [number, number, number], s: p.t === 'cyl' ? [p.s[0], p.s[1], p.s[0]] : [...p.s] as [number, number, number], role: 'storage'} as never);
  }
  OCCLUDERS[id] = boxes as never;
  const indoor = key.startsWith('family_kitchen') || key.startsWith('gov_office');
  ROOM[id] = indoor ? {x: [-2.7, 3.6], y: [.45, 2.3], z: [-1.6, 6.5]} : {x: [-7, 7], y: [.45, 3.2], z: [-3, 7]};
  return id;
}
