const fs = require('fs');
function patch(f, list) { let s = fs.readFileSync(f, 'utf8'); for (const [a, b, all] of list) { const n = s.split(a).length - 1; if (n < 1 || (!all && n !== 1)) throw Error(f + ' miss(' + n + '): ' + a.slice(0, 90)); s = all ? s.split(a).join(b) : s.replace(a, b); } fs.writeFileSync(f, s); }
const C = 'v58-phase4d/tools/compile4d.mjs';
patch(C, [
  // helpers: pen strokes for a ledger lying on a surface, and the bench counting layout
  ["const mk = (type, lo, hi, extra = {}) => ({ type, lo, hi, ...extra });", `const mk = (type, lo, hi, extra = {}) => ({ type, lo, hi, ...extra });
/** Two short handwriting lines on a flat ledger centred at C: 4 + 4 pen points; the first point of line 2 is a pen-up move (no ink). */
const scribble = (C, y) => { const pts = []; for (let j = 0; j < 2; j++) for (let k = 0; k < 4; k++) pts.push({p: [+(C[0] - .09 + k * .06).toFixed(3), y, +(C[2] - .04 + j * .07 + (k % 2 ? .008 : -.008)).toFixed(3)], up: j > 0 && k === 0}); return pts; };
/** Salary counted bill by bill on the workbench: three separate bill props are picked from a pile and stacked (the performer attaches / detaches each). */
function salaryCounting(c, cx, cz) {
  const B = [cx + .25, 0, cz - .15], zf = +(B[2] + .08).toFixed(3), bx0 = +(B[0] - .14).toFixed(3), sx = +(B[0] + .14).toFixed(3), y0 = .6;
  return {
    env: c.work, camera: {size: 'MS', move: {kind: 'dolly-in', amt: .06}}, lighting: 'neutral', noRestage: true,
    actors: [{id: 'lito', x: B[0], z: +(B[2] + .2 + .3).toFixed(3), emo: [[0, 'hopeful'], [.75, 'sad']], actions: [mk('look', 0, .1, {target: [B[0], .7, zf]}), mk('count', .1, .9, {item: 'coin', count: 3, hand: 'R', coins: ['b1', 'b2', 'b3'], stackAt: [sx, y0, zf]})]}],
    props: [0, 1, 2].map(i => ({id: 'b' + (i + 1), kind: 'paper', rest: [bx0, +(y0 + (2 - i) * .004).toFixed(3), zf]})).concat([{id: 'bench', kind: 'paper', rest: [B[0], 0, B[2]]}, {id: 'env', kind: 'paper', rest: [+(B[0] - .28).toFixed(3), .585, zf]}]),
    visuals: [{id: 'b1', visual: 'bill'}, {id: 'b2', visual: 'bill'}, {id: 'b3', visual: 'bill'}, {id: 'bench', visual: 'workbench'}, {id: 'env', visual: 'envelope4b'}],
    ve: [{prop: 'env', key: 'open', u: 0, to: 1, ramp: .01}, {prop: 'env', key: 'bills', u: 0, to: 0, ramp: .01}], flags: [],
  };
}`],
  ["    const count = v >= 1;\n    return {", "    const count = false;\n    if (v >= 1) return salaryCounting(c, cx, cz);\n    return {"],
  // cycle: shorter pacing (the metaphor footprint was forcing a very wide camera)
  ["const env = 'mind', X = .7, Z = .25,", "const env = 'mind', X = .45, Z = .25,"],
  // seated budgeting: real pen-to-paper writing on a flat ledger lying on the table
  ["    const env = 'home', bx = -1.05, bz = -.3;\n    return {   // calm, orderly budgeting: seated, labelled piles, writing in the ledger - no blame\n      env, camera: {size: 'MS', move: {kind: 'push-in', amt: .06}}, lighting: 'neutral', noRestage: true,\n      actors: [{id: 'lito', x: bx, z: bz, sitting: {seatY: .45}, emo: [[0, 'neutral'], [.4, 'hopeful']], actions: [mk('look', .05, .35, {target: [-.3, .8, -.35]}), mk('tap', .4, .9, {target: [-.62, .85, -.3], hand: 'R', count: 4})]}],\n      props: [{id: 'book', kind: 'paper', rest: [-.62, .8, -.3]}, {id: 'piles', kind: 'paper', rest: [-.2, .78, -.4]}],\n      visuals: [{id: 'book', visual: 'ledger'}, {id: 'piles', visual: 'budget_piles', text: c.S.budget}],\n      ve: [{prop: 'book', key: 'lines', u: .4, to: 8, ramp: .5}],\n    };",
   "    const env = 'home', bx = -1.05, bz = -.3, L = [-.6, .8, -.3];\n    return {   // calm, orderly budgeting: seated, labelled piles, WRITING in the ledger with a pen - no blame\n      env, camera: {size: 'MS', move: {kind: 'push-in', amt: .06}}, lighting: 'neutral', noRestage: true,\n      actors: [{id: 'lito', x: bx, z: bz, sitting: {seatY: .45}, emo: [[0, 'neutral'], [.4, 'hopeful']], actions: [mk('look', .05, .3, {target: [-.3, .8, -.35]})]}],\n      props: [{id: 'book', kind: 'paper', rest: L}, {id: 'piles', kind: 'paper', rest: [-.36, .78, -.45]}, {id: 'pen', kind: 'paper', rest: [bx + .2, .5, bz], heldBy: {actor: 'lito', hand: 'R'}, carry: 'none', holdOffset: [0, 0, 0]}],\n      visuals: [{id: 'book', visual: 'ledger'}, {id: 'piles', visual: 'budget_piles', text: c.S.budget}, {id: 'pen', visual: 'pen'}],\n      writes: [{actor: 'lito', hand: 'R', visual: 'book', lo: .3, hi: .95, points: scribble(L, +(L[1] + .0165).toFixed(4))}],\n      ve: [], flags: [],\n    };"],
  // borrow: explicitly flagged approximation
  ["      props: [{id: 'book', kind: 'paper', rest: [vx + .12, .8, cz - .05], heldBy: {actor: 'vendor', hand: 'R'}, carry: 'chest', holdOffset: [0, 0, .04]}],\n      visuals: [{id: 'book', visual: 'ledger'}],\n      ve: [{prop: 'book', key: 'lines', u: .66, to: 6, ramp: .3}],",
   "      props: [{id: 'book', kind: 'paper', rest: [vx + .12, .8, cz - .05], heldBy: {actor: 'vendor', hand: 'R'}, carry: 'chest', holdOffset: [0, 0, .04]}],\n      visuals: [{id: 'book', visual: 'ledger'}],\n      ve: [{prop: 'book', key: 'lines', u: .66, to: 6, ramp: .3}], flags: ['writing in a HELD ledger is a tap approximation: no surface to write on, no pen contact (unsupported)'],"],
  // materialize: writes -> chained move actions + ink points with contact frames
  ["    const L = actors.find(a => a.id === 'lito');\n", `    const strokes = {};
    for (const w of spec.writes ?? []) {   // pen path: chained 'move' actions of one hand (the performer keeps the hand at each target); contact = half way through each move
      const a = actors.find(x => x.id === w.actor), n = w.points.length, t0 = f(w.lo), per = Math.max(7, Math.floor((f(w.hi) - t0) / n)), arr = [];
      w.points.forEach((pt, i) => {const s0 = t0 + i * per, e0 = s0 + per; a.actions.push({type: 'move', at: pt.p, hand: w.hand, start: s0, end: e0}); arr.push({p: pt.p, f: Math.round(s0 + per / 2), ...(pt.up ? {up: true} : {})});});
      strokes[w.visual] = arr;
    }
    const L = actors.find(a => a.id === 'lito');
`],
  ["const visuals = spec.visuals.map(v => ({id: v.id, visual: v.visual, ...(v.text ? {text: v.text} : {})}));", "const visuals = spec.visuals.map(v => ({id: v.id, visual: v.visual, ...(v.text ? {text: v.text} : {}), ...(strokes[v.id] ? {strokes: strokes[v.id]} : {})}));"],
  ["fx: (spec.fx ?? []).map(x => x.type)});", "fx: (spec.fx ?? []).map(x => x.type), flags: spec.flags ?? [], writes: (spec.writes ?? []).length});"],
]);
// ledger: pen-up moves leave no ink
patch('v58-phase4d/render/props4d.tsx', [["{sk.map((q, i) => {if (!i || f < sk[i - 1].f) return null;", "{sk.map((q: any, i: number) => {if (!i || q.up || f < sk[i - 1].f) return null;"]]);
// planner: when a shot is about writing, prefer a camera that looks DOWN onto the page (ink on a flat page is invisible edge-on)
patch('v58-phase4d/rig/planner4d.ts', [["+ (m.faceIn ?? 0) * (run.frame === 'prop' ? .6 : 0) +", "+ (m.faceIn ?? 0) * (run.frame === 'prop' ? .6 : 0) + (run.preferElev ? Math.max(0, .45 - Math.atan2(cam.pos[1] - cam.look[1], d0 * sc)) * 4 : 0) +"]]);
// director: counting beats get their own stated motivation
patch('v58-phase4d/tools/director4d.mjs', [
  ["  return {env, actors: actors.length, lead: lead?.id, handoff,", "  const counts = acts.some(x => x.type === 'count');\n  return {env, counts, actors: actors.length, lead: lead?.id, handoff,"],
  ["  else if (f.handoff) p = {role: 'two-shot'", "  else if (f.counts) p = {role: 'counting-detail', size: 'MS', move: mv('dolly-in', .06, 'move toward the hands counting the pay, bill by bill')};\n  else if (f.handoff) p = {role: 'two-shot'"],
]);
patch('v58-phase4d/tools/story4d.mjs', [["    const run = structuredClone(parent); delete run.fx; run.key = id;", "    const run = structuredClone(parent); delete run.fx; run.key = id; run.preferElev = run.visuals.some(v => v.strokes);"]]);
console.log('patched compile4d + friends');
