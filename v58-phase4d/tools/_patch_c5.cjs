const fs = require('fs');
function patch(f, list) { let s = fs.readFileSync(f, 'utf8'); for (const [a, b, all] of list) { const n = s.split(a).length - 1; if (n < 1 || (!all && n !== 1)) throw Error(f + ' miss(' + n + '): ' + a.slice(0, 90)); s = all ? s.split(a).join(b) : s.replace(a, b); } fs.writeFileSync(f, s); }
patch('v58-phase4d/tools/compile4d.mjs', [
  ["      w.local.forEach((pt, i) => {const s0 = t0 + i * per, e0 = s0 + per, fc = Math.round(s0 + per / 2), pw = propWorld(b0, w.onProp, fc, id => poseAt(b0, id, fc)).pos;\n        a.actions.push({type: 'move', at: [+(pw[0] + pt.uv[0]).toFixed(4), +(pw[1] + pt.uv[1]).toFixed(4), +(pw[2] + .008).toFixed(4)], hand: w.hand, start: s0, end: e0}); arr.push({p: pt.uv, f: fc, ...(pt.up ? {up: true} : {})});});",
   `      const LEAD = 14, TAIL = 14;   // slow reach to the first point before the first stroke, and a longer last move so the hand leaves the page gradually (no snapping)
      const target = (pt, fc) => {const pw = propWorld(b0, w.onProp, fc, id => poseAt(b0, id, fc)).pos; return [+(pw[0] + pt.uv[0]).toFixed(4), +(pw[1] + pt.uv[1]).toFixed(4), +(pw[2] + .008).toFixed(4)];};
      a.actions.push({type: 'move', at: target(w.local[0], t0 - LEAD / 2), hand: w.hand, start: t0 - LEAD, end: t0});
      w.local.forEach((pt, i) => {const dur = per + (i === n - 1 ? TAIL : 0), s0 = t0 + i * per, e0 = s0 + dur, fc = Math.round(s0 + dur / 2);
        a.actions.push({type: 'move', at: target(pt, fc), hand: w.hand, start: s0, end: e0}); arr.push({p: pt.uv, f: fc, ...(pt.up ? {up: true} : {})});});`],
]);
console.log('patched c5');
