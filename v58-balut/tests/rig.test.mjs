import test from 'node:test';
import assert from 'node:assert/strict';
import {pose, handWorld, ARMS, GROUND} from '../rig.ts';

const keys = [{at: 0, arms: 'rest', face: 'happy'}, {at: 2, arms: 'cheer', face: 'shocked'}];
const near = (a, b, d = 14) => Math.hypot(a[0] - b[0], a[1] - b[1]) < d;

test('he holds each pose once he has reached it', () => {
  assert.ok(near(pose(keys, 1.5).lh, ARMS.rest[1]));
  assert.ok(near(pose(keys, 3).lh, ARMS.cheer[1]));
  assert.equal(pose(keys, 1.5).face, 'happy');
  assert.equal(pose(keys, 3).face, 'shocked');
});
test('arms travel between poses instead of jumping', () => {
  const mid = pose(keys, 2.07).lh;
  assert.ok(mid[1] < ARMS.rest[1][1] - 20 && mid[1] > ARMS.cheer[1][1] + 20, String(mid));
  for (let t = 1.5; t < 3; t += 1 / 30) {
    const a = pose(keys, t).lh, b = pose(keys, t + 1 / 30).lh;
    assert.ok(Math.hypot(a[0] - b[0], a[1] - b[1]) < 90, `jump at ${t}`);
  }
});
test('standing keeps both feet on the ground; walking lifts one then the other', () => {
  const still = pose(keys, 1);
  assert.equal(still.feet[0][1], GROUND);
  assert.equal(still.feet[1][1], GROUND);
  const a = pose(keys, 1, {walk: .5}), b = pose(keys, 1, {walk: 1.5});
  assert.ok(a.feet[0][1] < GROUND - 15 && a.feet[1][1] === GROUND);
  assert.ok(b.feet[1][1] < GROUND - 15 && b.feet[0][1] === GROUND);
});
test('he blinks now and then but his eyes are mostly open', () => {
  let shut = 0;
  for (let i = 0; i < 300; i++) if (pose(keys, i / 30).blink) shut++;
  assert.ok(shut > 3 && shut < 40, String(shut));
});
test('a thing in his raised hand is placed beside his head', () => {
  const p = pose([{at: 0, arms: 'holdUp'}], 1);
  const [x, y] = handWorld([0, 0, 0], 1, p, 'l');
  assert.ok(x < -.35 && y > .9 && y < 1.4, `${x} ${y}`);
  const [x2] = handWorld([2, 0, 0], 1, p, 'l');
  assert.ok(Math.abs(x2 - x - 2) < 1e-9);
});
test('a character given only a face keeps relaxed arms', () => {
  const p = pose([{at: 0, face: 'happy', arms: undefined}], 9);
  assert.ok(near(p.lh, ARMS.rest[1]));
});
