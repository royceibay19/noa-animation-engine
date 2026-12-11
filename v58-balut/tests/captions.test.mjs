import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {captions, captionAt} from '../captions.ts';

const speech = JSON.parse(fs.readFileSync(new URL('../speech.json', import.meta.url), 'utf8'));
const all = captions(speech.words);

test('captions are one to three words and short enough to read at a glance', () => {
  for (const c of all) {
    const n = c.text.split(' ').length;
    assert.ok(n >= 1 && n <= 3, c.text);
    assert.ok(n === 1 || c.text.length <= 18, c.text);
  }
});
test('every word is shown once, in order', () => {
  assert.equal(all.map(c => c.text).join(' '), speech.words.map(w => w.text).join(' '));
});
test('a caption never runs past the end of a sentence', () => {
  for (const c of all) assert.ok(!/[.!?:]"?,? /.test(c.text), c.text);
});
test('captions never overlap and the right one is on screen', () => {
  all.slice(1).forEach((c, i) => assert.ok(c.from >= all[i].to - 1e-9));
  assert.match(captionAt(all, 6.6), /balut/);
  assert.equal(captionAt(all, speech.duration + 1), '');
});
