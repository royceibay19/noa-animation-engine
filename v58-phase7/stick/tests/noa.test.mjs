import test from 'node:test';
import assert from 'node:assert/strict';
import {noaSvg, DESIGNS, FACES, VIEWS} from '../noa.ts';

test('each design draws a distinct front view', () => {
  const all = DESIGNS.map(design => noaSvg({design, view: 'front', face: 'neutral'}));
  assert.equal(DESIGNS.length, 3);
  assert.equal(new Set(all).size, 3);
  for (const s of all) assert.ok(s.startsWith('<svg'), s.slice(0, 40));
});

test('each face is distinct', () => {
  assert.equal(FACES.length, 6);
  assert.equal(new Set(FACES.map(face => noaSvg({design: 'a', view: 'front', face}))).size, 6);
});

test('an open mouth is drawn when speaking', () => {
  assert.notEqual(noaSvg({design: 'a', view: 'front', face: 'neutral', mouthOpen: .8}), noaSvg({design: 'a', view: 'front', face: 'neutral'}));
});

test('no NaN or undefined in any drawing', () => {
  for (const design of DESIGNS) for (const view of VIEWS) for (const face of FACES)
    assert.doesNotMatch(noaSvg({design, view, face}), /NaN|undefined/, `${design} ${view} ${face}`);
});
