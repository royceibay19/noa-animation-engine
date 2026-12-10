// V5.5 gait metrics (used by the diagnostic tool and the tests): runs one actor on a path through a performer
// (V5.4 = m4/rig/performer.ts, V5.5 = v55/rig/performer55.ts) and measures what a viewer sees through a fixed camera:
//   apparent foot slip  - screen motion (px of a 1080x1920 frame) of a foot while it is planted, drawn geometry
//                         projected through a pinhole camera (billboard at the actor root depth, like the renderer)
//   arm / leg coordination - for lateral travel: does each hand move opposite its own foot (relative to the body)?
//   both arms same way  - frames where both hands move the same screen direction
//   facing              - drawn heading vs travel direction; heading change while stopped
//   stride              - distance between successive heel strikes of one foot; cadence
//   ground              - drawn foot below the ground line (svg) while planted, metres (world, before projection)
import * as M4 from '../../m4/rig/performer.ts';
import * as V55 from '../rig/performer55.ts';

export type Pt = {f: number; x: number; z: number};
export type Metrics = {engine: string; frames: number; movingFrames: number; plantedFootFrames: number; slipPxMax: number; slipPxMean: number;
  armOppositeOwnLeg: number; armWithOwnLeg: number; armsSameDir: number; armsOppositeDir: number; facingMismatch: number; stopHeadingDrift: number;
  strideMean: number | null; cadenceHz: number | null; minFootWorldY: number};

const FOVY = 50 * Math.PI / 180, W = 1080, H = 1920;
/** Pinhole camera at (cx, cy, cz) looking at (lx, ly, lz); returns pixel coordinates. */
export function projector(cam: [number, number, number], look: [number, number, number]) {
  const f = norm([look[0] - cam[0], look[1] - cam[1], look[2] - cam[2]]), r = norm(cross(f, [0, 1, 0])), u = cross(r, f);
  const fl = (H / 2) / Math.tan(FOVY / 2);
  return (q: number[]) => {const d = [q[0] - cam[0], q[1] - cam[1], q[2] - cam[2]], z = dot(d, f); return {x: W / 2 + dot(d, r) / z * fl, y: H / 2 - dot(d, u) / z * fl};};
}
const dot = (a: number[], b: number[]) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const cross = (a: number[], b: number[]) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const norm = (a: number[]) => {const l = Math.hypot(a[0], a[1], a[2]); return [a[0] / l, a[1] / l, a[2] / l];};

export function gaitMetrics(engine: 'v54' | 'v55', path: Pt[], opts: {turn?: boolean; gait?: {f: number; style: 'walk' | 'run' | 'tired'}[]; cam?: [number, number, number]; look?: [number, number, number]} = {}): Metrics {
  const E = (engine === 'v54' ? M4 : V55) as typeof V55;
  const frames = path[path.length - 1].f;
  const b = E.bake({fps: 30, frames, props: [], actors: [{id: 'a', character: 'sam', scale: .8, height: 1, seed: 7, path, emotions: [], actions: [], surface: 'ground', turn: opts.turn, gait: opts.gait}]} as never);
  const poses = Array.from({length: frames + 1}, (_, f) => E.poseAt(b, 'a', f));
  const proj = projector(opts.cam ?? [0, 1.35, 5.2], opts.look ?? [0, .85, 0]);
  // drawn foot -> world point on the billboard plane (x, y; z = root z) -> pixels
  const footPx = (f: number, s: 'L' | 'R') => {const P = poses[f]; const w = E.svgToWorld(P.xf as never, E.localToSvg(P.xf as never, P.legs[s].end), 0); return {px: proj(w), wy: w[1] - P.root[1]};};
  const planted = (f: number, s: 'L' | 'R') => {
    if (engine === 'v55') return (poses[f] as V55.Pose).feet[s].planted;
    const c = (b.phase.a[f] + (s === 'R' ? .5 : 0)) % 1; return c < .5;   // V5.4: stance = first half of the cycle
  };
  let moving = 0, plantedN = 0, slipMax = 0, slipSum = 0, slipN = 0, opp = 0, withLeg = 0, same = 0, oppDir = 0, mismatch = 0, drift = 0, minY = Infinity;
  for (let f = 1; f <= frames; f++) {
    const spd = b.speed.a[f], vx = (b.roots.a[f][0] - b.roots.a[f - 1][0]) * 30;
    for (const s of ['L', 'R'] as const) if (planted(f, s) && planted(f - 1, s)) {
      const p0 = footPx(f - 1, s), p1 = footPx(f, s), d = Math.hypot(p1.px.x - p0.px.x, p1.px.y - p0.px.y);
      slipMax = Math.max(slipMax, d); slipSum += d; slipN++; plantedN++; minY = Math.min(minY, p1.wy);
    }
    if (spd < .05) {const y0 = (poses[f - 1] as V55.Pose).view?.theta ?? poses[f - 1].yaw, y1 = (poses[f] as V55.Pose).view?.theta ?? poses[f].yaw; if (b.speed.a[f - 1] < .05) drift = Math.max(drift, Math.abs(y1 - y0)); continue;}
    moving++;
    const th = (poses[f] as V55.Pose).view?.theta ?? poses[f].yaw;
    if (Math.abs(vx) > .3 && Math.sign(Math.sin(th) || th) !== Math.sign(vx)) mismatch++;
    if (Math.abs(vx) > .2) for (const s of ['L', 'R'] as const) {
      const fp0 = footPx(f - 1, s).px.x, fp1 = footPx(f, s).px.x, body = proj([b.roots.a[f][0], .9, b.roots.a[f][2]]).x - proj([b.roots.a[f - 1][0], .9, b.roots.a[f - 1][2]]).x;
      const footV = fp1 - fp0 - body, handV = poses[f].arms[s].end.x - poses[f - 1].arms[s].end.x;
      if (Math.abs(footV) > .5 && Math.abs(handV) > .3) {if (Math.sign(footV) !== Math.sign(handV)) opp++; else withLeg++;}
    }
    const dl = poses[f].arms.L.end.x - poses[f - 1].arms.L.end.x, dr = poses[f].arms.R.end.x - poses[f - 1].arms.R.end.x;
    if (Math.abs(dl) > .3 && Math.abs(dr) > .3) {if (Math.sign(dl) === Math.sign(dr)) same++; else oppDir++;}
  }
  const strikes: {d: number; f: number}[] = []; let prev = -1;
  for (let f = 1; f <= frames; f++) {const c = b.phase.a[f] % 1; if (b.speed.a[f] > .3 && prev > .85 && c < .15) strikes.push({d: b.traveled.a[f], f}); prev = c;}
  const gaps = strikes.slice(1).map((s, i) => s.d - strikes[i].d), fgaps = strikes.slice(1).map((s, i) => s.f - strikes[i].f);
  return {engine, frames, movingFrames: moving, plantedFootFrames: plantedN, slipPxMax: +slipMax.toFixed(2), slipPxMean: slipN ? +(slipSum / slipN).toFixed(3) : 0,
    armOppositeOwnLeg: opp, armWithOwnLeg: withLeg, armsSameDir: same, armsOppositeDir: oppDir, facingMismatch: mismatch, stopHeadingDrift: +drift.toFixed(4),
    strideMean: gaps.length ? +(gaps.reduce((x, y) => x + y, 0) / gaps.length).toFixed(3) : null,
    cadenceHz: fgaps.length ? +(30 / (fgaps.reduce((x, y) => x + y, 0) / fgaps.length)).toFixed(2) : null, minFootWorldY: +minY.toFixed(3)};
}

export const PATHS: Record<string, Pt[]> = {
  'walk screen-right': [{f: 0, x: -2, z: 0}, {f: 20, x: -2, z: 0}, {f: 110, x: 1.2, z: 0}, {f: 140, x: 1.2, z: 0}],
  'walk screen-left': [{f: 0, x: 2, z: 0}, {f: 20, x: 2, z: 0}, {f: 110, x: -1.2, z: 0}, {f: 140, x: -1.2, z: 0}],
  'walk toward camera': [{f: 0, x: 0, z: -2}, {f: 20, x: 0, z: -2}, {f: 110, x: 0, z: 1}, {f: 140, x: 0, z: 1}],
  'walk away from camera': [{f: 0, x: 0, z: 1}, {f: 20, x: 0, z: 1}, {f: 110, x: 0, z: -2}, {f: 140, x: 0, z: -2}],
  'walk diagonal': [{f: 0, x: -1.5, z: -1.5}, {f: 20, x: -1.5, z: -1.5}, {f: 110, x: 1.2, z: .8}, {f: 140, x: 1.2, z: .8}],
  'run screen-right': [{f: 0, x: -3, z: 0}, {f: 10, x: -3, z: 0}, {f: 70, x: 2.5, z: 0}, {f: 100, x: 2.5, z: 0}],
  'stop-start-turn': [{f: 0, x: -1.8, z: 0}, {f: 15, x: -1.8, z: 0}, {f: 70, x: 0, z: 0}, {f: 100, x: 0, z: 0}, {f: 150, x: -1.4, z: -.6}, {f: 180, x: -1.4, z: -.6}],
};
