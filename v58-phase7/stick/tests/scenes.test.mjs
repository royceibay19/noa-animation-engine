import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import {loadScenes, scriptText, timeScenes, SceneError} from '../scenes.mjs';

const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'stick-scenes-'));
let n = 0;
const file = obj => {const f = path.join(tmp, `s${n++}.json`); fs.writeFileSync(f, typeof obj === 'string' ? obj : JSON.stringify(obj)); return f;};
const list = scenes => ({title: 't', scenes});
const words = (text, step = .4) => text.split(/\s+/).map((t, i) => ({text: t, start: i * step, end: i * step + .3}));

test('defaults are filled', () => {
  const s = loadScenes(file(list([{say: 'Oo.', place: 'home'}]))).scenes[0];
  assert.deepEqual({time: s.time, action: s.action, view: s.view, face: s.face, prop: s.prop, camera: s.camera, transition: s.transition, effects: s.effects, card: s.card, split: s.split},
    {time: 'day', action: 'idle', view: 'front', face: 'neutral', prop: null, camera: 'push-in', transition: 'cut', effects: [], card: null, split: null});
});

test('unknown value names scene, field and choices', () => {
  assert.throws(() => loadScenes(file(list([{say: 'A', place: 'home'}, {say: 'B', place: 'beach'}]))),
    e => e instanceof SceneError && /scene 2.*place.*beach.*work, home/.test(e.message));
  assert.throws(() => loadScenes(file(list([{say: 'A', place: 'home', effects: ['sweat', 'fire']}]))), /scene 1.*effects.*fire/);
  assert.throws(() => loadScenes(file(list([{say: 'A', place: 'home', split: {place: 'moon'}}]))), /scene 1.*split.*moon/);
});

test('unknown field is refused', () => {
  assert.throws(() => loadScenes(file(list([{say: 'A', place: 'home', colour: 'red'}]))), /scene 1.*colour/);
});

test('missing say or place is refused', () => {
  assert.throws(() => loadScenes(file(list([{place: 'home'}]))), /scene 1.*say/);
  assert.throws(() => loadScenes(file(list([{say: '  ', place: 'home'}]))), /scene 1.*say/);
  assert.throws(() => loadScenes(file(list([{say: 'A'}]))), /scene 1.*place/);
});

test('broken files are explained', () => {
  assert.throws(() => loadScenes(file('{not json')), e => e instanceof SceneError && /not valid JSON/.test(e.message));
  assert.throws(() => loadScenes(file({scenes: []})), /no scenes/);
});

test('a card must have its numbers', () => {
  assert.throws(() => loadScenes(file(list([{say: 'A', place: 'home', card: {type: 'money', label: 'x', from: 5}}]))), /scene 1.*card.*to/);
  assert.throws(() => loadScenes(file(list([{say: 'A', place: 'home', card: {type: 'pie'}}]))), /scene 1.*card.*pie/);
  assert.ok(loadScenes(file(list([{say: 'A', place: 'home', card: {type: 'ledger', rows: [{label: 'Sahod', amount: 12000}]}}]))));
});

test('scriptText joins every line', () => {
  assert.equal(scriptText(loadScenes(file(list([{say: 'Una.', place: 'home'}, {say: 'Pangalawa.', place: 'work'}])))), 'Una.\nPangalawa.');
});

test('scenes tile the video', () => {
  const l = loadScenes(file(list([{say: 'Isa dalawa', place: 'home'}, {say: 'tatlo', place: 'home'}, {say: 'apat lima', place: 'work'}])));
  const t = timeScenes(l, words('Isa dalawa tatlo apat lima'), 2.0);
  assert.equal(t[0].from, 0);
  assert.equal(t[0].to, t[1].from);
  assert.equal(t[1].to, t[2].from);
  assert.equal(t[1].from, 24);
  assert.equal(t[2].to, Math.ceil(2.5 * 30));
  assert.deepEqual(t.map(s => s.words.length), [2, 1, 2]);
});

test('a very short line still gets at least one frame', () => {
  const l = loadScenes(file(list([{say: 'Oo.', place: 'home'}, {say: 'Hindi.', place: 'home'}])));
  const t = timeScenes(l, [{text: 'Oo', start: 0, end: .01}, {text: 'Hindi', start: .01, end: .02}], .02);
  for (const s of t) assert.ok(s.to - s.from >= 1, `${s.from}..${s.to}`);
});

test('splitting differences are tolerated', () => {
  const l = loadScenes(file(list([{say: 'Araw-araw siyang', place: 'work'}])));
  const t = timeScenes(l, [{text: 'Araw', start: 0, end: .3}, {text: '-araw', start: .3, end: .6}, {text: 'siyang', start: .6, end: 1}], 1);
  assert.equal(t[0].words.length, 3);
});

test('edited text is caught', () => {
  const spoken = words('Una dalawa tatlo apat');
  const l = loadScenes(file(list([{say: 'Una', place: 'home'}, {say: 'dalawa', place: 'home'}, {say: 'iba na ito', place: 'home'}, {say: 'apat', place: 'home'}])));
  assert.throws(() => timeScenes(l, spoken, 2), e => e instanceof SceneError && /scene 3 .*does not match the voice/.test(e.message));
});

test('leftover spoken words are caught', () => {
  const l = loadScenes(file(list([{say: 'Una', place: 'home'}])));
  assert.throws(() => timeScenes(l, words('Una dalawa'), 1), /does not match the voice/);
});
