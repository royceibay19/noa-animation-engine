import test from 'node:test';
import assert from 'node:assert/strict';
import {fbm} from '../noise.ts';

test('the same spot always looks the same, so nothing flickers between frames', () => {
  assert.equal(fbm(.3, .7, 8), fbm(.3, .7, 8));
});
test('the sky joins up with itself, with no seam', () => {
  for (const y of [0, .13, .5, .91]) assert.ok(Math.abs(fbm(0, y, 6) - fbm(1, y, 6)) < 1e-9);
});
test('values stay between 0 and 1 and actually vary', () => {
  const all = Array.from({length: 400}, (_, i) => fbm((i % 20) / 20, Math.floor(i / 20) / 20, 6));
  assert.ok(all.every(v => v >= 0 && v <= 1));
  assert.ok(Math.max(...all) - Math.min(...all) > .3);
});
