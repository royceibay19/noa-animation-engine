const fs = require('fs');
const patch = (f, a, b, n = 1) => {let s = fs.readFileSync(f, 'utf8'); const c = s.split(a).length - 1; if (c !== n) throw Error(`${f}: ${c} x ${a.slice(0, 60)}`); fs.writeFileSync(f, s.split(a).join(b));};
// interior walls: 6 m tall (plain above 3.2 m) so no camera height sees their top edge
patch('v54/env/modules.ts', `  L.box([0, h / 2, o.zBack - .05], [o.w, h, .1], o.wall);`, `  const WH = 6;   // walls continue plain above the room's 3.2 m detail height: no shot sees their top edge (V5.1 set-edge)
  L.box([0, WH / 2, o.zBack - .05], [o.w, WH, .1], o.wall);`);
patch('v54/env/modules.ts', `  L.collide('back-wall', 'wall', [-o.w / 2, 0, o.zBack - .1], [o.w / 2, h, o.zBack]);`, `  L.collide('back-wall', 'wall', [-o.w / 2, 0, o.zBack - .1], [o.w / 2, WH, o.zBack]);`);
patch('v54/env/modules.ts', `    L.box([s * o.w / 2, h / 2, (o.zBack + o.zFront) / 2 - .5], [.1, h, o.zFront - o.zBack - 1], o.wall);
    L.collide(\`side-wall\${s}\`, 'wall', [s * o.w / 2 - .05, 0, o.zBack], [s * o.w / 2 + .05, h, o.zFront - 1]);`, `    L.box([s * o.w / 2, WH / 2, (o.zBack + o.zFront) / 2 - .5], [.1, WH, o.zFront - o.zBack - 1], o.wall);
    L.collide(\`side-wall\${s}\`, 'wall', [s * o.w / 2 - .05, 0, o.zBack], [s * o.w / 2 + .05, WH, o.zFront - 1]);`);
patch('v54/env/families.ts', `    L.box([-3, 1.6, .4], [.1, 3.2, 5.2], '#d6be93'); L.collide('left-wall', 'wall', [-3.05, 0, -2.2], [-2.95, 3.2, 3]);`, `    L.box([-3, 3, .4], [.1, 6, 5.2], '#d6be93'); L.collide('left-wall', 'wall', [-3.05, 0, -2.2], [-2.95, 6, 3]);`);
// QC: camera envelope of a V5.4 family = its real wall colliders (legacy sets keep V5.1's table)
fs.appendFileSync('v54/qc/envqc.ts', `
/** V5.4 camera envelope from the family layout's wall colliders (null for legacy sets -> V5.1 ENVELOPE table). */
export function envelope54(story: {env54?: Env54} | undefined, run: {key: string}) {
  const e = story?.env54?.runs?.[run.key];
  if (!e || story!.env54!.mode !== 'v54' || !FAMILY[e.key]) return null;
  const walls = buildLayout(e.key, e.seed, {timeOfDay: e.timeOfDay, weather: e.weather}).colliders.filter(c => c.kind === 'wall' && c.min[1] < .1).map(c => {
    const alongX = (c.max[0] - c.min[0]) >= (c.max[2] - c.min[2]);
    return alongX ? {name: c.name, a: [c.min[0], c.max[2]] as [number, number], b: [c.max[0], c.max[2]] as [number, number], top: c.max[1]}
      : {name: c.name, a: [c.max[0], c.min[2]] as [number, number], b: [c.max[0], c.max[2]] as [number, number], top: c.max[1]};
  }).filter(w => w.a[1] < -1);   // walls behind the action (the camera side is open)
  return {minY: .25, walls};
}
`);
let k = fs.readFileSync('v54/tools/fork54.mjs', 'utf8');
const a = `  ["'face-hidden': 2};", "'face-hidden': 2, 'prop-hidden': 1.5, 'utensil-face': 1};"],`;
if (!k.includes(a)) throw Error('fork');
k = k.replace(a, a + `
  ["import {envBoxes, checks54} from './envqc.ts';", "import {envBoxes, checks54, envelope54} from './envqc.ts';"],
  ["  if (!legacy) out.push(...cameraGeometry(st, frame,", "  if (!legacy) out.push(...cameraGeometry(Object.assign(st, {story54: story}), frame,"],
  ["  const env = ENVELOPE[st.run.set] ?? ENVELOPE.default, cp = cam.pos as V3;", "  const env = envelope54((st as {story54?: never}).story54, st.run) ?? ENVELOPE[st.run.set] ?? ENVELOPE.default, cp = cam.pos as V3;   // V5.4: real walls of the family"],`);
// the import rule above must apply after the LOCATIONS rule created it: move it by replacing the first rule's text instead
k = k.replace(`"import {LOCATIONS54 as LOCATIONS} from '../env/families.ts';\nimport {envBoxes, checks54} from './envqc.ts';"]`, `"import {LOCATIONS54 as LOCATIONS} from '../env/families.ts';\nimport {envBoxes, checks54, envelope54} from './envqc.ts';"]`);
k = k.replace(`\n  ["import {envBoxes, checks54} from './envqc.ts';", "import {envBoxes, checks54, envelope54} from './envqc.ts';"],`, '');
fs.writeFileSync('v54/tools/fork54.mjs', k); console.log('ok');
