import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {buildTimeline} from '../timeline.ts';
import {effects, buildSound} from '../sound.mjs';

const tl = buildTimeline(JSON.parse(fs.readFileSync(new URL('../speech.json', import.meta.url), 'utf8')));
const R = 22050;
const rms = (a, from, to) => {let s = 0; const i0 = Math.round(from * R), i1 = Math.round(to * R); for (let i = i0; i < i1; i++) s += a[i] * a[i]; return Math.sqrt(s / (i1 - i0));};
const fx = effects(tl, R);

test('every scene has its own sound effects', () => {
  for (const s of tl.scenes) assert.ok(rms(fx, s.from, s.to) > 60, `${s.id} is nearly silent`);
});
test('the pan starts sizzling when the bananas go in', () => {
  const c = tl.cues.cook;
  assert.ok(rms(fx, c.fry + .5, c.fry + 1.5) > rms(fx, c.saba + 1, c.saba + 2) * 2);
});
test('the voice is kept on top and nothing clips', () => {
  const voice = Int16Array.from({length: Math.round(tl.seconds * R)}, (_, i) => Math.round(Math.sin(i * .12) * 9000));
  const all = buildSound(tl, voice, R);
  assert.equal(all.length, Math.round(tl.seconds * R));
  assert.ok(rms(all, 5, 10) > 5800 && rms(all, 5, 10) < 7600, `${rms(all, 5, 10)}`);
  assert.ok(all.every(v => Math.abs(v) < 32000));
});
