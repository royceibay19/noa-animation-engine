import test from 'node:test';
import assert from 'node:assert/strict';
import {createRequire} from 'node:module';
import {BONES, dist, jointAngle, solveArm, REST, mirror} from '../rig/skeleton.ts';
import {bake, poseAt, propWorld, propState, localToSvg, svgToWorld, contactFrame, type Baked, type Pose, type Scene} from '../rig/performer.ts';
import {SCENES} from '../rig/scenes.ts';
import {groupCaptions, MAX_CHARS} from '../rig/captions.ts';
import {blinkAt} from '../rig/face.ts';

const require = createRequire(import.meta.url);
const all = Object.entries(SCENES).flatMap(([clip, ls]) => ls.map(s => ({clip, ls: s, b: bake(s.scene)})));
const framesOf = (ls: {from: number; to: number}) => Array.from({length: ls.to - ls.from}, (_, i) => ls.from + i);
const presentAt = (b: Baked, id: string, f: number) => {const p = b.actors[id].present; return !p || (f >= p[0] && f < p[1]);};
const posesCache = new Map<string, Pose>();
const pose = (b: Baked, key: string, id: string, f: number) => {const k = `${key}:${id}:${f}`; if (!posesCache.has(k)) posesCache.set(k, poseAt(b, id, f)); return posesCache.get(k)!;};

test('source files contain no double-encoded text (e.g. "â‚±" instead of "₱")', async () => {
  const fs = await import('node:fs'), path = await import('node:path'), url = await import('node:url');
  const root = path.resolve(path.dirname(url.fileURLToPath(import.meta.url)), '..');
  const walk = (d: string): string[] => fs.readdirSync(d, {withFileTypes: true}).flatMap(e => e.isDirectory() ? (['node_modules', 'out', 'public', 'data'].includes(e.name) ? [] : walk(path.join(d, e.name))) : [path.join(d, e.name)]);
  const bad = /Ã.|â€|â‚|âœ/;
  const hits = walk(root).filter(f => /\.(ts|tsx|mjs|json)$/.test(f) && !f.endsWith('m3.test.ts') && bad.test(fs.readFileSync(f, 'utf8')));
  assert.deepEqual(hits, []);
});

test('rest pose reproduces V4 limb curves exactly', () => {
  const a = solveArm('L', REST.handL), r = solveArm('R', mirror(REST.handL));
  assert.ok(dist(a.ctrl, REST.armCtrlL) < 1e-6 && dist(r.ctrl, mirror(REST.armCtrlL)) < 1e-6);
});

test('bones never stretch and joints stay in natural range (every actor, every frame)', () => {
  let checked = 0;
  for (const {ls, b} of all) for (const f of framesOf(ls)) for (const id of Object.keys(b.actors)) {
    if (!presentAt(b, id, f)) continue;
    const p = pose(b, ls.key, id, f);
    for (const s of ['L', 'R'] as const) {
      const arm = p.arms[s];
      assert.ok(Math.abs(dist(arm.root, arm.joint) - BONES.upperArm) < 1e-6, `${ls.key}/${id} f${f} upper arm stretched`);
      assert.ok(Math.abs(dist(arm.joint, arm.end) - BONES.foreArm) < 1e-6, `${ls.key}/${id} f${f} forearm stretched`);
      const ang = jointAngle(arm);
      assert.ok(ang >= 25 && ang <= 180.0001, `${ls.key}/${id} f${f} elbow angle ${ang.toFixed(1)}`);
      const leg = p.legs[s];
      if (!leg.foreshortened) {
        assert.ok(Math.abs(dist(leg.root, leg.joint) - BONES.thigh) < 1e-6 && Math.abs(dist(leg.joint, leg.end) - BONES.shin) < 1e-6, `${ls.key}/${id} f${f} leg stretched`);
      }
      checked++;
    }
  }
  assert.ok(checked > 1000);
});

test('no unreachable targets or depth mismatches in the staged actions', () => {
  const diags = all.flatMap(({ls, b}) => [...b.diagnostics, ...framesOf(ls).flatMap(f => Object.keys(b.actors).filter(id => presentAt(b, id, f)).flatMap(id => pose(b, ls.key, id, f).diagnostics))]);
  assert.deepEqual([...new Set(diags)], []);
});

test('no pose pops: hands move < 40 SVG units per frame (cuts excluded)', () => {
  const pops: string[] = [];
  for (const {ls, b} of all) for (const id of Object.keys(b.actors)) {
    let prev: Pose | null = null;
    for (const f of framesOf(ls)) {
      if (!presentAt(b, id, f)) {prev = null; continue;}
      const p = pose(b, ls.key, id, f);
      if (prev) for (const s of ['L', 'R'] as const) {const d = dist(prev.arms[s].end, p.arms[s].end); if (d >= 40) pops.push(`${ls.key}/${id} f${f} hand ${s} ${d.toFixed(1)}`);}
      prev = p;
    }
  }
  assert.deepEqual(pops, [], `pops: ${pops.join('; ')}`);
});

test('held props sit exactly at the hand socket; free props rest on a surface', () => {
  for (const {ls, b} of all) for (const f of framesOf(ls)) for (const prop of Object.keys(b.props)) {
    const st = propState(b, prop, f);
    if (st.holder && !presentAt(b, st.holder.actor, f)) continue;
    const w = propWorld(b, prop, f, id => pose(b, ls.key, id, f));
    if (w.held) {
      const h = pose(b, ls.key, st.holder!.actor, f).handWorld[st.holder!.hand], o = b.props[prop].holdOffset ?? [0, 0, .02];
      assert.ok(Math.hypot(w.pos[0] - h[0] - o[0], w.pos[1] - h[1] - o[1], w.pos[2] - h[2] - o[2]) < 1e-9, `${prop} floating at f${f}`);
    }
    if (!w.held) assert.ok(w.pos[1] > .3, `${prop} below surface at f${f}`);
  }
});

test('give/grab/coin events hand objects over at the contact frame', () => {
  const k = all.find(x => x.ls.key === 'kitchen')!.b;
  const grab = k.actors.mother.actions.find(a => a.type === 'grab')!;
  assert.equal(propState(k, 'ladle', contactFrame(grab) - 1).holder, undefined);
  assert.equal(propState(k, 'ladle', contactFrame(grab)).holder?.actor, 'mother');
  for (const c of ['c1', 'c2', 'c3', 'c4']) assert.ok(propState(k, c, 210).at![0] < -.7, `${c} not stacked`);
});

test('planted feet do not slide while walking (stance phase, world space)', () => {
  const k = all.find(x => x.ls.key === 'kitchen')!;
  const w = (f: number, s: 'L' | 'R') => {const p = pose(k.b, 'kitchen', 'voter', f); return svgToWorld(p.xf, localToSvg(p.xf, p.legs[s].end));};
  let maxSlide = 0, stanceFrames = 0;
  for (let f = 224; f < 260; f++) for (const s of ['L', 'R'] as const) {
    const a = w(f, s), c = w(f + 1, s);
    if (Math.abs(a[1] - w(f, s)[1]) < 1e-9 && a[1] < .02 && c[1] < .02) {maxSlide = Math.max(maxSlide, Math.abs(c[0] - a[0])); stanceFrames++;}
  }
  assert.ok(stanceFrames > 10, 'no stance frames found');
  assert.ok(maxSlide < .012, `foot slid ${maxSlide.toFixed(4)} m in one frame`);
});

test('idle motion is not periodic and differs between actors', () => {
  const scene: Scene = {fps: 30, frames: 600, props: [], actors: ['a', 'b'].map((id, i) => ({id, character: 'noa', scale: .8, height: 1, seed: 100 + i * 977, path: [{f: 0, x: 0, z: 0}], emotions: [], actions: [], surface: 'floor'}))};
  const b = bake(scene);
  const seq = (id: string) => Array.from({length: 600}, (_, f) => poseAt(b, id, f).arms.R.end.x);
  const A = seq('a'), B = seq('b');
  const corr = (x: number[], y: number[]) => {const mx = x.reduce((s, v) => s + v, 0) / x.length, my = y.reduce((s, v) => s + v, 0) / y.length; let n = 0, dx = 0, dy = 0; x.forEach((v, i) => {n += (v - mx) * (y[i] - my); dx += (v - mx) ** 2; dy += (y[i] - my) ** 2;}); return n / Math.sqrt(dx * dy);};
  for (const lag of [60, 90, 120]) assert.ok(corr(A.slice(0, 600 - lag), A.slice(lag)) < .9, `idle repeats with lag ${lag}`);
  assert.ok(Math.abs(corr(A, B)) < .8, 'two actors idle in lockstep');
  const blinks = Array.from({length: 900}, (_, f) => blinkAt(7, f)).map((v, f, arr) => v < .5 && (f === 0 || arr[f - 1] >= .5) ? f : -1).filter(f => f >= 0);
  const gaps = blinks.slice(1).map((f, i) => f - blinks[i]);
  assert.ok(new Set(gaps).size > 2, 'blinks are periodic');
});

test('sound cues are synchronized with contacts and footsteps', () => {
  for (const {b} of all) for (const a of Object.values(b.actors)) for (const act of a.actions) {
    if (act.type === 'grab' || act.type === 'give') assert.ok(b.cues.some(c => c.f === contactFrame(act) && c.actor === a.id), `${a.id} ${act.type} has no cue at contact`);
    if (act.type === 'count' && act.item === 'coin') assert.equal(b.cues.filter(c => c.id === 'coin_clink' && c.actor === a.id).length, act.count);
  }
  const street = all.find(x => x.ls.key === 'street')!.b;
  const steps = street.cues.filter(c => c.id === 'step_water' && c.actor === 'noa');
  assert.ok(steps.length >= 3, `only ${steps.length} wading steps`);
  const ids = new Set(street.cues.filter(c => c.id === 'step_water').map(c => c.n % 4));
  assert.ok(ids.size > 1, 'all footsteps use the same sample');
});

test('captions never split number phrases or end on a function word, and stay within two lines', () => {
  const {load} = require('../../src/cli.cjs');
  for (const id of ['vote-selling', 'flood-story', 'good-people-corrupt', 'zero-corruption', 'lonely']) {
    const c = load(id); const words: {text: string; start: number; end: number}[] = [];
    c.analysis.sentences.forEach((s: {id: number; words: string[]}) => s.words.forEach((w: string, i: number) => words.push({text: w, start: c.timing.wordTimes[s.id][i].start, end: c.timing.wordTimes[s.id][i].end})));
    const gs = groupCaptions(words);
    for (const g of gs) {
      assert.ok(g.text.length <= MAX_CHARS + 6, `${id}: "${g.text}" too long`);
      const last = g.words.at(-1)!.text.toLowerCase().replace(/[^a-z]/g, '');
      assert.ok(!['for', 'the', 'a', 'your', 'of', 'to', 'and'].includes(last) || /[.!?,]$/.test(g.words.at(-1)!.text), `${id}: "${g.text}" ends on "${last}"`);
    }
    assert.ok(!gs.some(g => /\bfive$/i.test(g.text)), `${id}: number phrase split`);
    for (let i = 1; i < gs.length; i++) assert.ok(gs[i].start >= gs[i - 1].start);
  }
});
