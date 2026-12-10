import test from 'node:test';
import assert from 'node:assert/strict';
import {mixSounds} from '../sfx.mjs';

const RATE = 44100;
const voice = Int16Array.from({length: RATE * 3}, (_, i) => Math.round(Math.sin(i / 20) * 9000));
const out = mixSounds(voice, [{at: 1, kind: 'pop'}, {at: 2, kind: 'whoosh'}, {at: 2.99, kind: 'pop'}], RATE);
const loudest = (from, to) => Math.max(...Array.from({length: Math.round((to - from) * RATE)}, (_, i) => Math.abs(out[Math.round(from * RATE) + i] - voice[Math.round(from * RATE) + i])));

test('the voice is left exactly as it was between the sounds, and the length does not change', () => {
  assert.equal(out.length, voice.length);
  assert.equal(loudest(0, .99), 0);
  assert.equal(loudest(1.6, 1.99), 0);
});

test('each cue is heard, quieter than the voice', () => {
  for (const [from, to] of [[1, 1.2], [2, 2.3]]) assert.ok(loudest(from, to) > 500 && loudest(from, to) < 6000, `${loudest(from, to)}`);
});
