const fs = require('fs'); let s = fs.readFileSync('v54/tools/fork54.mjs', 'utf8');
const i = s.indexOf("(not the project owner"), j = s.indexOf("approval)'", i);
if (i < 0 || j < 0) throw Error('x');
s = s.slice(0, i) + "(it is NOT an approval by the project owner)'" + s.slice(j + "approval)'".length);
fs.writeFileSync('v54/tools/fork54.mjs', s); console.log('ok');
