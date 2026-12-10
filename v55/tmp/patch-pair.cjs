const fs = require('fs');
const R = (f, a, b) => {let s = fs.readFileSync(f, 'utf8'); if (s.split(a).length !== 2) throw Error(f + ' ' + a.slice(0, 70)); fs.writeFileSync(f, s.split(a).join(b));};
const NL = String.fromCharCode(92) + 'n';   // the two characters backslash + n, as written in the fork rule strings
const anchor = NL + "    if (s.startsWith('animal:')) return animalPoint(run, s.slice(7), frame, pose);";
R('v55/tools/fork55-rest.mjs', anchor,
  anchor + NL + "    if (s.startsWith('pair:')) {const [, who, an] = s.split(':'), A = go(`head:${who}` as Subject), B = animalPoint(run, an, frame, pose); return [(A[0] + B[0]) / 2, A[1] + (B[1] - A[1]) * .72, (A[2] + B[2]) / 2];}   // person + animal: centred sideways, aimed low");
R('v55/animals/story55.ts', "run.subjects[sh.id] = who ? {mix: [`head:${who}`, `animal:${A}`, SUBJECT_MIX]} : `animal:${A}`;", "run.subjects[sh.id] = who ? `pair:${who}:${A}` : `animal:${A}`;");
const s = fs.readFileSync('v55/animals/story55.ts', 'utf8').replace(/export const SUBJECT_MIX = \.78;\r?\n/, '');
fs.writeFileSync('v55/animals/story55.ts', s);
R('v55/animals/story55.ts', "// aimed nearer the animal than the face, so the animal sits above the caption band and the face stays in frame", "// centred between the two sideways and aimed low, so the animal sits above the captions and the face stays in frame");
R('v55/qc/animalqc.ts', 'JSON.stringify(subj ?? \'\').includes(`animal:${t.id}"`)', 'new RegExp(`^(animal:|pair:[^:]+:)${t.id}$`).test(String(subj))');
R('v55/animals/interact.ts', "const bowl = `bowl_${t.id}`, ground: V3 = [hp[0] + side * .32, .035, hp[2] + .22];", "const bowl = `bowl_${t.id}`, ground: V3 = [hp[0] + side * .32, .035, hp[2] + .05];");
R('v55/tests/v55.test.ts', "assert.deepEqual(run.subjects.P0, {mix: ['head:lito', 'animal:dog1', .78]});", "assert.equal(run.subjects.P0, 'pair:lito:dog1');");
console.log('ok');
