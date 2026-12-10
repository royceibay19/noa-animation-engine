const fs = require('fs');
const patch = (f, a, b) => {let s = fs.readFileSync(f, 'utf8'); const c = s.split(a).length - 1; if (c !== 1) throw Error(`${f}: ${c} x ${a.slice(0, 70)}`); fs.writeFileSync(f, s.replace(a, b));};
// slim stall = a low (0.72 m) table: a short vendor's face and the hand-over above it stay visible
patch('v54/env/modules.ts', `  L.box([x, .82, z], [w, .05, d], '#9c7a50');`, `  const top = d < .6 ? .72 : .82;
  L.box([x, top, z], [w, .05, d], '#9c7a50');`);
patch('v54/env/modules.ts', `    L.box([cx, .85 + trayH / 2, z + .05 * d / .8], [.38, trayH, Math.min(.32, d - .12)], '#b8915c');`, `    L.box([cx, top + .03 + trayH / 2, z + .05 * d / .8], [.38, trayH, Math.min(.32, d - .12)], '#b8915c');`);
patch('v54/env/modules.ts', `    for (let k = 0; k < 6; k++) L.sph([cx + (k % 3 - 1) * .1, .85 + trayH + (low ? .03 : .03), z + (k < 3 ? -.04 : .1) * d / .8], low ? .04 : .055, fruit, {shadow: false});`,
  `    for (let k = 0; k < 6; k++) L.sph([cx + (k % 3 - 1) * .1, top + .03 + trayH + .03, z + (k < 3 ? -.04 : .1) * d / .8], low ? .04 : .055, fruit, {shadow: false});`);
patch('v54/env/modules.ts', `[x + w / 2 + .1, d < .6 ? .97 : 1.1, z + d / 2 + .03]);   // slim stall: trays only`, `[x + w / 2 + .1, d < .6 ? .86 : 1.1, z + d / 2 + .03]);   // slim stall: low table + flat trays`);
patch('v54/env/modules.ts', `  L.box([x, .41, z + d / 2 - .02], [w, .8, .03], R.pick(['#5d8fbf', '#c45a42', '#e0b648']));`, `  L.box([x, top / 2, z + d / 2 - .02], [w, top - .02, .03], R.pick(['#5d8fbf', '#c45a42', '#e0b648']));`);
patch('v54/env/families.ts', `anchors: {stall: {type: 'counter', center: [0, .85, -.55], size: [1.6, .4],`, `anchors: {stall: {type: 'counter', center: [0, .75, -.55], size: [1.6, .4],`);
patch('v54/env/families.ts', `subjects: {stall: [0, 1.05, -.55], market: [0, 1.4, -2]},`, `subjects: {stall: [0, .95, -.55], market: [0, 1.4, -2]},`);
patch('v54/env/families.ts', `    L.box([.62, .92, -.55], [.18, .1, .18], '#e8e8e8'); L.box([.62, 1.0, -.55], [.22, .02, .22], '#c8ccd0');`, `    L.box([.62, .8, -.55], [.18, .1, .18], '#e8e8e8'); L.box([.62, .88, -.55], [.22, .02, .22], '#c8ccd0');`);
// planner: shots with two or more characters are never close-ups; a hand-over / offer between two people is a medium shot
let k = fs.readFileSync('v54/tools/fork54.mjs', 'utf8');
const anchor = `  ["(id === 'riverbank' ? 'rain' : 'clear')",`;
if (!k.includes(anchor)) throw Error('anchor');
k = k.replace(anchor, '  ' + JSON.stringify(["    if (size === prevSize) size = SIZES[(SIZES.indexOf(size) + 1) % SIZES.length] ?? 'MS';",
  "    if (size === prevSize) size = SIZES[(SIZES.indexOf(size) + 1) % SIZES.length] ?? 'MS';\n    // V5.4: two people in a close-up cannot both fit (heads cut); a hand-over / offer between two people reads as a medium shot\n    if (!explainer && roles.length >= 2 && (size === 'CU' || size === 'INSERT')) size = 'MCU';\n    if (!explainer && roles.length >= 2 && actions.some(x => ['hand-over', 'offer', 'give'].includes(x.verb) && x.to)) size = 'MS';"]) + ',\n' + anchor);
fs.writeFileSync('v54/tools/fork54.mjs', k); console.log('ok');
