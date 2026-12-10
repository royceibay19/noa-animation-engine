// V5.3 body checks after staging: two characters whose drawn torsos overlap on screen-depth (same depth band, closer
// than both torso half-widths) for a stretch of frames. Torso width comes from the profile build (actor.torso53).
import {bake} from '../../m4/rig/performer.ts';
import type {StagedRun} from '../../m4/rig/stage.ts';
import {torsoHalf} from './stage53.ts';

export type Collision = {run: string; a: string; b: string; fromFrame: number; frames: number; minGap: number; need: number};
export function bodyCollisions(runs: StagedRun[], step = 3): Collision[] {
  const out: Collision[] = [];
  for (const run of runs) {
    const b = bake(run.scene), A = run.scene.actors;
    for (let i = 0; i < A.length; i++) for (let j = i + 1; j < A.length; j++) {
      const a = A[i], c = A[j], need = torsoHalf(a, (a as {torso53?: number}).torso53 ?? 1) + torsoHalf(c, (c as {torso53?: number}).torso53 ?? 1);
      let cur: Collision | null = null;
      for (let f = run.from; f < Math.min(run.to, run.scene.frames); f += step) {
        const pa = a.present, pc = c.present;
        if ((pa && (f < pa[0] || f >= pa[1])) || (pc && (f < pc[0] || f >= pc[1]))) {cur = null; continue;}
        const ra = b.roots[a.id][f], rc = b.roots[c.id][f]; if (!ra || !rc) continue;
        const gap = Math.abs(ra[0] - rc[0]);
        if (gap < need && Math.abs(ra[2] - rc[2]) < .2) {
          if (!cur) {cur = {run: run.key, a: a.id, b: c.id, fromFrame: f, frames: 0, minGap: gap, need: +need.toFixed(3)}; out.push(cur);}
          cur.frames += step; cur.minGap = +Math.min(cur.minGap, gap).toFixed(3);
        } else cur = null;
      }
    }
  }
  return out;
}
