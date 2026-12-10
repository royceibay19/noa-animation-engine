import test from 'node:test';
import assert from 'node:assert/strict';
import {addMusic, moodSections} from '../music.mjs';

const RATE = 44100;
// 4 s of silence, 4 s of "talking", 4 s of silence
const voice = Int16Array.from({length: RATE * 12}, (_, i) => i >= RATE * 4 && i < RATE * 8 ? Math.round(Math.sin(i / 20) * 9000) : 0);
const happy = [{from: 0, to: 12, mood: 'happy'}];
const out = addMusic(voice, happy, RATE);
const rms = (from, to, minus = voice, mix = out) => {
  let sum = 0, a = Math.round(from * RATE), b = Math.round(to * RATE);
  for (let i = a; i < b; i++) sum += (mix[i] - minus[i]) ** 2;
  return Math.sqrt(sum / (b - a));
};

test('the length does not change and the same input always gives the same sound', () => {
  assert.equal(out.length, voice.length);
  assert.deepEqual(addMusic(voice, happy, RATE), out);
});

test('music is heard in the pauses, far quieter than the voice, and steps back while she talks', () => {
  const alone = rms(1.5, 3.5), under = rms(5, 7), talking = 9000 / Math.SQRT2;
  assert.ok(alone > 250, `too quiet to hear: ${alone}`);
  assert.ok(alone < talking * .2, `too loud: ${alone}`);
  assert.ok(under < alone * .75, `does not step back: ${under} vs ${alone}`);
});

test('it fades in at the start and out at the end', () => {
  assert.ok(rms(0, .05) < 60);
  assert.ok(rms(11.95, 12) < 60);
});

test('each mood sounds different', () => {
  const worried = addMusic(voice, [{from: 0, to: 12, mood: 'worried'}], RATE);
  assert.ok(rms(1.5, 3.5, out, worried) > 200);
});

test('the mood follows the time of day in the story, joining neighbours that match', () => {
  const scenes = [{from: 0, to: 5, time: 'sunny'}, {from: 5, to: 9, time: 'sunny'}, {from: 9, to: 12, time: 'evening'}, {from: 12, to: 20, time: 'night'}];
  assert.deepEqual(moodSections({scenes}), [{from: 0, to: 9, mood: 'happy'}, {from: 9, to: 12, mood: 'worried'}, {from: 12, to: 20, mood: 'hopeful'}]);
});
