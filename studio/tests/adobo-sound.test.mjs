import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {buildTimeline} from '../engine/timeline.ts';
import {story} from '../videos/adobo/story.ts';
import sfx from '../videos/adobo/sfx.mjs';

const speech = JSON.parse(fs.readFileSync(new URL('../videos/adobo/speech.json', import.meta.url)));
const tl = buildTimeline(story, speech), RATE = 8000, out = sfx(tl, RATE);
const peak = (from, to) => out.subarray(Math.round(from * RATE), Math.round(to * RATE)).reduce((m, v) => Math.max(m, Math.abs(v)), 0);

test('the adobo sounds are as long as the video and do not clip', () => {
  assert.equal(out.length, Math.round(tl.seconds * RATE));
  assert.ok(peak(0, tl.seconds) <= 30000);
});
test('a sound lands on the first frame and on the moments that are shown', () => {
  assert.ok(peak(0, .5) > 1500, 'opening');
  for (const at of [tl.cues.name.adobar, tl.cues.before.bago, tl.cues.book.entry, tl.cues.ask.comment, tl.cues.next.halo])
    assert.ok(peak(at, at + .5) > 1200, `cue at ${at}`);
});
