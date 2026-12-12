import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {openVideo} from '../engine/videos.mjs';
import {buildTimeline} from '../engine/timeline.ts';

const RATE = 44100;
const load = async () => {
  const video = await openVideo('kanto');
  assert.ok(video.sfx, 'the road video has no sound effects');
  const tl = buildTimeline(video.story, JSON.parse(fs.readFileSync(new URL('../videos/kanto/speech-estimate.json', import.meta.url))));
  return {tl, out: video.sfx(tl, RATE)};
};
const loud = (out, from, length = .25) => Math.sqrt(out.subarray(Math.round(from * RATE), Math.round((from + length) * RATE)).reduce((s, v) => s + v * v, 0) / Math.round(length * RATE));

test('the road sounds are as long as the video and never clip', async () => {
  const {tl, out} = await load();
  assert.equal(out.length, Math.round(tl.seconds * RATE));
  assert.ok(out.reduce((m, v) => Math.max(m, Math.abs(v)), 0) < 30000);
});
test('brakes, the falling sign and the sudden stop are heard when they are seen', async () => {
  const {tl, out} = await load();
  const scene = id => tl.scenes.find(s => s.id === id), hook = scene('hook'), d = hook.to - hook.from;
  const moments = [hook.from + d * .2 + .1, hook.from + d * .45, scene('stop').from + .3, tl.cues.light.berde, tl.cues.why.hindi + .45];
  for (const t of moments) assert.ok(loud(out, t) > 700, `quiet at ${t.toFixed(2)}s: ${loud(out, t).toFixed(0)}`);
});
