// V5.8 Phase 3C.2 - per-shot camera plan evaluation (tiny, dependency-free so the renderer bundle does not pull in the planner).
import type {Cam, V3} from '../../m6/rig/camera.ts';
export type CamPlan = {from: Cam; to: Cam};
const ease = (x: number) => {const u = Math.max(0, Math.min(1, x)); return u * u * (3 - 2 * u);};
const mixV = (a: V3, b: V3, k: number): V3 => [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k, a[2] + (b[2] - a[2]) * k];
/** Camera of a plan at shot progress u (static when from === to). Used by the renderer and by the QC. */
export const cameraAt58 = (p: CamPlan, u: number): Cam => {const k = ease(u); return {pos: mixV(p.from.pos, p.to.pos, k), look: mixV(p.from.look, p.to.look, k), fov: p.from.fov + (p.to.fov - p.from.fov) * k};};
