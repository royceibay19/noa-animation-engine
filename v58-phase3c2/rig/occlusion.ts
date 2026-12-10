// V5.8 Phase 3C.2 - environment obstruction model (pure functions; shared by the diagnostic, the camera planner and the QC).
// Occluders are the real solid furniture boxes of each legacy set (numbers copied from m3/render/sets.tsx FamilyKitchen and
// m4/render/sets.tsx GovOffice, so QC measures the geometry that actually renders). Nothing here mutates a scene.
import {project} from '../../m6/rig/camera.ts';
import type {Cam, V3} from '../../m6/rig/camera.ts';

export type Box = {name: string; c: V3; s: V3; role: 'surface' | 'seat' | 'storage' | 'leg'};

const box = (name: string, c: V3, s: V3, role: Box['role']): Box => ({name, c, s, role});

export const OCCLUDERS: Record<string, Box[]> = {
  family_kitchen: [
    box('table-top', [0, .76, -.3], [1.5, .04, .9], 'surface'),
    ...[-1, 1].flatMap(x => [-1, 1].map(z => box(`table-leg${x}${z}`, [x * .68, .38, -.3 + z * .38], [.06, .76, .06], 'leg'))),
    ...([[-1.05, -.3], [1.05, -.3], [0, -1.0]] as [number, number][]).flatMap(([x, z], i) => [box(`chair${i}-seat`, [x, .45, z], [.42, .04, .42], 'seat'), box(`chair${i}-back`, [x, .7, z - .21], [.42, .45, .04], 'seat')]),
  ],
  gov_office: [
    box('counter-body', [0, .39, .35], [2.8, .78, .22], 'surface'),
    box('counter-top', [0, .8, .22], [2.9, .05, .55], 'surface'),
    ...[-1.6, .2, 2.0].flatMap((x, i) => [box(`desk${i}-top`, [x, .74, -1.9], [1.2, .05, .6], 'surface'), box(`desk${i}-sideL`, [x - .55, .37, -1.9], [.05, .74, .55], 'leg'), box(`desk${i}-sideR`, [x + .55, .37, -1.9], [.05, .74, .55], 'leg')]),
    ...[3.6, 4.05].map((x, i) => box(`cabinet${i}`, [x, .65, -2.25], [.42, 1.3, .5], 'storage')),
  ],
};

/** Segment (a -> b) vs axis-aligned box, slab method. Returns the entry parameter t in (0,1) or null. */
export function segmentHitsBox(a: V3, b: V3, bx: Box): number | null {
  let t0 = 0, t1 = 1;
  for (let i = 0; i < 3; i++) {
    const lo = bx.c[i] - bx.s[i] / 2, hi = bx.c[i] + bx.s[i] / 2, d = b[i] - a[i];
    if (Math.abs(d) < 1e-9) {if (a[i] < lo || a[i] > hi) return null; continue;}
    let u0 = (lo - a[i]) / d, u1 = (hi - a[i]) / d; if (u0 > u1) [u0, u1] = [u1, u0];
    t0 = Math.max(t0, u0); t1 = Math.min(t1, u1); if (t0 > t1) return null;
  }
  return t0 > 1e-6 && t0 < 1 - 1e-6 ? t0 : null;
}

export type Visibility = {visible: number; blockedBy: string | null; onScreen: boolean; x: number; y: number};
const OFFS: V3[] = [[0, 0, 0], [.05, 0, 0], [-.05, 0, 0], [0, .05, 0], [0, -.05, 0]];

/** Fraction (0..1) of a small point cloud around p that the camera sees through the set's solid boxes, plus screen position. */
export function pointVisibility(cam: Cam, p: V3, set: string, margin = .04): Visibility {
  const occ = OCCLUDERS[set] ?? [];
  let seen = 0, by: string | null = null;
  for (const o of OFFS) {
    const q: V3 = [p[0] + o[0], p[1] + o[1], p[2] + o[2]]; let hit: Box | null = null, best = 2;
    for (const bx of occ) {const t = segmentHitsBox(cam.pos, q, bx); if (t !== null && t < best) {best = t; hit = bx;}}
    if (hit) by = by ?? hit.name; else seen++;
  }
  const s = project(cam, p);
  return {visible: seen / OFFS.length, blockedBy: by, onScreen: s.depth > .1 && s.x > margin && s.x < 1 - margin && s.y > margin && s.y < 1 - margin, x: s.x, y: s.y};
}

/** A camera is on the wrong side of / inside a solid box (it would render the inside of furniture or a wall). */
export function cameraInsideSolid(cam: Cam, set: string): string | null {
  for (const bx of OCCLUDERS[set] ?? []) {
    if ([0, 1, 2].every(i => Math.abs(cam.pos[i] - bx.c[i]) < bx.s[i] / 2 + .08)) return bx.name;
  }
  return null;
}

/** Share of the screen (0..1 of frame area, 18x32 sampling grid) whose view ray first hits a given furniture box in front of
 *  the subject depth - this is the measurable version of "an opaque block fills the foreground". */
export function foregroundCover(cam: Cam, set: string, subjectDepth: number): {cover: number; by: Record<string, number>} {
  const occ = OCCLUDERS[set] ?? [];
  const f = norm(sub(cam.look, cam.pos)), r = norm(cross(f, [0, 1, 0])), up = cross(r, f), t = Math.tan((cam.fov / 2) * Math.PI / 180), A = 1080 / 1920;
  const by: Record<string, number> = {}; let n = 0, hit = 0;
  for (let i = 0; i < 18; i++) for (let j = 0; j < 32; j++) {
    const sx = ((i + .5) / 18 - .5) * 2 * t * A, sy = (.5 - (j + .5) / 32) * 2 * t;
    const dir = norm([f[0] + r[0] * sx + up[0] * sy, f[1] + r[1] * sx + up[1] * sy, f[2] + r[2] * sx + up[2] * sy]);
    const far: V3 = [cam.pos[0] + dir[0] * subjectDepth, cam.pos[1] + dir[1] * subjectDepth, cam.pos[2] + dir[2] * subjectDepth];
    n++; let best = 2, name: string | null = null;
    for (const bx of occ) {const u = segmentHitsBox(cam.pos, far, bx); if (u !== null && u < best) {best = u; name = bx.name;}}
    if (name) {hit++; by[name] = (by[name] ?? 0) + 1;}
  }
  return {cover: hit / n, by: Object.fromEntries(Object.entries(by).map(([k, v]) => [k, +(v / n).toFixed(3)]))};
}

type V = V3;
const sub = (a: V, b: V): V => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const cross = (a: V, b: V): V => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const norm = (a: V): V => {const l = Math.hypot(a[0], a[1], a[2]) || 1; return [a[0] / l, a[1] / l, a[2] / l];};
