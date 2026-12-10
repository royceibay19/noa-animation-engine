const fs = require('fs');
function patch(f, list) { let s = fs.readFileSync(f, 'utf8'); for (const [a, b, all] of list) { const n = s.split(a).length - 1; if (n < 1 || (!all && n !== 1)) throw Error(f + ' miss(' + n + '): ' + a.slice(0, 90)); s = all ? s.split(a).join(b) : s.replace(a, b); } fs.writeFileSync(f, s); }
const C = 'v58-phase4d/tools/compile4d.mjs';
patch(C, [
  // page held further left in the hand + strokes inside the pen hand's lateral reach (it lands within 8 mm of every target it can reach; reach ends ~3 cm right of the old page centre)
  ["holdOffset: [.1, .05, 0]}, {id: 'piles'", "holdOffset: [.05, .05, 0]}, {id: 'piles'"],
  ["pts.push({uv: [+(-.075 + k * .05).toFixed(3), +(.035 - j * .05 + (k % 2 ? .006 : -.006)).toFixed(3)], up: j > 0 && k === 0});", "pts.push({uv: [+(-.06 + k * .035).toFixed(3), +(.035 - j * .05 + (k % 2 ? .006 : -.006)).toFixed(3)], up: j > 0 && k === 0});"],
  // counting bench: narrow (ve w) and right beside Lito so pile and stack are inside his lateral reach
  ["const Lx = cx - .1, Lz = +(cz + .1).toFixed(3), B = [+(Lx + .62).toFixed(3), 0, Lz], zf = +(Lz + .03).toFixed(3), bx0 = +(Lx + .34).toFixed(3), sx = +(Lx + .5).toFixed(3), y0 = .6;", "const Lx = cx - .1, Lz = +(cz + .1).toFixed(3), B = [+(Lx + .4).toFixed(3), 0, Lz], zf = +(Lz + .03).toFixed(3), bx0 = +(Lx + .25).toFixed(3), sx = +(Lx + .38).toFixed(3), y0 = .6;"],
  ["{id: 'env', kind: 'paper', rest: [+(B[0] + .28).toFixed(3), .585, zf]}]),", "{id: 'env', kind: 'paper', rest: [+(B[0] + .17).toFixed(3), .585, zf]}]),"],
  ["ve: [{prop: 'env', key: 'open', u: 0, to: 1, ramp: .01}, {prop: 'env', key: 'bills', u: 0, to: 0, ramp: .01}], flags: [],", "ve: [{prop: 'env', key: 'open', u: 0, to: 1, ramp: .01}, {prop: 'env', key: 'bills', u: 0, to: 0, ramp: .01}, {prop: 'bench', key: 'w', u: 0, to: .5, ramp: .01}], flags: [],"],
]);
patch('v58-phase4d/render/props4d.tsx', [["    case 'workbench': return <group position={p}><Bx p={[0, .55, 0]} s={[.7, .04, .4]} c=\"#a8814f\" />{[-.3, .3].flatMap(x => [-.15, .15].map(z => <Bx key={x + '_' + z} p={[x, .27, z]} s={[.05, .54, .05]} c=\"#7f6246\" />))}</group>;",
  "    case 'workbench': {const w = ve('w', .7); return <group position={p}><Bx p={[0, .55, 0]} s={[w, .04, .4]} c=\"#a8814f\" />{[-(w / 2 - .05), w / 2 - .05].flatMap(x => [-.15, .15].map(z => <Bx key={x + '_' + z} p={[x, .27, z]} s={[.05, .54, .05]} c=\"#7f6246\" />))}</group>;}"]]);
console.log('patched c3');
