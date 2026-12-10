const fs = require('fs'); const f = 'v55/tools/fork55-rest.mjs'; let s = fs.readFileSync(f, 'utf8');
const NL = String.fromCharCode(10), BS = String.fromCharCode(92);
const bad = 'return null;' + NL + '    if (f < ';
if (s.split(bad).length !== 2) throw Error('nf');
s = s.replace(bad, 'return null;' + BS + 'n    if (f < ');
fs.writeFileSync(f, s); console.log('ok');
