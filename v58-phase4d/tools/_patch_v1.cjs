const fs = require('fs');
function patch(f, list) { let s = fs.readFileSync(f, 'utf8'); for (const [a, b, all] of list) { const n = s.split(a).length - 1; if (n < 1 || (!all && n !== 1)) throw Error(f + ' miss(' + n + '): ' + a.slice(0, 90)); s = all ? s.split(a).join(b) : s.replace(a, b); } fs.writeFileSync(f, s); }
patch('v58-phase4d/tools/compile4d.mjs', [["      visuals: [{id: 'book', visual: 'ledger'}],\n      ve: [{prop: 'book', key: 'lines', u: .66, to: 6, ramp: .3}], flags:", "      visuals: [{id: 'book', visual: 'board'}],   // upright ruled page (a held ledger seen edge-on read as a dark bar); no ink: the writing is only approximated (flagged)\n      ve: [], flags:"]]);
patch('v58-phase4d/tools/director4d.mjs', [["p = {role: 'abstract-tracking', size: 'WS',", "p = {role: 'abstract-tracking', size: 'MS',"]]);
console.log('patched v1');
