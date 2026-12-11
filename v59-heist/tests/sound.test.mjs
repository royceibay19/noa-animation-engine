import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {buildTimeline} from '../timeline.ts';
import {effects, buildSound} from '../sound.mjs';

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
