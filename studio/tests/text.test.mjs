import test from 'node:test';
import assert from 'node:assert/strict';
import {headline, note, FLOOR} from '../lib/text.ts';

const size = svg => +svg.match(/font-size="(\d+)"/)[1];
const rows = svg => [...svg.matchAll(/<text[^>]*>([^<]*)<\/text>/g)].map(m => m[1]);

test('a short headline is one big line', () => {
  const svg = headline('TURON!');
  assert.deepEqual(rows(svg), ['TURON!']);
  assert.ok(size(svg) >= 80);
});
test('a long headline wraps instead of shrinking', () => {
  const svg = headline('PANGALANG ESPANYOL?!');
  assert.deepEqual(rows(svg), ['PANGALANG', 'ESPANYOL?!']);
  assert.ok(size(svg) >= FLOOR);
});
test('a long card wraps instead of shrinking', () => {
  const svg = note('MAY IBA PANG PANGALAN!');
  assert.equal(rows(svg).join(' '), 'MAY IBA PANG PANGALAN!');
  assert.ok(rows(svg).length > 1);
  assert.ok(size(svg) >= FLOOR);
});
test('words that cannot be made readable are refused, not shrunk', () => {
  assert.throws(() => headline('ANG PINAKAMATAMIS NA MERIENDA SA BUONG BARANGAY NATIN'), /shorten/);
  assert.throws(() => note('NAKAKAPAGPABAGABAG'), /shorten/);
});
test('signs like & and < are drawn as text', () => {
  assert.deepEqual(rows(headline('A & B')), ['A &amp; B']);
});
