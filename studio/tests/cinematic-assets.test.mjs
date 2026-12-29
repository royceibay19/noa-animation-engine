// The Asset Explorer: the inventory matches the real files, and what is added stands where it can be seen.
import {test} from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {scan, previewFile} from '../cinematic/scan.mjs';
import {add, freeId, groupOf, OFFERED, remove, titleOf} from '../cinematic/library.ts';
import {BOXES} from '../cinematic/boxes.ts';
import {problems} from '../cinematic/format.ts';
import {loadScene} from '../cinematic/load.mjs';
import {applyView} from '../cinematic/view.ts';

const root = path.join(path.dirname(fileURLToPath(import.meta.url)), '../..');
const {doc} = loadScene('sample-champorado'), stock = scan(), only = s => ({...doc, durationInFrames: s.endFrame - s.startFrame, scenes: [{...s, startFrame: 0, endFrame: s.endFrame - s.startFrame}]});
const EYE = {pos: [.12, 1.75, 5], look: [.16, 1.08, .7], fov: 38};

test('every asset the studio offers is a real part of a real file, and nothing new is left unnoticed', () => {
  assert.deepEqual(stock.missing, []);
  assert.deepEqual(stock.fresh, []);
  assert.equal(stock.assets.filter(a => a.kind !== 'picture').length, Object.values(OFFERED).flat().length);
  for (const a of stock.assets) assert.ok(fs.existsSync(path.join(a.file.startsWith('noa-engine/') ? path.join(root, '..') : root, a.file)), a.file);
});
test('every asset has a title of its own, a group and an up-to-date preview', () => {
  const titles = stock.assets.filter(a => a.kind !== 'picture').map(a => `${a.kind} ${a.title}`);
  assert.deepEqual(titles.filter((t, i) => titles.indexOf(t) !== i), []);
  assert.ok(stock.assets.every(a => a.group));
  assert.deepEqual(stock.assets.filter(a => !a.preview || a.old).map(a => a.name), []);
  const files = stock.assets.map(a => previewFile(a.name).toLowerCase());
  assert.equal(new Set(files).size, files.length);
  for (const name of OFFERED.prop) assert.ok(BOXES[name], `${name} was not measured`);
});
test('a name without its file, and a scene file that uses it, are reported as missing', () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'noa-assets-'));
  const wrong = structuredClone(doc); wrong.scenes[0].props[0].asset = 'props/office#Rocket';
  fs.writeFileSync(path.join(dir, 'broken.json'), JSON.stringify(wrong));
  const {missing} = scan(dir, {...OFFERED, prop: [...OFFERED.prop, 'props/office#Rocket', 'v4:object/rocket']});
  assert.equal(missing.length, 3);
  assert.match(missing.join('\n'), /props\/office#Rocket.*no file has it/);
  assert.match(missing.join('\n'), /Scene file .*there is no prop called "props\/office#Rocket"/s);
  fs.rmSync(dir, {recursive: true});
});
test('a part that nobody listed is found and named by itself', () => {
  const {fresh} = scan(undefined, {...OFFERED, prop: OFFERED.prop.filter(n => n !== 'food/food#BananaCueTray')});
  assert.deepEqual(fresh.map(f => f.name), ['food/food#BananaCueTray']);
  assert.equal(titleOf('food/food#BananaCueTray'), 'Banana cue tray');
  assert.equal(groupOf('food/food#BananaCueTray', 'prop'), 'Food and drink');
  assert.equal(groupOf('props/new#CornerTable', 'prop'), 'Furniture');
});
test('every character and prop can be added to a scene, and the scene file stays correct', () => {
  for (const [kind, names] of [['character', OFFERED.character], ['prop', OFFERED.prop]]) for (const name of names) {
    const {scene, id} = add(name, kind, doc.scenes[0], EYE, BOXES);
    assert.deepEqual(problems(only(scene)), [], name);
    assert.deepEqual(remove(id, scene), doc.scenes[0]);
  }
});
test('adding the same thing again gives it another name and another place', () => {
  let s = doc.scenes[2];
  for (let i = 0; i < 3; i++) s = add('places/mexico#Jar', 'prop', s, {pos: [.08, 1.5, 5.3], look: [.08, .95, .4], fov: 38}, BOXES).scene;
  const jars = s.props.slice(-3);
  assert.deepEqual(jars.map(j => j.id), ['jar', 'jar-2', 'jar-3']);
  for (let i = 0; i < 3; i++) for (let j = 0; j < i; j++) assert.ok(Math.hypot(jars[i].at[0] - jars[j].at[0], jars[i].at[2] - jars[j].at[2]) > .2);
  assert.equal(freeId('migo', s), 'migo-2');
});
test('things stand on the floor, small ones on the table, hanging ones up high', () => {
  const at = (name, s = doc.scenes[0]) => add(name, 'prop', s, EYE, BOXES).scene.props.at(-1).at;
  const clock = 'v4:object/book', empty = {...doc.scenes[0], props: []};
  assert.ok(Math.abs(at(clock, empty)[1] + BOXES[clock].lo[1]) < .011, 'its lowest point is on the floor');
  assert.ok(at('food/adobo#AdoboBowl')[1] + BOXES['food/adobo#AdoboBowl'].lo[1] > .75);
  assert.ok(at('set#Lantern')[1] > 1.5);
});
test('taking away what the camera looks at gives the camera back its own view', () => {
  const s = {...doc.scenes[0], view: {view: 'video', focus: 'migo'}}, t = {...s, view: {view: 'front', focus: 'migo', fov: 30}};
  assert.equal(remove('migo', s).view, undefined);
  assert.deepEqual(remove('migo', t).view, {view: 'front', fov: 30});
  assert.deepEqual(problems(only(remove('migo', t))), []);
});
test('the camera stays outside a large prop it looks at, and small ones are framed as before', () => {
  const see = asset => {const s = {...doc.scenes[2], props: [{id: 'x', asset, at: [0, 0, 0]}], view: {view: 'front', focus: 'x'}}; return applyView(EYE, s, 0, 30, 100).pos[2];};
  assert.ok(see('props/brgy#Jeepney') > BOXES['props/brgy#Jeepney'].hi[2] + 1);
  assert.ok(Math.abs(see('places/mexico#Pod') - see('v4:object/coin')) < .01);
});
