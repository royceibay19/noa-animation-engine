const fs = require('fs');
const f = 'v58-phase4c/tests/camera4c.test.mjs'; let s = fs.readFileSync(f, 'utf8');
function once(a, b) { if (s.split(a).length !== 2) throw Error('miss: ' + a.slice(0, 70)); s = s.replace(a, b); }
once("OCCLUDERS.t4c = [{name: 'pillar', c: [0, 1, 2], s: [.4, 2, .4], role: 'storage'}]; ROOM.t4c = {x: [-5, 5], y: [.3, 3], z: [-3, 8]};",
  "OCCLUDERS.t4c = [{name: 'pillar', c: [0, 1, 2], s: [.4, 2, .4], role: 'storage'}]; ROOM.t4c = {x: [-5, 5], y: [.3, 3], z: [-3, 8]};   // big pillar: used for the swept-path test\nOCCLUDERS.t4cB = [{name: 'pillar', c: [0, 1, 1], s: [.12, 2, .12], role: 'storage'}]; ROOM.t4cB = ROOM.t4c;   // thin pillar near the actor: clear from both ends of a truck, blocks the middle");
once("const mkRun = (extra = {}) => ({key: 't', set: 't4c',", "const mkRun = (extra = {}) => ({key: 't', set: extra.set ?? 't4c',");
once("  const run = mkRun(), n = 30, cams = Array.from({length: n}, (_, i) => stand(-1.5 + 3 * i / (n - 1)));", "  const run = mkRun({set: 't4cB'}), n = 30, cams = Array.from({length: n}, (_, i) => stand(-1.5 + 3 * i / (n - 1)));");
once("for (const c of [cams[0], cams.at(-1)]) assert.ok(verifyTrajectory('t4c', [c], {...run, from: 0, to: 1}).ok, 'endpoint should be clear');\n  const v = verifyTrajectory('t4c', cams, run);", "for (const c of [cams[0], cams.at(-1)]) assert.ok(verifyTrajectory('t4cB', [c], {...run, from: 0, to: 1}).ok, 'endpoint should be clear');\n  const v = verifyTrajectory('t4cB', cams, run);");
once("assert.ok(verifyTrajectory('t4c', Array.from({length: n}, (_, i) => stand(-1.5 + .2 * i / (n - 1))), run).ok);", "assert.ok(verifyTrajectory('t4cB', Array.from({length: n}, (_, i) => stand(-1.5 + .2 * i / (n - 1))), run).ok);");
once("const run = mkRun({visuals: [{id: 'card', visual: 'title_card'}],", "const run = mkRun({set: 't4cB', visuals: [{id: 'card', visual: 'title_card'}],");
once("assert.ok(verifyTrajectory('t4c', wide, run).ok); const v = verifyTrajectory('t4c', tight, run); assert.equal(v.ok, false);", "assert.ok(verifyTrajectory('t4cB', wide, run).ok); const v = verifyTrajectory('t4cB', tight, run); assert.equal(v.ok, false);");
fs.writeFileSync(f, s); console.log('tests fixed 2');
