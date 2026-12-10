const fs = require('fs');
let k = fs.readFileSync('v54/tools/fork54.mjs', 'utf8');
const a = "            const ga = acc(here()), ra = ";
if (k.split(a).length !== 2) throw Error('fork ' + (k.split(a).length - 1));
k = k.replace(a, "            {const pr0 = props.find(x => x.id === pid); if (pr0?.heldBy?.actor === a.id && !a.actions.some(x => (x as {prop?: string}).prop === pid)) pr0.heldBy = {...pr0.heldBy, hand: handToward(acc(here()) ?? here(), posAt(A[to], a0))};}   // untouched prop: held in the hand facing the receiver NOW\\n" + a);
fs.writeFileSync('v54/tools/fork54.mjs', k); console.log('ok');
