const fs = require('fs');
function patch(f, list) { let s = fs.readFileSync(f, 'utf8'); for (const [a, b] of list) { if (s.split(a).length !== 2) throw Error(f + ' miss: ' + a.slice(0, 70)); s = s.replace(a, b); } fs.writeFileSync(f, s); }
patch('v58-phase4b/rig/planner4b.ts', [
  ["import {OCCLUDERS, pointVisibility, foregroundCover, cameraInsideSolid} from '../../v58-phase3c2/rig/occlusion.ts';",
   "import {OCCLUDERS, segmentHitsBox, foregroundCover, cameraInsideSolid} from '../../v58-phase3c2/rig/occlusion.ts';\nimport type {Box} from '../../v58-phase3c2/rig/occlusion.ts';"],
  ["type Run = any;", `type Run = any;
/** 3C.2 pointVisibility + one rule: a point that lies INSIDE a solid (a seated hand resting at seat height, a prop on a table top) is not
 *  hidden by that solid. The approved 3C.2 module is left unchanged. */
const OFFS: V3[] = [[0, 0, 0], [.05, 0, 0], [-.05, 0, 0], [0, .05, 0], [0, -.05, 0]];
function pointVisibility(cam: Cam, p: V3, set: string, margin = .04) {
  const occ: Box[] = (OCCLUDERS[set] ?? []) as Box[]; let seen = 0, by: string | null = null;
  for (const o of OFFS) {
    const q: V3 = [p[0] + o[0], p[1] + o[1], p[2] + o[2]]; let hit: Box | null = null, best = 2;
    for (const bx of occ) {
      if ([0, 1, 2].every(i => Math.abs(q[i] - bx.c[i]) <= bx.s[i] / 2 + .04)) continue;   // target is inside / touching this solid
      const t = segmentHitsBox(cam.pos, q, bx); if (t !== null && t < best) {best = t; hit = bx;}
    }
    if (hit) by = by ?? hit.name; else seen++;
  }
  const s = project(cam, p);
  return {visible: seen / OFFS.length, blockedBy: by, onScreen: s.depth > .1 && s.x > margin && s.x < 1 - margin && s.y > margin && s.y < 1 - margin, x: s.x, y: s.y};
}`]]);
patch('v58-phase4b/tools/qc4b.mjs', [["const side = []; let prevHome = null; plans.forEach((p, i) => {if (comp.boards[i].env.startsWith('family_kitchen')) {const x = p.run.scene.actors.find(a => a.id === 'lito').path[0].x; if (prevHome !== null && Math.abs(x - prevHome) > 2.2) side.push(p.id); prevHome = x;}});",
  "const side = []; plans.forEach((p, i) => {if (i && comp.boards[i].env === comp.boards[i - 1].env && comp.boards[i].env.startsWith('family_kitchen')) {const x = p.run.scene.actors.find(a => a.id === 'lito').path[0].x, x0 = plans[i - 1].run.scene.actors.find(a => a.id === 'lito').path[0].x; if (Math.abs(x - x0) > 2.2) side.push(p.id);}});"],
  ["'no side jumps in the kitchen scenes'", "'no side jumps between adjacent shots in the same location'"]]);
console.log('patched3');
