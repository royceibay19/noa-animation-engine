import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {problems, sceneAt, sizeOf} from '../cinematic/format.ts';
import {fromV4, placeOf} from '../cinematic/v4import.ts';
import {listScenes, loadScene, fileOf} from '../cinematic/load.mjs';
import * as names from '../cinematic/names.ts';

const read = f => JSON.parse(fs.readFileSync(new URL(f, import.meta.url), 'utf8'));
const V4 = '../../../noa-engine/src/episode.json';
const sample = () => read('../cinematic/scenes/sample-champorado.json');

test('the sample scene file is correct, and every scene in the list opens', async () => {
  assert.deepEqual(problems(sample()), []);
  const list = listScenes();
  assert.ok(list.some(s => s.id === 'sample-champorado') && list.some(s => s.id === 'v4:episode.json'));
  for (const {id} of list) {const {doc, words} = loadScene(id); assert.ok(doc.scenes.length && words.length, id);}
});
test('mistakes are refused with the place they are in', () => {
  const broken = (change, says) => {const d = sample(); change(d); assert.match(problems(d).join('\n'), says);};
  broken(d => {d.scenes[1].place = 'places/moon#Base';}, /scene "umaga".*places\/moon#Base/);
  broken(d => {d.scenes[1].actors[0].who = 'batman';}, /scene "umaga".*batman/);
  broken(d => {d.scenes[1].props[0].asset = 'food/none#Pizza';}, /food\/none#Pizza/);
  broken(d => {d.scenes[1].light.preset = 'disco';}, /disco/);
  broken(d => {d.scenes[1].startFrame += 5;}, /gap or overlap/);
  broken(d => {d.scenes.at(-1).endFrame -= 1;}, /durationInFrames/);
  broken(d => {d.scenes[0].actors[0].at = [0, 'x', 0];}, /at must be three numbers/);
  broken(d => {d.scenes[0].camera = {type: 'shots', fov: 38, shots: []};}, /camera/);
  broken(d => {d.scenes[1].id = d.scenes[0].id;}, /two scenes are called/);
  broken(d => {d.frame = '4:3';}, /9:16 or 16:9/); broken(d => {d.resolution = 900;}, /540, 720, 1080, 1440/);
  assert.match(problems({scenes: 3}).join(), /not a NOA Cinematic scene file/);
  assert.match(problems(null).join(), /not a NOA Cinematic scene file/);
});
test('the right scene is on at every frame', () => {
  const d = sample();
  assert.equal(sceneAt(d, 0).index, 0);
  for (const [i, s] of d.scenes.entries()) {
    assert.deepEqual([sceneAt(d, s.startFrame).index, sceneAt(d, s.startFrame).local], [i, 0]);
    assert.equal(sceneAt(d, s.endFrame - 1).index, i);
  }
  assert.equal(sceneAt(d, 99999).index, d.scenes.length - 1);
  assert.deepEqual(sizeOf(d), [540, 960]);
});
test('a V4 episode keeps its timing, words and directions', () => {
  const v4 = read(V4), d = fromV4(v4, 'Flood');
  assert.deepEqual(problems(d), []);
  assert.equal(d.durationInFrames, v4.durationInFrames);
  assert.deepEqual(d.scenes.map(s => [s.startFrame, s.endFrame, s.caption]), v4.scenes.map(s => [s.startFrame, s.endFrame, s.caption]));
  assert.deepEqual(d.scenes.map(s => s.light), v4.scenes.map(s => ({preset: 'v4:' + s.lighting, mood: s.emotion})));
  assert.deepEqual(d.scenes.map(s => s.camera.angle), v4.scenes.map(s => s.cameraAngle));
  assert.equal(d.speech, 'v4:speech.json');
  assert.equal(d.scenes.filter(s => s.ending).length, 1);
});
test('what V4 fills in by itself is written out', () => {
  const one = more => fromV4({fps: 30, durationInFrames: 90, scenes: [{startFrame: 0, endFrame: 90, environment: 'park', emotion: 'happy', cameraAngle: 'wide',
    bodyMotion: 'idle', lighting: 'warm', caption: 'x', cameraTransition: 'cut', ...more}]}).scenes[0];
  // the park brings Alex along, and two people stand apart
  assert.deepEqual(one({}).actors.map(a => [a.who, a.at]), [['v4:sam', [-.65, 0, 0]], ['v4:alex', [.65, 0, -.15]]]);
  assert.deepEqual(one({companion: false}).actors.map(a => a.who), ['v4:sam']);
  assert.equal(one({environment: 'desk'}).actors[0].prop, 'phone');
  assert.equal(one({environment: 'home'}).transition, 'flashback');
  const walk = one({companion: false, bodyMotion: 'walk'}).actors[0];
  assert.deepEqual([walk.at, walk.to, walk.arrive], [[-.45, 0, 0], [.45, 0, .65], 179]);
  assert.deepEqual(one({companion: false, bodyMotion: 'walk', actorTo: [1, 0, 0]}).actors[0].arrive, 89);
  assert.equal(one({environment: 'flood', lighting: 'hopeful'}).weather.rain, false);
  assert.deepEqual(one({cameraOverride: {x: 1, y: 2, z: 3, lookX: 0, lookY: 1, lookZ: 0}}).camera, {type: 'shots', fov: 43, shots: [{frame: 0, pos: [1, 2, 3], look: [0, 1, 0]}]});
  assert.equal(one({lighting: 'purple'}).light.preset, 'v4:auto');
  assert.equal(one({environment: 'mars'}).place, 'v4:plain');
});
test('a walking character arrives and stops', () => {
  const a = {at: [0, 0, 0], to: [2, 0, 0], arrive: 60};
  assert.deepEqual(placeOf(a, 0), {at: [0, 0, 0], moving: true});
  assert.deepEqual(placeOf(a, 30).at, [1, 0, 0]);
  assert.deepEqual(placeOf(a, 60), {at: [2, 0, 0], moving: false});
  assert.deepEqual(placeOf({at: [1, 0, 0]}, 30), {at: [1, 0, 0], moving: false});
});
test('an importer refuses a file that is not a V4 episode', () => {
  assert.throws(() => fromV4({scenes: []}), /not a V4 episode/);
  assert.throws(() => fromV4(sample()), /not a V4 episode/);
});
test('every studio asset name points at a part that exists', () => {
  const all = [...names.PLACES, ...names.PROPS].filter(n => !n.startsWith('v4:'));
  assert.ok(all.length > 5);
  for (const n of all) {
    const [file, part] = n.split('#'), text = fs.readFileSync(new URL(`../parts/${file}.tsx`, import.meta.url), 'utf8');
    assert.match(text, new RegExp(`export (function|const) ${part}\\b`), n);
  }
});
test('files outside the project are never opened', () => {
  for (const bad of ['../../../../secret.txt', 'v4:../../package.json', 'C:/Windows/win.ini', 'videos/../../../x']) assert.throws(() => fileOf(bad, 'voice'), /outside/, bad);
  assert.throws(() => loadScene('../package'), /no scene/);
});
test('the page server gives the page, scenes and sound, and nothing else', async () => {
  const {startServer} = await import('../cinematic/serve.mjs'), http = await import('node:http'), {url, close} = await startServer(0);
  try {
    assert.match(await (await fetch(url)).text(), /NOA Cinematic Studio/);
    const got = await (await fetch(`${url}/api/scene?id=v4:episode.json`)).json();
    assert.deepEqual(Object.keys(got.media), ['voice', 'rain', 'thunder']);
    const part = await fetch(url + got.media.voice, {headers: {Range: 'bytes=100-199'}});
    assert.deepEqual([part.status, (await part.arrayBuffer()).byteLength], [206, 100]);
    assert.equal((await fetch(url + got.media.voice, {headers: {Range: 'bytes=999999999-'}})).status, 416);
    assert.equal((await fetch(`${url}/api/scene?id=../../package`)).status, 400);
    assert.equal((await fetch(`${url}/load.mjs`)).status, 404);
    assert.equal((await fetch(url, {method: 'POST'})).status, 405);
    const {port} = new URL(url), other = await new Promise(ok => http.get({host: '127.0.0.1', port, path: '/api/scenes', headers: {Host: 'evil.example'}}, r => {r.resume(); ok(r.statusCode);}));
    assert.equal(other, 403);
    const code = await (await fetch(`${url}/app.js`)).text();
    assert.ok(code.length > 100000 && !code.startsWith('{"error"'), code.slice(0, 400));
  } finally {await close();}
});
