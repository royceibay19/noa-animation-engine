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
test('his footsteps are heard while he tiptoes in, and a snore while he dozes', () => {
  const fx = effects(tl, rate);
  assert.ok(loud(fx, .02, .2) > 900);
  const doze = tl.cues.watch.isa + .35;
  assert.ok(loud(fx, doze, doze + .45) > 900);
});
test('the egg breaking and the lamps going out are heard', () => {
  const fx = effects(tl, rate);
  const smash = tl.cues.problem.binasag + .15;
  assert.ok(loud(fx, smash, smash + .2) > 1500);
  const click = tl.cues.dark.pinatay + .1;
  assert.ok(loud(fx, click, click + .1) > 800);
});
