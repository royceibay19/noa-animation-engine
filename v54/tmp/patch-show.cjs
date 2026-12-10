const fs = require('fs');
let s = fs.readFileSync('v54/env/families.ts', 'utf8');
const a = `    for (let k = -.82; k <= .82; k += .12) L.box([k, 1.55, z + .04], [.018, 1.05, .018], STEEL, {shadow: false});`;
if (!s.includes(a)) throw Error('grille');
s = s.replace(a, `    // grille with an open serving gap in the middle (the vendor's face stays readable)
    for (let k = -.82; k <= .82; k += .12) if (Math.abs(k) > .38) L.box([k, 1.55, z + .04], [.018, 1.05, .018], STEEL, {shadow: false});
    for (const sd of [-1, 1]) L.box([sd * .4, 1.55, z + .04], [.04, 1.05, .04], STEEL, {shadow: false});`);
fs.writeFileSync('v54/env/families.ts', s);
let t = fs.readFileSync('v54/tools/showcase.mjs', 'utf8');
const b = `  const f = FAMILY[key], c = f.def.marks.center.pos, look = [c[0], 1.2, c[2] - .6], d = 4.2 / (2 * TAN) * .9;`;
if (!t.includes(b)) throw Error('cam');
t = t.replace(b, `  // establishing framing (about 6.5 m of frame height, camera raised) so the place, not one wall, fills the shot
  const f = FAMILY[key], c = f.def.marks.center.pos, look = [c[0], 1.35, c[2] - 1.2], d = 6.5 / (2 * TAN);`);
t = t.replace(`pos: [look[0] + side * .6, look[1] + .45, look[2] + d * 1.08], look, pos1: [look[0] - side * .25, look[1] + .3, look[2] + d * .86], look1: [look[0] - side * .2, look[1], look[2]]};`,
  `pos: [look[0] + side * .9, look[1] + 1.2, look[2] + d], look, pos1: [look[0] - side * .3, look[1] + .8, look[2] + d * .82], look1: [look[0] - side * .2, look[1], look[2]]};`);
fs.writeFileSync('v54/tools/showcase.mjs', t); console.log('ok');
