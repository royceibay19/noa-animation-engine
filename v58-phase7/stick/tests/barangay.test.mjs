import test from 'node:test';
import assert from 'node:assert/strict';
import {SPOTS, HALF, tourAt, TOUR_SECONDS} from '../barangay.ts';
import {logoFor} from '../logos.ts';

const order = ['work', 'house', 'street', 'store', 'booth'];

test('the barangay is one street with the five places in order, not overlapping', () => {
  assert.deepEqual(Object.keys(SPOTS), order);
  const xs = order.map(k => SPOTS[k].x);
  for (let i = 1; i < xs.length; i++) assert.ok(xs[i] - xs[i - 1] >= 2 * HALF, `${order[i]} overlaps`);
});

test('every place with a sign has its own logo', () => {
  const signs = order.map(k => SPOTS[k].sign).filter(Boolean);
  assert.equal(signs.length, 4);
  const logos = signs.map(logoFor);
  assert.ok(logos.every(Boolean), String(logos));
  assert.equal(new Set(logos).size, signs.length);
});

test('the camera tour stops at every place in order and never jumps', () => {
  const stops = [];
  let last = tourAt(0).x;
  for (let f = 0; f <= TOUR_SECONDS * 30; f++) {
    const c = tourAt(f / 30);
    assert.ok(c.x >= last - 1e-9, 'goes backward');
    assert.ok(c.x - last < .2, `jumps at frame ${f}`);
    if (!c.moving && stops.at(-1) !== c.spot) stops.push(c.spot);
    if (!c.moving) assert.equal(c.x, SPOTS[c.spot].x);
    last = c.x;
  }
  assert.deepEqual(stops, order);
});
