// V5.1 tests: eight camera families (geometry), finite values, smoothness and speed limits, short shots, edge cases,
// deterministic story-aware selection, safety QC (reduce / fallback with reasons), framing + caption safety on the
// renderer's own projection, continuity, unsupported input, legacy = V5 (no regression), preservation.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import {spawnSync} from 'node:child_process';
import {fileURLToPath} from 'node:url';
import {directCamera51, baseFraming, cappedIntensity, progress, smooth, yawPitch, vec, LIMITS, FAMILIES, FOV} from '../rig/camera51.ts';
import type {CamMove, Family, V3} from '../rig/camera51.ts';
import {directCamera} from '../../m6/rig/camera.ts';
import {frameState} from '../../m6/rig/sceneState.ts';
import {frameState51} from '../rig/sceneState51.ts';
import {selectCameras, parseCameraArg, features, score} from '../rig/select51.ts';
import {planQC, checkMove, verifyFraming} from '../qc/plan51.ts';
import {planQC as planQC7} from '../../m7/qc/plan7.ts';
import {faces, frameViolations} from '../qc/framing51.ts';
import {selectHook7} from '../../m7/rig/hook7.ts';
import {bandsAtVideo} from '../../m6/rig/hook6.ts';
import {musicSegments, pickMusicStart, quietRun, ambienceBeds, MUSIC_SILENCE} from '../rig/music51.ts';
import {envelope} from '../render51.mjs';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const V51 = path.resolve(HERE, '..'), ROOT = path.resolve(V51, '..');
const SRC = path.join(ROOT, 'out', 'm7-unpaid-fee-20261126-200033', 'story.json');
const STORY = JSON.parse(fs.readFileSync(SRC, 'utf8'));
const STAGED = JSON.parse(fs.readFileSync(path.join(ROOT, 'm4', 'data', 'stories.json'), 'utf8'));
const hookOf = (s: any) => selectHook7({story: s.id, sentences: s.sentences, words: s.words, names: s.names, planShots: s.planShots, clipShots: s.shots, clipFrames: s.durationInFrames, narrationEnd: s.narration.endFrame}, []);

// ------------------------------------------------------------------ synthetic camera geometry
const T: V3 = [0, 1.5, 0];
const shotOf = (size = 'MS', angle = 'eye', screenPos = 'center', move = 'static') => ({camera: {size, angle, move, subject: 'x', screenPos}});
const mv = (family: Family, o: Partial<CamMove> = {}): CamMove => ({family, dir: 1, intensity: 1, window: [0, 1], source: 'override', reasons: [], ...o});
const path51 = (family: Family, o: Partial<CamMove> = {}, seconds = 4, n = 121, sh = shotOf(), from?: V3) =>
  Array.from({length: n}, (_, i) => directCamera51(sh, i / (n - 1), T, null, undefined, {}, mv(family, o), seconds, from));
const dist = (a: V3, b: V3) => vec.len(vec.sub(a, b));
const dirOf = (c: {pos: V3; look: V3}) => vec.norm(vec.sub(c.look, c.pos));
const close = (a: number, b: number, eps = 1e-6, msg = '') => assert.ok(Math.abs(a - b) <= eps, `${msg} ${a} vs ${b}`);
const base = baseFraming(shotOf(), T), D0 = dist(base.look, base.pos);

test('dolly in: physical translation toward the subject along the view axis, fixed field of view (not a zoom)', () => {
  const p = path51('dolly-in');
  for (const c of p) {assert.equal(c.fov, FOV); assert.deepEqual(c.look, base.look); const d = dirOf(c), d0 = dirOf(base); for (let k = 0; k < 3; k++) close(d[k], d0[k], 1e-9, 'direction');}
  for (let i = 1; i < p.length; i++) assert.ok(dist(p[i].pos, T) <= dist(p[i - 1].pos, T) + 1e-12, 'distance never grows');
  close(dist(p[0].pos, base.look), D0 * 1.14, 1e-9, 'start'); close(dist(p.at(-1)!.pos, base.look), D0 * .90, 1e-9, 'end');
  // a focal-length zoom changes ONLY the fov (renderer zoom), a dolly changes ONLY the position
  const zoomCam = {...directCamera51(shotOf(), .5, T, null, undefined, {}, mv('hold')), fov: FOV / 1.2};
  assert.deepEqual(zoomCam.pos, base.pos); assert.notEqual(zoomCam.fov, p[60].fov);
});
test('dolly out: physical translation away, monotonic, fixed field of view', () => {
  const p = path51('dolly-out');
  for (let i = 1; i < p.length; i++) assert.ok(dist(p[i].pos, T) >= dist(p[i - 1].pos, T) - 1e-12);
  close(dist(p[0].pos, base.look), D0 * .92, 1e-9); close(dist(p.at(-1)!.pos, base.look), D0 * 1.18, 1e-9);
  assert.ok(p.every(c => c.fov === FOV));
});
test('truck: lateral translation along the camera right vector, orientation constant, direction follows dir', () => {
  for (const dir of [1, -1] as const) {
    const p = path51('truck', {dir}), d0 = dirOf(p[0]);
    for (const c of p) {const d = dirOf(c); for (let k = 0; k < 3; k++) close(d[k], d0[k], 1e-9); close(c.pos[1], base.pos[1], 1e-9); close(c.pos[2], base.pos[2], 1e-9);}
    const travel = p.at(-1)!.pos[0] - p[0].pos[0];
    close(travel, dir * .24 * base.width, 1e-9, 'travel');
  }
});
test('pan: fixed position, horizontal rotation only, ends on the subject, angle capped', () => {
  const p = path51('pan', {dir: -1});
  for (const c of p) {assert.deepEqual(c.pos, base.pos); close(yawPitch(c).pitch, yawPitch(base as never).pitch, 1e-9, 'pitch');}
  const y0 = yawPitch(p[0]).yaw, y1 = yawPitch(p.at(-1)!).yaw, yb = yawPitch(base as never).yaw;
  close(y1, yb, 1e-9, 'ends on subject'); close(Math.abs(y0 - yb) * 180 / Math.PI, 10, 1e-6, 'sweep');
  assert.ok(y0 < yb, 'dir -1 starts on the left');
  // a far `from` point never lengthens the sweep beyond the family amplitude / cap
  const far = path51('pan', {intensity: 1.5}, 6, 61, shotOf(), [-9, 1.5, 0]);
  assert.ok(Math.abs(yawPitch(far[0]).yaw - yb) * 180 / Math.PI <= LIMITS.panMax + 1e-9);
});
test('tilt: fixed position, vertical rotation only, ends on the subject, angle capped', () => {
  const p = path51('tilt', {dir: -1});
  for (const c of p) {assert.deepEqual(c.pos, base.pos); close(yawPitch(c).yaw, yawPitch(base as never).yaw, 1e-9, 'yaw');}
  close(yawPitch(p.at(-1)!).pitch, yawPitch(base as never).pitch, 1e-9);
  close((yawPitch(base as never).pitch - yawPitch(p[0]).pitch) * 180 / Math.PI, 9, 1e-6, 'starts 9 deg low');
  const fromHead = path51('tilt', {}, 4, 61, shotOf(), [0, 2.4, 0]);
  assert.ok(yawPitch(fromHead[0]).pitch > yawPitch(base as never).pitch, 'from a higher point it starts looking up');
});
test('pedestal: vertical translation of camera and aim together, orientation constant', () => {
  const p = path51('pedestal');
  for (const c of p) {close(c.pos[0], base.pos[0]); close(c.pos[2], base.pos[2]); close(c.look[1] - c.pos[1], base.look[1] - base.pos[1], 1e-9);}
  close(p.at(-1)!.pos[1] - p[0].pos[1], .16 * D0 * 2 * Math.tan(FOV / 2 * Math.PI / 180), 1e-9);
});
test('arc: constant radius and height around the subject, aim locked, bounded sweep', () => {
  const p = path51('arc', {intensity: 1.5}, 10);
  const R = Math.hypot(base.pos[0] - base.look[0], base.pos[2] - base.look[2]);
  for (const c of p) {close(Math.hypot(c.pos[0] - c.look[0], c.pos[2] - c.look[2]), R, 1e-9, 'radius'); close(c.pos[1], base.pos[1], 1e-9, 'height'); assert.deepEqual(c.look, base.look);}
  const az = (c: {pos: V3}) => Math.atan2(c.pos[0] - T[0], c.pos[2] - T[2]);
  const sweep = Math.abs(az(p.at(-1)!) - az(p[0]));
  assert.ok(sweep <= 2 * LIMITS.arcMax + 1e-9 && sweep > .1, `sweep ${sweep}`);
  assert.ok(Math.abs(az(p[0])) * 180 / Math.PI < 25 && Math.abs(az(p.at(-1)!)) * 180 / Math.PI < 25, 'never shows a flat character side-on');
});
test('crane: combined vertical and horizontal sweep with the aim locked on the subject', () => {
  const up = path51('crane'), down = path51('crane', {dir: -1});
  for (const c of up) assert.deepEqual(c.look, base.look);
  assert.ok(up.at(-1)!.pos[1] - up[0].pos[1] > .2, 'rises'); assert.ok(down.at(-1)!.pos[1] < down[0].pos[1], 'descends');
  assert.ok(Math.abs(up.at(-1)!.pos[0] - up[0].pos[0]) > .1, 'swings sideways');
  assert.ok(yawPitch(up.at(-1)!).pitch < yawPitch(up[0]).pitch, 'looks further down as it rises');
});
test('hold and legacy: hold is static; legacy reproduces the V5 (M6) director exactly for every move', () => {
  assert.ok(path51('hold').every(c => c.pos.join() === base.pos.join() && c.look.join() === base.look.join()));
  for (const move of ['static', 'push-in', 'pull-out', 'track', 'orbit', 'pan', 'reveal']) for (const u of [0, .3, .77, 1]) {
    const sh = shotOf('MCU', 'low', 'left-third', move), chest: V3 = [.4, 1.1, .2], from: V3 = [-1, 1.2, 0];
    const a = directCamera(sh, u, T, chest, from, {lookDx: .1, distScale: 1.2}), b = directCamera51(sh, u, T, chest, from, {lookDx: .1, distScale: 1.2}, mv('legacy'));
    assert.deepEqual([a.pos, a.look, a.fov], [b.pos, b.look, b.fov], `${move} ${u}`);
  }
});

// ------------------------------------------------------------------ finite values, smoothness, limits, short shots
test('all families: finite values for every size, angle, direction, intensity and edge input', () => {
  for (const fam of [...FAMILIES, 'hold'] as Family[]) for (const size of ['EWS', 'WS', 'MS', 'MCU', 'CU', 'INSERT', 'UNKNOWN']) for (const angle of ['eye', 'high', 'low'])
    for (const I of [0, .5, 1, 1.5, 9]) for (const dir of [1, -1] as const) for (const u of [-.2, 0, .5, 1, 1.3]) for (const secs of [0, .5, 3, 30]) {
      const c = directCamera51(shotOf(size, angle), u, [0, .3, 0], null, undefined, {distScale: 1.5}, mv(fam, {intensity: I, dir, window: [.2, .2]}), secs, [0, .3, 0]);
      assert.ok([...c.pos, ...c.look, c.fov].every(Number.isFinite), `${fam} ${size} ${angle} ${I} ${u} ${secs}`);
    }
});
test('smoothness: zero velocity at both ends, bounded peak speed and acceleration (translation and rotation)', () => {
  assert.equal(smooth(0), 0); assert.equal(smooth(1), 1); assert.equal(smooth(-1), 0); assert.equal(smooth(2), 1);
  for (const fam of FAMILIES) for (const secs of [1.2, 2.5, 6]) {
    const n = Math.round(secs * 30) + 1, p = path51(fam, {intensity: 1.5}, secs, n);
    const lin = (i: number) => dist(p[i].pos, p[i - 1].pos) * 30, ang = (i: number) => Math.acos(Math.max(-1, Math.min(1, vec.dot(dirOf(p[i]), dirOf(p[i - 1]))))) * 30;
    assert.ok(lin(1) < .02 * D0 && lin(n - 1) < .02 * D0, `${fam} ${secs}s starts/stops softly`);
    let vmax = 0, wmax = 0, amax = 0;
    for (let i = 1; i < n; i++) {vmax = Math.max(vmax, lin(i)); wmax = Math.max(wmax, ang(i)); if (i > 1) amax = Math.max(amax, Math.abs(lin(i) - lin(i - 1)) * 30);}
    const isLin = ['dolly-in', 'dolly-out', 'truck', 'pedestal', 'crane'].includes(fam);
    if (isLin) {assert.ok(vmax <= LIMITS.linSpeed * D0 * 1.02, `${fam} ${secs}s speed ${vmax}`); assert.ok(amax <= LIMITS.linAccel * D0 * 1.05, `${fam} ${secs}s accel ${amax}`);}
    if (fam === 'pan' || fam === 'tilt') assert.ok(wmax <= LIMITS.angSpeed * Math.PI / 180 * 1.02, `${fam} ${secs}s angular ${wmax}`);
    if (fam === 'arc') {const az = (c: {pos: V3}) => Math.atan2(c.pos[0] - T[0], c.pos[2] - T[2]); let w = 0; for (let i = 1; i < n; i++) w = Math.max(w, Math.abs(az(p[i]) - az(p[i - 1])) * 30); assert.ok(w <= LIMITS.angSpeed * Math.PI / 180 * 1.02, `arc ${secs}s ${w}`);}
  }
});
test('short shots: below the minimum length every family degrades to a hold; caps shrink long moves on short shots', () => {
  for (const fam of FAMILIES) {
    assert.equal(cappedIntensity(mv(fam), .8, D0).intensity, 0);
    const p = path51(fam, {}, .8, 25);
    assert.ok(p.every(c => c.pos.join() === base.pos.join() && c.look.join() === base.look.join()), fam);
    assert.ok(cappedIntensity(mv(fam, {intensity: 1.5}), 1.2, D0).intensity < 1.5, `${fam} capped on a 1.2 s shot`);
    assert.equal(cappedIntensity(mv(fam, {intensity: .5}), 30, D0).intensity, .5, `${fam} untouched on a long shot`);
  }
  assert.equal(progress({window: [.2, .6]}, .1), 0); assert.equal(progress({window: [.2, .6]}, .9), 1);
});

// ------------------------------------------------------------------ story-aware selection
test('selection: deterministic, story-aware preferences, no consecutive repeats, not every shot moves', () => {
  const a = selectCameras(STORY), b = selectCameras(STORY);
  assert.equal(JSON.stringify(a), JSON.stringify(b));
  const fam = Object.fromEntries(a.map(x => [x.shot, x.move.family]));
  assert.equal(fam.P01, 'dolly-in', 'hook: controlled dolly-in');
  assert.equal(fam.P03, 'truck', 'walking: truck');
  assert.equal(fam.P06, 'dolly-out', '"nobody called her back": loneliness');
  assert.ok(['pan', 'crane'].includes(fam.P07), 'establishing a new location');
  assert.ok(['tilt', 'pan'].includes(fam.P08), 'sign reveal');
  assert.ok(['hold', 'crane'].includes(fam.P10), 'ending');
  assert.equal(fam.P02, 'hold', 'hand-object interaction (counting coins) protected');
  for (let i = 1; i < a.length; i++) if (a[i].move.family !== 'hold') assert.notEqual(a[i].move.family, a[i - 1].move.family, `${a[i].shot} repeats`);
  assert.ok(a.some(x => x.move.family === 'hold') && a.some(x => x.move.family !== 'hold'));
  // truck follows the screen direction of the walk
  const t = a.find(x => x.shot === 'P03')!; assert.equal(t.move.dir, t.features.walkDir);
  for (const s of STAGED) assert.equal(JSON.stringify(selectCameras(s)), JSON.stringify(selectCameras(s)), s.id);
});
test('selection: repeat penalty and preferences are scores, not fixed mappings', () => {
  const F = features(STORY, 0);
  const fresh = score(F, []).find(c => c.family === 'dolly-in')!.score, again = score(F, ['dolly-in']).find(c => c.family === 'dolly-in')!.score;
  assert.ok(again < fresh - .3);
  assert.ok(score({...F, hook: false, emotional: false}, []).find(c => c.family === 'dolly-in')!.score < fresh);
  const tiny = score({...F, seconds: .6}, []); assert.equal(tiny[0].family, 'hold', 'sub-second shot can only hold');
});
test('overrides and unsupported camera input', () => {
  const ids = STORY.shots.map((s: any) => s.id);
  const ok = parseCameraArg('P02:arc@0.8,P05:hold', ids);
  assert.deepEqual(ok.errors, []); assert.deepEqual(ok.overrides.P02, {family: 'arc', intensity: .8});
  const sel = selectCameras(STORY, {overrides: ok.overrides});
  assert.equal(sel.find(x => x.shot === 'P02')!.move.family, 'arc'); assert.equal(sel.find(x => x.shot === 'P02')!.move.source, 'override');
  assert.equal(parseCameraArg('legacy', ids).mode, 'legacy'); assert.equal(parseCameraArg('hold', ids).mode, 'hold');
  for (const bad of ['P02:zoom', 'P99:pan', 'P02:pan@7', 'P02', 'P02:pan@x']) assert.ok(parseCameraArg(bad, ids).errors.length, bad);
  assert.ok(selectCameras(STORY, {mode: 'legacy'}).every(x => x.move.family === 'legacy'));
  // the separate entrypoint rejects bad camera options before any output folder is created
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'v51in-')), f = path.join(tmp, 'story.txt');
  fs.writeFileSync(f, fs.readFileSync(path.join(ROOT, 'm7', 'input', 'unpaid-fee.txt')));
  const before = fs.readdirSync(path.join(ROOT, 'out')).length;
  for (const [a, re] of [['--camera=P01:zoom', /unknown camera family/], ['--camera=P01:pan@9', /intensity/], ['--camera-intensity=4', /camera-intensity/], ['--voice-wav=x.wav', /together/]] as const) {
    const r = spawnSync(process.execPath, [path.join(V51, 'produce51.mjs'), f, a], {encoding: 'utf8'});
    assert.equal(r.status, 2, `${a}: ${r.stdout}${r.stderr}`); assert.match(r.stdout + r.stderr, re);
  }
  const md = path.join(tmp, 'story.md'); fs.writeFileSync(md, 'x'.repeat(100));
  assert.equal(spawnSync(process.execPath, [path.join(V51, 'produce51.mjs'), md], {encoding: 'utf8'}).status, 2, 'M7 input validation preserved');
  assert.equal(fs.readdirSync(path.join(ROOT, 'out')).length, before, 'no output folder for rejected input');
});

// ------------------------------------------------------------------ QC on the renderer's projection, safety, fallback
test('QC and renderer share one projection: framing QC camera == renderer scene-state camera on every frame', () => {
  const sel = selectCameras(STORY), st = {...STORY, camera51: Object.fromEntries(sel.map(x => [x.shot, x.move]))};
  for (let f = 0; f < st.durationInFrames; f += 3) assert.deepEqual(faces(st, f, {}).cam, frameState51(st, f).cam, `f${f}`);
  const src = fs.readFileSync(path.join(V51, 'render', 'Scene51.tsx'), 'utf8');
  assert.match(src, /import \{frameState51 as frameState[^}]*\} from '\.\.\/rig\/sceneState51\.ts'/);
  assert.match(src, /const st = frameState\(story, frame, c\)/);
  assert.match(fs.readFileSync(path.join(V51, 'qc', 'framing51.ts'), 'utf8'), /import \{frameState51 as frameState\} from '\.\.\/rig\/sceneState51\.ts'/);
});
test('safety QC: accepted moves are never worse than a hold; unsafe moves are reduced or fall back with a reason', () => {
  const hook = hookOf(STORY);
  const sel = selectCameras(STORY), q = planQC({...STORY, camera51: Object.fromEntries(sel.map(x => [x.shot, x.move]))}, hook);
  for (const d of q.cameraDecisions) {
    const last = d.attempts.find(a => a.accepted);
    if (last) {assert.ok(last.cost <= d.hold.cost + 1e-9 && last.errors <= d.hold.errors && last.interactionOff <= d.hold.interactionOff && last.orderFlips === 0, d.shot);}
    assert.ok(d.reason.length > 0, `${d.shot} has a reason`);
  }
  assert.ok(!q.findings.some(f => f.level === 'error'), q.findings.filter(f => f.level === 'error').map(f => f.detail).join('; '));
  const bandsAt = (sf: number) => bandsAtVideo(hook, STORY.words, sf + hook.offset);
  // known unsafe request: crane x1.5 in the kitchen rises until the top edge of the open-topped back wall shows -> reduced / fallback, with the reason
  const kitchen = STORY.shots.find((s: any) => s.location.id === 'family_kitchen');
  const r = checkMove(STORY, kitchen.id, {family: 'crane', dir: 1, intensity: 1.5, window: [0, 1], source: 'override', reasons: []}, bandsAt);
  assert.notEqual(r.decision.outcome, 'accepted'); assert.match(r.decision.reason, /camera-envelope|set-edge/);
  assert.ok(r.decision.final.family === 'hold' || r.decision.final.intensity < 1.5);
  // a sub-second shot cannot move at all: fallback to hold with the reason
  const short = {...STORY, shots: STORY.shots.map((s: any, i: number) => i === 0 ? {...s, endFrame: s.startFrame + 24} : i === 1 ? {...s, startFrame: STORY.shots[0].startFrame + 24} : s)};
  const fb = checkMove(short, 'P01', {family: 'dolly-in', dir: 1, intensity: 1, window: [0, 1], source: 'override', reasons: []}, bandsAt);
  assert.equal(fb.decision.outcome, 'fallback'); assert.equal(fb.decision.final.family, 'hold'); assert.match(fb.decision.reason, /0\.80 s < 1 s/);
});
test('framing and caption safety: with the final plan no face or sign sits under captions / banner / CTA on any frame', () => {
  const hook = hookOf(STORY);
  const sel = selectCameras(STORY), q = planQC({...STORY, camera51: Object.fromEntries(sel.map(x => [x.shot, x.move]))}, hook);
  const bad = verifyFraming({...STORY, camera51: q.camera51}, hook, q.corrections).filter(x => /under-text|camera-inside|subject-offscreen|camera-envelope|near-plane/.test(x));
  // set-edge (top of an open-topped wall in frame) is a warning; it is allowed only where the static hold has it too
  for (const d of q.cameraDecisions) assert.ok(d.attempts.every(a => !a.accepted || a.cost <= d.hold.cost + 1e-9), d.shot);
  assert.deepEqual(bad, []);
});
test('QC detects camera geometry problems on the same projection (envelope, near plane, inside a character)', () => {
  const s = STORY.shots.find((x: any) => x.location.id === 'family_kitchen'), f = s.startFrame + 5;
  const st = {...STORY, camera51: {[s.id]: mv('pedestal', {dir: -1})}};
  const kinds = (c: any, m?: CamMove) => frameViolations(st, f, c, [], 1, m).map(v => v.kind);
  assert.ok(kinds({lookDy: -3}).includes('camera-envelope'), 'below the floor');
  assert.ok(kinds({distScale: .05}).some(k => k === 'camera-inside' || k === 'near-plane'), 'pressed against the subject');
});
test('furniture occlusion regression: the counter top slab hides the clerk mouth on a low crane (missed before the V5.1 margin)', () => {
  // found by inspecting the first demo contact sheet: crane dir -1 on the office shot, camera ends 0.43 m high
  const s = STORY.shots.find((x: any) => x.location.id === 'gov_office' && x.camera.subject === 'clerk') ?? STORY.shots.find((x: any) => x.id === 'P04');
  const st = {...STORY, camera51: {[s.id]: mv('crane', {dir: -1})}};
  const kinds = frameViolations(st, s.endFrame - 1, {distScale: 1, lookDy: .113, lookDx: 0}, [], 1).filter(v => v.kind === 'face-occluded');
  assert.ok(kinds.some(v => v.actor === 'clerk'), 'clerk mouth hidden by the counter');
});
test('continuity: auto camera plans keep screen direction and introduce no continuity errors (several stories)', () => {
  for (const s of [STORY, ...STAGED.slice(0, 2)]) {
    const hook = hookOf(s), sel = selectCameras(s), q = planQC({...s, camera51: Object.fromEntries(sel.map(x => [x.shot, x.move]))}, hook);
    const legacy = planQC7(s, hook);
    const errs = q.findings.filter(f => f.level === 'error' && !/lighting/.test(f.check));
    assert.deepEqual(errs.map(e => `${e.check} ${e.at} ${e.detail}`), [], s.id);
    const dirs = (fs2: any[]) => fs2.filter(f => f.check === 'screen direction').length;
    assert.ok(dirs(q.findings) <= dirs(legacy.findings), `${s.id}: no new screen-direction swaps`);
  }
});

// ------------------------------------------------------------------ no regression: legacy == V5
test('legacy camera mode reproduces V5 exactly: same camera on every frame and the same framing corrections as M7 QC', () => {
  for (const S of [STORY, STAGED[0]]) {
    const st = {...S, camera51: Object.fromEntries(S.shots.map((s: any) => [s.id, mv('legacy')]))};
    for (let f = 0; f < S.durationInFrames; f++) {const a = frameState(S, f).cam, b = frameState51(st, f).cam; assert.deepEqual([a.pos, a.look, a.fov], [b.pos, b.look, b.fov], `${S.id} f${f}`);}
    const hook = hookOf(S), q7 = planQC7(S, hook), q51 = planQC(st, hook);
    assert.deepEqual(q51.corrections, q7.corrections, S.id);
  }
});
test('preservation: make-video-v5.cmd, M0-M7 sources and outputs, V4 voice profile are unchanged since the V5.1 baseline', () => {
  const r = spawnSync(process.execPath, [path.join(V51, 'tools', 'hashcheck.mjs')], {encoding: 'utf8'});
  assert.equal(r.status, 0, r.stdout + r.stderr);
});

// ------------------------------------------------------------------ music start shift
test('music segments: contiguous, cover the whole bed span, start inside the track, then whole tracks', () => {
  for (const [offset, total, L, start] of [[18, 1178, 576, 0], [18, 1178, 576, 300], [0, 100, 576, 560], [30, 30, 576, 10], [5, 2000, 576, 575]]) {
    const seg = musicSegments(offset, total, L, start);
    let f = offset;
    for (const [i, m] of seg.entries()) {assert.equal(m.from, f); assert.ok(m.len > 0 && m.startFrom + m.len <= L); assert.equal(m.startFrom, i === 0 ? start % L : 0); f += m.len;}
    assert.equal(f, Math.max(offset, total));
  }
});
test('music start: keeps 0 when the bed is safe, shifts a quiet hole away from uncovered time, deterministic', () => {
  const L = 576, loud = Array.from({length: 1920}, () => 3000);
  const w = {offset: 18, total: 1178, outroFrom: 1104, words: STORY.words, narrationEnd: STORY.narration.endFrame, beds: ambienceBeds(STORY)};
  assert.equal(pickMusicStart(loud, L, w).start, 0);
  const holey = loud.map((v, k) => k >= 1630 && k < 1670 ? 5 : v);     // 0.4 s near-silent at 16.3-16.7 s of the bed
  const a = pickMusicStart(holey, L, w), b = pickMusicStart(holey, L, w);
  assert.deepEqual(a, b);
  assert.ok(quietRun(holey, L, 0, w).run >= MUSIC_SILENCE.maxRunS, 'start 0 puts the hole on uncovered time');
  assert.ok(a.start > 0 && a.longestQuietS < MUSIC_SILENCE.maxRunS, JSON.stringify(a.tried.slice(0, 4)));
});
test('music start: the real music_tense bed on the failing unpaid-fee timing gets a safe start', () => {
  const env = envelope(path.join(V51, 'public', 'm5audio', 'music_tense.wav'));
  const rep = JSON.parse(fs.readFileSync(path.join(ROOT, 'out', 'v51-unpaid-fee-20261127-030440', 'report.json'), 'utf8')).qc.hook;
  const w = {offset: Math.round(rep.offsetSeconds * 30), total: rep.outro.to, outroFrom: rep.outro.from, words: STORY.words, narrationEnd: STORY.narration.endFrame, beds: ambienceBeds(STORY)};
  assert.ok(quietRun(env, 576, 0, w).run >= MUSIC_SILENCE.maxRunS, 'the M7 bed position reproduces the measured failure');
  const p = pickMusicStart(env, 576, w);
  assert.ok(p.start > 0 && p.longestQuietS < MUSIC_SILENCE.maxRunS, p.why);
});
