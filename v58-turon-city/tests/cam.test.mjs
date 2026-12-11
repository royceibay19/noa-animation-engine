import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {buildTimeline} from '../../v58-turon/timeline.ts';
import {CITY, cameraAt, keys} from '../cam.ts';

const tl = buildTimeline(JSON.parse(fs.readFileSync(new URL('../../v58-turon/speech.json', import.meta.url), 'utf8')));
const scene = id => tl.scenes.find(s => s.id === id);
const cue = id => k => {const v = tl.cues[id][k]; assert.ok(v !== undefined, `${id} has no cue ${k}`); return v - scene(id).from;};
const cam = (id, t) => cameraAt(id, t, scene(id).to - scene(id).from, cue(id));

test('the video starts high above the city and dives down to Noa', () => {
  assert.ok(cam('hook', 0).pos[1] > 20);
  assert.ok(cam('hook', 3).pos[1] < 4);
});
test('the camera never jumps between two city shots', () => {
  tl.scenes.slice(1).forEach((s, i) => {
    const before = tl.scenes[i];
    if (!CITY.includes(s.id) || !CITY.includes(before.id)) return;
    const a = cam(before.id, before.to - before.from), b = cam(s.id, 0);
    [...a.pos, ...a.look].forEach((v, k) => assert.ok(Math.abs(v - [...b.pos, ...b.look][k]) < .01, `${before.id} -> ${s.id}`));
  });
});
test('every camera move is in time order and fits in its shot', () => {
  for (const id of CITY) {
    const d = scene(id).to - scene(id).from, times = keys(id, d, cue(id)).map(k => k[0]);
    times.forEach((t, i) => assert.ok(t >= (i ? times[i - 1] : 0) && t <= d + .001, `${id} (${d.toFixed(2)}): ${times.map(x => x.toFixed(2))}`));
  }
});
test('the video ends zoomed out over the city', () => {
  assert.ok(cam('ask', scene('ask').to - scene('ask').from).pos[1] > 20);
});
