const fs = require('fs');
function patch(f, list) { let s = fs.readFileSync(f, 'utf8'); for (const [a, b, all] of list) { const n = s.split(a).length - 1; if (n < 1 || (!all && n !== 1)) throw Error(f + ' miss(' + n + '): ' + a.slice(0, 90)); s = all ? s.split(a).join(b) : s.replace(a, b); } fs.writeFileSync(f, s); }
patch('v58-phase4d/rig/planner4d.ts', [
  ["import {OCCLUDERS, segmentHitsBox, foregroundCover, cameraInsideSolid} from '../../v58-phase3c2/rig/occlusion.ts';", "import {OCCLUDERS, segmentHitsBox, cameraInsideSolid} from '../../v58-phase3c2/rig/occlusion.ts';"],
  ["type Run = any;", `type Run = any;
/** 3C.2 foregroundCover with one rule: a solid that SUPPORTS the subject (it touches the look-at point: the table under a ledger, the bench under the bills)
 *  is not "foreground". Everything else that stands between camera and subject counts exactly as before. */
function foregroundCover(cam: Cam, set: string, subjectDepth: number): {cover: number; by: Record<string, number>} {
  const occ = ((OCCLUDERS[set] ?? []) as Box[]).filter(bx => ![0, 1, 2].every(i => Math.abs(cam.look[i] - bx.c[i]) <= bx.s[i] / 2 + .16));
  const sub = (a: V3, b: V3): V3 => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], cross = (a: V3, b: V3): V3 => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
  const norm = (a: V3): V3 => {const l = Math.hypot(a[0], a[1], a[2]) || 1; return [a[0] / l, a[1] / l, a[2] / l];};
  const f = norm(sub(cam.look, cam.pos)), r = norm(cross(f, [0, 1, 0])), up = cross(r, f), t = Math.tan((cam.fov / 2) * Math.PI / 180), A = 1080 / 1920;
  const by: Record<string, number> = {}; let n = 0, hit = 0;
  for (let i = 0; i < 18; i++) for (let j = 0; j < 32; j++) {
    const sx = ((i + .5) / 18 - .5) * 2 * t * A, sy = (.5 - (j + .5) / 32) * 2 * t, dir = norm([f[0] + r[0] * sx + up[0] * sy, f[1] + r[1] * sx + up[1] * sy, f[2] + r[2] * sx + up[2] * sy]);
    const far: V3 = [cam.pos[0] + dir[0] * subjectDepth, cam.pos[1] + dir[1] * subjectDepth, cam.pos[2] + dir[2] * subjectDepth];
    n++; let best = 2, name: string | null = null;
    for (const bx of occ) {const u = segmentHitsBox(cam.pos, far, bx); if (u !== null && u < best) {best = u; name = bx.name;}}
    if (name) {hit++; by[name] = (by[name] ?? 0) + 1;}
  }
  return {cover: hit / n, by: Object.fromEntries(Object.entries(by).map(([k, v]) => [k, +(v / n).toFixed(3)]))};
}`],
]);
console.log('patched cover');
