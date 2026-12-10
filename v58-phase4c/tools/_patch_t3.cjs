const fs = require('fs');
const f = 'v58-phase4c/tests/camera4c.test.mjs'; let s = fs.readFileSync(f, 'utf8');
function once(a, b) { if (s.split(a).length !== 2) throw Error('miss: ' + a.slice(0, 70)); s = s.replace(a, b); }
once("OCCLUDERS.t4cB = [{name: 'pillar', c: [0, 1, 1], s: [.12, 2, .12], role: 'storage'}]; ROOM.t4cB = ROOM.t4c;   // thin pillar near the actor: clear from both ends of a truck, blocks the middle",
  "OCCLUDERS.t4cB = [{name: 'pillar', c: [0, 1.15, 1], s: [.12, .5, .12], role: 'storage'}]; ROOM.t4cB = ROOM.t4c;   // short blocker at FACE height only: clear from both ends of a truck, hides the face in the middle (hands / body are below it)");
once("const run = mkRun({set: 't4cB', visuals: [{id: 'card', visual: 'title_card'}],", "const run = mkRun({set: 't4c0', visuals: [{id: 'card', visual: 'title_card'}],");
once("assert.ok(verifyTrajectory('t4cB', wide, run).ok); const v = verifyTrajectory('t4cB', tight, run); assert.equal(v.ok, false);", "assert.ok(verifyTrajectory('t4c0', wide, run).ok); const v = verifyTrajectory('t4c0', tight, run); assert.equal(v.ok, false); assert.match(v.fail, /outside safe frame/);");
fs.writeFileSync(f, s); console.log('tests fixed 3');
