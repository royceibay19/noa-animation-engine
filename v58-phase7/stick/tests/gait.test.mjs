import test from 'node:test';
import assert from 'node:assert/strict';
import {gaitPose, CYCLE, GROUND, BONE} from '../gait.ts';
import {noaSvg} from '../noa.ts';
import {stateAt} from '../state.ts';

const steps = Array.from({length: 200}, (_, i) => i / 100);   // two full walking cycles
const dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);

test('a planted foot stays where it is while the body moves over it', () => {
  for (const facing of [1, -1]) for (const side of ['L', 'R']) {
    let planted = null;
    for (const u of steps) {
      const p = gaitPose(u, facing), foot = p.legs[side].end, onGround = Math.abs(foot.y + p.xf.dy - GROUND) < .01;
      const world = foot.x + facing * u * CYCLE;
      if (onGround && planted !== null) assert.ok(Math.abs(world - planted) < .5, `slid ${(world - planted).toFixed(1)} at ${u}`);
      planted = onGround ? planted ?? world : null;
    }
  }
});

test('knees bend only forward, and do bend when the foot swings', () => {
  for (const facing of [1, -1]) {
    let most = 0;
    for (const u of steps) for (const side of ['L', 'R']) {
      const {root, joint, end} = gaitPose(u, facing).legs[side];
      const forward = (joint.x - (root.x + end.x) / 2) * facing;
      assert.ok(forward > -.01, `knee bends backward at ${u}`);
      most = Math.max(most, forward);
    }
    assert.ok(most > 20, String(most));
  }
});

test('legs never stretch and feet never go through the ground', () => {
  for (const u of steps) for (const side of ['L', 'R']) {
    const p = gaitPose(u, 1), {root, joint, end} = p.legs[side];
    assert.ok(Math.abs(dist(root, joint) - BONE) < 1.5, `thigh ${dist(root, joint)} at ${u}`);
    assert.ok(Math.abs(dist(joint, end) - BONE) < 1.5, `shin ${dist(joint, end)} at ${u}`);
    assert.ok(end.y + p.xf.dy <= GROUND + .01);
  }
});

test('one foot is always on the ground and arms swing against the legs', () => {
  for (const u of steps) {
    const p = gaitPose(u, 1);
    assert.ok(['L', 'R'].some(s => Math.abs(p.legs[s].end.y + p.xf.dy - GROUND) < .01), String(u));
    const legLead = p.legs.L.end.x - p.legs.L.root.x, armLead = p.arms.L.end.x - p.arms.L.root.x;
    if (Math.abs(legLead) > 30) assert.ok(legLead * armLead < 0, `same-side arm and leg together at ${u}`);
  }
});

test('both shoes point the way the person walks', () => {
  for (const facing of [1, -1]) {
    const svg = noaSvg({design: 'b', view: 'side', face: 'neutral', facing, pose: gaitPose(.3, facing)});
    const feet = [...svg.matchAll(/data-leg="[LR]" d="M\S+ \S+ L\S+ \S+ L(\S+) \S+"[\s\S]*?data-shoe="[LR]" cx="(\S+?)"/g)];
    assert.equal(feet.length, 2);
    for (const [, ankle, shoe] of feet) assert.ok((shoe - ankle) * facing > 0, `shoe ${shoe} ankle ${ankle}`);
  }
});

test('Noa walks the same way, and turns sideways to do it', () => {
  const scene = {say: '', place: 'home', time: 'day', action: 'walk-across', view: 'front', face: 'neutral', prop: null, camera: 'push-in', transition: 'cut', effects: [], card: null, split: null, words: [], from: 0, to: 90};
  const s = stateAt({frames: 90, scenes: [scene]}, 45);
  assert.equal(s.view, 'side');
  assert.equal(s.pose.exact, true);
  const still = stateAt({frames: 90, scenes: [{...scene, action: 'idle'}]}, 45);
  assert.equal(still.view, 'front');
});
