import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {estimateSpeech, buildTimeline} from '../timeline.ts';

const script = fs.readFileSync(new URL('../script.txt', import.meta.url), 'utf8');
const speech = estimateSpeech(script), tl = buildTimeline(speech);

test('the captions are the script, word for word', () => {
  assert.deepEqual(speech.words.map(w => w.text), script.trim().split(/\s+/));
});
test('the estimate is about as long as the 39 seconds the user accepted', () => {
  assert.ok(tl.seconds > 36 && tl.seconds < 43, `${tl.seconds}`);
});
test('six scenes in order cover the whole video with no gaps', () => {
  assert.deepEqual(tl.scenes.map(s => s.id), ['hook', 'field', 'muscovado', 'american', 'sugars', 'street']);
  assert.equal(tl.scenes[0].from, 0);
  for (let i = 1; i < 6; i++) assert.equal(tl.scenes[i].from, tl.scenes[i - 1].to);
  assert.equal(tl.scenes[5].to, tl.seconds);
});
test('each key word happens inside the scene that shows it', () => {
  const inside = {puti: 'hook', tubo: 'field', muscovado: 'muscovado', merkado: 'american', molasses: 'sugars', kulay: 'sugars', lasa: 'sugars', aroma: 'sugars', kagat: 'street', kasaysayan: 'street'};
  for (const [cue, id] of Object.entries(inside)) {
    const s = tl.scenes.find(s => s.id === id);
    assert.ok(tl.cue[cue] >= s.from && tl.cue[cue] < s.to, `${cue} at ${tl.cue[cue]} is not in ${id}`);
  }
});
test('a real recording with different timing moves the scenes with it', () => {
  const slow = {duration: speech.duration * 1.1, words: speech.words.map(w => ({text: w.text, start: w.start * 1.1, end: w.end * 1.1}))};
  const t2 = buildTimeline(slow);
  assert.ok(Math.abs(t2.cue.molasses - tl.cue.molasses * 1.1) < .05);
});
