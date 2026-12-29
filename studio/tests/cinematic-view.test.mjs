import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {applyView, VIEWS, MOVES} from '../cinematic/view.ts';
import {problems} from '../cinematic/format.ts';
import {fromV4} from '../cinematic/v4import.ts';

const read = f => JSON.parse(fs.readFileSync(new URL(f, import.meta.url), 'utf8'));
const scene = () => read('../cinematic/scenes/sample-champorado.json').scenes[1];
const base = {pos: [.05, 1.644, 4.95], look: [.05, 1, .35], fov: 38}, L = 285;
const at = (view, frame = 0, s = scene()) => applyView(base, {...s, view}, frame, 30, L);
const far = v => Math.hypot(...v.pos.map((n, i) => n - v.look[i]));
const near = (a, b, d = 1e-6) => assert.ok(Math.abs(a - b) < d, `${a} is not ${b}`);
const nums = v => [...v.pos, ...v.look, v.fov];

test('without settings the camera is exactly the one in the scene', () => {
  assert.equal(applyView(base, scene(), 40, 30, L), base);
  assert.deepEqual(at({view: 'video'}), base);
});
test('each view looks from its own side at the characters', () => {
  const v = Object.fromEntries(VIEWS.map(n => [n, at({view: n})]));
  assert.ok(v.front.pos[2] > v.front.look[2] + 1 && Math.abs(v.front.pos[0] - v.front.look[0]) < 1e-6);
  assert.ok(v.left.pos[0] < v.left.look[0] - 1);
  assert.ok(v.right.pos[0] > v.right.look[0] + 1);
  assert.ok(v.top.pos[1] - v.top.look[1] > 5 * Math.abs(v.top.pos[2] - v.top.look[2]));
  assert.ok(far(v.wide) > 1.8 * far(v.front));
});
test('left and right stay out of the walls, and never look at a flat drawing from its edge', () => {
  const angle = v => Math.atan2(v.pos[0] - v.look[0], v.pos[2] - v.look[2]) * 180 / Math.PI;
  for (const [view, side] of [['left', -1], ['right', 1]]) for (const focus of [undefined, 'migo', 'tatay']) {
    const s = scene(), v = at({view, focus}), a = angle(v) * Math.PI / 180;
    assert.ok(side * angle(v) >= 15, `${view} ${focus} is only ${angle(v)} degrees`);
    const inside = v.pos[2] <= 2.4;
    if (inside) assert.ok(Math.abs(v.pos[0]) < 1.85, `${view} ${focus}: the camera is in the wall`);
    // the line from the camera to both sides of every character it shows: the walls are at x = 2.1 and end at z = 2.3
    for (const p of s.actors.filter(p => !focus || p.id === focus)) for (const edge of [-.35, .35]) {
      const [x, z] = [p.at[0] + edge * p.size, p.at[2]], crossing = x + (v.pos[0] - x) * (2.3 - z) / (v.pos[2] - z);
      assert.ok(inside || Math.abs(crossing) < 2.1, `${view} ${focus}: a wall hides ${p.id}`);
    }
    const [p, q] = s.actors, apart = Math.abs((p.at[0] - q.at[0]) * Math.cos(a) - (p.at[2] - q.at[2]) * Math.sin(a));
    if (!focus) assert.ok(apart > .33, `${view}: one stands behind the other (${apart})`);
  }
  for (const s of fromV4(read('../../../noa-engine/src/episode.json')).scenes) for (const [view, side] of [['left', -1], ['right', 1]]) {
    const a = side * angle(at({view}, 0, s));
    assert.ok(a >= 25 && a <= 40, `${s.id} ${a}`);
  }
  const plaza = read('../cinematic/scenes/sample-champorado.json').scenes[2];
  assert.ok(angle(at({view: 'right'}, 0, plaza)) >= 50);
});
test('distance, turn, height, lens and target do what they say', () => {
  near(far(at({view: 'video', distance: 2})), 2 * far(base));
  const turned = at({view: 'video', turn: 90});
  near(far(turned), far(base)); assert.ok(turned.pos[0] > 4); near(turned.pos[1], base.pos[1]);
  assert.ok(at({view: 'video', tilt: 30}).pos[1] > base.pos[1] + 1);
  assert.equal(at({view: 'video', fov: 60}).fov, 60);
  const moved = at({view: 'video', shift: [1, .5, -1]});
  moved.pos.forEach((n, i) => near(n - base.pos[i], [1, .5, -1][i])); moved.look.forEach((n, i) => near(n - base.look[i], [1, .5, -1][i]));
});
test('looking at one character centres it, and follows it when it walks', () => {
  const s = scene(), migo = s.actors.find(a => a.id === 'migo');
  near(at({view: 'video', focus: 'migo'}).look[0], migo.at[0]);
  migo.to = [2, 0, 1]; migo.arrive = 100;
  near(at({view: 'front', focus: 'migo'}, 100, s).look[0], 2);
});
test('the camera never goes under the floor or over the top', () => {
  for (const view of VIEWS) for (const tilt of [-90, -30, 80, 90]) for (const distance of [.3, 3]) {
    const v = at({view, tilt, distance});
    assert.ok(nums(v).every(Number.isFinite) && v.pos[1] >= .05, `${view} ${tilt} ${distance}`);
    assert.ok(Math.hypot(v.pos[0] - v.look[0], v.pos[2] - v.look[2]) > .01, 'straight down would flip the picture');
  }
});
test('movements start from the chosen view, move, and hold still when asked', () => {
  assert.deepEqual(at({view: 'front', move: 'still', strength: 100}, 200), at({view: 'front'}));
  for (const move of MOVES.filter(m => m !== 'still')) {
    const a = at({view: 'front', move, strength: 50}, 0), b = at({view: 'front', move, strength: 50}, L - 1);
    nums(a).forEach((n, i) => near(n, nums(at({view: 'front'}))[i], 1e-6));
    assert.ok(nums(b).some((n, i) => Math.abs(n - nums(a)[i]) > .1), move);
    // no jumps from one frame to the next: steady movement does not make people dizzy
    for (let f = 1; f < L; f++) assert.ok(Math.hypot(...at({view: 'front', move, strength: 50}, f).pos.map((n, i) => n - at({view: 'front', move, strength: 50}, f - 1).pos[i])) < .12, `${move} ${f}`);
  }
  assert.ok(far(at({view: 'front', move: 'push', strength: 50}, L - 1)) < far(at({view: 'front'})));
  assert.ok(far(at({view: 'front', move: 'pull', strength: 50}, L - 1)) > far(at({view: 'front'})));
});
test('a scene with nobody in it, and every V4 scene, can be viewed from every side', () => {
  const empty = {...scene(), actors: []};
  for (const s of [empty, ...fromV4(read('../../../noa-engine/src/episode.json')).scenes]) for (const view of VIEWS) assert.ok(nums(at({view}, 0, s)).every(Number.isFinite));
});
test('wrong camera and light settings are refused', () => {
  const broken = (change, says) => {const d = read('../cinematic/scenes/sample-champorado.json'); change(d.scenes[0]); assert.match(problems(d).join('\n'), says);};
  const right = read('../cinematic/scenes/sample-champorado.json');
  right.scenes[0].view = {view: 'left', focus: 'migo', shift: [0, 1, 0], distance: 1.5, turn: 20, tilt: 5, fov: 50, move: 'orbit', strength: 40};
  right.scenes[0].light = {preset: 'workshop', main: 1.5, ambient: 0, shadows: .5};
  assert.deepEqual(problems(right), []);
  broken(s => {s.view = {view: 'under'};}, /view called "under"/);
  broken(s => {s.view = {view: 'front', move: 'spin'};}, /movement called "spin"/);
  broken(s => {s.view = {view: 'front', focus: 'batman'};}, /batman/);
  broken(s => {s.view = {view: 'front', distance: 0};}, /distance/);
  broken(s => {s.view = {view: 'front', fov: 170};}, /fov/);
  broken(s => {s.view = {view: 'front', shift: [1, 2]};}, /shift/);
  broken(s => {s.light.main = -1;}, /main/);
  broken(s => {s.light.shadows = 2;}, /shadows/);
});
