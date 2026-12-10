import {stateAt} from '../state.ts';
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

/** The two legs as drawn: hip, knee, foot. */
const legsOf = svg => [...svg.matchAll(/data-leg="[LR]" d="M(\S+) (\S+) L(\S+) (\S+) L(\S+) (\S+)"/g)].map(m => m.slice(1).map(Number));
/** How far the knee sits from the straight line between hip and foot. */
const bend = ([hx, hy, kx, ky, fx, fy]) => Math.abs((fx - hx) * (ky - hy) - (fy - hy) * (kx - hx)) / Math.hypot(fx - hx, fy - hy);
const posed = (action, view = 'front') => {
  const video = {frames: 75, scenes: [{say: '', place: 'home', time: 'day', action, view, face: 'neutral', prop: null, camera: 'push-in', transition: 'cut', effects: [], card: null, split: null, from: 0, to: 75, words: []}]};
  return Array.from({length: 75}, (_, f) => noaSvg({design: 'b', view, face: 'neutral', pose: stateAt(video, f).pose}));
};

test('legs are two straight bones with a knee when standing', () => {
  for (const svg of [noaSvg({design: 'b', view: 'front', face: 'neutral'}), ...posed('idle')]) {
    const legs = legsOf(svg);
    assert.equal(legs.length, 2);
    for (const l of legs) assert.ok(bend(l) < 4, `knee is ${bend(l).toFixed(1)} off straight`);
  }
  assert.equal((noaSvg({design: 'b', view: 'front', face: 'neutral'}).match(/data-knee/g) ?? []).length, 2);
});

test('the knees still bend when walking', () => {
  assert.ok(Math.max(...posed('walk-across', 'side').flatMap(svg => legsOf(svg).map(bend))) > 8);
});

test('head and hands are moreno in every view', () => {
  for (const view of VIEWS) {
    const svg = noaSvg({design: 'b', view, face: 'neutral'});
    assert.doesNotMatch(svg, /#FFF5E8|#E2D0BC/i, view);
    assert.match(svg, /<circle[^>]*r="14" fill="#BA7A4E"/, view);
    assert.match(svg, /id="face-b"[\s\S]*#BA7A4E/, view);
  }
});
