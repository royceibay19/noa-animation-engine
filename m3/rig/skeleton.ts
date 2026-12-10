// Shared 2D skeleton for Noa and all cast (SVG space 400 x 600, same as V4 Noa2D / CastCharacter).
// Rest geometry is derived from V4's drawing so the rest pose draws exactly like V4:
// V4 limb = quadratic curve A -Q C- H. We treat the curve midpoint E = (C + (A+H)/2)/2 as the joint,
// which gives two rigid bones. Drawing back with C = 2E - (A+H)/2 reproduces V4 exactly at rest.

export type P = {x: number; y: number};
export const p = (x: number, y: number): P => ({x, y});
export const add = (a: P, b: P): P => ({x: a.x + b.x, y: a.y + b.y});
export const sub = (a: P, b: P): P => ({x: a.x - b.x, y: a.y - b.y});
export const scale = (a: P, k: number): P => ({x: a.x * k, y: a.y * k});
export const len = (a: P) => Math.hypot(a.x, a.y);
export const dist = (a: P, b: P) => len(sub(a, b));
export const lerpP = (a: P, b: P, u: number): P => ({x: a.x + (b.x - a.x) * u, y: a.y + (b.y - a.y) * u});
export const rot = (a: P, ang: number): P => ({x: a.x * Math.cos(ang) - a.y * Math.sin(ang), y: a.x * Math.sin(ang) + a.y * Math.cos(ang)});
export const clamp01 = (x: number) => Math.max(0, Math.min(1, x));
export const smooth = (x: number) => {const u = clamp01(x); return u * u * (3 - 2 * u);};

const midJoint = (a: P, c: P, h: P): P => lerpP(c, lerpP(a, h, .5), .5);

/** V4 rest geometry (left side; right side is mirrored around x = 200). */
export const REST = {
  shoulderL: p(151, 250), handL: p(99, 365), armCtrlL: p(110, 305),
  hipL: p(177, 365), footL: p(158, 548), legCtrlL: p(169, 460),
};
const elbowRestL = midJoint(REST.shoulderL, REST.armCtrlL, REST.handL);
const kneeRestL = midJoint(REST.hipL, REST.legCtrlL, REST.footL);
export const BONES = {
  upperArm: dist(REST.shoulderL, elbowRestL), foreArm: dist(elbowRestL, REST.handL),
  thigh: dist(REST.hipL, kneeRestL), shin: dist(kneeRestL, REST.footL),
};
export const mirror = (a: P): P => ({x: 400 - a.x, y: a.y});

export type Side = 'L' | 'R';
export const shoulder = (s: Side) => s === 'L' ? REST.shoulderL : mirror(REST.shoulderL);
export const hip = (s: Side) => s === 'L' ? REST.hipL : mirror(REST.hipL);
export const restHand = (s: Side) => s === 'L' ? REST.handL : mirror(REST.handL);
export const restFoot = (s: Side) => s === 'L' ? REST.footL : mirror(REST.footL);
export const ARM_REACH = BONES.upperArm + BONES.foreArm;

/** Side of the line root->target the joint sits on at rest (+1 / -1). Keeps elbows/knees bending the natural way. */
const bendSign = (root: P, joint: P, end: P) => {
  const d = sub(end, root), e = sub(joint, root);
  return Math.sign(d.x * e.y - d.y * e.x) || 1;
};
const ELBOW_BEND_L = bendSign(REST.shoulderL, elbowRestL, REST.handL);
const KNEE_BEND_L = bendSign(REST.hipL, kneeRestL, REST.footL);

export type Limb = {root: P; joint: P; end: P; reached: boolean; ctrl: P};

/** Analytic two-bone IK. Bones never stretch; if the target is out of reach the end stops at full extension. */
export function solveTwoBone(root: P, target: P, l1: number, l2: number, bend: number): Limb {
  const d = sub(target, root);
  const D = len(d) || 1e-6;
  const minR = Math.abs(l1 - l2) + 1e-3, maxR = l1 + l2 - 1e-3;
  const r = Math.max(minR, Math.min(maxR, D));
  const dir = scale(d, 1 / D);
  const cosA = (l1 * l1 + r * r - l2 * l2) / (2 * l1 * r);
  const a = Math.acos(Math.max(-1, Math.min(1, cosA)));
  const joint = add(root, scale(rot(dir, bend * a), l1));
  const end = add(root, scale(dir, r));
  const ctrl = sub(scale(joint, 2), lerpP(root, end, .5));
  return {root, joint, end, reached: Math.abs(D - r) < .5, ctrl};
}

export const solveArm = (s: Side, target: P) => solveTwoBone(shoulder(s), target, BONES.upperArm, BONES.foreArm, s === 'L' ? ELBOW_BEND_L : -ELBOW_BEND_L);
export const solveLeg = (s: Side, target: P, hipOffset: P = p(0, 0)) => solveTwoBone(add(hip(s), hipOffset), target, BONES.thigh, BONES.shin, s === 'L' ? KNEE_BEND_L : -KNEE_BEND_L);

/** Interpolate a hand position along an arc around the shoulder (angle + radius), like a real arm swing,
 *  instead of a straight line that can cut through the shoulder. */
export function arcLerp(center: P, a: P, b: P, u: number): P {
  const va = sub(a, center), vb = sub(b, center);
  const ra = len(va), rb = len(vb);
  if (ra < 1e-6 || rb < 1e-6) return lerpP(a, b, u);
  // Shortest arc: carries a hand across in front of the chest the short way (pot -> plate) instead of swinging
  // the arm down and around. Action phases have fixed endpoints (captured start -> target), so the direction
  // chosen cannot flip from frame to frame.
  let da = Math.atan2(vb.y, vb.x) - Math.atan2(va.y, va.x);
  if (da > Math.PI) da -= 2 * Math.PI;
  if (da < -Math.PI) da += 2 * Math.PI;
  const ang = Math.atan2(va.y, va.x) + da * u, r = ra + (rb - ra) * u;
  return add(center, p(Math.cos(ang) * r, Math.sin(ang) * r));
}

/** Inner angle at the joint in degrees (180 = straight). */
export const jointAngle = (l: Limb) => {
  const a = sub(l.root, l.joint), b = sub(l.end, l.joint);
  return Math.acos(Math.max(-1, Math.min(1, (a.x * b.x + a.y * b.y) / (len(a) * len(b))))) * 180 / Math.PI;
};
