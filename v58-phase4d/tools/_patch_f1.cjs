const fs = require('fs');
function patch(f, list) { let s = fs.readFileSync(f, 'utf8'); for (const [a, b, all] of list) { const n = s.split(a).length - 1; if (n < 1 || (!all && n !== 1)) throw Error(f + ' miss(' + n + '): ' + a.slice(0, 90)); s = all ? s.split(a).join(b) : s.replace(a, b); } fs.writeFileSync(f, s); }
patch('v58-phase4d/tools/story4d.mjs', [["run.preferElev = run.visuals.some(v => v.strokes && v.visual === 'ledger');   // flat ink needs a camera that looks down; an upright page does not run.from = start;", "run.preferElev = run.visuals.some(v => v.strokes && v.visual === 'ledger'); /* flat ink needs a camera that looks down; an upright page does not */ run.from = start;"]]);
patch('v58-phase4d/tools/director4d.mjs', [["mv('track', .6, 'follow the repeating pacing that the metaphor is about')", "mv('track', .4, 'follow the repeating pacing that the metaphor is about')"]]);
console.log('fixed');
