const fs = require('fs');
const R = (f, a, b, n = 1) => {let s = fs.readFileSync(f, 'utf8'); const c = s.split(a).length - 1; if (c !== n) throw Error(`${f} (${c}) ${a.slice(0, 70)}`); fs.writeFileSync(f, s.split(a).join(b));};
let f = 'v55/rig/performer55.ts';
R(f, "  /** V5.5: gait style keys", "  /** V5.5: height of the floor the actor stands on (raised sidewalk slabs); default 0. */\n  groundY?: number;\n  /** V5.5: gait style keys");
R(f, "function rootAt(a: ActorDef, f: number): V3 {\n  const k = a.path;\n  if (f <= k[0].f) return [k[0].x, 0, k[0].z];", "function rootAt(a: ActorDef, f: number): V3 {\n  const k = a.path, y = a.groundY ?? 0;\n  if (f <= k[0].f) return [k[0].x, y, k[0].z];");
R(f, "    return [k[i].x + (k[i + 1].x - k[i].x) * u, 0, k[i].z + (k[i + 1].z - k[i].z) * u];", "    return [k[i].x + (k[i + 1].x - k[i].x) * u, y, k[i].z + (k[i + 1].z - k[i].z) * u];");
R(f, "  const l = k[k.length - 1]; return [l.x, 0, l.z];", "  const l = k[k.length - 1]; return [l.x, y, l.z];");
f = 'v55/animals/rig.ts';
R(f, "carried?: {actor: string; hand: 'L' | 'R'; from: number; to: number}[]; flight?: {f: number; y: number}[]; present?: [number, number]; seed?: number; why?: string};",
  "carried?: {actor: string; hand: 'L' | 'R'; from: number; to: number}[]; flight?: {f: number; y: number}[]; present?: [number, number]; seed?: number; why?: string; groundY?: number};");
R(f, "return {root: [root[0], root[1] + alt, root[2]],", "return {root: [root[0], root[1] + (carried ? 0 : b.track.groundY ?? 0) + alt, root[2]],");
f = 'v55/animals/interact.ts';
R(f, "const headTop: V3 = [spot[0] - side * L * .45, sp.headH * d.size * .97, spot[2]];", "const gy = t.groundY ?? 0, headTop: V3 = [spot[0] - side * L * .45, gy + sp.headH * d.size * .97, spot[2]];");
R(f, "const backPt: V3 = [spot[0] - side * L * .05, H * .78, spot[2]];", "const backPt: V3 = [spot[0] - side * L * .05, gy + H * .78, spot[2]];");
R(f, "ground: V3 = [hp[0] + side * .32, .035, hp[2] - .22];", "ground: V3 = [hp[0] + side * .32, gy + .035, hp[2] - .22];");
R('v55/animals/story55.ts', "import {layoutFor} from '../../v54/env/layoutCache.ts';", "import {layoutFor} from '../../v54/env/layoutCache.ts';\nimport {groundAt, runLayout} from '../rig/ground55.ts';");
R('v55/animals/story55.ts', "          why: follows && !mine.length ? `follows ${following.get(a.id)}` : `mentioned in sentence ${(first.anchor?.sentence ?? 0) + 1}`};\n",
  "          why: follows && !mine.length ? `follows ${following.get(a.id)}` : `mentioned in sentence ${(first.anchor?.sentence ?? 0) + 1}`};\n        {const lay = runLayout(story as never, run.key); if (lay) t.groundY = groundAt(lay, x, z);}\n");
f = 'v55/rig/ground55.ts';
R(f, "type Story = {runs: {key: string; scene: {actors: {id: string; groundY?: number; path: {x: number; z: number}[]}[]}}[];", "type Story = {runs: {key: string; scene: {actors: {id: string; groundY?: number; path: {x: number; z: number}[]}[]; props?: {id: string; rest: number[]}[]}}[];");
R(f, "    if (lifted.length) log.push", "    // props lying at floor level are lifted with the floor (table / counter props keep their heights)\n    for (const p of run.scene.props ?? []) {const g = groundAt(L, p.rest[0], p.rest[2]); if (g > .01 && p.rest[1] < g + .02) {p.rest = [p.rest[0], p.rest[1] + g, p.rest[2]]; lifted.push(`${p.id} +${g}`);}}\n    if (lifted.length) log.push");
R('v55/tools/fork55-rest.mjs', "    [\"    fs.writeFileSync(path.join(runDir, 'story.json'), JSON.stringify(st));\",\n      \"", "    [\"    fs.writeFileSync(path.join(runDir, 'story.json'), JSON.stringify(st));\",\n      \"    for (const line of applyGround(st)) log(`  ground: ${line}`);\" + String.fromCharCode(10) + \"");
R('v55/tools/fork55-rest.mjs', "import {animalQC} from './qc/animalqc.ts';\"],", "import {animalQC} from './qc/animalqc.ts';\" + String.fromCharCode(10) + \"import {applyGround} from './rig/ground55.ts';\"],");
f = 'v55/tests/v55.test.ts';
R(f, "test('turn artwork is only switched on", `test('raised floor slabs: actors and animals stand on them, not inside them; flat families are unchanged', () => {
  const lay = buildLayout('barangay_street/doorstep', 5401, {timeOfDay: 'day', weather: 'clear'});
  assert.equal(groundAt(lay, -.6, .78), .12);
  assert.equal(groundAt(buildLayout('classroom/default', 5401, {timeOfDay: 'day', weather: 'clear'}), 0, .3), 0);
  const b = bakeOne(PATHS['walk screen-right'], {groundY: .12});
  assert.equal(V.poseAt(b, 'a', 60).root[1], .12);
  assert.ok(Math.abs(poseAnimal(bakeAnimal(walkTrack('dog-brown', 1, 90, {groundY: .12}), 90), 40).root[1] - .12) < 1e-9);
});

test('turn artwork is only switched on`);
R(f, "import {animalGain, animalAt, SOUND_FRAMES} from '../animals/state.ts';", "import {animalGain, animalAt, SOUND_FRAMES} from '../animals/state.ts';\nimport {groundAt} from '../rig/ground55.ts';\nimport {buildLayout} from '../../v54/env/families.ts';");
console.log('ok');
