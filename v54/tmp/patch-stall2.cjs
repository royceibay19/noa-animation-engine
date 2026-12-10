const fs = require('fs');
const patch = (f, a, b) => {let s = fs.readFileSync(f, 'utf8'); const c = s.split(a).length - 1; if (c !== 1) throw Error(`${f}: ${c} x ${a.slice(0, 70)}`); fs.writeFileSync(f, s.replace(a, b));};
// slim stall (d < .6): flat produce trays instead of crates, so a short vendor's face stays above it; collider = real height
patch('v54/env/modules.ts', `    L.box([cx, .93, z + .05 * d / .8], [.38, .16, Math.min(.32, d - .12)], '#b8915c');
    const fruit = R.pick(['#e8a52f', '#c23b2c', '#5d9a3a', '#f2d24b', '#8a4c9c', '#e07a3a']);
    for (let k = 0; k < 6; k++) L.sph([cx + (k % 3 - 1) * .1, 1.04, z + (k < 3 ? -.04 : .1) * d / .8], .055, fruit, {shadow: false});`,
`    const low = d < .6, trayH = low ? .04 : .16;
    L.box([cx, .85 + trayH / 2, z + .05 * d / .8], [.38, trayH, Math.min(.32, d - .12)], '#b8915c');
    const fruit = R.pick(['#e8a52f', '#c23b2c', '#5d9a3a', '#f2d24b', '#8a4c9c', '#e07a3a']);
    for (let k = 0; k < 6; k++) L.sph([cx + (k % 3 - 1) * .1, .85 + trayH + (low ? .03 : .03), z + (k < 3 ? -.04 : .1) * d / .8], low ? .04 : .055, fruit, {shadow: false});`);
patch('v54/env/modules.ts', "  L.collide(`stall@${x.toFixed(1)}`, 'furniture', [x - w / 2 - .1, 0, z - d / 2 - .03], [x + w / 2 + .1, 1.1, z + d / 2 + .03]);",
  "  L.collide(`stall@${x.toFixed(1)}`, 'furniture', [x - w / 2 - .1, 0, z - d / 2 - .03], [x + w / 2 + .1, d < .6 ? .97 : 1.1, z + d / 2 + .03]);   // slim stall: trays only");
// market: customer access points beside the vendor's line (+-.4) as well
patch('v54/env/families.ts', `access: [[0, 0, -.2], [.6, 0, -.2], [-.6, 0, -.2], [0, 0, -.92], [.6, 0, -.92], [-.6, 0, -.92]]}},`, `access: [[0, 0, -.2], [.4, 0, -.2], [-.4, 0, -.2], [.6, 0, -.2], [-.6, 0, -.2], [0, 0, -.92], [.6, 0, -.92], [-.6, 0, -.92]]}},`);
// stage: the receiver stands across the counter OFFSET ~0.4 m sideways (not directly between the giver and the camera)
let k = fs.readFileSync('v54/tools/fork54.mjs', 'utf8');
const a = ".sort((u, v) => Math.abs(u[0] - (ga ?? here())[0]) - Math.abs(v[0] - (ga ?? here())[0]))[0];";
if (k.split(a).length !== 2) throw Error('fork');
k = k.replace(a, ".sort((u, v) => Math.abs(Math.abs(u[0] - (ga ?? here())[0]) - .4) - Math.abs(Math.abs(v[0] - (ga ?? here())[0]) - .4) || Math.abs(u[0] - posAt(A[to], a0)[0]) - Math.abs(v[0] - posAt(A[to], a0)[0]))[0];   // ~0.4 m beside the giver's line: both visible, both reach");
fs.writeFileSync('v54/tools/fork54.mjs', k);
console.log('ok');
