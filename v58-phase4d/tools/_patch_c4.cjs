const fs = require('fs');
function patch(f, list) { let s = fs.readFileSync(f, 'utf8'); for (const [a, b, all] of list) { const n = s.split(a).length - 1; if (n < 1 || (!all && n !== 1)) throw Error(f + ' miss(' + n + '): ' + a.slice(0, 90)); s = all ? s.split(a).join(b) : s.replace(a, b); } fs.writeFileSync(f, s); }
patch('v58-phase4d/tools/compile4d.mjs', [
  ["path: [[0, x0 - .3, z], [.3, x0 - .3, z], [.62, x1 - .3, z]]", "path: [[0, x0 - .3, z], [.2, x0 - .3, z], [.66, x1 - .3, z]]"],
  ["mk('grab', .08, .3, {prop: 'blk', hand: 'R', hold: 'chest'}), mk('place', .64, .84, {prop: 'blk', hand: 'R', at: [x1 - .1, .62, z - .12]}), mk('react', .86, .99, {kind: tired ? 'sad' : 'shrug'})", "mk('grab', .04, .2, {prop: 'blk', hand: 'R', hold: 'chest'}), mk('place', .68, .86, {prop: 'blk', hand: 'R', at: [x1 - .1, .62, z - .12]}), mk('react', .88, .99, {kind: tired ? 'sad' : 'shrug'})"],
  ["bx0 = +(Lx + .25).toFixed(3), sx = +(Lx + .38).toFixed(3), y0 = .6;", "bx0 = +(Lx + .22).toFixed(3), sx = +(Lx + .34).toFixed(3), y0 = .6;"],
]);
console.log('patched c4');
