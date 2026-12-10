const fs = require('fs');
let k = fs.readFileSync('v54/tools/fork54.mjs', 'utf8');
const a = "if (ra && dist2(posAt(A[to], a0), ra) > .05) moveTo(A[to], [ra[0], 0, ra[2]], a0, s, `step to the ${across.n} to receive ${pid}`);";
const c = k.split(a).length - 1;
if (c !== 1) throw Error('count ' + c);
k = k.replace(a, "if (ra && dist2(posAt(A[to], a0), ra) > .05) {const arr = moveTo(A[to], [ra[0], 0, ra[2]], a0, s, `step to the ${across.n} to receive ${pid}`); if (arr > a0) {a1 = Math.max(a1, arr + (a1 - a0)); a0 = arr;}}   // the hand-over waits for the receiver");
fs.writeFileSync('v54/tools/fork54.mjs', k); console.log('ok');
