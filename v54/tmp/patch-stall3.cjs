const fs = require('fs');
let k = fs.readFileSync('v54/tools/fork54.mjs', 'utf8');
const a = "|| Math.abs(u[0] - posAt(A[to], a0)[0]) - Math.abs(v[0] - posAt(A[to], a0)[0]))[0];   // ~0.4 m beside the giver's line: both visible, both reach";
if (k.split(a).length !== 2) throw Error('fork');
k = k.replace(a, "|| Math.abs(u[0] - posAt(A[to], a0)[0]) - Math.abs(v[0] - posAt(A[to], a0)[0]))\n              .find((q, i, all) => {const g = ga ?? here(), m: V3 = [(g[0] + q[0]) / 2, across.center[1] + .12, across.center[2]], pr = props.find(x => x.id === pid), gh: Hand = pr?.heldBy?.actor === a.id ? pr.heldBy.hand : handToward(g, q); return reachable(a, g, gh, m, false) && reachable(A[to], q, handToward(q, g), m, false) || i === all.length - 1;});   // ~0.4 m beside the giver's line, first spot where BOTH hands reach (incl. the hand already holding the prop)");
fs.writeFileSync('v54/tools/fork54.mjs', k); console.log('ok');
