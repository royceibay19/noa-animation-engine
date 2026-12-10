// V5.8 Phase 4C - deterministic, frame-indexed camera trajectories. A trajectory is an explicit list of cameras, one per frame of the
// shot: position, look-at target and focal length (fov) all continuous, eased with a quintic minimum-jerk profile (zero velocity AND
// acceleration at both ends). Renderer and QC read the SAME array, so what is verified is exactly what is drawn. No randomness.
export type V3 = [number, number, number];
export type Cam = {pos: V3; look: V3; fov: number};
export type MoveKind = 'hold' | 'dolly-in' | 'dolly-out' | 'track' | 'pan' | 'zoom';
export type Move = {kind: MoveKind; amt: number; window?: [number, number]};

export const minJerk = (x: number) => {const u = Math.max(0, Math.min(1, x)); return u * u * u * (u * (u * 6 - 15) + 10);};
const sub = (a: V3, b: V3): V3 => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], add = (a: V3, b: V3): V3 => [a[0] + b[0], a[1] + b[1], a[2] + b[2]], mul = (a: V3, k: number): V3 => [a[0] * k, a[1] * k, a[2] * k];
const len = (a: V3) => Math.hypot(a[0], a[1], a[2]);

/** Shot-local progress (0..1) of the motion window; motion never starts on frame 0 or ends on the last frame (stable entry / exit). */
const prog = (i: number, n: number, w: [number, number]) => minJerk((i / Math.max(1, n - 1) - w[0]) / Math.max(1e-6, w[1] - w[0]));

/** Box-filter smoothing (applied twice = triangular), deterministic; used to turn a subject's raw per-frame position into a camera-worthy track. */
export function smoothSeries(xs: number[], radius = 18): number[] {
  const pass = (a: number[]) => a.map((_, i) => {let s = 0, n = 0; for (let k = -radius; k <= radius; k++) {const j = Math.min(a.length - 1, Math.max(0, i + k)); s += a[j]; n++;} return s / n;});
  return pass(pass(xs));
}

/** Cameras for `frames` frames. base = the verified static framing. subjectX = per-frame world x of the followed subject (track only). */
export function buildTrajectory(base: Cam, move: Move, frames: number, subjectX?: number[]): Cam[] {
  const w = move.window ?? [.06, .94], out: Cam[] = [], dir = sub(base.look, base.pos), L = len(dir) || 1, u: V3 = mul(dir, 1 / L);
  const sx = move.kind === 'track' && subjectX ? smoothSeries(subjectX) : null, mean = sx ? sx.reduce((a, c) => a + c, 0) / sx.length : 0;
  for (let i = 0; i < frames; i++) {
    const s = prog(i, frames, w);
    let pos = base.pos, look = base.look, fov = base.fov;
    switch (move.kind) {
      case 'dolly-in': pos = add(base.pos, mul(u, move.amt * L * s)); break;
      case 'dolly-out': pos = sub(base.pos, mul(u, move.amt * L * s)); break;
      case 'zoom': fov = base.fov * (1 - move.amt * s); break;
      case 'pan': {   // ends on the subject: starts rotated by `amt` radians about the vertical axis through the camera, eases back to 0
        const a = move.amt * (1 - s), c = Math.cos(a), sn = Math.sin(a), d = sub(base.look, base.pos);
        look = add(base.pos, [d[0] * c + d[2] * sn, d[1], -d[0] * sn + d[2] * c]); break;
      }
      case 'track': {   // lateral follow of the smoothed subject path (no vertical / depth change), damped by `amt` (0..1) and faded in / out so the camera eases like every other move
        const u = i / Math.max(1, frames - 1), x0 = sx ? sx[0] : 0, iEnd = Math.round(.88 * (frames - 1)), bIn = minJerk(u / .2), w = minJerk((u - .88) / .12);
        const c1 = (k: number) => x0 + ((sx ? sx[Math.min(k, sx.length - 1)] : 0) - x0) * minJerk((k / Math.max(1, frames - 1)) / .2), c = c1(i) * (1 - w) + c1(iEnd) * w, dx = (c - x0) * move.amt; void bIn; void mean; pos = add(base.pos, [dx, 0, 0]); look = add(base.look, [dx, 0, 0]); break;
      }
      default: break;
    }
    out.push({pos, look, fov});
  }
  return out;
}

export type TrajStats = {frames: number; maxSpeed: number; maxAccel: number; maxFovRate: number; maxJump: number; travel: number; startPos: V3; endPos: V3; startFov: number; endFov: number};
/** Speed / acceleration in world units per second (fps 30) and the largest frame-to-frame jump: continuity evidence for the report and tests. */
export function trajStats(cams: Cam[], fps = 30): TrajStats {
  let maxSpeed = 0, maxAccel = 0, maxFovRate = 0, maxJump = 0, travel = 0, pv: V3 | null = null;
  for (let i = 1; i < cams.length; i++) {
    const v = mul(sub(cams[i].pos, cams[i - 1].pos), fps), tv = mul(sub(cams[i].look, cams[i - 1].look), fps);
    maxSpeed = Math.max(maxSpeed, len(v)); maxJump = Math.max(maxJump, len(sub(cams[i].pos, cams[i - 1].pos)), len(sub(cams[i].look, cams[i - 1].look)));
    maxFovRate = Math.max(maxFovRate, Math.abs(cams[i].fov - cams[i - 1].fov) * fps); travel += len(sub(cams[i].pos, cams[i - 1].pos));
    if (pv) maxAccel = Math.max(maxAccel, len(mul(sub(v, pv), fps)));
    pv = v; void tv;
  }
  const a = cams[0], b = cams[cams.length - 1];
  return {frames: cams.length, maxSpeed: +maxSpeed.toFixed(4), maxAccel: +maxAccel.toFixed(4), maxFovRate: +maxFovRate.toFixed(4), maxJump: +maxJump.toFixed(5), travel: +travel.toFixed(4), startPos: a.pos, endPos: b.pos, startFov: a.fov, endFov: b.fov};
}
