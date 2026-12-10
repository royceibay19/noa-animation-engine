// M4: automatic staging is checked for EVERY story in m4/data/stories.json (no story-specific assertions).
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {BONES, dist, jointAngle} from '../../m3/rig/skeleton.ts';
import {bake, poseAt, propWorld, propState, localToSvg, svgToWorld, contactFrame} from '../rig/performer.ts';
import type {Baked, Pose} from '../rig/performer.ts';
import type {StagedRun, StageReport} from '../rig/stage.ts';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(HERE, '..', '..');
type Story = {id: string; durationInFrames: number; runs: StagedRun[]; report: StageReport; shots: {id: string; startFrame: number; endFrame: number; props: {id: string; holder: string | null}[]; actions: {actor: string; effect?: {prop: string; holder: string | null}}[]}[]; narration: {file: string; sha256: string}};
const STORIES: Story[] = JSON.parse(fs.readFileSync(path.join(HERE, '..', 'data', 'stories.json'), 'utf8'));
const all = STORIES.flatMap(s => s.runs.map(r => ({story: s, run: r, b: bake(r.scene)})));
const frames = (r: StagedRun) => Array.from({length: r.to - r.from}, (_, i) => r.from + i);
const present = (b: Baked, id: string, f: number) => {const p = b.actors[id].present; return !p || (f >= p[0] && f < p[1]);};
const cache = new Map<string, Pose>();
const pose = (s: string, b: Baked, id: string, f: number) => {const k = `${s}|${id}|${f}`; if (!cache.has(k)) cache.set(k, poseAt(b, id, f)); return cache.get(k)!;};
const tag = (x: {story: Story; run: StagedRun}) => `${x.story.id}/${x.run.location}`;

test('at least three different stories are staged automatically', () => {
  assert.ok(STORIES.length >= 3);
  assert.ok(new Set(STORIES.flatMap(s => s.runs.map(r => r.location))).size >= 5, 'stories should cover several locations');
});

test('nothing unsupported, unmapped or placeholder in the staged stories', () => {
  for (const s of STORIES) {
    assert.deepEqual(s.report.unsupported, [], `${s.id} unsupported`);
    assert.deepEqual(s.report.unmappedVerbs, [], `${s.id} unmapped verbs`);
    assert.deepEqual(s.report.placeholders, [], `${s.id} placeholders`);
  }
});

test('every plan actor and prop of every shot is present in the staged scene', () => {
  for (const s of STORIES) for (const sh of s.shots) {
    const run = s.runs.find(r => sh.startFrame >= r.from && sh.startFrame < r.to)!;
    assert.ok(run, `${s.id}/${sh.id} has no staged run`);
    for (const p of sh.props) assert.ok(run.scene.props.some(q => q.id === p.id || q.id.startsWith(p.id + '_')), `${s.id}/${sh.id} lost prop ${p.id}`);
    for (const a of sh.actions) assert.ok(run.scene.actors.some(x => x.id === a.actor), `${s.id}/${sh.id} lost actor ${a.actor}`);
  }
});

test('bones never stretch; joints stay natural; no unreachable or too-deep targets', () => {
  const diag: string[] = [];
  for (const x of all) {
    diag.push(...x.b.diagnostics.map(d => `${tag(x)}: ${d}`));
    for (const f of frames(x.run)) for (const id of Object.keys(x.b.actors)) {
      if (!present(x.b, id, f)) continue;
      const p = pose(tag(x), x.b, id, f);
      diag.push(...p.diagnostics.map(d => `${tag(x)}: ${d}`));
      for (const s of ['L', 'R'] as const) {
        const arm = p.arms[s];
        assert.ok(Math.abs(dist(arm.root, arm.joint) - BONES.upperArm) < 1e-6 && Math.abs(dist(arm.joint, arm.end) - BONES.foreArm) < 1e-6, `${tag(x)} ${id} f${f} arm stretched`);
        const ang = jointAngle(arm); assert.ok(ang >= 25, `${tag(x)} ${id} f${f} elbow ${ang.toFixed(0)}`);
        const leg = p.legs[s];
        if (!leg.foreshortened) assert.ok(Math.abs(dist(leg.root, leg.joint) - BONES.thigh) < 1e-6, `${tag(x)} ${id} f${f} leg stretched`);
      }
    }
  }
  assert.deepEqual([...new Set(diag.map(d => d.replace(/ at f\d+/, '')))], []);
});

test('no pose pops (hands < 40 SVG units per frame)', () => {
  const pops: string[] = [];
  for (const x of all) for (const id of Object.keys(x.b.actors)) {
    let prev: Pose | null = null;
    for (const f of frames(x.run)) {
      if (!present(x.b, id, f)) {prev = null; continue;}
      const p = pose(tag(x), x.b, id, f);
      if (prev) for (const s of ['L', 'R'] as const) {const d = dist(prev.arms[s].end, p.arms[s].end); if (d >= 40) pops.push(`${tag(x)} ${id} f${f} ${s} ${d.toFixed(1)}`);}
      prev = p;
    }
  }
  assert.deepEqual(pops, []);
});

test('props are in a hand socket or resting on a surface (never floating)', () => {
  for (const x of all) for (const f of frames(x.run)) for (const pid of Object.keys(x.b.props)) {
    const st = propState(x.b, pid, f);
    if (st.holder && !present(x.b, st.holder.actor, f)) continue;
    const w = propWorld(x.b, pid, f, id => pose(tag(x), x.b, id, f));
    if (w.held) {
      const h = pose(tag(x), x.b, st.holder!.actor, f).handWorld[st.holder!.hand], o = x.b.props[pid].holdOffset ?? [0, 0, .02];
      assert.ok(Math.hypot(w.pos[0] - h[0] - o[0], w.pos[1] - h[1] - o[1], w.pos[2] - h[2] - o[2]) < 1e-9, `${tag(x)} ${pid} floating f${f}`);
    } else assert.ok(w.pos[1] >= .02, `${tag(x)} ${pid} below ground f${f}`);
  }
});

test('plan hand-overs change the holder at the contact frame', () => {
  let checked = 0;
  for (const s of STORIES) for (const sh of s.shots) for (const a of sh.actions) if (a.effect?.holder) {
    const run = s.runs.find(r => sh.startFrame >= r.from && sh.startFrame < r.to)!;
    const b = bake(run.scene);
    const give = b.actors[a.actor].actions.find(x => x.type === 'give' && x.prop === a.effect!.prop)!;
    assert.ok(give, `${s.id}/${sh.id} no give action`);
    assert.equal(propState(b, a.effect.prop, contactFrame(give)).holder?.actor, a.effect.holder);
    checked++;
  }
  assert.ok(checked >= 1);
});

test('planted feet do not slide: stance frames (from gait phase), world space, < 3 mm per frame', () => {
  let stance = 0;
  for (const x of all) for (const id of Object.keys(x.b.actors)) {
    let worst = 0;
    for (const f of frames(x.run).slice(0, -1)) {
      if (!present(x.b, id, f) || !present(x.b, id, f + 1) || x.b.speed[id][f] < .02) continue;
      for (const s of ['L', 'R'] as const) {
        const off = s === 'R' ? .5 : 0, p0 = x.b.phase[id][f] + off, p1 = x.b.phase[id][f + 1] + off;
        if (Math.floor(p0) !== Math.floor(p1) || p0 % 1 >= .5 || p1 % 1 >= .5) continue; // not the same stance
        const w = (g: number) => {const p = pose(tag(x), x.b, id, g); return svgToWorld(p.xf, localToSvg(p.xf, p.legs[s].end));};
        worst = Math.max(worst, Math.abs(w(f + 1)[0] - w(f)[0])); stance++;
      }
    }
    assert.ok(worst < .003, `${tag(x)} ${id} planted foot slid ${worst.toFixed(4)} m`);
  }
  assert.ok(stance > 20, 'too few stance frames sampled');
});

test('sound cues land on contacts', () => {
  for (const x of all) for (const a of Object.values(x.b.actors)) for (const act of a.actions)
    if (act.type === 'grab' || act.type === 'give') assert.ok(x.b.cues.some(c => c.f === contactFrame(act) && c.actor === a.id), `${tag(x)} ${a.id} ${act.type} without cue`);
});

test('pipeline source contains no story ids or hard-coded scenes', () => {
  const ids = STORIES.map(s => s.id);
  const dirs = ['m4/rig', 'm4/render', 'm4/build.mjs', 'm5/rig', 'm5/render', 'm5/render-m5.mjs'].map(d => path.join(ROOT, d)).filter(d => fs.existsSync(d));
  const files = dirs.flatMap(d => fs.statSync(d).isDirectory() ? fs.readdirSync(d).map(f => path.join(d, f)) : [d]).filter(f => /\.(ts|tsx|mjs)$/.test(f));
  const hits = files.flatMap(f => {const s = fs.readFileSync(f, 'utf8'); return ids.filter(id => s.includes(id)).map(id => `${path.relative(ROOT, f)}: ${id}`);});
  assert.deepEqual(hits, []);
});
