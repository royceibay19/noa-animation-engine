const fs = require('fs');
function patch(f, list) { let s = fs.readFileSync(f, 'utf8'); for (const [a, b, all] of list) { const n = s.split(a).length - 1; if (n < 1 || (!all && n !== 1)) throw Error(f + ' miss(' + n + '): ' + a.slice(0, 90)); s = all ? s.split(a).join(b) : s.replace(a, b); } fs.writeFileSync(f, s); }
const F = 'v58-phase4d/render/props4d.tsx';
patch(F, [
  // ledger: when it has planned strokes it lies FLAT on its surface and draws ink along those exact world points as the hand reaches them
  ["    case 'ledger': {const n = Math.round(ve('lines', 0)); return <group position={p} rotation={[-.25, 0, 0]}>",
   `    case 'ledger': {const n = Math.round(ve('lines', 0)), sk: {p: [number, number, number]; f: number}[] = v.strokes ?? []; return <group position={p} rotation={sk.length ? [0, 0, 0] : [-.25, 0, 0]}>
      {sk.map((q, i) => {if (!i || f < sk[i - 1].f) return null; const a = sk[i - 1], k = Math.min(1, (f - a.f) / Math.max(1, q.f - a.f)), bx = q.p[0] - a.p[0], bz = q.p[2] - a.p[2], ex = a.p[0] + bx * k, ez = a.p[2] + bz * k, len = Math.hypot(ex - a.p[0], ez - a.p[2]); if (len < 1e-4) return null;
        return <mesh key={i} position={[(a.p[0] + ex) / 2 - p[0], a.p[1] - p[1] + .003, (a.p[2] + ez) / 2 - p[2]]} rotation={[0, -Math.atan2(ez - a.p[2], ex - a.p[0]), 0]}><boxGeometry args={[len + .004, .003, .006]} /><meshBasicMaterial color="#1b2a55" /></mesh>;})}`],
  // pen: the TIP is the prop's origin (so "hand target = paper point" is exactly pen-to-paper contact)
  ["    case 'pencil':", `    case 'pen': return <group position={p}><group rotation={[0, 0, -.5]}><mesh position={[0, .07, 0]}><cylinderGeometry args={[.0065, .0065, .13, 8]} /><meshStandardMaterial color="#27408b" /></mesh><mesh position={[0, .0125, 0]} rotation={[Math.PI, 0, 0]}><coneGeometry args={[.0065, .025, 8]} /><meshStandardMaterial color="#d8d8d8" /></mesh></group></group>;
    case 'bill': return <group position={p} rotation={[-.7, 0, 0]}><Bx p={[0, 0, 0]} s={[.17, .075, .003]} c={G1} /><Bx p={[0, 0, .002]} s={[.12, .04, .001]} c={G2} /></group>;
    case 'pencil':`],
  // bigger, readable budget labels
  ["{names.map((nm, i) => <group key={i} position={[(i - 1) * .3, 0, 0]}><Bx p={[0, .02, 0]} s={[.2, .035, .14]} c=\"#d8c9a4\" /><Bills n={2 + i} w={.15} h={.07} /><Label p={[0, .13, .02]} w={.22} h={.07} text={nm} bg=\"#e7f0d8\" fg=\"#2d4a3e\" /></group>)}",
   "{names.map((nm, i) => <group key={i} position={[(i - 1) * .27, 0, 0]}><Bx p={[0, .02, 0]} s={[.2, .035, .14]} c=\"#d8c9a4\" /><Bills n={2 + i} w={.15} h={.07} /><Label p={[0, .14, .02]} w={.25} h={.09} text={nm} bg=\"#e7f0d8\" fg=\"#2d4a3e\" /></group>)}"],
  // tighter metaphor ring (cycle beat was framed very wide)
  ["Math.sin(a) * .95, Math.sin(t * 1.4 + i * 2) * .06, Math.cos(a) * .95 * .6]", "Math.sin(a) * .7, Math.sin(t * 1.4 + i * 2) * .06, Math.cos(a) * .7 * .6]"],
  ["R = 1.15;", "R = .8;"],
]);
patch('v58-phase4d/rig/metaphor.ts', [["icon_ring: {hw: 1.2, hh: .3},", "icon_ring: {hw: .9, hh: .3},"], ["budget_piles: {hw: .48, hh: .12, y0: .06},", "budget_piles: {hw: .46, hh: .14, y0: .08},"], ["ledger: {hw: .16, hh: .06},", "ledger: {hw: .16, hh: .06},\n  bill: {hw: .09, hh: .05},"]]);
console.log('patched props4d');
