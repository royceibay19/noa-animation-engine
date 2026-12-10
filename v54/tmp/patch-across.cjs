const fs = require('fs');
let k = fs.readFileSync('v54/tools/fork54.mjs', 'utf8');
const rep = (a, b) => {const c = k.split(a).length - 1; if (c !== 1) throw Error(`${c} x ${a.slice(0, 60)}`); k = k.replace(a, b);};
// people standing well to the side of the counter still count as "across" it (they walk to its access point)
rep("[here(), posAt(A[to], a0)].every(p => Math.abs(p[0] - an.center[0]) < an.size[0] / 2 + .6)", "[here(), posAt(A[to], a0)].every(p => Math.abs(p[0] - an.center[0]) < an.size[0] / 2 + 1.5)");
// giver takes the access point nearest to them; the receiver takes the one on their side LINED UP with the giver
rep("const ga = acc(here()), ra = acc(posAt(A[to], a0));", "const ga = acc(here()), ra = across.access.filter(q => (q[2] < across.center[2]) === (posAt(A[to], a0)[2] < across.center[2])).sort((u, v) => Math.abs(u[0] - (ga ?? here())[0]) - Math.abs(v[0] - (ga ?? here())[0]))[0];");
fs.writeFileSync('v54/tools/fork54.mjs', k); console.log('ok');
