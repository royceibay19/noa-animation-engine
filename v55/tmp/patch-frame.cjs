const fs = require('fs');
const R = (f, a, b) => {let s = fs.readFileSync(f, 'utf8'); if (s.split(a).length !== 2) throw Error(f + ' ' + a.slice(0, 70)); fs.writeFileSync(f, s.replace(a, b));};
let f = 'v55/qc/animalqc.ts';
R(f, "import {animalPoint, animalAt, animalPresent} from '../animals/state.ts';", "import {animalPoint, animalAt, animalPresent} from '../animals/state.ts';\nimport {ZONES6} from '../../m6/rig/hook6.ts';");
R(f, "export const CAPTION_TOP = .74;   // caption / CTA zone starts below this fraction of the 9:16 frame", "export const CAPTIONS = ZONES6.captions;   // the karaoke caption band (fraction of the 9:16 frame height)");
R(f, "else if (q.y > CAPTION_TOP) low++;", "else if (q.y > CAPTIONS[0]) low++;   // body point inside or below the caption band");
f = 'v55/animals/story55.ts';
R(f, "run.subjects[sh.id] = who ? {mix: [`head:${who}`, `animal:${A}`, .5]} : `animal:${A}`;", "// aimed nearer the animal than the face, so the animal sits above the caption band and the face stays in frame\n        run.subjects[sh.id] = who ? {mix: [`head:${who}`, `animal:${A}`, SUBJECT_MIX]} : `animal:${A}`;");
R(f, "const ARM_VERBS = ", "export const SUBJECT_MIX = .78;\nconst ARM_VERBS = ");
R(f, "      const res = applyInteractions(run.scene.actors, run.scene.props, run.animals, list, run.to);", `      // the feeding bowl replaces a food container the planner put in the feeder's hand and never used
      for (const it of list.filter(l => l.kind === 'feed')) {
        const used = (id: string) => run.scene.actors.some((x: any) => x.actions.some((y: any) => y.prop === id || y.target === id));
        const spare = run.scene.props.filter((p: any) => ['plate', 'bowl'].includes(p.kind) && p.heldBy?.actor === it.human && !used(p.id));
        if (spare.length) {
          const ids = new Set(spare.map((p: any) => p.id));
          run.scene.props = run.scene.props.filter((p: any) => !ids.has(p.id)); run.visuals = run.visuals.filter(v => !ids.has(v.id));
          man.adjustments.push(\`\${run.key}: unused \${[...ids].join(', ')} removed - the feeding bowl replaces it\`);
        }
      }
      const res = applyInteractions(run.scene.actors, run.scene.props, run.animals, list, run.to);`);
f = 'v55/tests/v55.test.ts';
R(f, "assert.deepEqual(run.subjects.P0, {mix: ['head:lito', 'animal:dog1', .5]});", "assert.deepEqual(run.subjects.P0, {mix: ['head:lito', 'animal:dog1', .78]});");
console.log('ok');
