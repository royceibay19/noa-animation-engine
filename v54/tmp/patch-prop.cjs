const fs = require('fs');
const patch = (f, a, b) => {let s = fs.readFileSync(f, 'utf8'); const c = s.split(a).length - 1; if (c !== 1) throw Error(`${f}: ${c} x ${a.slice(0, 70)}`); fs.writeFileSync(f, s.replace(a, b));};
patch('v54/qc/envqc.ts', `export function propHiddenBy(cam: Cam, p: V3, boxes: Box[], skip: string[]): Box | undefined {
  return boxes.find(b => !skip.includes(b.name) && segHit(cam.pos as V3, p, b));
}`, `export function propHiddenBy(cam: Cam, p: V3, boxes: Box[], skip: string[]): Box | undefined {
  // a prop resting on / held over a surface is inside that surface's (conservative) box: that box is its support, not an occluder
  const inside = (b: Box) => p[0] >= b.min[0] && p[0] <= b.max[0] && p[1] >= b.min[1] && p[1] <= b.max[1] && p[2] >= b.min[2] && p[2] <= b.max[2];
  return boxes.find(b => !skip.includes(b.name) && !inside(b) && segHit(cam.pos as V3, p, b));
}`);
let k = fs.readFileSync('v54/tools/fork54.mjs', 'utf8');
const a = 'return across ? [(h[0] + r[0]) / 2, across.center[1] + .12, across.center[2]]';
if (k.split(a).length !== 2) throw Error('fork');
k = k.replace(a, 'return across ? [(h[0] + r[0]) / 2, across.center[1] + .22, across.center[2]]');
fs.writeFileSync('v54/tools/fork54.mjs', k);
let t = fs.readFileSync('v54/tests/v54.test.ts', 'utf8');
const b = `  assert.equal(propHiddenBy(low, [0, .5, -.3], [{name: 'hero', min: [-.2, 0, -.1], max: [.2, 2, .1]}], ['hero']), undefined);`;
if (t.split(b).length !== 2) throw Error('test');
t = t.replace(b, b + `
  assert.equal(propHiddenBy(low, [0, .5, -.3], [{name: 'table', min: [-.5, 0, -.5], max: [.5, .6, 0]}], []), undefined, 'a prop on (inside the box of) its own table is not hidden by it');
  assert.equal(propHiddenBy(low, [0, .5, -.9], [{name: 'table', min: [-.5, 0, -.5], max: [.5, .6, 0]}], [])?.name, 'table', 'the same table in front of a prop behind it does hide it');`);
fs.writeFileSync('v54/tests/v54.test.ts', t);
console.log('ok');
