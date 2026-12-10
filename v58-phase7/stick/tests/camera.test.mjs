import test from 'node:test';
import assert from 'node:assert/strict';
import {cameraAt, transitionAt} from '../camera.ts';
import {stateAt} from '../state.ts';
import {ALLOWED} from '../scenes.mjs';

const scene = (over = {}) => ({say: 'x', place: 'home', time: 'day', action: 'idle', view: 'front', face: 'neutral', prop: null, camera: 'push-in', transition: 'cut', effects: [], card: null, split: null, from: 0, to: 90, words: [], ...over});
const sub = (a, b) => a.map((v, i) => v - b[i]);
const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const unit = a => {const l = Math.hypot(...a); return a.map(v => v / l);};
/** Where a world point lands on the 9:16 screen: both numbers within -1..1 means visible. */
function project(cam, point) {
  const fwd = unit(sub(cam.look, cam.pos)), right = unit(cross(fwd, [0, 1, 0])), up = cross(right, fwd), v = sub(point, cam.pos);
  const z = dot(v, fwd), h = Math.tan(cam.fov * Math.PI / 360);
  return [dot(v, right) / (z * h * 9 / 16), dot(v, up) / (z * h)];
}
const dist = c => Math.hypot(...sub(c.pos, c.look));

test('the camera never sits still', () => {
  for (const camera of ALLOWED.camera) assert.notDeepEqual(cameraAt(scene({camera}), 0, 0).pos, cameraAt(scene({camera}), 89, 0).pos, camera);
});

test('push-in gets 6 to 10 percent closer, pull-out goes back', () => {
  const s = scene({camera: 'push-in'}), change = 1 - dist(cameraAt(s, 89, 0)) / dist(cameraAt(s, 0, 0));
  assert.ok(change >= .06 && change <= .10, String(change));
  const o = scene({camera: 'pull-out'});
  assert.ok(dist(cameraAt(o, 89, 0)) > dist(cameraAt(o, 0, 0)));
});

test('no jumps, even in a short scene', () => {
  for (const camera of ALLOWED.camera) for (const len of [90, 12, 3, 1]) {
    const s = scene({camera, to: len});
    for (let f = 1; f < len; f++) assert.ok(Math.hypot(...sub(cameraAt(s, f, 0).pos, cameraAt(s, f - 1, 0).pos)) < .05, `${camera} ${len} ${f}`);
  }
});

test('Noa stays in frame, head to feet', () => {
  for (const camera of ALLOWED.camera) for (let f = 0; f < 90; f++) for (const y of [0, 1.65]) {
    const [x, v] = project(cameraAt(scene({camera}), f, 0), [0, y, 0]);
    assert.ok(Math.abs(x) < .95 && Math.abs(v) < .95, `${camera} frame ${f} y ${y}: ${x.toFixed(2)} ${v.toFixed(2)}`);
  }
});

test('transitions fit short scenes', () => {
  assert.equal(transitionAt(scene({transition: 'cut'}), 0).kind, 'none');
  const count = (transition, len) => Array.from({length: len}, (_, f) => transitionAt(scene({transition, to: len}), f)).filter(t => t.kind === transition).length;
  assert.equal(count('whip', 90), 6);
  assert.equal(count('dissolve', 90), 10);
  assert.equal(count('whip', 3), 3);
  assert.equal(count('dissolve', 3), 3);
  for (let f = 0; f < 3; f++) {const u = transitionAt(scene({transition: 'dissolve', to: 3}), f).u; assert.ok(u >= 0 && u <= 1, String(u));}
});

test('a dissolve carries the last frame of the scene before it', () => {
  const video = {frames: 60, scenes: [scene({to: 30, place: 'work'}), scene({from: 30, to: 60, place: 'mind', transition: 'dissolve'})]};
  const st = stateAt(video, 31);
  assert.equal(st.previous?.scene.place, 'work');
  assert.equal(st.previous?.local, 29);
  assert.equal(stateAt(video, 45).previous, null);
});

test('a whip blurs the end of one scene and the start of the next', () => {
  const video = {frames: 60, scenes: [scene({to: 30}), scene({from: 30, to: 60, transition: 'whip'})]};
  assert.equal(stateAt(video, 15).blur, 0);
  assert.ok(stateAt(video, 29).blur > .5);
  assert.ok(stateAt(video, 30).blur > .5);
  assert.equal(stateAt(video, 45).blur, 0);
});

test('a split scene has a second panel of its own', () => {
  const st = stateAt({frames: 90, scenes: [scene({split: {place: 'store', face: 'happy', action: 'point'}})]}, 40);
  assert.deepEqual([st.split?.scene.place, st.split?.face, st.split?.scene.action], ['store', 'happy', 'point']);
  assert.equal(stateAt({frames: 90, scenes: [scene()]}, 40).split, null);
});
