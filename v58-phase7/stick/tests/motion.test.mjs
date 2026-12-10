import test from 'node:test';
import assert from 'node:assert/strict';
import {performerScene} from '../motion.ts';
import {stateAt} from '../state.ts';
import {bake, poseAt} from '../../../v55/rig/performer55.ts';
import {ALLOWED} from '../scenes.mjs';

const scene = (over = {}) => ({say: 'x', place: 'home', time: 'day', action: 'idle', view: 'front', face: 'neutral', prop: null, camera: 'push-in', transition: 'cut', effects: [], card: null, split: null, from: 0, to: 90, words: [], ...over});
const run = t => {const b = bake(performerScene(t)); return {b, poses: Array.from({length: t.to - t.from}, (_, f) => poseAt(b, 'noa', f))};};
const numbers = (o, out = []) => {if (typeof o === 'number') out.push(o); else if (o && typeof o === 'object') for (const v of Object.values(o)) numbers(v, out); return out;};

test('walk-in starts off to the side and ends centred', () => {
  const {poses} = run(scene({action: 'walk-in', view: 'side'}));
  assert.ok(Math.abs(poses[0].root[0]) > 1, String(poses[0].root[0]));
  assert.ok(Math.abs(poses.at(-1).root[0]) < .15, String(poses.at(-1).root[0]));
});

test('walking lifts the feet', () => {
  const {poses} = run(scene({action: 'walk-across', view: 'side'}));
  const lifts = poses.map(p => p.feet.L.lift);
  assert.ok(lifts.some(v => v > 0) && lifts.some(v => v === 0));
});

test('every action works, long or very short', () => {
  for (const action of ALLOWED.action) for (const len of [90, 12, 1]) {
    const {b, poses} = run(scene({action, to: len, prop: ['hold', 'give', 'count'].includes(action) ? 'bill' : null}));
    assert.deepEqual(b.diagnostics, [], `${action} ${len}`);
    for (const p of poses) assert.ok(numbers({arms: p.arms, legs: p.legs, root: p.root}).every(Number.isFinite), `${action} ${len}`);
  }
});

test('an action visibly moves the arms', () => {
  const still = run(scene()).poses[45].arms.R.end;
  for (const action of ['point', 'jump', 'count', 'give']) {
    const hand = run(scene({action})).poses[45].arms.R.end;
    assert.ok(Math.hypot(hand.x - still.x, hand.y - still.y) > 20, action);
  }
});

test('state matches the scene list', () => {
  const video = {frames: 90, scenes: [
    scene({from: 0, to: 30, face: 'happy', place: 'work'}),
    scene({from: 30, to: 60, face: 'sad', place: 'store', view: 'back'}),
    scene({from: 60, to: 90, face: 'angry', place: 'mind', view: 'side', action: 'walk-across'}),
  ]};
  video.scenes.forEach((s, i) => {
    const st = stateAt(video, s.from + 15);
    assert.deepEqual([st.index, st.local, st.face, st.scene.place, st.view], [i, 15, s.face, s.place, s.view]);
  });
  assert.equal(stateAt(video, 500).index, 2);
});

test('Noa faces the way they walk', () => {
  for (const action of ['walk-in', 'walk-out', 'walk-across'])
    assert.equal(stateAt({frames: 90, scenes: [scene({action, view: 'side'})]}, 40).facing, 1, action);
});

test('the mouth moves only while words are spoken', () => {
  const video = {frames: 90, scenes: [scene({words: [{text: 'a', start: .5, end: 1.5}]})]};
  assert.equal(stateAt(video, 3).mouthOpen, 0);
  assert.ok([20, 21, 22, 23, 24].some(f => stateAt(video, f).mouthOpen > 0));
  assert.equal(stateAt(video, 75).mouthOpen, 0);
});
