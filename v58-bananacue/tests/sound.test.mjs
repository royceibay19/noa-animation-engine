import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {estimateSpeech, buildTimeline} from '../timeline.ts';
import {effects, buildSound} from '../sound.mjs';

const tl = buildTimeline(estimateSpeech(fs.readFileSync(new URL('../script.txt', import.meta.url), 'utf8')));
const R = 22050;
const rms = (a, from, to) => {let s = 0; const i0 = Math.round(from * R), i1 = Math.round(to * R); for (let i = i0; i < i1; i++) s += a[i] * a[i]; return Math.sqrt(s / (i1 - i0));};
const fx = effects(tl, R);

test('the sound is exactly as long as the video', () => {
  assert.equal(buildSound(tl, null, R).length, Math.round(tl.seconds * R));
});
test('every scene has its own sound effects', () => {
  for (const s of tl.scenes) assert.ok(rms(fx, s.from, s.to) > 60, `${s.id} is nearly silent`);
});
test('the crunch happens on the word "kagat" and stands out', () => {
  assert.ok(rms(fx, tl.cue.kagat + .15, tl.cue.kagat + .4) > rms(fx, tl.cue.kagat - .4, tl.cue.kagat - .15) * 2);
});
test('effects and music stay well under a normal voice and never clip', () => {
  const all = buildSound(tl, null, R);
  assert.ok(rms(all, 0, tl.seconds) < 2600, `${rms(all, 0, tl.seconds)}`);
  assert.ok(all.every(v => Math.abs(v) < 32000));
});
test('with a voice recording the voice is kept on top, and the result is the same every time', () => {
  const voice = Int16Array.from({length: Math.round(tl.seconds * R)}, (_, i) => Math.round(Math.sin(i * .12) * 9000));
  const a = buildSound(tl, voice, R), b = buildSound(tl, voice, R);
  assert.deepEqual(a.slice(0, 5000), b.slice(0, 5000));
  assert.ok(rms(a, 5, 10) > 5800 && rms(a, 5, 10) < 7600, `${rms(a, 5, 10)}`);
});
