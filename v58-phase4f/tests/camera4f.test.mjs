// Phase 4D tests: node --no-warnings --test --experimental-strip-types v58-phase4f/tests/   (run from the project root)
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
const {buildTrajectory, trajStats, minJerk} = await import('../rig/trajectory.ts');
const {verifyTrajectory} = await import('../rig/planner4f.ts');
const {OCCLUDERS} = await import('../../v58-phase3c2/rig/occlusion.ts');
const {ROOM} = await import('../rig/planner4f.ts');
const {orbitItems, EXTENTS} = await import('../rig/metaphor.ts');
const {features, direct} = await import('../tools/director4f.mjs');

const BASE = {pos: [0, 1, 4], look: [0, 1, 0], fov: 40};
const actor = {id: 'a', character: 'x', scale: .8, height: .95, seed: 1, path: [{f: 0, x: 0, z: 0}], emotions: [{f: 0, e: 'sad'}], actions: [], surface: 'floor', present: [0, 30]};
const mkRun = (extra = {}) => ({key: 't', set: extra.set ?? 't4c', from: 0, to: 30, scene: {fps: 30, frames: 30, actors: [structuredClone(actor)], props: []}, visuals: [], visualEvents: [], subjects: {t: [0, .95, 0]}, ...extra});
OCCLUDERS.t4c = [{name: 'pillar', c: [0, 1, 2], s: [.4, 2, .4], role: 'storage'}]; ROOM.t4c = {x: [-5, 5], y: [.3, 3], z: [-3, 8]};   // big pillar: used for the swept-path test
OCCLUDERS.t4cB = [{name: 'pillar', c: [0, 1.15, 1], s: [.12, .5, .12], role: 'storage'}]; ROOM.t4cB = ROOM.t4c;   // short blocker at FACE height only: clear from both ends of a truck, hides the face in the middle (hands / body are below it)
const stand = (x, z = 4) => ({pos: [x, 1, z], look: [0, .85, 0], fov: 40});

test('trajectory: one camera per frame, deterministic, starts and ends at rest (eased)', () => {
  for (const kind of ['dolly-in', 'dolly-out', 'zoom', 'pan']) {
    const a = buildTrajectory(BASE, {kind, amt: kind === 'pan' ? .08 : .1}, 60), b = buildTrajectory(BASE, {kind, amt: kind === 'pan' ? .08 : .1}, 60);
    assert.equal(a.length, 60); assert.deepEqual(a, b);
    const st = trajStats(a); assert.ok(st.maxJump < .03, kind + ' jump ' + st.maxJump);
    const v1 = Math.hypot(...[0, 1, 2].map(i => a[1].pos[i] - a[0].pos[i])) + Math.abs(a[1].fov - a[0].fov) + Math.hypot(...[0, 1, 2].map(i => a[1].look[i] - a[0].look[i]));
    assert.ok(v1 < 1e-3, kind + ' starts moving too abruptly: ' + v1);
  }
  assert.ok(minJerk(.5) === .5 && minJerk(0) === 0 && minJerk(1) === 1);
});
test('dolly moves along the view axis only; zoom changes focal length continuously and nothing else', () => {
  const d = buildTrajectory(BASE, {kind: 'dolly-in', amt: .2}, 40), e = d.at(-1); assert.ok(e.pos[2] < BASE.pos[2] && e.pos[0] === 0 && e.pos[1] === 1 && e.fov === 40);
  const z = buildTrajectory(BASE, {kind: 'zoom', amt: .06}, 90); assert.ok(z.at(-1).fov < 40 && z.every(c => c.pos[2] === 4));
  assert.ok(trajStats(z).maxFovRate < 4);
});
test('track: starts at rest on the first frame, follows the subject, ends at rest', () => {
  const xs = Array.from({length: 60}, (_, i) => Math.min(1.2, i * .03)), t = buildTrajectory(BASE, {kind: 'track', amt: .6}, 60, xs);
  assert.ok(Math.abs(t[0].pos[0] - BASE.pos[0]) < 1e-9 && Math.abs(t[1].pos[0] - t[0].pos[0]) < 1e-3, 'does not start at rest');
  assert.ok(t.at(-1).pos[0] > .3 && Math.abs(t.at(-1).pos[0] - t.at(-2).pos[0]) < 1e-3, 'does not follow / ease out');
  assert.ok(t.every(c => c.pos[1] === 1 && c.pos[2] === 4));
});

test('OBSTRUCTION: endpoints are clear but the intermediate camera motion is blocked -> trajectory rejected', () => {
  const run = mkRun({set: 't4cB'}), n = 30, cams = Array.from({length: n}, (_, i) => stand(-1.5 + 3 * i / (n - 1)));
  // endpoints alone pass (single-frame checks)
  for (const c of [cams[0], cams.at(-1)]) assert.ok(verifyTrajectory('t4cB', [c], {...run, from: 0, to: 1}).ok, 'endpoint should be clear');
  const v = verifyTrajectory('t4cB', cams, run);
  assert.equal(v.ok, false); assert.match(v.fail, /pillar|foreground cover|partly hidden/);
  const fr = Number(/frame (\d+)\//.exec(v.fail)?.[1]); assert.ok(fr > 0 && fr < n - 1, 'failure must be strictly between the clear endpoints, got frame ' + fr);
  // a clear path of the same length is accepted
  assert.ok(verifyTrajectory('t4cB', Array.from({length: n}, (_, i) => stand(-1.5 + .2 * i / (n - 1))), run).ok);
});
test('OBSTRUCTION: a camera that jumps THROUGH furniture between two frames is caught by the swept-path test', () => {
  const run = mkRun({to: 2, scene: {fps: 30, frames: 2, actors: [{...structuredClone(actor), present: [0, 2]}], props: []}}), v = verifyTrajectory('t4c', [stand(-1.5, 2), stand(1.5, 2)], run);
  assert.equal(v.ok, false); assert.match(v.fail, /camera path touches pillar|blocked by pillar|inside pillar/);
});
test('CLIPPING: a camera so close that the head leaves the safe frame is rejected; a normal one passes', () => {
  const run = mkRun(), tight = Array.from({length: 30}, () => ({pos: [0, .95, 1.0], look: [0, .85, 0], fov: 40})), ok = Array.from({length: 30}, () => stand(.9, 3.2));
  const v = verifyTrajectory('t4c', tight, run); assert.equal(v.ok, false); assert.match(v.fail, /outside safe frame|face/);
  assert.ok(verifyTrajectory('t4c', ok, run).ok);
});
test('CLIPPING: label footprints (title card) and orbit items are key points - a frame that cuts them is rejected', () => {
  const run = mkRun({set: 't4c0', visuals: [{id: 'card', visual: 'title_card'}], scene: {fps: 30, frames: 30, actors: [structuredClone(actor)], props: [{id: 'card', kind: 'paper', rest: [0, 1.5, -.4]}]}});
  const wide = Array.from({length: 30}, () => stand(.9, 4.4)), tight = Array.from({length: 30}, () => ({pos: [0, 1.0, 1.6], look: [0, 1.0, 0], fov: 40}));
  assert.ok(verifyTrajectory('t4c0', wide, run).ok); const v = verifyTrajectory('t4c0', tight, run); assert.equal(v.ok, false); assert.match(v.fail, /outside safe frame/);
  assert.ok(EXTENTS.title_card.hw > .4);
});
test('metaphor geometry is shared: orbit items never sit across the face (|x| >= 0.36) and the renderer uses the same function', () => {
  for (let f = 0; f < 120; f += 5) for (const it of orbitItems(f / 30, [0, 1, 0], f / 120)) assert.ok(Math.abs(it.pos[0]) >= .36 && it.pos[2] > 0);
  assert.match(fs.readFileSync('v58-phase4f/render/props4f.tsx', 'utf8'), /orbitItems\(f \/ 30/);
});

test('director: semantic features decide composition and movement (no story ids involved)', () => {
  const base = {env: 'family_kitchen/table', actors: 1, lead: 'x', handoff: false, travel: 0, objects: [], reveal: null, address: false, abstract: false, intensity: .3, seconds: 3, locationChange: false, emotionLead: 'sad'};
  assert.equal(direct({...base, address: true}).role, 'direct-address');
  assert.equal(direct({...base, travel: 1.2}).role, 'tracking-medium'); assert.equal(direct({...base, travel: 1.2}).move.kind, 'track');
  assert.equal(direct({...base, handoff: true, actors: 2}).role, 'two-shot');
  assert.equal(direct({...base, abstract: true, env: 'mind_space/default', intensity: .8}).role, 'tension-close');
  assert.equal(direct({...base, abstract: true, env: 'mind_space/default', travel: 1.5}).role, 'abstract-tracking');
  assert.equal(direct({...base, locationChange: true}).role, 'establishing');
  assert.equal(direct({...base, seconds: 1.2}).move.kind, 'hold');
  const split = direct({...base, handoff: true, actors: 2, seconds: 3}).split; assert.equal(split.role, 'reaction');
  assert.equal(direct({...base, reveal: 'wallet4b', seconds: 3}).split.role, 'insert');
  assert.equal(direct({...base, handoff: true, actors: 2, seconds: 1.5}).split, undefined, 'short beats must not be cut');
  const f = features({scene: {actors: [{id: 'p', path: [{x: 0, z: 0}], actions: [{type: 'give'}], emotions: [{e: 'sad'}]}, {id: 'q', path: [{x: 1, z: 0}], actions: [{type: 'receive'}], emotions: [{e: 'neutral'}]}]}, visuals: []}, 'sari_sari_store/default', null, 2);
  assert.equal(f.handoff, true); assert.equal(f.actors, 2); assert.equal(f.locationChange, true);
});

const OUT = 'out/v57-escape-debt-tl-tl-20261130-103720';
test('PIPELINE (Lito story): timing, coverage, no degraded shots, moving shots exist, deterministic', { skip: !fs.existsSync(OUT) }, async () => {
  const {build4f} = await import('../tools/story4f.mjs'), {fingerprint} = await import('../tools/qc4f.mjs');
  const a = await build4f(OUT), b = await build4f(OUT);
  assert.equal(fingerprint(a), fingerprint(b), 'two builds differ');
  const subs = a.subs; assert.equal(subs[0].start, 0); assert.equal(subs.at(-1).end, a.story.durationInFrames); subs.forEach((s, i) => i && assert.equal(s.start, subs[i - 1].end));
  assert.ok(subs.every(s => a.cam4f[s.id].c.length === s.end - s.start));
  const ev = new Set(a.reports.flatMap(r => r.narration.events)); assert.equal(ev.size, 23);
  assert.equal(Math.min(...a.reports.map(r => r.narration.wordRange[0])), 0); assert.equal(Math.max(...a.reports.map(r => r.narration.wordRange[1])), 130);
  assert.equal(a.reports.filter(r => r.status !== 'ok').length, 0);
  assert.ok(a.reports.filter(r => r.movement.moving).length >= 15);
  assert.ok(a.reports.every(r => r.movement.motivation && r.narration.phrase));
});
test('English: the same director runs on an English label set without touching timing', { skip: !fs.existsSync(OUT) }, async () => {
  const {build4f} = await import('../tools/story4f.mjs'), tl = await build4f(OUT), en = await build4f(OUT, {lang: 'en'});
  assert.deepEqual(tl.reports.map(r => [r.id, r.narration.startFrame, r.narration.endFrame, r.role]), en.reports.map(r => [r.id, r.narration.startFrame, r.narration.endFrame, r.role]));
});
