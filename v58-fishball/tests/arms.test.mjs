// Boyet's arms: same rule as his mother's, two bones of fixed length that bend downward or out.
import test from 'node:test';
import assert from 'node:assert/strict';
import {rig} from '../arms.ts';
import {BONE} from '../../v58-turon/arm.ts';

const far = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]);
test('Boyet arms keep their length and the elbows point outward', () => {
  for (let t = 0; t <= 5; t += .1) {
    const [left, right] = rig(t);
    for (const [arm, out] of [[left, -1], [right, 1]]) {
      assert.ok(Math.abs(far(arm.shoulder, arm.elbow) - BONE) < .5);
      assert.ok(Math.abs(far(arm.elbow, arm.wrist) - BONE) < .5);
      assert.ok((arm.elbow[0] - arm.shoulder[0]) * out > 0, 'elbow outward');
      assert.ok(arm.elbow[1] > arm.shoulder[1], 'elbow below the shoulder');
    }
  }
});
