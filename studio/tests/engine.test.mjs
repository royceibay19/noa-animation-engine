import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {buildTimeline} from '../engine/timeline.ts';
import {isKey, keyTimes} from '../engine/keywords.ts';
import {align} from '../engine/align.mjs';
import {buildSound, effects} from '../engine/sound.mjs';
import {story} from '../videos/turon/story.ts';
import sfx from '../videos/turon/sfx.mjs';

const speech = JSON.parse(fs.readFileSync(new URL('../videos/turon/speech.json', import.meta.url), 'utf8'));
const script = fs.readFileSync(new URL('../videos/turon/script.txt', import.meta.url), 'utf8');
const tl = buildTimeline(story, speech), RATE = 44100;
const loud = (a, from, length = .3) => a.subarray(Math.round(from * RATE), Math.round((from + length) * RATE)).reduce((m, v) => Math.max(m, Math.abs(v)), 0);

test('turon scenes start where they do in the approved video', () => {
  assert.deepEqual(tl.scenes.map(s => s.id), ['hook', 'meet', 'slice', 'sugar', 'wrap', 'fry', 'name', 'lumpia', 'names', 'today', 'mystery', 'ask']);
  assert.deepEqual(tl.scenes.map(s => s.from), [0, 7.62, 10.32, 15.22, 20.22, 26.8, 34.64, 45.32, 50.78, 63.64, 69.3, 73.88]);
  assert.equal(tl.scenes.at(-1).to, tl.seconds);
  for (const s of tl.scenes) for (const at of Object.values(tl.cues[s.id])) assert.ok(at >= s.from && at <= s.to, s.id);
});
test('a phrase the recording never says is named in the error', () => {
  const broken = {...story, scenes: [story.scenes[0], {...story.scenes[1], cues: {x: 'helicopter'}}]};
  assert.throws(() => buildTimeline(broken, speech), /helicopter/);
});
test('key words come from the story, not from the engine', () => {
  for (const w of ['turon', 'langka.', 'turrón,', 'valencia!', 'I-comment']) assert.ok(isKey(story, w), w);
  assert.ok(!isKey(story, 'ang'));
  assert.ok(!isKey({...story, keywords: ['bangko']}, 'turon'));
  assert.ok(keyTimes(story, speech.words).length >= 12);
});
test('a recording of the script is timed word by word', () => {
  const out = align(script, speech.words, speech.duration);
  assert.equal(out.words.length, script.split(/\s+/).filter(Boolean).length);
  assert.equal(out.duration, speech.duration);
});
test('a recording of a different script is refused', () => {
  const other = 'isang umaga may pusa na tumalon sa bubong at nahulog sa timba ng tubig'.split(' ').map((text, i) => ({text, start: i, end: i + .5}));
  assert.throws(() => align(script, other, 20), /does not match/);
});
test('key words get a hit, and the track is as long as the video and never clips', () => {
  const fx = effects(story, tl, RATE, speech.words, sfx);
  for (const at of keyTimes(story, speech.words)) assert.ok(loud(fx, at, .15) > 300, `no accent at ${at}`);
  const out = buildSound(story, tl, new Int16Array(Math.round(speech.duration * RATE)).fill(8000), RATE, speech.words, sfx);
  assert.equal(out.length, Math.round(tl.seconds * RATE));
  assert.ok(loud(out, 0, tl.seconds - .01) <= 31900);
});
