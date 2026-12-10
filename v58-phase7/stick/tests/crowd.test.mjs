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
  const later = new Map(crowdAt('kalsada', 1.4).map(p => [p.id, p]));
  const walkers = crowdAt('kalsada', 1).filter(p => p.pose && later.has(p.id));
  assert.ok(walkers.length >= 4);
  for (const a of walkers) {
    const b = later.get(a.id);
    assert.notDeepEqual(a.pose.legs, b.pose.legs);
    assert.equal(Math.sign(b.x - a.x), a.facing, 'walks the way it faces');
  }
});

test('whoever walks out of the picture never comes back', () => {
  const seen = new Set(), gone = new Set();
  let here = new Set();
  for (let t = 0; t < 120; t += .25) {
    const now = new Set(crowdAt('kalsada', t).map(p => p.id));
    for (const id of now) assert.ok(!gone.has(id), `${id} came back at ${t}s`);
    for (const id of here) if (!now.has(id)) gone.add(id);
    for (const id of now) seen.add(id);
    here = now;
  }
  assert.ok(gone.size >= 15, String(gone.size));
});

test('no two walkers look the same, and the street stays busy for a minute', () => {
  const looks = new Map();
  for (let t = 0; t < 60; t += .25) {
    const people = crowdAt('kalsada', t);
    assert.ok(people.filter(p => p.pose).length >= 2, `empty street at ${t}s`);
    for (const p of people) if (p.pose) looks.set(p.id, `${p.who} ${p.shirt}`);
  }
  assert.equal(new Set(looks.values()).size, looks.size);
});

test('no crowd at home, and kalsada can be used in a story', () => {
  assert.deepEqual(crowdAt('home', 3), []);
  assert.ok(ALLOWED.place.includes('kalsada'));
});

test('the crowd carries on across a cut', () => {
  const base = {say: '', time: 'day', action: 'idle', view: 'front', face: 'neutral', prop: null, camera: 'push-in', transition: 'cut', effects: [], card: null, split: null, words: [], place: 'kalsada'};
  const video = {frames: 60, scenes: [{...base, from: 0, to: 30}, {...base, from: 30, to: 60}]};
  const a = stateAt(video, 29).crowd, b = stateAt(video, 30).crowd;
  for (const p of a) {const q = b.find(o => o.id === p.id); if (q) assert.ok(Math.abs(p.x - q.x) < .1, p.id);}
});
