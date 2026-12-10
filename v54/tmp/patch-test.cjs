const fs = require('fs'); let s = fs.readFileSync('v54/tests/v54.test.ts', 'utf8');
const a = s.indexOf("test('QC: background people are never protected faces;"), b = s.indexOf('// ------------------------------------------------------------------ production + reproducibility');
s = s.slice(0, a) + `test('QC: background people are never protected faces; utensil-face and prop-hidden geometry is exact', () => {
  const run = BRIDGE.runs.find((r: {scene: {actors: {id: string}[]}}) => r.scene.actors.some(a => a.id.startsWith('extra')));
  assert.ok(run, 'the bridge story has background people');
  for (let f = run.from; f < run.to; f += 15) assert.ok(faces(BRIDGE, f, {}).list.every(x => !x.id.startsWith('extra')));
  // camera 3 m in front of a face at 1.24 m; a ladle held just below the chin, centred -> crosses; 0.5 m to the side -> clear
  const cam = {pos: [0, 1.24, 3] as [number, number, number], look: [0, 1.24, 0] as [number, number, number], fov: 40};
  const face = {id: 'hero', x: .5, y: .5, r: .1, depth: 3};
  assert.equal(ladleCrossesFace(cam, [0, 1.0, .1], face), true);
  assert.equal(ladleCrossesFace(cam, [.5, 1.0, .1], face), false);
  assert.equal(ladleCrossesFace(cam, [0, .3, .1], face), false, 'a ladle at the hip does not reach the face');
  assert.equal(ladleCrossesFace(cam, [0, 1.0, -.5], face), false, 'a ladle behind the face is not over it');
  // a prop behind the office counter collider is hidden; above it, or the holder's own body, is not
  const boxes = envBoxes({env54: {mode: 'v54', seed: 1, preset: 'standard', runs: {r: {key: 'gov_office/office_floor', seed: 1, timeOfDay: 'day', weather: 'clear', vehicles: [], extras: []}}}}, {key: 'r', location: 'gov_office/office_floor'}, 0);
  const low = {pos: [0, .5, 3] as [number, number, number], look: [0, .5, 0] as [number, number, number], fov: 40};
  assert.match(propHiddenBy(low, [0, .5, -.3], boxes, [])?.name ?? '', /service-counter/);
  assert.equal(propHiddenBy(cam, [0, 1.1, -.3], boxes, []), undefined);
  assert.equal(propHiddenBy(low, [0, .5, -.3], [{name: 'hero', min: [-.2, 0, -.1], max: [.2, 2, .1]}], ['hero']), undefined);
});

` + s.slice(b);
s = s.replace("import {envBoxes, checks54} from '../qc/envqc.ts';", "import {envBoxes, ladleCrossesFace, propHiddenBy} from '../qc/envqc.ts';");
fs.writeFileSync('v54/tests/v54.test.ts', s); console.log('ok');
