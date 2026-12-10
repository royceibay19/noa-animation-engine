import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {captionChunks, captionSize, captionAt} from '../captions.ts';
import {loadScenes, timeScenes} from '../scenes.mjs';
import {stateAt} from '../state.ts';

const words = text => text.split(' ').map((t, i) => ({text: t, start: i * .4, end: i * .4 + .35}));
const count = c => c.text.split(' ').length;

test('chunks are 2 to 4 words and never cross a sentence', () => {
  const chunks = captionChunks(words('Sweldo mo ay dumating na. Pero bago mo pa mahawakan, ubos na pala ito lahat! Bakit? Dahil sa hulog.'));
  for (const c of chunks) {
    assert.ok(count(c) >= 1 && count(c) <= 4, c.text);
    assert.doesNotMatch(c.text.slice(0, -1).replace(/["”]/g, ''), /[.?!]/, c.text);
  }
  assert.deepEqual(chunks.filter(c => count(c) === 1).map(c => c.text), ['Bakit?']);
});

test('chunks keep every word in order, with its timing', () => {
  const w = words('isa dalawa tatlo apat lima anim pito walo siyam'), chunks = captionChunks(w);
  assert.equal(chunks.map(c => c.text).join(' '), w.map(x => x.text).join(' '));
  assert.equal(chunks[0].start, 0);
  assert.equal(chunks.at(-1).end, w.at(-1).end);
});

test('a spelling list corrects the caption, keeping punctuation', () => {
  assert.equal(captionChunks(words('Sa psikolojia, may'), {psikolojia: 'sikolohiya'})[0].text, 'Sa sikolohiya, may');
});

test('long text shrinks to fit, short text is full size', () => {
  for (const text of ['mag-subscribe para sa', 'a'.repeat(25)]) assert.ok(captionSize(text) * .62 * text.length <= 500, text);
  assert.equal(captionSize('wala na'), 52);
});

test('a caption pops in, then settles', () => {
  const chunks = captionChunks(words('Maliit lang naman'));
  assert.ok(captionAt(chunks, 0).scale >= 1.25);
  assert.equal(captionAt(chunks, 4).scale, 1);
  assert.equal(captionAt(chunks, 300), null);
});

test('the frame state carries the caption of its scene', () => {
  const list = loadScenes(new URL('../stories/debt-noa.json', import.meta.url).pathname.slice(1));
  const speech = JSON.parse(fs.readFileSync(new URL('../../../out/v57-escape-debt-tl-tl-20261130-103720/speech.json', import.meta.url), 'utf8'));
  const scenes = timeScenes(list, speech.words, speech.duration), video = {scenes, frames: scenes.at(-1).to, spelling: list.spelling};
  const shown = new Set();
  for (let f = 0; f < video.frames; f++) {const c = stateAt(video, f).caption; if (c) shown.add(c.text);}
  const all = [...shown].join(' ');
  assert.match(all, /sikolohiya/);
  assert.doesNotMatch(all, /psikolo|Pauulit/);
  for (const text of shown) assert.ok(text.split(' ').length <= 4, text);
});

test('a word the voice split at its hyphen is joined again', () => {
  const w = words('Araw -araw siyang u -utang');
  assert.deepEqual(captionChunks(w).map(c => c.text).join(' '), 'Araw-araw siyang u-utang');
});

test('a long caption goes on two lines instead of getting tiny', () => {
  const c = captionAt(captionChunks(words('Araw-araw siyang nagtatrabaho,')), 20);
  assert.equal(c.text, 'Araw-araw siyang\nnagtatrabaho,');
  assert.ok(c.size >= 44, String(c.size));
});
