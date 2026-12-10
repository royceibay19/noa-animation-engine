import test from 'node:test';
import assert from 'node:assert/strict';
import {camAt, viewFor, around, SWING} from '../cast.ts';

const keys = [around(0, [0, 1.4, 0], 0, 4, 1.7), around(1, [.5, 1.4, 0], 0, 4, 1.7), around(2, [.5, 1.4, 0], SWING, 3, 1.7)];

test('the camera goes round: it ends to the side, closer, still looking at the person', () => {
  const c = camAt(2, keys);
  assert.ok(Math.abs(c.yaw - SWING) < 1e-6);
  assert.deepEqual(c.look, [.5, 1.4, 0]);
  assert.ok(Math.abs(Math.hypot(c.pos[0] - .5, c.pos[2]) - 3) < 1e-6);
});
test('half way round it is at an in-between angle and has not cut the corner', () => {
  const c = camAt(1.5, keys);
  assert.ok(c.yaw > .2 && c.yaw < SWING - .2);
  assert.ok(Math.abs(Math.hypot(c.pos[0] - .5, c.pos[2]) - 3.5) < 1e-6);
});
test('someone standing side-on turns into a front view only because the camera came round', () => {
  assert.deepEqual(viewFor(0, 1), {view: 'side', turn: 0});
  assert.deepEqual(viewFor(SWING, 1), {view: 'front', turn: 0});
  const mid = viewFor(SWING * .6, 1);
  assert.ok(mid.view === 'front' && mid.turn > 0 && mid.turn < 1);
});
test('it works for people facing the other way, and going round their back never shows the front', () => {
  assert.deepEqual(viewFor(-SWING, -1), {view: 'front', turn: 0});
  assert.equal(viewFor(SWING, -1).view, 'side');
});
