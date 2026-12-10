const fs = require('fs');
let k = fs.readFileSync('v54/tools/fork54.mjs', 'utf8');
const a = ".sort((u, v) => Math.abs(Math.abs(u[0] - (ga ?? here())[0]) - .4) - Math.abs(Math.abs(v[0] - (ga ?? here())[0]) - .4) || Math.abs(u[0] - posAt(A[to], a0)[0]) - Math.abs(v[0] - posAt(A[to], a0)[0]))";
if (k.split(a).length !== 2) throw Error('fork');
// prefer the receiver's OWN side of the giver (no walking across in front of the giver), then ~0.4 m beside the giver's line
k = k.replace(a, ".sort((u, v) => {const g = (ga ?? here())[0], me = posAt(A[to], a0)[0], key = (q: V3) => (Math.sign(q[0] - g) === Math.sign(me - g) ? 0 : 10) + Math.abs(Math.abs(q[0] - g) - .4); return key(u) - key(v) || Math.abs(u[0] - me) - Math.abs(v[0] - me);})");
fs.writeFileSync('v54/tools/fork54.mjs', k); console.log('ok');
