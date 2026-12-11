import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {buildTimeline} from '../timeline.ts';
import {effects, buildSound} from '../sound.mjs';
import {isKey, keyTimes} from '../keywords.ts';

const speech = JSON.parse(fs.readFileSync(new URL('../speech.json', import.meta.url), 'utf8'));
const tl = buildTimeline(speech), RATE = 44100;
const loud = (a, from, length = .3) => a.subarray(Math.round(from * RATE), Math.round((from + length) * RATE)).reduce((m, v) => Math.max(m, Math.abs(v)), 0);

test('the food words and names are marked, small words are not', () => {
  for (const w of ['turon', 'saging', 'langka.', 'matamis!', 'turrón,', 'sagimis.', 'valencia!', 'Aling', 'Nena!', 'I-comment']) assert.ok(isKey(w), w);
  for (const w of ['ang', 'sa', 'niya', 'ito']) assert.ok(!isKey(w), w);
});
test('every key word accent can be heard', () => {
  const fx = effects(tl, RATE, speech.words);
  assert.ok(keyTimes(speech.words).length >= 12);
  for (const at of keyTimes(speech.words)) assert.ok(loud(fx, at, .15) > 300, `no accent at ${at}`);
});
test('the finished track is as long as the video and never clips', () => {
  const out = buildSound(tl, new Int16Array(Math.round(speech.duration * RATE)).fill(8000), RATE, speech.words);
  assert.equal(out.length, Math.round(tl.seconds * RATE));
  assert.ok(loud(out, 0, tl.seconds - .01) <= 31900);
});
