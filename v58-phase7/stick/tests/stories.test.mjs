import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {loadScenes, scriptText, timeScenes} from '../scenes.mjs';

const stories = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../stories');
const letters = s => s.toLowerCase().replace(/[^\p{L}\p{N}]/gu, '');

test('the installment story says exactly the script the user records', () => {
  const list = loadScenes(path.join(stories, 'hulog-noa.json'));
  assert.equal(letters(scriptText(list)), letters(fs.readFileSync(path.join(stories, 'hulog-noa.txt'), 'utf8')));
  assert.equal(list.scenes.length, 19);
});

test('the installment story cards add up', () => {
  const s = loadScenes(path.join(stories, 'hulog-noa.json')).scenes;
  const ledger = s[7].card.rows.reduce((a, r) => a + r.amount, 0);
  assert.equal(ledger, -5300);
  assert.equal(s[9].card.to, 5300);
  assert.equal(s[16].card.after.amount, s[16].card.before.amount * 12);
});

test('any timed recording of the script can drive it', () => {
  const list = loadScenes(path.join(stories, 'hulog-noa.json'));
  const words = scriptText(list).split(/\s+/).map((text, i) => ({text, start: i * .4, end: i * .4 + .3}));
  assert.equal(timeScenes(list, words, words.at(-1).end).length, 19);
});
