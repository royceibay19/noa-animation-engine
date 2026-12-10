import test from 'node:test';
import assert from 'node:assert/strict';
import {noaSvg, WHO} from '../noa.ts';
import {crowdAt} from '../crowd.ts';
import {ALLOWED} from '../scenes.mjs';
import {stateAt} from '../state.ts';

const draw = who => noaSvg({design: 'b', view: 'front', face: 'neutral', who});

test('there are stick figures from baby to elderly, all different', () => {
  for (const who of ['baby', 'child', 'teen', 'woman', 'man', 'lola']) assert.ok(WHO.includes(who), who);
  assert.equal(new Set(WHO.map(draw)).size, WHO.length);
});

test('everyone is a moreno stick figure with two legs; only Noa wears the star', () => {
  for (const who of WHO) for (const view of ['front', 'side', 'back']) {
    const svg = noaSvg({design: 'b', view, face: 'neutral', who});
    assert.equal((svg.match(/data-leg/g) ?? []).length, 2, `${who} ${view}`);
    assert.match(svg, /#BA7A4E/, `${who} ${view}`);
    assert.doesNotMatch(svg, /NaN|undefined/, `${who} ${view}`);
  }
  for (const who of WHO) assert.equal(draw(who).includes('#FFE5AA'), who === 'noa', who);
  assert.equal(draw('noa'), draw(undefined));
});

test('the street is busy with people of several ages, all behind the storyteller', () => {
  const people = crowdAt('kalsada', 2);
  assert.ok(people.length >= 7, String(people.length));
  assert.ok(new Set(people.map(p => p.who)).size >= 5);
  for (let t = 0; t < 20; t += .5) for (const p of crowdAt('kalsada', t)) assert.ok(p.z <= -.8, `${p.who} is in front at ${t}s`);
});

test('people walk, and their legs move', () => {
  const walkers = crowdAt('kalsada', 1).map((p, i) => [p, crowdAt('kalsada', 1.4)[i]]).filter(([a]) => a.pose);
  assert.ok(walkers.length >= 4);
  for (const [a, b] of walkers) {
    assert.notEqual(a.x, b.x);
    assert.notDeepEqual(a.pose.legs, b.pose.legs);
    assert.equal(Math.sign(b.x - a.x), a.facing, 'walks the way it faces');
  }
});

test('no crowd at home, and kalsada can be used in a story', () => {
  assert.deepEqual(crowdAt('home', 3), []);
  assert.ok(ALLOWED.place.includes('kalsada'));
});

test('the crowd carries on across a cut', () => {
  const base = {say: '', time: 'day', action: 'idle', view: 'front', face: 'neutral', prop: null, camera: 'push-in', transition: 'cut', effects: [], card: null, split: null, words: [], place: 'kalsada'};
  const video = {frames: 60, scenes: [{...base, from: 0, to: 30}, {...base, from: 30, to: 60}]};
  const a = stateAt(video, 29).crowd, b = stateAt(video, 30).crowd;
  a.forEach((p, i) => assert.ok(Math.abs(p.x - b[i].x) < .1 || Math.abs(p.x - b[i].x) > 4, p.who));
});
