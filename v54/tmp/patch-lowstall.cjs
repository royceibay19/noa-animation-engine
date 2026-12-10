const fs = require('fs');
const patch = (f, a, b) => {let s = fs.readFileSync(f, 'utf8'); const c = s.split(a).length - 1; if (c !== 1) throw Error(`${f}: ${c} x ${a.slice(0, 70)}`); fs.writeFileSync(f, s.replace(a, b));};
// slim stall: low 0.6 m vendor table, produce on the two outer trays only, clear middle for handing things across
patch('v54/env/modules.ts', `  const top = d < .6 ? .72 : .82;`, `  const top = d < .6 ? .6 : .82;`);
patch('v54/env/modules.ts', `  for (let i = 0; i < 4; i++) {
    const cx = x - w / 2 + .25 + i * (w - .5) / 3;`, `  for (let i = 0; i < 4; i++) {
    if (d < .6 && (i === 1 || i === 2)) continue;   // slim stall: the middle stays clear (money / goods change hands there)
    const cx = x - w / 2 + .25 + i * (w - .5) / 3;`);
patch('v54/env/modules.ts', "  L.collide(`stall@${x.toFixed(1)}`, 'furniture', [x - w / 2 - .1, 0, z - d / 2 - .03], [x + w / 2 + .1, d < .6 ? .86 : 1.1, z + d / 2 + .03]);   // slim stall: low table + flat trays",
  "  if (d < .6) {   // real heights per section: clear middle (table top) and the two produce ends\n    L.collide(`stall@${x.toFixed(1)}`, 'furniture', [x - .45, 0, z - d / 2 - .03], [x + .45, top + .03, z + d / 2 + .03]);\n    for (const sd of [-1, 1]) L.collide(`stall-end${sd}@${x.toFixed(1)}`, 'furniture', [sd < 0 ? x - w / 2 - .1 : x + .45, 0, z - d / 2 - .03], [sd < 0 ? x - .45 : x + w / 2 + .1, top + .16, z + d / 2 + .03]);\n  } else L.collide(`stall@${x.toFixed(1)}`, 'furniture', [x - w / 2 - .1, 0, z - d / 2 - .03], [x + w / 2 + .1, 1.1, z + d / 2 + .03]);");
patch('v54/env/families.ts', `anchors: {stall: {type: 'counter', center: [0, .75, -.55], size: [1.6, .4],`, `anchors: {stall: {type: 'counter', center: [0, .63, -.55], size: [1.6, .4],`);
patch('v54/env/families.ts', `subjects: {stall: [0, .95, -.55], market: [0, 1.4, -2]},`, `subjects: {stall: [0, .85, -.55], market: [0, 1.4, -2]},`);
patch('v54/env/families.ts', `    L.box([.62, .8, -.55], [.18, .1, .18], '#e8e8e8'); L.box([.62, .88, -.55], [.22, .02, .22], '#c8ccd0');`, `    L.box([.75, .68, -.55], [.16, .1, .16], '#e8e8e8'); L.box([.75, .76, -.55], [.2, .02, .2], '#c8ccd0');`);
console.log('ok');
