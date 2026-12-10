const fs = require('fs');
let k = fs.readFileSync('v54/tools/fork54.mjs', 'utf8');
const anchor = `  ["const k = Math.min(.2, short / 2) * (dx >= 0 ? 1 : -1);", "const k = Math.min(.28, short / 2) * (dx >= 0 ? 1 : -1);"],`;
if (!k.includes(anchor)) throw Error('anchor');
const rule = ["      const heldBy = holder && A[holder] ? {actor: holder, hand: 'R' as Hand} : undefined;",
  "      // V5.4 (only with input.bodies): a prop that this holder hands to someone later in the scene starts in the hand facing that person\n" +
  "      const giveLater = input.bodies && holder && A[holder] ? shots.flatMap(sh => sh.actions).find(x => ['hand-over', 'give', 'offer'].includes(x.verb.toLowerCase()) && (x.target === pid || x.effect?.prop === pid) && x.actor === holder && (x.to ?? x.effect?.holder)) : undefined;\n" +
  "      const toward = giveLater ? A[(giveLater.to ?? giveLater.effect?.holder)!] : undefined;\n" +
  "      const heldBy = holder && A[holder] ? {actor: holder, hand: (toward ? handToward(posAt(A[holder], from), posAt(toward, from)) : 'R') as Hand} : undefined;"];
k = k.replace(anchor, anchor + '\n  ' + JSON.stringify(rule) + ',');
fs.writeFileSync('v54/tools/fork54.mjs', k); console.log('ok');
