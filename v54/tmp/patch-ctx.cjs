const fs = require('fs'); let s = fs.readFileSync('v54/planner/context54.ts', 'utf8');
const rep = (a, b) => {if (!s.includes(a)) throw Error('missing ' + a.slice(0, 60)); s = s.replace(a, b);};
rep(`const NEG = /^(not|never|no|nobody|nothing|without|didnt|doesnt|dont|wasnt|isnt|cant|cannot|wont|never)$/;`,
    `const NEG = /^(not|never|no|nobody|nothing|without|didnt|doesnt|dont|wasnt|isnt|cant|cannot|wont)$/;
const BACK = /^(not|never|wasnt|isnt|didnt)$/;          // "a bridge that was never finished": the negated thing is BEFORE
const CLAUSE = /^(and|but|because|so|while|when|or|then|that|which|who)$/;`);
rep(`  toks.forEach((w, i) => {if (NEG.test(w) || ABSENCE.test(w)) for (let k = Math.max(0, i - 4); k <= Math.min(toks.length - 1, i + 5); k++) if (k !== i) negated.add(k);});`,
`  // scope like the M1 analyzer: forward to the end of the clause (max 5 words); backward (max 4, same clause) only for
  // not / never - "X was never finished"
  toks.forEach((w, i) => {
    if (!(NEG.test(w) || ABSENCE.test(w))) return;
    for (let k = i + 1; k < toks.length && k <= i + 5 && !CLAUSE.test(toks[k]); k++) negated.add(k);
    if (BACK.test(w)) for (let k = i - 1; k >= 0 && k >= i - 4 && !CLAUSE.test(toks[k]); k--) negated.add(k);
  });`);
rep("if (c && negated.has(i) && !CONSTRUCTION.has(L.id)) {skipped.push(`\"${w}\" is negated (absent), not the setting`); c = 0;}",
    "if (c && negated.has(i) && !CONSTRUCTION.has(L.id)) {skipped.push(`${L.id}: \"${w}\" is negated (absent), not used as its setting`); c = 0;}");
fs.writeFileSync('v54/planner/context54.ts', s); console.log('ok');
