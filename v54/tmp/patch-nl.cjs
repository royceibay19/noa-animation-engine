// join line 35 and the following broken line of the fork tool with an escaped newline (\n inside the JSON string)
const fs = require('fs');
const lines = fs.readFileSync('v54/tools/fork54.mjs', 'utf8').split('\n');
const i = lines.findIndex(l => l.endsWith('|| Math.abs(u[0] - posAt(A[to], a0)[0]) - Math.abs(v[0] - posAt(A[to], a0)[0]))'));
if (i < 0 || !lines[i + 1].trimStart().startsWith('.find((q, i, all)')) throw Error('not found');
lines.splice(i, 2, lines[i] + '\\n' + lines[i + 1]);
fs.writeFileSync('v54/tools/fork54.mjs', lines.join('\n'));
console.log('joined line', i + 1);
