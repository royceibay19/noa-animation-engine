import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {buildTimeline} from '../../v58-fishball/timeline.ts';
import {CITY, cameraAt, keys} from '../cam.ts';

const tl = buildTimeline(JSON.parse(fs.readFileSync(new URL('../../v58-fishball/speech.json', import.meta.url), 'utf8')));
const scene = id => tl.scenes.find(s => s.id === id);
const cam = (id, t) => {const s = scene(id); return cameraAt(id, t, s.to - s.from, k => tl.cues[id][k] - s.from);};

test('the video starts high above the city and dives down to Noa', () => {
  assert.ok(cam('hook', 0).pos[1] > 20);
  assert.ok(cam('hook', 3).pos[1] < 4);
});
test('the camera never jumps between two city shots', () => {
  tl.scenes.slice(1).forEach((s, i) => {
    const before = tl.scenes[i];
    if (!CITY.includes(s.id) || !CITY.includes(before.id)) return;
    const a = cam(before.id, before.to - before.from), b = cam(s.id, 0);
    a.pos.forEach((v, k) => assert.ok(Math.abs(v - b.pos[k]) < .01, `${before.id} -> ${s.id}`));
    a.look.forEach((v, k) => assert.ok(Math.abs(v - b.look[k]) < .01, `${before.id} -> ${s.id}`));
  });
});
test('every camera move is in time order and fits in its shot', () => {
  for (const id of CITY) {
    const s = scene(id), d = s.to - s.from, times = keys(id, d, k => tl.cues[id][k] - s.from).map(k => k[0]);
    times.forEach((t, i) => assert.ok(t >= (i ? times[i - 1] : 0) && t <= d + .001, `${id}: ${times.map(x => x.toFixed(2))}`));
  }
});
test('the video ends zoomed out over the city', () => {
  const s = scene('ask');
  assert.ok(cam('ask', s.to - s.from).pos[1] > 20);
});
