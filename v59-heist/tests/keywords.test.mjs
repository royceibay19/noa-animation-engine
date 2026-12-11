import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {isKey, keyTimes} from '../keywords.ts';

const speech = JSON.parse(fs.readFileSync(new URL('../speech.json', import.meta.url), 'utf8'));

test('names, money and the turning-point words are marked', () => {
  for (const w of ['Jupiter.', 'milyong', 'piso!', '"bilyong', 'hacker', 'Pilipinas', 'casino.', 'nag-click.', '81']) assert.ok(isKey(w), w);
  for (const w of ['ang', 'sa', 'nila', 'kung saan']) assert.ok(!isKey(w), w);
});

test('the accents are spread out, never on top of each other', () => {
  const at = keyTimes(speech.words);
  assert.ok(at.length >= 10, `only ${at.length}`);
  at.slice(1).forEach((t, i) => assert.ok(t - at[i] >= 1.2));
});
