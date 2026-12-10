// V5.5 DIAGNOSTIC: numeric measurements of the UNCHANGED V5.4 (M4 performer) walk on controlled paths.
// Run: node v55/tools/diag-gait54.ts  -> prints a table and writes v55/verify/diag-gait54.json
// Measures, per path: foot slip while planted (world, x and z), arm-vs-leg coordination (does each arm swing opposite
// to its own leg, relative to the TRAVEL direction?), yaw sign vs travel sign, yaw at stops, stride vs speed, and the
// side convention of the rig ('L' = screen-left of a front-facing drawing).
import {bake, poseAt, localToSvg, svgToWorld} from '../../m4/rig/performer.ts';
import {restHand, shoulder} from '../../m3/rig/skeleton.ts';
import fs from 'node:fs';

type Pt = {f: number; x: number; z: number};
const PATHS: Record<string, Pt[]> = {
  'walk screen-right': [{f: 0, x: -2, z: 0}, {f: 20, x: -2, z: 0}, {f: 110, x: 1.2, z: 0}, {f: 140, x: 1.2, z: 0}],
  'walk screen-left': [{f: 0, x: 2, z: 0}, {f: 20, x: 2, z: 0}, {f: 110, x: -1.2, z: 0}, {f: 140, x: -1.2, z: 0}],
  'walk toward camera': [{f: 0, x: 0, z: -2}, {f: 20, x: 0, z: -2}, {f: 110, x: 0, z: 1}, {f: 140, x: 0, z: 1}],
  'walk away from camera': [{f: 0, x: 0, z: 1}, {f: 20, x: 0, z: 1}, {f: 110, x: 0, z: -2}, {f: 140, x: 0, z: -2}],
  'run screen-right': [{f: 0, x: -3, z: 0}, {f: 10, x: -3, z: 0}, {f: 70, x: 2.5, z: 0}, {f: 100, x: 2.5, z: 0}],
};
const out: Record<string, unknown> = {};
for (const [name, path] of Object.entries(PATHS)) {
  const frames = path[path.length - 1].f;
  const b = bake({fps: 30, frames, props: [], actors: [{id: 'a', character: 'sam', scale: .8, height: 1, seed: 7, path, emotions: [], actions: [], surface: 'ground'}]} as never);
  const poses = Array.from({length: frames + 1}, (_, f) => poseAt(b, 'a', f));
  const footW = (f: number, s: 'L' | 'R') => svgToWorld(poses[f].xf as never, localToSvg(poses[f].xf as never, poses[f].legs[s].end));
  let slipX = 0, slipZ = 0, planted = 0, coordOK = 0, coordBad = 0, yawMismatch = 0, moving = 0, maxStopYaw = 0, strideSum = 0, strideN = 0;
  for (let f = 1; f <= frames; f++) {
    const spd = b.speed.a[f], vx = (b.roots.a[f][0] - b.roots.a[f - 1][0]) * 30, vz = (b.roots.a[f][2] - b.roots.a[f - 1][2]) * 30;
    if (spd < .05) {maxStopYaw = Math.max(maxStopYaw, Math.abs(poses[f].yaw)); continue;}
    moving++;
    if (Math.abs(vx) > .2 && Math.sign(poses[f].yaw) !== Math.sign(vx)) yawMismatch++;
    for (const s of ['L', 'R'] as const) {
      const a0 = footW(f - 1, s), a1 = footW(f, s);
      const lifted0 = Math.abs(poses[f - 1].legs[s].end.y - 548) > 2, lifted1 = Math.abs(poses[f].legs[s].end.y - 548) > 2;
      if (!lifted0 && !lifted1) {slipX += Math.abs(a1[0] - a0[0]); slipZ += Math.abs(a1[2] - a0[2]); planted++;}
      // coordination: arm swing direction (hand x relative to shoulder, rig space) vs own foot swing direction (world x)
      if (Math.abs(vx) > .2) {
        const footV = a1[0] - a0[0] - (b.roots.a[f][0] - b.roots.a[f - 1][0]);   // foot velocity relative to the body
        const handV = poses[f].arms[s].end.x - poses[f - 1].arms[s].end.x;
        if (Math.abs(footV) > .002 && Math.abs(handV) > .3) {if (Math.sign(footV) !== Math.sign(handV)) coordOK++; else coordBad++;}
      }
    }
    void vz;
  }
  // stride: distance between successive heel strikes of the same foot
  const strikes: number[] = []; let prev = -1;
  for (let f = 1; f <= frames; f++) {const c = b.phase.a[f] % 1; if (prev > .9 && c < .1) strikes.push(b.traveled.a[f]); prev = c;}
  for (let i = 1; i < strikes.length; i++) {strideSum += strikes[i] - strikes[i - 1]; strideN++;}
  // do both arms swing the SAME screen direction at the same time? (sign of hand dx L vs R)
  let same = 0, opp = 0;
  for (let f = 1; f <= frames; f++) {const dl = poses[f].arms.L.end.x - poses[f - 1].arms.L.end.x, dr = poses[f].arms.R.end.x - poses[f - 1].arms.R.end.x; if (Math.abs(dl) > .3 && Math.abs(dr) > .3) {if (Math.sign(dl) === Math.sign(dr)) same++; else opp++;}}
  const r = {movingFrames: moving, plantedFootFrames: planted, footSlipPlantedX_m: +slipX.toFixed(3), footSlipPlantedZ_m: +slipZ.toFixed(3),
    armOppositeOwnLegFrames: coordOK, armWithOwnLegFrames: coordBad, armsSameScreenDirFrames: same, armsOppositeScreenDirFrames: opp,
    yawSignMismatchFrames: yawMismatch, maxYawWhileStopped: +maxStopYaw.toFixed(3), meanStride_m: strideN ? +(strideSum / strideN).toFixed(3) : null};
  out[name] = r;
  console.log(name.padEnd(24), JSON.stringify(r));
}
out.sideConvention = {rigL_shoulderX: shoulder('L').x, rigL_restHandX: restHand('L').x,
  note: "rig 'L' is drawn on the viewer's LEFT of a front-facing figure = the character's anatomical RIGHT side"};
fs.mkdirSync('v55/verify', {recursive: true});
fs.writeFileSync('v55/verify/diag-gait54.json', JSON.stringify(out, null, 1));
console.log(JSON.stringify(out.sideConvention));
