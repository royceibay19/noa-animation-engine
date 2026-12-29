// The timeline: cuts, faces and poses, walks, camera shots.
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {loadScene} from '../cinematic/load.mjs';
import {problems} from '../cinematic/format.ts';
import {placeOf} from '../cinematic/v4import.ts';
import {addShot, beats, canSplit, LEAST, lengthOf, moveBeat, moveCut, moveEnd, moveShot, removeBeat, removeScene, removeShot, setBeat, setGlide, setWalk, snap, split} from '../cinematic/timing.ts';

const {doc} = loadScene('sample-champorado'), v4 = loadScene('v4:episode.json').doc, [one, two, three] = doc.scenes, EYE = {pos: [1, 2, 3], look: [0, 1, 0], fov: 38};
/** Which face and pose everyone has at a frame of the video. */
const acting = (d, frame) => {const s = d.scenes.find(x => frame < x.endFrame), at = frame - s.startFrame; return s.actors.map(a => ['face', 'arms'].map(c => beats(a, c, lengthOf(s)).findLast(b => b.frame <= at).name).join());};
const ok = d => assert.deepEqual(problems(d), []);

test('faces and poses are read as stretches, also for someone without any', () => {
  assert.deepEqual(beats(one.actors[0], 'face', 130), [{frame: 0, to: 45, name: 'shocked'}, {frame: 45, to: 90, name: 'think'}, {frame: 90, to: 130, name: 'shocked'}]);
  assert.deepEqual(beats({id: 'x', who: 'migo', at: [0, 0, 0]}, 'arms', 50), [{frame: 0, to: 50, name: 'rest'}]);
});
test('moving a cut keeps acting on its words, and the length of the video', () => {
  for (const by of [-60, -7, 7, 60, 150]) {
    const d = moveCut(doc, 1, 130 + by); ok(d);
    assert.equal(d.durationInFrames, 680); assert.equal(d.scenes[0].endFrame, 130 + by); assert.equal(d.scenes[1].startFrame, 130 + by);
    // only frames that show the same scene before and after can be the same
    for (let f = 0; f < 680; f += 3) if (f < Math.min(130, 130 + by) || f >= Math.max(130, 130 + by)) assert.deepEqual(acting(d, f), acting(doc, f), `frame ${f} with the cut moved ${by}`);
    assert.deepEqual(d.scenes[2], three);
  }
  // the later camera change stays on its word, the opening move goes with the cut
  const shots = moveCut(doc, 1, 160).scenes[1].camera.shots;
  assert.deepEqual(shots.map(h => h.frame), [0, 15, 173]);
  assert.deepEqual(moveCut(doc, 1, 130), doc);
});
test('a cut cannot pass its neighbours, and shots keep their order', () => {
  assert.equal(moveCut(doc, 1, -50).scenes[1].startFrame, LEAST); assert.equal(moveCut(doc, 1, 9999).scenes[1].startFrame, 415 - LEAST);
  for (const to of [-50, 380, 9999]) ok(moveCut(doc, 1, to));
  assert.equal(moveCut(doc, 0, 50), doc);
});
test('the end of the video moves on its own', () => {
  const d = moveEnd(doc, 900); ok(d); assert.equal(d.durationInFrames, 900); assert.deepEqual(d.scenes.slice(0, 2), doc.scenes.slice(0, 2));
  assert.equal(moveEnd(doc, 0).durationInFrames, 415 + LEAST); assert.equal(moveEnd(doc, 1e9).durationInFrames, 18000);
});
test('a scene taken out leaves its time to its neighbour', () => {
  for (const i of [0, 1, 2]) {const d = removeScene(doc, i); ok(d); assert.equal(d.scenes.length, 2); assert.equal(d.durationInFrames, 680);}
  const d = removeScene(doc, 0);
  assert.deepEqual([d.scenes[0].id, d.scenes[0].startFrame], ['umaga', 0]);
  for (let f = 130; f < 680; f += 5) assert.deepEqual(acting(d, f), acting(doc, f));
  const w = removeScene(v4, v4.scenes.length - 1); ok(w); assert.equal(w.scenes.at(-1).ending, true);
  let last = doc; for (let i = 0; i < 5; i++) last = removeScene(last, 0); assert.equal(last.scenes.length, 1);
});
test('a scene cut in two goes on where it was', () => {
  for (const at of [10, 60, 147, 150, 203, 250, 275]) {
    const d = split(doc, 1, at, EYE); ok(d);
    assert.deepEqual(d.scenes.map(s => s.id), ['tanong', 'umaga', 'umaga-2', 'mexico']);
    for (let f = 0; f < 680; f += 1) assert.deepEqual(acting(d, f), acting(doc, f), `cut at ${at}, frame ${f}`);
  }
  // in the middle of the opening glide (15 to 69) it starts from where the camera is, and travels on
  const half = split(doc, 1, 40, EYE).scenes[2].camera.shots;
  assert.deepEqual(half.map(h => [h.frame, h.glide]), [[0, undefined], [1, 28], [163, undefined]]); assert.deepEqual(half[0].pos, EYE.pos); assert.deepEqual(half[1].pos, two.camera.shots[1].pos);
  assert.deepEqual(split(doc, 1, 100, EYE).scenes[2].camera.shots[0].pos, two.camera.shots[1].pos);
  assert.ok(!canSplit(two, 5) && !canSplit(two, 280)); assert.equal(split(doc, 1, 5, EYE), doc);
  // breathing and rain run on; taking the new half out again leaves the scene as it was
  const cut = split(doc, 1, 100, EYE); assert.deepEqual([cut.scenes[1].part, cut.scenes[2].part], [{from: 0, of: 285}, {from: 100, of: 285}]); assert.deepEqual(removeScene(cut, 2), doc);
  assert.deepEqual(moveCut(cut, 2, 250).scenes[2].part, {from: 120, of: 285});
  const again = split(split(doc, 1, 100, EYE), 1, 50, EYE); ok(again); assert.equal(new Set(again.scenes.map(s => s.id)).size, 5);
  const end = split(v4, 4, 60, EYE); ok(end); assert.deepEqual(end.scenes.map(s => !!s.ending), [false, false, false, false, false, true]);
});
test('someone walks on over a cut that is added or moved', () => {
  const where = (d, f) => {const s = d.scenes.find(x => f < x.endFrame); return placeOf(s.actors[0], f - s.startFrame);};
  const walk = {...doc, scenes: doc.scenes.map(s => s === two ? setWalk(s, 'tatay', {to: [2, 0, 1], leave: 20, arrive: 200}) : s)}; ok(walk);
  assert.equal(placeOf(walk.scenes[1].actors[0], 10).moving, false); assert.deepEqual(placeOf(walk.scenes[1].actors[0], 10).at, two.actors[0].at); assert.deepEqual(placeOf(walk.scenes[1].actors[0], 200).at, [2, 0, 1]);
  const near = (a, b) => a.at.forEach((v, i) => assert.ok(Math.abs(v - b.at[i]) < 1e-9));
  for (const d of [split(walk, 1, 90, EYE), split(walk, 1, 210, EYE), moveCut(walk, 1, 200), moveCut(walk, 1, 100)]) {ok(d); for (let f = 215; f < 415; f += 5) near(where(d, f), where(walk, f));}
  // through the whole scene: also in a longer one
  const whole = {...doc, scenes: doc.scenes.map(s => s === three ? setWalk(s, 'lupita', {to: [2, 0, 1]}) : s)}; assert.equal(moveEnd(whole, 900).scenes[2].actors[0].arrive, 900 - 415 - 1);
  const cut = split(whole, 2, 100, EYE); ok(cut); for (let f = 415; f < 680; f += 5) near(where(cut, f), where(whole, f));
  assert.deepEqual(setWalk(walk.scenes[1], 'tatay', null), two);
});
test('a face or pose is added, moved, changed and taken out', () => {
  let s = setBeat(two, 'migo', 'face', 100, 'laugh');
  assert.deepEqual(beats(s.actors[1], 'face', 285).map(b => [b.frame, b.name]), [[0, 'think'], [35, 'sweat'], [100, 'laugh'], [147, 'think']]);
  assert.deepEqual(beats(s.actors[1], 'arms', 285), beats(two.actors[1], 'arms', 285), 'the pose stays');
  s = setBeat(s, 'migo', 'face', 100, 'sad'); assert.equal(beats(s.actors[1], 'face', 285).length, 4);
  let m = moveBeat(s, 'migo', 'face', 100, 120); assert.equal(m.frame, 120); m = moveBeat(m.scene, 'migo', 'face', 120, 9999); assert.equal(m.frame, 146); m = moveBeat(m.scene, 'migo', 'face', 146, -5); assert.equal(m.frame, 36);
  assert.deepEqual(removeBeat(m.scene, 'migo', 'face', 36), two); assert.equal(removeBeat(two, 'migo', 'face', 0), two);
  // shocked, think, shocked: another face in the middle leaves the last one alone
  assert.deepEqual(beats(setBeat(one, 'migo', 'face', 45, 'laugh').actors[0], 'face', 130).map(b => [b.frame, b.name]), [[0, 'shocked'], [45, 'laugh'], [90, 'shocked']]);
  assert.deepEqual(beats(moveBeat(one, 'migo', 'face', 45, 60).scene.actors[0], 'face', 130).map(b => b.frame), [0, 60, 90]);
  // the face goes, the pose that was written with it stays
  const apart = moveBeat(two, 'migo', 'face', 147, 200).scene.actors[1]; assert.deepEqual([beats(apart, 'face', 285)[2].frame, beats(apart, 'arms', 285)[1].frame], [200, 147]);
  assert.equal(moveBeat(two, 'migo', 'face', 0, 20).scene, two);
});
test('camera shots: added from what the picture shows, moved, slowed and taken out', () => {
  const s = addShot({...two, view: {view: 'left'}}, 100, EYE, EYE); assert.equal(s.view, undefined);
  assert.deepEqual(s.camera.shots.map(h => h.frame), [0, 15, 100, 203]); assert.ok(s.camera.shots.every(h => h.fov === undefined)); assert.deepEqual(removeShot(s, 2), two);
  assert.deepEqual(addShot(s, 100, {...EYE, pos: [9, 9, 9]}, EYE).camera.shots.map(h => h.frame), [0, 15, 100, 203]);
  assert.deepEqual(addShot(two, 0, EYE, EYE).camera.shots.map(h => h.pos[0]), [1, .05, -.8]);
  assert.deepEqual(addShot(two, 100, {...EYE, fov: 50}, EYE).camera.shots.map(h => h.fov), [38, 38, 50, 38]);
  assert.equal(moveShot(s, 2, 9999).camera.shots[2].frame, 202); assert.equal(moveShot(s, 2, 0).camera.shots[2].frame, 16); assert.equal(moveShot(s, 0, 50), s);
  assert.equal(setGlide(s, 2, 45).camera.shots[2].glide, 45); assert.deepEqual(setGlide(setGlide(s, 2, 45), 2, 0), s);
  const old = addShot(v4.scenes[0], 60, EYE, {pos: [0, 1, 5], look: [0, 1, 0], fov: 43}); assert.deepEqual(old.camera.shots.map(h => h.frame), [0, 60]);
  ok({...v4, scenes: v4.scenes.map((x, i) => i ? x : old)}); ok({...doc, scenes: [one, addShot(two, 100, {...EYE, fov: 50}, EYE), three]});
});
test('dragging catches on the nearest word or cut, only when it is close', () => {
  assert.equal(snap(100, [90, 97, 104], 5), 97); assert.equal(snap(100, [90, 110], 5), 100); assert.equal(snap(100.4, [], 5), 100);
});
