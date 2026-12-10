const fs = require('fs');
function patch(f, list) { let s = fs.readFileSync(f, 'utf8'); for (const [a, b, all] of list) { const n = s.split(a).length - 1; if (n < 1 || (!all && n !== 1)) throw Error(f + ' miss(' + n + '): ' + a.slice(0, 90)); s = all ? s.split(a).join(b) : s.replace(a, b); } fs.writeFileSync(f, s); }
const P = 'v58-phase4d/rig/planner4d.ts';
patch(P, [
  // chin point: a face is described by centre, left / right edge, top (hat) and BOTTOM (chin)
  ["[0, .22 + sl, 'T']] as [number, number, string][])", "[0, .22 + sl, 'T'], [0, -.2 - sl, 'B']] as [number, number, string][])"],
  // inserts: the working hands are not forced into frame (the object is); they may be cropped
  ["key: run.frame !== 'face' && hands.some(", "key: run.frame !== 'face' && run.frame !== 'prop' && hands.some("],
  ["crop: run.frame === 'face' || !!run.cropIdle});\n      for (const k of [.62, .42])", "crop: run.frame === 'face' || run.frame === 'prop' || !!run.cropIdle});\n      for (const k of [.62, .42])"],
  // framing margins sized to the subject: a body needs .32 m / .14 m of air, an object only a little
  ["    const xMin = Math.min(...X) - .32, xMax = Math.max(...X) + .32, yTop = (kp.some(p => p.kind === 'face') ? Math.max(...kp.filter(p => p.kind === 'face').map(p => p.p[1])) + .22 : Math.max(...kp.map(p => p.p[1])) + .12);",
   "    const mg = run.frame === 'prop' ? .05 : .32, mb = run.frame === 'prop' ? .05 : .14, mt = run.frame === 'prop' ? .05 : .12;\n    const xMin = Math.min(...X) - mg, xMax = Math.max(...X) + mg, yTop = (kp.some(p => p.kind === 'face') ? Math.max(...kp.filter(p => p.kind === 'face').map(p => p.p[1])) + .22 : Math.max(...kp.map(p => p.p[1])) + mt);"],
  ["[Math.min(...Y) - .55])) - .14;", "[Math.min(...Y) - .55])) - mb;"],
  // look-at may tilt down (an insert has to leave the eyes out of frame); small cost so it is only used when needed
  ["for (const dx of [0, .25, -.25, .5, -.5]) {\n      const cam: Cam = {pos: [T[0] + dx, T[1] + rise, T[2] + d0 * sc], look: [T[0], T[1] - rise * .15, T[2]], fov: FOV};",
   "for (const dx of [0, .25, -.25, .5, -.5]) for (const ly of (run.frame === 'prop' ? [0, -.08, -.16, -.24, .08, .16] : [0])) {\n      const cam: Cam = {pos: [T[0] + dx, T[1] + rise + ly, T[2] + d0 * sc], look: [T[0], T[1] - rise * .15 + ly, T[2]], fov: FOV};"],
  ["const cost = (sc - 1) * 1.0 + rise * 1.2 + Math.abs(dx) * .8 + m.fgCover * 3 +", "const cost = (sc - 1) * 1.0 + rise * 1.2 + Math.abs(dx) * .8 + Math.abs(ly) * 1.5 + (m.faceIn ?? 0) * (run.frame === 'prop' ? .6 : 0) + m.fgCover * 3 +"],
  // measure: the "fully in or fully out" rule for every NON-key face (bystanders, faces next to an insert) + how much of such a face is in frame
  ["type Metrics = {tight?: number;", "type Metrics = {faceIn?: number; tight?: number;"],
  ["  let minFace = 1, minHand = 1, minProp = 1, tight = 1;", "  let minFace = 1, minHand = 1, minProp = 1, tight = 1; const faceState = new Map<string, Set<string>>();"],
  ["    if (q.key && v.onScreen) tight = ", "    if (q.kind === 'face' && !q.key) {const base = q.id.split('~')[0], st = faceState.get(base) ?? new Set<string>(); st.add(v.onScreen ? 'in' : nearEdge ? 'edge' : 'out'); faceState.set(base, st);}\n    if (q.key && v.onScreen) tight = "],
  ["  const fg = foregroundCover(cam, set, subjectDepth), inside = cameraInsideSolid(cam, set);", "  let faceIn = 0; for (const [base, st] of faceState) {if (st.has('in') && st.has('out')) off.add('partial-face:' + base); else if (st.has('in')) faceIn++;}\n  const fg = foregroundCover(cam, set, subjectDepth), inside = cameraInsideSolid(cam, set);"],
  ["exempt: [...exempt], tight};", "exempt: [...exempt], tight, faceIn};"],
]);
console.log('patched planner4d');
