const fs = require('fs'); let s = fs.readFileSync('v54/tests/v54.test.ts', 'utf8');
const rep = (a, b, n = 1) => {const c = s.split(a).length - 1; if (c !== n) throw Error(`count ${c}: ` + a.slice(0, 60)); s = s.split(a).join(b);};
rep("  assert.ok(!frameViolations(BRIDGE, f, {}, []).some(x => /vehicle/.test(x.detail)), 'no vehicle at the camera before the injection');",
    "  const HOLD = {family: 'hold', dir: 1, intensity: 0, window: [0, 1], source: 'auto', reasons: []} as never;   // production stories always carry a camera move (story.json is written before selection)\n  assert.ok(!frameViolations(BRIDGE, f, {}, [], 1, HOLD).some(x => /vehicle/.test(x.detail)), 'no vehicle at the camera before the injection');");
rep("  assert.ok(frameViolations(inj, f, {}, []).some(x => x.kind === 'camera-envelope' && /vehicle probe/.test(x.detail)), 'camera inside a vehicle is flagged');",
    "  assert.ok(frameViolations(inj, f, {}, [], 1, HOLD).some(x => x.kind === 'camera-envelope' && /vehicle probe/.test(x.detail)), 'camera inside a vehicle is flagged');");
fs.writeFileSync('v54/tests/v54.test.ts', s); console.log('ok');
