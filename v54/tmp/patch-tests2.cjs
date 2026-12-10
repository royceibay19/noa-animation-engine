const fs = require('fs');
let f = fs.readFileSync('v54/env/families.ts', 'utf8');
if (!f.includes(`L.module('unfinished-bridge');`)) throw Error('mod'); f = f.replace(`L.module('unfinished-bridge');`, `L.module('bridge-piers-deck');`); fs.writeFileSync('v54/env/families.ts', f);
let s = fs.readFileSync('v54/tests/v54.test.ts', 'utf8');
const rep = (a, b) => {if (!s.includes(a)) throw Error('missing ' + a.slice(0, 70)); s = s.replace(a, b);};
rep("    for (const ln of L.lanes) for (const q of ln.pts) assert.ok(q[2] <= marksZ - 3, `${f.key} lane ${ln.name} not behind the story`);",
    "    const mx = [m.left.pos[0], m.center.pos[0], m.right.pos[0]];\n    for (const ln of L.lanes) for (const q of ln.pts) assert.ok(q[2] <= marksZ - 3 || Math.min(...mx.map(x => Math.abs(x - q[0]))) >= 3, `${f.key} lane ${ln.name} neither behind nor beside the story`);");
rep("alignToNarration(a.sentences, {duration: 8, words:", "alignToNarration(a.sentences, {ready: true, duration: 8, words:");
const a = s.indexOf("  const s = BRIDGE.shots.find((x: {startFrame: number}) => x.startFrame >= run.from && x.startFrame < run.to), f = s.startFrame + 5;");
const b = s.indexOf("});", a);
s = s.slice(0, a) + `  // inject a vehicle whose track passes exactly through the camera position at frame f: QC must flag it
  const s = BRIDGE.shots.find((x: {startFrame: number}) => x.startFrame >= run.from && x.startFrame < run.to), f = s.startFrame + 5;
  const cam = faces(BRIDGE, f, {}).cam;
  assert.ok(!frameViolations(BRIDGE, f, {}, []).some(x => /vehicle/.test(x.detail)), 'no vehicle at the camera before the injection');
  const inj = JSON.parse(JSON.stringify(BRIDGE));
  inj.env54.runs[run.key].vehicles = [{id: 'probe', kind: 'jeepney', lane: 'test', from: [cam.pos[0], 0, cam.pos[2]], to: [cam.pos[0], 0, cam.pos[2] - .01], f0: f - 2, f1: f + 2, color: '#fff'}];
  assert.ok(frameViolations(inj, f, {}, []).some(x => x.kind === 'camera-envelope' && /vehicle probe/.test(x.detail)), 'camera inside a vehicle is flagged');
` + s.slice(b);
fs.writeFileSync('v54/tests/v54.test.ts', s); console.log('ok');
