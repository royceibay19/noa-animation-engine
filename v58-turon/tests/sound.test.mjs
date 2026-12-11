import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {buildTimeline} from '../timeline.ts';
import {buildSound, effects} from '../sound.mjs';

const tl = buildTimeline(JSON.parse(fs.readFileSync(new URL('../speech.json', import.meta.url), 'utf8')));
const rate = 44100;
const loud = (a, from, to) => a.subarray(Math.round(from * rate), Math.round(to * rate)).reduce((m, v) => Math.max(m, Math.abs(v)), 0);

test('the soundtrack is as long as the video and never clips', () => {
  const out = buildSound(tl, new Int16Array(Math.round(tl.seconds * rate)), rate);
  assert.equal(out.length, Math.round(tl.seconds * rate));
  assert.ok(out.every(v => Math.abs(v) < 32000));
});
test('frying is heard while she fries', () => {
  const fx = effects(tl, rate), c = tl.cues.fry;
  const fry = tl.scenes.find(s => s.id === 'fry');
  assert.ok(loud(fx, c.ginto, fry.to - .5) > 500);
});
