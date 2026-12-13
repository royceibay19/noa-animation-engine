import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {openVideo} from '../engine/videos.mjs';
import {buildTimeline} from '../engine/timeline.ts';

const speech = JSON.parse(fs.readFileSync(new URL('../videos/champorado/speech.json', import.meta.url), 'utf8'));
const {story, sfx} = await openVideo('champorado');

test('every scene and every named thing is found in the recording, in order', () => {
  const tl = buildTimeline(story, speech);
  assert.deepEqual(tl.scenes.map(s => s.id), ['hook', 'rain', 'mexico', 'ship', 'bigas', 'tuyo', 'love', 'ask', 'next']);
  for (const s of tl.scenes) {
    assert.ok(s.to - s.from >= 3, s.id + ' is long enough to move the camera');
    for (const [name, at] of Object.entries(tl.cues[s.id])) assert.ok(at >= s.from && at < s.to, `${s.id}.${name}`);
  }
});
test('the sound effects cover the whole video', () => {
  const tl = buildTimeline(story, speech);
  assert.equal(sfx(tl, 44100).length, Math.round(tl.seconds * 44100));
});
