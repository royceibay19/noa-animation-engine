import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {buildTimeline} from '../timeline.ts';
import {effects, buildSound, drones} from '../sound.mjs';
import {keyTimes} from '../keywords.ts';

const speech = JSON.parse(fs.readFileSync(new URL('../speech.json', import.meta.url), 'utf8'));
const tl = buildTimeline(speech), RATE = 44100;
const loud = (a, from, length = .3) => a.subarray(Math.round(from * RATE), Math.round((from + length) * RATE)).reduce((m, v) => Math.max(m, Math.abs(v)), 0);

test('there is a sound at the big moments', () => {
  const fx = effects(tl, RATE);
  for (const at of [tl.cues.jupiter.jupiter, tl.cues.printer.printer, tl.cues.email.click + .15]) assert.ok(loud(fx, at) > 1500, `silent at ${at}`);
});

test('the finished track is as long as the video and never clips', () => {
  const out = buildSound(tl, new Int16Array(Math.round(speech.duration * RATE)).fill(8000), RATE);
  assert.equal(out.length, Math.round(tl.seconds * RATE));
  assert.ok(loud(out, 0, tl.seconds - .01) <= 31900);
});


test('key words get a soft hit and the three big reveals get a suspense drone before them', () => {
  const fx = effects(tl, RATE, speech.words);
  for (const at of keyTimes(speech.words)) assert.ok(loud(fx, at, .15) > 300, `no accent at ${at}`);
  for (const at of [tl.cues.jupiter.jupiter, tl.cues.harang.naharang, tl.cues.email.click]) assert.ok(drones(tl).some(([a, b]) => a <= at - 1 && b >= at - .3), `no drone before ${at}`);
});
