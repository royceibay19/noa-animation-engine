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

test('side, back and front views differ', () => {
  assert.equal(new Set(VIEWS.map(view => noaSvg({design: 'b', view, face: 'neutral'}))).size, 3);
});

test('the side view can face either way', () => {
  assert.notEqual(noaSvg({design: 'b', view: 'side', face: 'neutral', facing: 1}), noaSvg({design: 'b', view: 'side', face: 'neutral', facing: -1}));
});

test('the back view has no face', () => {
  assert.equal(noaSvg({design: 'b', view: 'back', face: 'happy'}), noaSvg({design: 'b', view: 'back', face: 'angry'}));
});

test('side faces differ too', () => {
  assert.equal(new Set(FACES.map(face => noaSvg({design: 'b', view: 'side', face}))).size, 6);
});

test('each held thing is drawn in the hand', () => {
  const plain = noaSvg({design: 'b', view: 'front', face: 'neutral'});
  const held = ['envelope', 'wallet', 'bill', 'paper', 'coin'].map(prop => noaSvg({design: 'b', view: 'front', face: 'neutral', prop}));
  assert.equal(new Set([plain, ...held]).size, 6);
});
