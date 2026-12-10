// V5.4 tests: environment library (determinism, variation, scale, staging data, signage), living world (spacing,
// designs, background-only, vehicles), context-aware setting choice (entities, actions, negation, weak cues,
// unsupported), planner / staging forks (V5.3 unchanged without bodies), new QC (set geometry, vehicles, extras,
// prop-hidden, utensil-face), production option validation, fork reproducibility, code hygiene.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import crypto from 'node:crypto';
import {spawnSync} from 'node:child_process';
import {createRequire} from 'node:module';
import {fileURLToPath} from 'node:url';
import {FAMILIES, FAMILY, LOCATIONS54, buildLayout} from '../env/families.ts';
import {LOCATIONS as M4_LOCATIONS} from '../../m4/rig/locations.ts';
import {planWorld, PRESETS, vehicleAt} from '../world/world.ts';
import {attachEnvironment} from '../world/attach54.ts';
import {chooseLocation} from '../planner/context54.ts';
import {autoPlan, repairPlan} from '../planner/autoPlan54.ts';
import {stage as stage54} from '../rig/stage54.ts';
import {stage as stage53} from '../../v53/rig/stage53.ts';
import {envBoxes, ladleCrossesFace, propHiddenBy} from '../qc/envqc.ts';
import {frameViolations, faces} from '../qc/framing54.ts';

const HERE = path.dirname(fileURLToPath(import.meta.url)), V54 = path.resolve(HERE, '..'), ROOT = path.resolve(V54, '..');
const require = createRequire(import.meta.url);
const {SCHEMA} = require('../../src/schema-check.cjs');
if (!SCHEMA.properties.planner.properties.provider.enum.includes('rule-based')) SCHEMA.properties.planner.properties.provider.enum.push('rule-based');
const {analyzeScript} = require('../../src/analyzer.cjs');
const {alignToNarration} = require('../../src/timing.cjs');
const {validatePlan} = require('../../src/validate.cjs');
const CAPS = require('../../capabilities/v4-capabilities.json');
const norm = (w: string) => w.toLowerCase().replace(/['’]s(?=\W*$)/, '').replace(/[’']/g, '').replace(/[^a-z0-9₱]/g, '');
const toks = (s: string) => s.split(/\s+/).map(norm).filter(Boolean);
const CTX = {timeOfDay: 'day', weather: 'clear'};
const sha = (f: string) => crypto.createHash('sha256').update(fs.readFileSync(f)).digest('hex');

// ------------------------------------------------------------------ environment library
test('layouts are deterministic per seed and vary between seeds (outdoor 10/10, every family >= 5/10)', () => {
  for (const f of FAMILIES) {
    assert.equal(JSON.stringify(buildLayout(f.key, 7, CTX)), JSON.stringify(buildLayout(f.key, 7, CTX)), f.key);
    const n = new Set(Array.from({length: 10}, (_, i) => JSON.stringify(buildLayout(f.key, 1000 + i * 37, CTX).prims))).size;
    assert.ok(n >= (f.outdoor ? 10 : 5), `${f.key}: ${n}/10 distinct`);
  }
});
test('improved families keep the M4 staging data exactly (V5.3.1 staging stays valid); new families are added', () => {
  for (const k of Object.keys(M4_LOCATIONS)) assert.deepEqual(LOCATIONS54[k], M4_LOCATIONS[k], k);
  for (const k of ['sari_sari_store/default', 'market/default', 'classroom/default', 'hospital_ward/default', 'polling_area/default', 'flood_control_site/default', 'flood_control_site/bridge']) assert.ok(LOCATIONS54[k], k);
});
test('geometry: staging marks free, paths clear of colliders, vehicle lanes far behind, coherent sizes, anchors on furniture', () => {
  for (const f of FAMILIES) for (const seed of [1, 2, 3]) {
    const L = buildLayout(f.key, seed, CTX), m = f.def.marks, marksZ = Math.min(m.left.pos[2], m.center.pos[2], m.right.pos[2]);
    const inside = (p: number[], pad = 0) => L.colliders.find(c => c.kind !== 'tree' && c.min[1] < 1 && p[0] > c.min[0] - pad && p[0] < c.max[0] + pad && p[2] > c.min[2] - pad && p[2] < c.max[2] + pad);
    for (const k of ['left', 'center', 'right', 'background'] as const) assert.equal(inside(m[k].pos)?.name, undefined, `${f.key} mark ${k} inside a collider`);
    for (const p of L.paths) for (let u = 0; u <= 1; u += .05) {const a = p.pts[0], b = p.pts[p.pts.length - 1]; assert.equal(inside([a[0] + (b[0] - a[0]) * u, 0, a[2] + (b[2] - a[2]) * u])?.name, undefined, `${f.key} path ${p.name}`);}
    const mx = [m.left.pos[0], m.center.pos[0], m.right.pos[0]];
    for (const ln of L.lanes) for (const q of ln.pts) assert.ok(q[2] <= marksZ - 3 || Math.min(...mx.map(x => Math.abs(x - q[0]))) >= 3, `${f.key} lane ${ln.name} neither behind nor beside the story`);
    for (const c of L.colliders) {
      const h = c.max[1] - c.min[1];
      if (c.kind === 'building') assert.ok(h >= 2.1 && h <= 6, `${f.key} ${c.name} height ${h}`);
      if (c.kind === 'furniture') assert.ok(c.max[1] <= 2.6, `${f.key} ${c.name} top ${c.max[1]}`);
    }
    for (const [n, a] of Object.entries(f.def.anchors)) if (['counter', 'table', 'nightstand'].includes(a.type))
      assert.ok(L.colliders.some(c => c.kind === 'furniture' && Math.abs(c.max[1] - a.center[1]) < .3 && a.center[0] > c.min[0] - .1 && a.center[0] < c.max[0] + .1 && a.center[2] > c.min[2] - .1 && a.center[2] < c.max[2] + .1), `${f.key} anchor ${n} has no furniture under it`);
  }
});
test('signage is generic: no seals, agencies, officials, amounts or factual claims', () => {
  const BAD = /seal|republic|dpwh|comelec|deped|doh\b|mayor|senator|governor|congress|official|completed|approved|funded|billion|million|₱|php|\d{4}/i;
  for (const f of FAMILIES) for (const s of buildLayout(f.key, 9, CTX).signs) for (const l of s.lines) assert.ok(!BAD.test(l), `${f.key}: "${l}"`);
});

// ------------------------------------------------------------------ living world
test('living world: background only, never a story design, spaced from story actors / each other, bounded, deterministic', () => {
  for (const f of FAMILIES) for (const preset of ['draft', 'standard', 'high'] as const) {
    const L = buildLayout(f.key, 11, CTX), m = f.def.marks;
    const story = [{id: 'hero', character: 'sam', path: [{f: 0, x: m.center.pos[0], z: m.center.pos[2]}]}, {id: 'b', character: 'mia', path: [{f: 0, x: m.right.pos[0], z: m.right.pos[2]}]}];
    const inp = {family: f.id, layout: L, seed: 11, from: 0, to: 240, preset: PRESETS[preset], storyActors: story, usedDesigns: ['sam', 'mia', 'noa'], marksZ: Math.min(m.left.pos[2], m.center.pos[2], m.right.pos[2]), marksX: [m.left.pos[0], m.center.pos[0], m.right.pos[0]]};
    const w = planWorld(inp);
    assert.equal(JSON.stringify(w), JSON.stringify(planWorld(inp)));
    assert.ok(w.extras.length <= PRESETS[preset].extras && w.vehicles.length <= PRESETS[preset].vehicles);
    const at = (p: {f: number; x: number; z: number}[], fr: number) => {let k = p[0]; for (const q of p) if (q.f <= fr) k = q; const i = p.indexOf(k), n = p[i + 1]; if (!n) return [k.x, k.z]; const u = Math.min(1, Math.max(0, (fr - k.f) / Math.max(1, n.f - k.f))); return [k.x + (n.x - k.x) * u, k.z + (n.z - k.z) * u];};
    for (const e of w.extras) {
      assert.ok(!['sam', 'mia', 'noa'].includes(e.character), `${f.key}: extra uses a story design`);
      for (let fr = 0; fr < 240; fr += 4) {
        const p = at(e.path, fr);
        for (const s of story) assert.ok(Math.hypot(p[0] - s.path[0].x, p[1] - s.path[0].z) >= .89, `${f.key} ${e.id} too close to ${s.id} at f${fr}`);
        for (const o of w.extras) if (o !== e) {const q = at(o.path, fr); assert.ok(Math.hypot(p[0] - q[0], p[1] - q[1]) >= .59, `${f.key} extras overlap`);}
        const side = Math.min(...inp.marksX.map(x => Math.abs(x - p[0])));
        assert.ok(p[1] <= inp.marksZ - .44 || side >= 1.39, `${f.key} ${e.id} in front of the story at f${fr}`);
      }
    }
    const lanes = new Map<string, number[][]>();
    for (const v of w.vehicles) {const l = lanes.get(v.lane) ?? []; for (const [a, b] of l) assert.ok(v.f0 > b || v.f1 < a, `${f.key} vehicles overlap on ${v.lane}`); l.push([v.f0, v.f1]); lanes.set(v.lane, l);}
  }
});
test('environment manifest: one seed per location (continuity), legacy mode adds nothing', () => {
  const st = JSON.parse(fs.readFileSync(path.join(HERE, 'fixtures', 'bridge-story.json'), 'utf8'));
  for (const r of st.runs) r.scene.actors = r.scene.actors.filter((a: {id: string}) => !a.id.startsWith('extra'));
  const fake = (id: string) => ({version: 1, sha256: 'x', profile: {kind: 'builtin', id}});
  const a = attachEnvironment(JSON.parse(JSON.stringify(st)), {mode: 'v54', preset: 'standard', seed: 42, resolveCharacter: fake, log: () => {}});
  const b = attachEnvironment(JSON.parse(JSON.stringify(st)), {mode: 'v54', preset: 'standard', seed: 42, resolveCharacter: fake, log: () => {}});
  assert.equal(JSON.stringify(a), JSON.stringify(b));
  const byLoc = new Map<string, number>(); for (const r of a.runs) if (r.seed) {if (byLoc.has(r.location)) assert.equal(byLoc.get(r.location), r.seed); byLoc.set(r.location, r.seed);}
  const leg = JSON.parse(JSON.stringify(st)), lm = attachEnvironment(leg, {mode: 'legacy', preset: 'standard', seed: 42, resolveCharacter: fake, log: () => {}});
  assert.ok(lm.runs.every((r: {renderer?: string}) => /legacy/.test(r.renderer ?? '')));
  assert.ok(leg.runs.every((r: {scene: {actors: {id: string}[]}}) => r.scene.actors.every(x => !x.id.startsWith('extra'))));
});

// ------------------------------------------------------------------ context-aware setting choice
test('setting choice reads entities, actions, negation and continuity - not isolated keywords', () => {
  const pick = (s: string, prev: string | null = null) => chooseLocation(toks(s), prev).key;
  assert.equal(pick('Why did the flood barrier near her street never get finished?'), 'flood_control_site/default');      // "flood barrier" is construction
  assert.equal(pick('A worker hammered survey stakes along the riverbank.'), 'flood_control_site/default');               // worker + stakes
  assert.equal(pick('A doctor waded through the flood to check on the families.'), 'flooded_street/default');              // action beats the role
  assert.equal(pick('The nurse said the hospital had no beds left.'), 'hospital_ward/default');
  assert.equal(pick('Children without a classroom studied under a tree.'), null);                                          // negated place, weak rest
  assert.equal(pick('That night he ate dinner alone in the kitchen, and nobody called.'), 'family_kitchen/table');          // negation in the next clause
  assert.equal(pick('Why does he still walk past a bridge that was never finished?'), 'flood_control_site/bridge');
  assert.equal(pick('He walks along the riverbank on the way to work.', 'flood_control_site/bridge'), 'flood_control_site/bridge');   // same riverside place
  assert.equal(pick('She bought rice at the sari-sari store.'), 'sari_sari_store/default');
  assert.equal(pick('Voters lined up at the precinct before dawn.'), 'polling_area/default');
  assert.equal(pick('The teacher wrote the lesson on the blackboard.'), 'classroom/default');
});
test('unsupported places stop the plan with an error (no substitute scene)', () => {
  const text = 'Every Sunday the family walked to the church on the hill. The church bells rang.';
  const a = analyzeScript(text), t = alignToNarration(a.sentences, {ready: true, duration: 8, words: text.split(/\s+/).map((w, i) => ({text: w, start: i * .4, end: i * .4 + .35}))});
  const r = autoPlan('x', a, t);
  assert.equal(r.plan, null); assert.match(r.errors.join(' '), /church/);
});
test('planner: both test stories are planned automatically into V5.4 families and pass the unchanged M1 validator', () => {
  for (const [script, run, expect] of [['v52/input/unfinished-bridge.en.txt', 'out/v53-unfinished-bridge-en-20261129-094340', 'flood_control_site'], ['v53/input/flood-barrier.en.txt', 'out/v53-flood-barrier-en-20261129-094740', 'flood_control_site']]) {
    const a = analyzeScript(fs.readFileSync(path.join(ROOT, script), 'utf8')), t = alignToNarration(a.sentences, JSON.parse(fs.readFileSync(path.join(ROOT, run, 'speech.json'), 'utf8')));
    const r = autoPlan('t', a, t); assert.deepEqual(r.errors, []);
    let res: any; for (let i = 0; i < 15; i++) {res = validatePlan(r.plan, a, t, CAPS); if (res.ok || !repairPlan(r.plan, res.errors, r.decisions)) break;}
    assert.ok(res.ok, res.errors.map((e: {msg: string}) => e.msg).join('; '));
    assert.ok(r.plan.shots.some((s: {location: {id: string}}) => s.location.id === expect), script);
    const st = stage54({story: 't', cast: r.plan.cast, shots: res.shots.map((s: any) => ({...s.shot, startFrame: s.startFrame, endFrame: s.endFrame}))});
    assert.deepEqual([...st.report.unsupported, ...st.report.unmappedVerbs, ...st.report.placeholders], []);
  }
});

// ------------------------------------------------------------------ staging fork
test('stage54 == stage53 without bodies on the M4 stories (M4 locations unchanged); with bodies, shoulders are spaced', () => {
  for (const s of JSON.parse(fs.readFileSync(path.join(ROOT, 'm4', 'data', 'stories.json'), 'utf8'))) {
    const inp = {story: s.id, cast: s.cast, shots: s.shots};
    assert.equal(JSON.stringify(stage54(JSON.parse(JSON.stringify(inp)))), JSON.stringify(stage53(JSON.parse(JSON.stringify(inp)))), s.id);
  }
  const shot = (id: string, a: number) => ({id, startFrame: a, endFrame: a + 60, transitionIn: 'cut', lighting: 'neutral', location: {id: 'gov_office', layout: 'office_floor', timeOfDay: 'day', weather: 'clear', reason: 'x'}, beat: {emotion: 'neutral', intensity: .5}, cast: [{role: 'a', position: 'left'}, {role: 'b', position: 'center'}], props: [], actions: [{actor: 'a', verb: 'look', target: 'b', start: 0, end: 1}], camera: {size: 'MS', angle: 'eye', move: 'static', subject: 'a', screenPos: 'center'}});
  const bodies = {sam: {height: .92, worldScale: .8, torso: 1}, mia: {height: .9, worldScale: .8, torso: 1}};
  const st = stage54({story: 'sp', cast: [{role: 'a', character: 'sam'}, {role: 'b', character: 'mia'}], shots: [shot('S1', 0)], bodies} as never);
  const [A, B] = st.runs[0].scene.actors, need = (.24 * .8 * .92 + .24 * .8 * .9) * 1.3 + .08;
  assert.ok(Math.abs(A.path[0].x - B.path[0].x) >= need - .005, `gap ${Math.abs(A.path[0].x - B.path[0].x).toFixed(3)} < ${need.toFixed(3)}`);
});

// ------------------------------------------------------------------ QC on the real V5.4 bridge story
const BRIDGE = JSON.parse(fs.readFileSync(path.join(HERE, 'fixtures', 'bridge-story.json'), 'utf8'));
test('QC: set geometry and moving vehicles are occluders; a camera pushed into a building is flagged', () => {
  const run = BRIDGE.runs[0], e = BRIDGE.env54.runs[run.key];
  const boxes = envBoxes(BRIDGE, run, run.from);
  assert.ok(boxes.length >= 15 && boxes.some(b => /structure/.test(b.name)));
  const v = e.vehicles[0], mid = Math.round((v.f0 + v.f1) / 2);
  assert.ok(vehicleAt(v, mid) && envBoxes(BRIDGE, run, mid).some(b => b.name.startsWith('vehicle')));
  assert.ok(!envBoxes(BRIDGE, run, v.f1 + 1).some(b => b.name === `vehicle ${v.id} (${v.kind})`) || e.vehicles.length > 1);
  // inject a vehicle whose track passes exactly through the camera position at frame f: QC must flag it
  const s = BRIDGE.shots.find((x: {startFrame: number}) => x.startFrame >= run.from && x.startFrame < run.to), f = s.startFrame + 5;
  const cam = faces(BRIDGE, f, {}).cam;
  const HOLD = {family: 'hold', dir: 1, intensity: 0, window: [0, 1], source: 'auto', reasons: []} as never;   // production stories always carry a camera move (story.json is written before selection)
  assert.ok(!frameViolations(BRIDGE, f, {}, [], 1, HOLD).some(x => /vehicle/.test(x.detail)), 'no vehicle at the camera before the injection');
  const inj = JSON.parse(JSON.stringify(BRIDGE));
  inj.env54.runs[run.key].vehicles = [{id: 'probe', kind: 'jeepney', lane: 'test', from: [cam.pos[0], 0, cam.pos[2]], to: [cam.pos[0], 0, cam.pos[2] - .01], f0: f - 2, f1: f + 2, color: '#fff'}];
  assert.ok(frameViolations(inj, f, {}, [], 1, HOLD).some(x => x.kind === 'camera-envelope' && /vehicle probe/.test(x.detail)), 'camera inside a vehicle is flagged');
});
test('QC: background people are never protected faces; utensil-face and prop-hidden geometry is exact', () => {
  const run = BRIDGE.runs.find((r: {scene: {actors: {id: string}[]}}) => r.scene.actors.some(a => a.id.startsWith('extra')));
  assert.ok(run, 'the bridge story has background people');
  for (let f = run.from; f < run.to; f += 15) assert.ok(faces(BRIDGE, f, {}).list.every(x => !x.id.startsWith('extra')));
  // camera 3 m in front of a face at 1.24 m; a ladle held just below the chin, centred -> crosses; 0.5 m to the side -> clear
  const cam = {pos: [0, 1.24, 3] as [number, number, number], look: [0, 1.24, 0] as [number, number, number], fov: 40};
  const face = {id: 'hero', x: .5, y: .5, r: .1, depth: 3};
  assert.equal(ladleCrossesFace(cam, [0, 1.0, .1], face), true);
  assert.equal(ladleCrossesFace(cam, [.5, 1.0, .1], face), false);
  assert.equal(ladleCrossesFace(cam, [0, .3, .1], face), false, 'a ladle at the hip does not reach the face');
  assert.equal(ladleCrossesFace(cam, [0, 1.0, -.5], face), false, 'a ladle behind the face is not over it');
  // a prop behind the office counter collider is hidden; above it, or the holder's own body, is not
  const boxes = envBoxes({env54: {mode: 'v54', seed: 1, preset: 'standard', runs: {r: {key: 'gov_office/office_floor', seed: 1, timeOfDay: 'day', weather: 'clear', vehicles: [], extras: []}}}}, {key: 'r', location: 'gov_office/office_floor'}, 0);
  const low = {pos: [0, .5, 3] as [number, number, number], look: [0, .5, 0] as [number, number, number], fov: 40};
  assert.match(propHiddenBy(low, [0, .5, -.3], boxes, [])?.name ?? '', /service-counter/);
  assert.equal(propHiddenBy(cam, [0, 1.1, -.3], boxes, []), undefined);
  assert.equal(propHiddenBy(low, [0, .5, -.3], [{name: 'hero', min: [-.2, 0, -.1], max: [.2, 2, .1]}], ['hero']), undefined);
  assert.equal(propHiddenBy(low, [0, .5, -.3], [{name: 'table', min: [-.5, 0, -.5], max: [.5, .6, 0]}], []), undefined, 'a prop on (inside the box of) its own table is not hidden by it');
  assert.equal(propHiddenBy(low, [0, .5, -.9], [{name: 'table', min: [-.5, 0, -.5], max: [.5, .6, 0]}], [])?.name, 'table', 'the same table in front of a prop behind it does hide it');
});

// ------------------------------------------------------------------ production + reproducibility + hygiene
test('production refuses bad --env / --quality / --seed before writing anything', () => {
  const before = fs.readdirSync(path.join(ROOT, 'out')).length;
  for (const bad of ['--env=v99', '--quality=ultra', '--seed=abc']) {
    const r = spawnSync(process.execPath, [path.join(V54, 'produce54.mjs'), path.join(ROOT, 'v52', 'input', 'unfinished-bridge.en.txt'), '--lang=en', `--approved=${path.join(ROOT, 'v53', 'approvals', 'unfinished-bridge-20261129-094340.json')}`, bad], {encoding: 'utf8'});
    assert.equal(r.status, 2, `${bad}: ${r.stdout.slice(-200)}`);
  }
  assert.equal(fs.readdirSync(path.join(ROOT, 'out')).length, before);
});
test('every V5.4 fork is reproducible from the unchanged V5.3 sources', () => {
  const forks = ['planner/autoPlan54.ts', 'rig/stage54.ts', 'qc/framing54.ts', 'qc/plan54.ts', 'render/Scene54.tsx', 'render/Player54.tsx', 'render54.mjs', 'produce54.mjs', 'make54.mjs'].map(f => path.join(V54, f));
  const before = forks.map(sha);
  const r = spawnSync(process.execPath, [path.join(V54, 'tools', 'fork54.mjs')], {cwd: ROOT, encoding: 'utf8'});
  assert.equal(r.status, 0, r.stderr);
  assert.deepEqual(forks.map(sha), before);
});
test('V5.4 code holds no story ids or story text, and no double-encoded characters', () => {
  const files = ['env', 'world', 'planner', 'qc', 'render', 'tools'].flatMap(d => fs.readdirSync(path.join(V54, d)).filter(f => /\.(ts|tsx|mjs)$/.test(f)).map(f => path.join(V54, d, f))).concat(['produce54.mjs', 'render54.mjs', 'make54.mjs'].map(f => path.join(V54, f)));
  for (const f of files) {
    const t = fs.readFileSync(f, 'utf8');
    for (const id of ['unfinished-bridge', 'flood-barrier', 'unpaid-fee', 'Maria', 'Alex walks']) if (!/tests|showcase|fork54/.test(f)) assert.ok(!t.includes(id), `${path.basename(f)} mentions ${id}`);
    assert.ok(!/Ã.|â€|â‚|âœ/.test(t), `${path.basename(f)} mojibake`);
  }
});
void os;
test('QC camera envelope: V5.4 families use their real (6 m) walls; legacy sets keep the V5.1 table', async () => {
  const {envelope54} = await import('../qc/envqc.ts');
  const env = (mode: 'v54' | 'legacy') => ({env54: {mode, seed: 1, preset: 'standard', runs: {r: {key: 'gov_office/office_floor', seed: 1, timeOfDay: 'day', weather: 'clear', vehicles: [], extras: []}}}});
  const e = envelope54(env('v54'), {key: 'r'})!;
  assert.ok(e.walls.length >= 1 && e.walls.every(w => w.top >= 6), JSON.stringify(e.walls));
  assert.equal(envelope54(env('legacy'), {key: 'r'}), null);
  assert.equal(envelope54({}, {key: 'r'}), null);
});

// ------------------------------------------------------------------ short-cup fixes (vendor staging, counter hand-over, action framing)
test('planner: service roles stand behind a market / store counter; other places keep the M7 order', async () => {
  const {positions54} = await import('../planner/context54.ts');
  const pos = (key: string, roles: string[]) => positions54(roles, false, LOCATIONS54[key] as never).map(x => `${x.role}:${x.position}`).join(' ');
  assert.equal(pos('market/default', ['lito', 'vendor']), 'lito:left vendor:background');
  assert.equal(pos('sari_sari_store/default', ['vendor', 'mia']), 'vendor:background mia:left');
  assert.equal(pos('gov_office/office_floor', ['maria', 'clerk']), 'maria:left clerk:right', 'office marks are all behind its counter already');
  assert.equal(pos('market/default', ['lito', 'teacher']), 'lito:left teacher:right');
});
const planText = (text: string) => {
  const a = analyzeScript(text), t = alignToNarration(a.sentences, {ready: true, duration: text.trim().split(/\s+/).length * .45 + 1, words: text.split(/\s+/).map((w, i) => ({text: w, start: i * .45, end: i * .45 + .4}))});
  const r = autoPlan('t', a, t); let res: any; for (let i = 0; i < 15; i++) {res = validatePlan(r.plan, a, t, CAPS); if (res.ok || !repairPlan(r.plan, res.errors, r.decisions)) break;}
  return {r, res};
};
test('planner: actions on props are framed with the actor (no inserts), two people are never in a close-up, counting needs money', () => {
  const {r, res} = planText(fs.readFileSync(path.join(V54, 'input', 'short-cup.en.txt'), 'utf8'));
  assert.ok(res.ok);
  for (const s of r.plan.shots) {
    if (s.actions.some((a: {target?: string; actor: string}) => a.target && s.props.some((p: {id: string}) => p.id === a.target))) assert.notEqual(s.camera.size, 'INSERT', s.id);
    if (s.cast.length >= 2) assert.ok(!['CU', 'INSERT'].includes(s.camera.size), `${s.id} two people in a ${s.camera.size}`);
    for (const a of s.actions) if (a.verb === 'count-money') assert.ok(['coin', 'money'].includes(a.target), `${s.id} counts ${a.target}`);
  }
});
test('staging: a hand-over across a market stall meets over the stall, both reach, nobody walks through it or in front of the giver', () => {
  const {r, res} = planText('Lito buys rice from a vendor at the market. The vendor handed him a small bag and the money.');
  const bodies = {sam: {height: .92, worldScale: .8, torso: 1}, mia: {height: .9, worldScale: .8, torso: 1}, alex: {height: 1, worldScale: .8, torso: 1}, emma: {height: .85, worldScale: .8, torso: 1}, james: {height: .98, worldScale: .8, torso: 1}};
  const st = stage54({story: 't', cast: r.plan.cast, shots: res.shots.map((s: any) => ({...s.shot, startFrame: s.startFrame, endFrame: s.endFrame})), bodies} as never);
  const adj = st.report.adjustments.join(' | ');
  assert.match(adj, /across the stall/); assert.doesNotMatch(adj, /out of reach/);
  const run = st.runs.find(x => x.location === 'market/default')!, L = buildLayout('market/default', 1, CTX), stall = L.colliders.filter(c => /^stall/.test(c.name) && c.min[1] < 1);   // ground-level parts only (the canopy is overhead)
  const vendor = run.scene.actors.find(a => a.id === 'vendor')!, other = run.scene.actors.find(a => a.id !== 'vendor' && !a.id.startsWith('extra'))!;
  assert.ok(vendor.path[0].z < -.8, 'vendor behind the stall');
  for (const a of [vendor, other]) for (let i = 1; i < a.path.length; i++) for (let u = 0; u <= 1; u += .05) {
    const x = a.path[i - 1].x + (a.path[i].x - a.path[i - 1].x) * u, z = a.path[i - 1].z + (a.path[i].z - a.path[i - 1].z) * u;
    assert.ok(!stall.some(c => x > c.min[0] && x < c.max[0] && z > c.min[2] && z < c.max[2]), `${a.id} walks through the stall`);
  }
  const end = other.path.at(-1)!;
  assert.ok(Math.sign(end.x - vendor.path[0].x) === Math.sign(other.path[0].x - vendor.path[0].x), 'the customer stays on his own side (no crossing in front of the vendor)');
});
