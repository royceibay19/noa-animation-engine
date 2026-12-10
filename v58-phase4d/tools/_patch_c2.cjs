const fs = require('fs');
function patch(f, list) { let s = fs.readFileSync(f, 'utf8'); for (const [a, b, all] of list) { const n = s.split(a).length - 1; if (n < 1 || (!all && n !== 1)) throw Error(f + ' miss(' + n + '): ' + a.slice(0, 90)); s = all ? s.split(a).join(b) : s.replace(a, b); } fs.writeFileSync(f, s); }
const C = 'v58-phase4d/tools/compile4d.mjs';
patch(C, [
  ["import {LOCATIONS} from '../../m4/rig/locations.ts';", "import {LOCATIONS} from '../../m4/rig/locations.ts';\nimport {bake, poseAt, propWorld} from '../../v55/rig/performer55.ts';"],
  // the 2D performer reaches only inside the actor's own depth plane (hand z = body z + .03): contact work happens IN that plane
  ["function salaryCounting(c, cx, cz) {\n  const B = [cx + .25, 0, cz - .15], zf = +(B[2] + .08).toFixed(3), bx0 = +(B[0] - .14).toFixed(3), sx = +(B[0] + .14).toFixed(3), y0 = .6;",
   "function salaryCounting(c, cx, cz) {   // bench BESIDE Lito, in his own depth plane (the 2D rig cannot reach forward in depth)\n  const Lx = cx - .1, Lz = +(cz + .1).toFixed(3), B = [+(Lx + .62).toFixed(3), 0, Lz], zf = +(Lz + .03).toFixed(3), bx0 = +(Lx + .34).toFixed(3), sx = +(Lx + .5).toFixed(3), y0 = .6;"],
  ["actors: [{id: 'lito', x: B[0], z: +(B[2] + .2 + .3).toFixed(3), emo: [[0, 'hopeful'], [.75, 'sad']], actions: [mk('look', 0, .1, {target: [B[0], .7, zf]}),", "actors: [{id: 'lito', x: Lx, z: Lz, emo: [[0, 'hopeful'], [.75, 'sad']], actions: [mk('look', 0, .1, {target: [bx0, .7, zf]}),"],
  ["{id: 'env', kind: 'paper', rest: [+(B[0] - .28).toFixed(3), .585, zf]}]),", "{id: 'env', kind: 'paper', rest: [+(B[0] + .28).toFixed(3), .585, zf]}]),"],
  // heavy block: the performer's 'side' carry (a 'chest' carry swung the block 0.4 m up and down with the walking arm)
  ["props: [{id: 'blk', kind: 'block', rest: [x0 - .12, .6, z - .05], carry: 'chest',", "props: [{id: 'blk', kind: 'block', rest: [x0 - .12, .6, z - .05], carry: 'side',"],
  // seated budgeting: upright page held at the chest, pen strokes in page-local coordinates
  ["    const env = 'home', bx = -1.05, bz = -.3, L = [-.6, .8, -.3];\n    return {   // calm, orderly budgeting: seated, labelled piles, WRITING in the ledger with a pen - no blame",
   "    const env = 'home', bx = -1.05, bz = -.3;\n    return {   // calm, orderly budgeting: seated, labelled piles, WRITING on an upright page held at the chest with a pen - no blame"],
  ["      props: [{id: 'book', kind: 'paper', rest: L}, {id: 'piles', kind: 'paper', rest: [-.36, .78, -.45]}, {id: 'pen', kind: 'paper', rest: [bx + .2, .5, bz], heldBy: {actor: 'lito', hand: 'R'}, carry: 'none', holdOffset: [0, 0, 0]}],\n      visuals: [{id: 'book', visual: 'ledger'}, {id: 'piles', visual: 'budget_piles', text: c.S.budget}, {id: 'pen', visual: 'pen'}],\n      writes: [{actor: 'lito', hand: 'R', visual: 'book', lo: .3, hi: .95, points: scribble(L, +(L[1] + .0165).toFixed(4))}],",
   "      props: [{id: 'book', kind: 'paper', rest: [bx - .1, .9, bz], heldBy: {actor: 'lito', hand: 'L'}, carry: 'chest', holdOffset: [.1, .05, 0]}, {id: 'piles', kind: 'paper', rest: [-.36, .78, -.45]}, {id: 'pen', kind: 'paper', rest: [bx + .2, .5, bz], heldBy: {actor: 'lito', hand: 'R'}, carry: 'none', holdOffset: [0, 0, 0]}],\n      visuals: [{id: 'book', visual: 'board'}, {id: 'piles', visual: 'budget_piles', text: c.S.budget}, {id: 'pen', visual: 'pen'}],\n      writes: [{actor: 'lito', hand: 'R', visual: 'book', onProp: 'book', lo: .3, hi: .95, local: scribbleLocal()}],"],
  ["/** Two short handwriting lines on a flat ledger", "/** Two short handwriting lines on an upright page, in PAGE-LOCAL metres (u right, v up); the first point of line 2 is a pen-up move (no ink). */\nconst scribbleLocal = () => { const pts = []; for (let j = 0; j < 2; j++) for (let k = 0; k < 4; k++) pts.push({uv: [+(-.075 + k * .05).toFixed(3), +(.035 - j * .05 + (k % 2 ? .006 : -.006)).toFixed(3)], up: j > 0 && k === 0}); return pts; };\n/** (kept for flat surfaces) Two short handwriting lines on a flat ledger"],
  // materialize: page-local strokes -> world targets from a first-pass bake (page position at each contact frame), chained move actions, local ink points
  ["    const strokes = {};\n    for (const w of spec.writes ?? []) {", `    const strokes = {};
    for (const w of (spec.writes ?? []).filter(x => x.onProp)) {   // writing on a HELD page: first pass = the scene without the strokes tells where the page is at every contact frame
      const a = actors.find(x => x.id === w.actor), n = w.local.length, t0 = f(w.lo), per = Math.max(7, Math.floor((f(w.hi) - t0) / n)), arr = [];
      const tmp = {fps, frames: endF, actors: structuredClone(actors), props: spec.props.map(p => ({id: p.id, kind: p.kind, rest: p.rest, carry: p.carry, holdOffset: p.holdOffset, heldBy: p.heldBy}))}, b0 = bake(tmp);
      w.local.forEach((pt, i) => {const s0 = t0 + i * per, e0 = s0 + per, fc = Math.round(s0 + per / 2), pw = propWorld(b0, w.onProp, fc, id => poseAt(b0, id, fc)).pos;
        a.actions.push({type: 'move', at: [+(pw[0] + pt.uv[0]).toFixed(4), +(pw[1] + pt.uv[1]).toFixed(4), +(pw[2] + .008).toFixed(4)], hand: w.hand, start: s0, end: e0}); arr.push({p: pt.uv, f: fc, ...(pt.up ? {up: true} : {})});});
      strokes[w.visual] = arr;
    }
    for (const w of (spec.writes ?? []).filter(x => !x.onProp)) {`],
]);
// props4d: upright page prop with page-local ink
patch('v58-phase4d/render/props4d.tsx', [["    case 'pen':", `    case 'board': {   // upright page (notebook) held at the chest; ink points are PAGE-LOCAL (u, v) so the strokes travel with the page
      const sk: {p: [number, number]; f: number; up?: boolean}[] = v.strokes ?? [];
      return <group position={p}><Bx p={[0, 0, 0]} s={[.25, .18, .01]} c="#7a2a24" /><Bx p={[0, 0, .006]} s={[.22, .155, .004]} c={PAPER} />
        {[.05, .0, -.05].map((y, i) => <Bx key={i} p={[0, y - .012, .0085]} s={[.19, .0012, .0006]} c="#b9c6d9" />)}
        {sk.map((q, i) => {if (!i || q.up || f < sk[i - 1].f) return null; const a = sk[i - 1], k = Math.min(1, (f - a.f) / Math.max(1, q.f - a.f)), eu = a.p[0] + (q.p[0] - a.p[0]) * k, ev = a.p[1] + (q.p[1] - a.p[1]) * k, len = Math.hypot(eu - a.p[0], ev - a.p[1]); if (len < 1e-4) return null;
          return <mesh key={i} position={[(a.p[0] + eu) / 2, (a.p[1] + ev) / 2, .0095]} rotation={[0, 0, Math.atan2(ev - a.p[1], eu - a.p[0])]}><boxGeometry args={[len + .004, .004, .002]} /><meshBasicMaterial color="#1b2a55" /></mesh>;})}</group>;
    }
    case 'pen':`]]);
patch('v58-phase4d/rig/metaphor.ts', [["  bill: {hw: .09, hh: .05},", "  bill: {hw: .09, hh: .05},\n  board: {hw: .13, hh: .1},"]]);
patch('v58-phase4d/tools/director4d.mjs', [["export const REVEAL = new Set(['wallet4b', 'ledger',", "export const REVEAL = new Set(['wallet4b', 'ledger', 'board',"]]);
patch('v58-phase4d/tools/story4d.mjs', [["run.preferElev = run.visuals.some(v => v.strokes);", "run.preferElev = run.visuals.some(v => v.strokes && v.visual === 'ledger');   // flat ink needs a camera that looks down; an upright page does not"]]);
console.log('patched c2');
