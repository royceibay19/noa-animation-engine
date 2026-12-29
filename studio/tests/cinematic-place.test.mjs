// Moving, turning, sizing, and undo.
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {loadScene} from '../cinematic/load.mjs';
import {problems} from '../cinematic/format.ts';
import {carried, copy, corners, items, itemOf, put, REACH, setDown, slide} from '../cinematic/place.ts';
import {onScreen} from '../cinematic/library.ts';
import {begin, changedScene, describe, record, redo, undo} from '../cinematic/history.ts';

const {doc} = loadScene('sample-champorado'), [one, two, three] = doc.scenes, v4 = loadScene('v4:episode.json').doc;
const EYE = {pos: [.12, 1.75, 5], look: [.16, 1.08, .7], fov: 38}, near = (a, b, by = .011) => a.forEach((v, i) => assert.ok(Math.abs(v - b[i]) <= by, `${a} is not ${b}`));
const file = s => problems({...doc, scenes: doc.scenes.map(x => x.id === s.id ? s : x)});

test('a thing is moved, turned and sized, and nothing else changes', () => {
  const s = put(two, 'silya', {at: [1, .2, -.5], turn: Math.PI / 2, size: 1.5}), x = s.props.find(p => p.id === 'silya');
  assert.deepEqual([x.at, x.turn, x.size], [[1, .2, -.5], 1.5708, 1.5]);
  assert.deepEqual(s.actors, two.actors); assert.deepEqual(s.props.filter(p => p.id !== 'silya'), two.props.filter(p => p.id !== 'silya'));
  assert.equal(two.props.find(p => p.id === 'silya').at[0], -.55, 'the scene before is not touched');
  assert.deepEqual(file(s), []);
});
test('back to no turn and size 1 leaves nothing behind in the file', () => {
  assert.deepEqual(put(put(two, 'silya', {turn: 1, size: 2}), 'silya', {turn: 0, size: 1}), two);
});
test('things stay within reach, and a turn past the back comes round', () => {
  const x = itemOf(put(two, 'silya', {at: [99, -99, 99], size: 999, turn: 1.5 * Math.PI}), 'silya');
  assert.deepEqual([x.at, x.size], [[REACH.across[1], REACH.up[0], REACH.across[1]], REACH.size[1]]);
  assert.ok(Math.abs(x.turn + Math.PI / 2) < .001);
});
test('what stands on a table or crate comes along, and stays when it is moved itself', () => {
  assert.deepEqual(carried(one, 'mesa'), ['champorado']); assert.deepEqual(carried(three, 'kahon'), ['basket']);
  const s = put(three, 'kahon', {at: [.54, .1, .72]});
  near(itemOf(s, 'basket').at, [.54, .46, .72]);
  assert.deepEqual(itemOf(put(three, 'basket', {at: [2, .36, 0]}), 'kahon').at, [.04, 0, .72]);
  assert.deepEqual(put(one, 'mesa', {at: [0, 0, .25]}), one);
});
test('someone who walks takes the whole path along', () => {
  const a = {...two.actors[0], to: [.6, 0, .4], arrive: 90}, s = {...two, actors: [a, two.actors[1]]}, b = put(s, a.id, {at: [a.at[0] + 1, a.at[1], a.at[2] - .5]}).actors.find(x => x.id === a.id);
  near(b.to, [a.to[0] + 1, a.to[1], a.to[2] - .5]); assert.equal(b.arrive, a.arrive);
});
test('set down: on the table, on the crate, or on the floor', () => {
  near(itemOf(setDown(put(one, 'champorado', {at: [.3, 2, .3]}), 'champorado'), 'champorado').at, [.3, .8, .3], .03);
  near(itemOf(setDown(put(one, 'champorado', {at: [2, 2, .3]}), 'champorado'), 'champorado').at, [2, 0, .3], .03);
  near(itemOf(setDown(put(three, 'basket', {at: [.04, 1, .72]}), 'basket'), 'basket').at, [.04, .38, .72], .03);
  // under the table is not on it
  near(itemOf(setDown(put(one, 'champorado', {at: [0, .2, .25]}), 'champorado'), 'champorado').at, [0, 0, .25], .03);
  assert.deepEqual(setDown(one, 'migo'), one);
});
test('dragging keeps the thing under the pointer', () => {
  for (const [dx, dy] of [[.3, 0], [-.4, -.1], [.1, .08]]) {
    const at = [.2, 0, .5], from = onScreen(EYE, at), to = onScreen(EYE, slide(EYE, at, dx, dy));
    near(to.slice(0, 2), [from[0] + dx, from[1] + dy], 1e-6);
    assert.equal(slide(EYE, at, dx, dy)[1], 0);
  }
  near(slide(EYE, [.2, 0, .5], 0, 0), [.2, 0, .5], 1e-9);
  // over the horizon, and a thing at eye height: never far away or behind the camera
  for (const at of [[.2, 0, .5], [0, 1.7, 0]]) for (const dy of [.5, 1.5]) assert.ok(Math.hypot(...slide(EYE, at, 0, dy)) < 16);
});
test('the box around a thing turns and grows with it', () => {
  const box = c => [0, 1, 2].map(i => Math.max(...c.map(p => p[i])) - Math.min(...c.map(p => p[i]))), x = itemOf(two, 'mesa'), [w, h, d] = box(corners(x, x.at));
  near(box(corners({...x, turn: Math.PI / 2, size: 2}, x.at)), [d * 2, h * 2, w * 2], 1e-6);
});
test('a copy stands beside it, has its own name, and only one of them speaks', () => {
  for (const s of [...doc.scenes, v4.scenes[0]]) for (const x of items(s)) {
    const {scene, id} = copy(s, x.id, EYE), y = itemOf(scene, id);
    assert.ok(Math.hypot(y.at[0] - x.at[0], y.at[2] - x.at[2]) > .1); assert.equal(items(scene).length, items(s).length + 1);
    assert.equal(scene.actors.filter(a => a.speaks).length, s.actors.filter(a => a.speaks).length);
    if (s !== v4.scenes[0]) assert.deepEqual(file(scene), []);
  }
});
test('undo and redo go back and forth, one step for one drag', () => {
  const change = (d, s) => ({...d, scenes: d.scenes.map(x => x.id === s.id ? s : x)});
  let h = begin(doc);
  for (let i = 1; i <= 5; i++) h = record(h, change(h.now, put(h.now.scenes[1], 'silya', {at: [i / 10, 0, 0]})), 1);
  const dragged = h.now;
  assert.equal(h.past.length, 1); assert.equal(describe(h.past[0], h.now), 'move silya');
  h = record(h, change(h.now, put(h.now.scenes[1], 'silya', {turn: 1})), 2);
  assert.equal(describe(h.past[1], h.now), 'turn silya');
  h = undo(h); assert.equal(h.now, dragged); h = undo(h); assert.equal(h.now, doc); assert.equal(undo(h), h);
  h = redo(h); assert.equal(h.now, dragged); assert.equal(h.future.length, 1);
  // a new change after going back starts from there, also with the same press of the mouse
  h = record(h, {...h.now, quality: 'draft'}, 2);
  assert.equal(h.future.length, 0); assert.equal(h.past.length, 2); assert.equal(redo(h), h); assert.equal(describe(dragged, h.now), 'change the quality');
});
test('a step says what it was and in which scene', () => {
  const change = (d, s) => ({...d, scenes: d.scenes.map(x => x.id === s.id ? s : x)}), said = s => describe(doc, change(doc, s));
  assert.equal(said(put(one, 'mesa', {at: [1, 0, 0]})), 'move mesa and what is on it');
  assert.equal(said(put(two, 'silya', {size: 2})), 'resize silya');
  assert.equal(said({...two, props: two.props.slice(1)}), 'remove mesa');
  assert.equal(said(copy(two, 'silya', EYE).scene), 'add chair');
  assert.equal(said({...two, place: 'set#Room'}), 'change the place to Plain room');
  assert.equal(said({...two, view: {view: 'left'}}), 'change the camera');
  assert.equal(changedScene(doc, change(doc, {...three, view: {view: 'left'}})), 2);
});
test('undo keeps the last 200 steps', () => {
  let h = begin(doc); for (let i = 0; i < 250; i++) h = record(h, {...doc, title: String(i)}, i);
  assert.equal(h.past.length, 200);
});
