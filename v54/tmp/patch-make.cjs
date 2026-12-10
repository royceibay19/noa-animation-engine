const fs = require('fs'); let s = fs.readFileSync('v54/tools/fork54.mjs', 'utf8');
const a = `  ["make-video-v53.cmd", "make-video-v54.cmd", 6],`;
if (!s.includes(a)) throw Error('a');
s = s.replace(a, a + `
  ["JSON.stringify({topic, lang, approvedAt: new Date().toISOString(), scripts:", "JSON.stringify({topic, lang, approvedAt: new Date().toISOString(), ...(flag('test-approval') ? {testOnly: true, approvedBy: 'Claude Code - TEST-ONLY script approval for V5.4 testing (not the project owner\\'s approval)'} : {}), scripts:"],`);
fs.writeFileSync('v54/tools/fork54.mjs', s);
let l = fs.readFileSync('v54/planner/lexicon54.ts', 'utf8');
l = l.replace(`import {LOCATION_CUES as V53_LOCATIONS} from '../../v53/planner/lexicon53.ts';`, `import {LOCATION_CUES as V53_LOCATIONS, ROLE_NOUNS as V53_ROLES} from '../../v53/planner/lexicon53.ts';
/** V5.3 role nouns + people of the new settings (cast from the V4 designs / pool like any other role). */
export const ROLE_NOUNS: Record<string, string> = {...V53_ROLES, vendor: 'vendor', vendors: 'vendor', storekeeper: 'vendor', shopkeeper: 'vendor', nurse: 'nurse', nurses: 'nurse', patient: 'patient', voter: 'voter', voters: 'voter'};`);
fs.writeFileSync('v54/planner/lexicon54.ts', l); console.log('ok');
