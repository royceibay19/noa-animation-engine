// Story roles a script will most likely produce (names + role nouns), for the casting step of the menu and for
// --cast hints BEFORE any voice is generated. The planner remains the authority: --cast roles are re-checked
// against the planned story and an unknown role stops the run with the list of real roles.
import {createRequire} from 'node:module';
import {ROLE_NOUNS, ROLE_COMPOUNDS} from '../planner/lexicon53.ts';
const require = createRequire(import.meta.url);
const {analyzeScript} = require('../../src/analyzer.cjs');

const norm = (w: string) => w.toLowerCase().replace(/['’]s(?=\W*$)/, '').replace(/[’']/g, '').replace(/[^a-z0-9]/g, '');
export function scriptRoles(text: string): {names: string[]; roles: string[]} {
  const a = analyzeScript(text);
  const names = [...new Set((a.names as string[]).map(n => n.replace(/['’]s$/, '').toLowerCase()))];
  const roles: string[] = [];
  for (const s of a.sentences as {words: string[]}[]) {
    const t = s.words.map(norm);
    t.forEach((w, i) => {if (ROLE_NOUNS[w] && !(i > 0 && ROLE_COMPOUNDS.has(`${t[i - 1]} ${w}`)) && !roles.includes(ROLE_NOUNS[w])) roles.push(ROLE_NOUNS[w]);});
  }
  return {names, roles};
}
