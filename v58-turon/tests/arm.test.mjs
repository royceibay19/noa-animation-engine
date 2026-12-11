// Aling Nena's arms must have a real shoulder and elbow: two bones of equal, fixed length.
import test from 'node:test';
import assert from 'node:assert/strict';
import {BONE, rig} from '../arm.ts';

const far = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]);

for (const shot of ['stall', 'wrap']) test(`${shot}: arms keep their length and bend at the elbow`, () => {
  for (let t = 0; t <= 5; t += .1) {
    const [left, right] = rig(shot, t);
    for (const [arm, out] of [[left, -1], [right, 1]]) {
      assert.ok(Math.abs(far(arm.shoulder, arm.elbow) - BONE) < .5, 'upper arm length');
      assert.ok(Math.abs(far(arm.elbow, arm.wrist) - BONE) < .5, 'forearm length');
      const reach = far(arm.shoulder, arm.wrist) / (2 * BONE);
      assert.ok(reach > .45 && reach < .97, `not stretched or folded: ${reach.toFixed(2)}`);
      assert.ok((arm.elbow[0] - (arm.shoulder[0] + arm.wrist[0]) / 2) * out > 0, 'elbow points away from the body');
      assert.ok(arm.elbow[1] > arm.shoulder[1], 'elbow hangs below the shoulder');
    }
    assert.ok(left.shoulder[0] < right.shoulder[0]);
  }
});

test('the whole arm is short: no longer than her head is wide', () => assert.ok(2 * BONE <= 200));
