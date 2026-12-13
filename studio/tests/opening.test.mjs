import test from 'node:test';
import assert from 'node:assert/strict';
import {faceShare, changeBetween, judge} from '../lib/opening.ts';

const frame = (pixels, value) => Buffer.alloc(pixels * 3, value);

test('the face is what differs between the two marker colours', () => {
  const a = frame(100, 40), b = frame(100, 40);
  for (let i = 0; i < 10; i++) b[i * 3] = 250;
  assert.equal(faceShare(a, b), .1);
  assert.equal(faceShare(a, a), 0);
});
test('change between two pictures is the average difference', () => {
  assert.equal(changeBetween(frame(10, 100), frame(10, 130)), 30);
  assert.equal(changeBetween(frame(10, 7), frame(10, 7)), 0);
});
const sample = (t, face, change) => ({t, face, change});
const times = [0, .25, .5, .75, 1, 1.25, 1.5, 1.75, 2];

test('a face from the start and a cut by 1.5 s pass', () => {
  assert.deepEqual(judge(times.map(t => sample(t, .08, t === 1.25 ? 40 : 4))), []);
});
test('no face in the first half second is warned', () => {
  const found = judge(times.map(t => sample(t, t < .75 ? 0 : .08, t === 1.25 ? 40 : 4)));
  assert.equal(found.length, 1);
  assert.match(found[0], /face/);
});
test('a shot that does not change by 1.5 s is warned', () => {
  const found = judge(times.map(t => sample(t, .08, t === 1.75 ? 40 : 2)));
  assert.equal(found.length, 1);
  assert.match(found[0], /cut/);
});
