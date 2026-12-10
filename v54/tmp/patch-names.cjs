const fs = require('fs'); let s = fs.readFileSync('v54/tools/fork54.mjs', 'utf8');
const a = `  ["No sentence names a place this engine can draw (kitchen, bedroom, street doorstep, permits office, flooded street, riverbank).",`;
if (!s.includes(a)) throw Error('a');
s = s.replace(a, `  [".filter(n => S.some(s => s.words.some(w => bare(w) === n)));", ".filter(n => S.some(s => s.words.some(w => bare(w) === n)))\n    .filter(n => !/^(Monday|Tuesday|Wednesday|Thursday|Friday|Saturday|Sunday|January|February|March|April|May|June|July|August|September|October|November|December|Christmas|Easter)$/.test(n));   // V5.4: calendar words are not characters"],
` + a);
fs.writeFileSync('v54/tools/fork54.mjs', s); console.log('ok');
