import test from 'node:test';
import assert from 'node:assert/strict';
import {swoop, tour, calm, near} from '../lib/swoop.ts';

const target = [.5, .7, .9];
const far = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);
const last = stops => stops[stops.length - 1];

test('it opens high and far enough to show the whole place, then ends close on what is named', () => {
  const stops = swoop(4, target), first = stops[0], end = last(stops);
  assert.ok(first[1][1] - target[1] >= 8.5, 'well above');
  assert.ok(far(first[1], target) >= 9, 'far enough to see the place');
  assert.ok(far(end[1], target) < 4, 'close at the end');
  assert.deepEqual(end[2], target, 'looking straight at it');
});
test('the view from above is held briefly and the dive is quick', () => {
  const [a, b, c] = swoop(4, target);
  assert.ok(b[0] - a[0] >= .3 && b[0] - a[0] <= .7, 'a short look at the whole place');
  assert.ok(far(a[1], b[1]) < 1, 'almost still while looking');
  assert.ok(c[0] - b[0] <= 1.2, 'quick dive');
  assert.ok(a[0] < 4 && c[0] > 4, 'under way when the word is said');
});
test('a word at the very start does not ask for a time before the video', () => {
  const stops = swoop(0, target);
  assert.equal(stops[0][0], 0);
  assert.ok(last(stops)[0] > 0);
});
test('a place can set its own view from above', () => {
  const [a] = swoop(4, target, {from: [[1, 12, 14], [0, 0, -3]]});
  assert.deepEqual([a[1], a[2]], [[1, 12, 14], [0, 0, -3]]);
});
test('a bigger subject is framed from further away', () => {
  assert.ok(far(last(swoop(4, target, {close: 6}))[1], target) > far(last(swoop(4, target))[1], target));
});

const left = {at: 4, target: [-1, 1, .2]}, right = {at: 2, target: [1, 1, .2]};
const nearest = (stops, p) => stops.reduce((a, b) => Math.abs(b[0] - p) < Math.abs(a[0] - p) ? b : a);

test('a tour dives to the first, zooms out, and zooms in on the next', () => {
  const stops = tour([right, left]);
  const landed = stops.filter(s => String(s[2]) === String(right.target) || String(s[2]) === String(left.target));
  const order = landed.map(s => s[2]).filter((t, i, all) => String(t) !== String(all[i - 1]));   // a pause on one person counts once
  assert.deepEqual(order, [right.target, left.target]);
  const a = landed.filter(s => String(s[2]) === String(right.target)).pop(), b = landed.find(s => String(s[2]) === String(left.target));
  const between = stops.find(s => s[0] > a[0] && s[0] < b[0]);
  assert.ok(between, 'there is a stop between the two close-ups');
  assert.ok(far(between[1], between[2]) > far(a[1], a[2]) * 1.5, 'it is zoomed out there');
  assert.ok(between[2][0] > left.target[0] && between[2][0] < right.target[0], 'and on the way across');
});
test('the camera comes in from the left for someone on the left and from the right for someone on the right', () => {
  const stops = tour([right, left]);
  assert.ok(nearest(stops, 2.5)[1][0] > right.target[0]);
  assert.ok(last(stops)[1][0] < left.target[0]);
});
test('tour times always go forward, even when two names come close together', () => {
  const stops = tour([right, {at: 2.3, target: left.target}], {out: 3});
  for (let i = 1; i < stops.length; i++) assert.ok(stops[i][0] > stops[i - 1][0], `stop ${i}`);
});
test('a tour can end by zooming back out to the whole place', () => {
  const stops = tour([right, left], {out: 6, from: [[1, 12, 14], [0, 0, -3]]});
  assert.deepEqual([last(stops)[1], last(stops)[2]], [[1, 12, 14], [0, 0, -3]]);
});

const wide = [[0, 9, 9], [0, 0, 0]], one = near([1, 1, 0], 3), two = near([-1, 1, 0], 3);
/** The view at time t, the way Fly blends two stops. */
const viewAt = (stops, t) => {
  let i = 0;
  while (i + 2 < stops.length && t >= stops[i + 1][0]) i++;
  const a = stops[i], b = stops[i + 1] ?? a, u = Math.min(1, Math.max(0, (t - a[0]) / Math.max(.001, b[0] - a[0]))), k = u * u * (3 - 2 * u);
  return [1, 2].map(w => a[w].map((v, j) => +(v + (b[w][j] - v) * k).toFixed(4)));
};
const exact = v => v.map(p => p.map(n => +n.toFixed(4)));

test('a calm camera is perfectly still between changes, and a plain change is a clean cut', () => {
  const stops = calm([{at: 0, view: one}, {at: 3, view: two}]);
  for (const t of [0, 1, 2, 2.98]) assert.deepEqual(viewAt(stops, t), exact(one), `at ${t}`);
  for (const t of [3, 4, 9]) assert.deepEqual(viewAt(stops, t), exact(two), `at ${t}`);
});
test('it only glides where a move is asked for, and takes that long', () => {
  const stops = calm([{at: 0, view: wide}, {at: 1, view: one, move: 2}]);
  assert.deepEqual(viewAt(stops, 1), exact(wide));
  assert.notDeepEqual(viewAt(stops, 2), exact(wide));
  assert.notDeepEqual(viewAt(stops, 2), exact(one));
  assert.deepEqual(viewAt(stops, 3), exact(one));
  assert.deepEqual(viewAt(stops, 6), exact(one));
});

