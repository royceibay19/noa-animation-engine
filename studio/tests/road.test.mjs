import test from 'node:test';
import assert from 'node:assert/strict';
import {lightAt, along} from '../lib/traffic.ts';
import {smoothAt} from '../lib/path.ts';
import {estimate} from '../engine/estimate.mjs';

test('a traffic light holds the last colour it was given', () => {
  const changes = [[1, 'red'], [3, 'green'], [5, 'yellow']];
  assert.equal(lightAt(0, changes), 'red');
  assert.equal(lightAt(2.9, changes), 'red');
  assert.equal(lightAt(3, changes), 'green');
  assert.equal(lightAt(99, changes), 'yellow');
  assert.equal(lightAt(4, []), 'off');
});
test('a car follows its road, faces where it goes and stops at the end', () => {
  const road = [[0, 0], [4, 0], [4, 3]];
  assert.deepEqual(along(road, -1), {x: 0, z: 0, heading: 0});
  assert.deepEqual(along(road, 2), {x: 2, z: 0, heading: 0});
  const down = along(road, 5.5);
  assert.deepEqual([down.x, down.z], [4, 1.5]);
  assert.ok(Math.abs(down.heading + Math.PI / 2) < 1e-9);       // +z is a quarter turn clockwise
  assert.deepEqual([along(road, 99).x, along(road, 99).z], [4, 3]);
});
test('the smooth camera passes through every stop without halting there', () => {
  const stops = [[0, [0, 0, 0], [0, 0, 0]], [1, [2, 0, 0], [0, 0, 0]], [2, [4, 0, 0], [0, 0, 0]], [4, [8, 0, 0], [0, 1, 0]]];
  for (const [t, pos] of stops) assert.ok(Math.abs(smoothAt(t, stops).pos[0] - pos[0]) < .08, `stop at ${t}`);
  const speed = t => (smoothAt(t + .01, stops).pos[0] - smoothAt(t - .01, stops).pos[0]) / .02;
  assert.ok(speed(1) > 1.5, `halts at the middle stop (${speed(1)})`);
  assert.deepEqual(smoothAt(-5, stops).look, [0, 0, 0]);
  assert.ok(Math.abs(smoothAt(50, stops).pos[0] - 8) < .08);
});
test('a camera with one stop, or two at the same moment, just holds', () => {
  for (const stops of [[[0, [1, 2, 3], [0, 0, 0]]], [[1, [1, 2, 3], [0, 0, 0]], [1, [1, 2, 3], [0, 0, 0]]]])
    for (const v of smoothAt(1, stops).pos) assert.ok(Number.isFinite(v));
});
test('estimated times cover every word of a script, in order', () => {
  const speech = estimate('Isa, dalawa. Tatlo apat');
  assert.deepEqual(speech.words.map(w => w.text), ['Isa,', 'dalawa.', 'Tatlo', 'apat']);
  speech.words.forEach((w, i) => {assert.ok(w.end > w.start); if (i) assert.ok(w.start >= speech.words[i - 1].end);});
  assert.ok(speech.words[2].start - speech.words[1].end > .2, 'a pause after the sentence');
  assert.ok(speech.duration >= speech.words[3].end);
});
test('the road story finds every one of its phrases in its script', async () => {
  const fs = await import('node:fs');
  const {buildTimeline} = await import('../engine/timeline.ts');
  const {story} = await import('../videos/kanto/story.ts');
  const tl = buildTimeline(story, estimate(fs.readFileSync(new URL('../videos/kanto/script.txt', import.meta.url), 'utf8')));
  assert.equal(tl.scenes.length, 9);
  for (const s of tl.scenes) assert.ok(s.to > s.from, s.id);
});
test('a camera shake is still before the hit and dies away after it', async () => {
  const {shakeAt} = await import('../lib/path.ts');
  assert.deepEqual(shakeAt(1, 0), [0, 0]);
  assert.deepEqual(shakeAt(1, 2), [0, 0]);
  const size = t => Math.max(...[0, .01, .02, .03, .04].map(o => Math.hypot(...shakeAt(t + o, 2))));
  assert.ok(size(2.05) > .03);
  assert.ok(size(2.4) < size(2.05));
  assert.deepEqual(shakeAt(3, 2), [0, 0]);
});
