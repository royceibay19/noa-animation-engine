import test from 'node:test';
import assert from 'node:assert/strict';
import {FLOORS, GRADES, LOOK, RENDER, colourLeft, curveAt} from '../cinematic/look.ts';
import {problems} from '../cinematic/format.ts';
import {loadScene} from '../cinematic/load.mjs';

const {doc} = loadScene('sample-champorado');
const withScene = more => ({...doc, scenes: doc.scenes.map((s, i) => i ? s : {...s, ...more})});

test('the tone curve is a straight line until it is changed', () => {
  for (let x = 0; x <= 1.0001; x += .05) assert.ok(Math.abs(curveAt([0, 0, 0], x) - x) < 1e-9, `at ${x}`);
});
test('each point of the curve lifts its own part, and black and white stay', () => {
  for (const [i, x] of [[0, .25], [1, .5], [2, .75]]) {
    const up = [0, 0, 0]; up[i] = 1;
    assert.ok(curveAt(up, x) > x + .1, `point ${i}`);
    const down = [0, 0, 0]; down[i] = -1;
    assert.ok(curveAt(down, x) < x - .1, `point ${i}`);
  }
  for (const c of [[1, 1, 1], [-1, -1, -1], [1, -1, 1]]) {assert.equal(curveAt(c, 0), 0); assert.equal(curveAt(c, 1), 1);}
});
test('no curve turns light into dark: brighter stays brighter', () => {
  for (const a of [-1, -.4, .5, 1]) for (const b of [-1, 0, 1]) for (const c of [-1, .3, 1]) {
    let last = 0;
    for (let i = 0; i <= 200; i++) {const y = curveAt([a, b, c], i / 200); assert.ok(y >= last - 1e-9 && y >= 0 && y <= 1, `${[a, b, c]} at ${i / 200}`); last = y;}
  }
});
test('every look and render setting is accepted within its limits and refused outside', () => {
  const look = {exposure: .5, contrast: 1.2, saturation: .8, warmth: -.3, curve: [.1, 0, -.2], grade: Object.keys(GRADES)[0], gradeStrength: .5, haze: {distance: 4, intensity: .5}};
  assert.deepEqual(problems({...withScene({look, render: {ink: 1.5, fog: .4, depth: .6, floor: Object.keys(FLOORS)[0]}}), quality: 'high'}), []);
  for (const [name, [least, most]] of Object.entries(LOOK)) for (const n of [least - .1, most + .1, NaN, '1']) {
    const bad = name === 'distance' || name === 'intensity' ? {haze: {distance: 4, intensity: .5, [name]: n}} : {[name]: n};
    assert.match(problems(withScene({look: bad})).join(), new RegExp(name), `${name} ${n}`);
  }
  for (const [name, [least, most]] of Object.entries(RENDER)) for (const n of [least - .1, most + .1, 'x']) assert.match(problems(withScene({render: {[name]: n}})).join(), new RegExp(name));
  assert.match(problems(withScene({look: {curve: [0, 2, 0]}})).join(), /curve/);
  assert.match(problems(withScene({look: {grade: 'sepiaa'}})).join(), /sepiaa/);
  assert.match(problems(withScene({render: {floor: 'lava'}})).join(), /lava/);
  assert.match(problems({...doc, quality: 'ultra'}).join(), /ultra/);
});
test('black and white leaves nothing of the tint of a light, and no look leaves all of it', () => {
  assert.equal(colourLeft(), 1); assert.equal(colourLeft({exposure: 1}), 1); assert.equal(colourLeft({saturation: 2}), 1);
  assert.equal(colourLeft({grade: 'silver'}), 0); assert.equal(colourLeft({grade: 'silver', gradeStrength: 0}), 1); assert.equal(colourLeft({saturation: 0}), 0);
});
