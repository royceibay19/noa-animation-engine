import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {buildTimeline} from '../timeline.ts';

const speech = JSON.parse(fs.readFileSync(new URL('../speech.json', import.meta.url), 'utf8'));

test('every scene and every cue word is found in the recording', () => {
  const tl = buildTimeline(speech);
  assert.equal(tl.scenes.length, 17);
  assert.equal(tl.scenes[0].from, 0);
  assert.ok(Math.abs(tl.seconds - 91) < .1);
});

test('scenes follow each other with no gap and none flashes past', () => {
  const tl = buildTimeline(speech);
  tl.scenes.forEach((s, i) => {
    assert.ok(s.to - s.from > 1.2, `${s.id} is only ${(s.to - s.from).toFixed(2)} s`);
    if (i) assert.equal(s.from, tl.scenes[i - 1].to);
  });
});

test('each cue falls inside its own scene', () => {
  const tl = buildTimeline(speech);
  for (const s of tl.scenes) for (const [name, at] of Object.entries(tl.cues[s.id])) assert.ok(at >= s.from && at < s.to, `${s.id}.${name} at ${at}`);
});

test('a phrase the voice never says is an error', () => {
  assert.throws(() => buildTimeline({duration: 3, words: [{text: 'Kumusta', start: 0, end: 1}]}), /never says/);
});
