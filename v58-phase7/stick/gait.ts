// A walk seen from the side, in the drawing's units. The planted foot moves back exactly as fast as the body moves
// forward (no sliding), knees only bend forward, and the same-side arm swings opposite to the leg.
import type {Pose} from '../../v55/rig/performer55.ts';

export const GROUND = 548;       // y of a standing foot
export const BONE = 95;          // thigh = shin
const STEP = 62;                 // a foot goes from +STEP (front) to -STEP (back) while planted
export const CYCLE = 4 * STEP;   // body travel in one full cycle (two steps)
const LIFT = 30;
const HIPS = {L: 188, R: 212};

type Pt = {x: number; y: number};
const frac = (v: number) => v - Math.floor(v);

/** Where one foot is, relative to its hip, at its own point u (0..1) in the cycle. */
function foot(u: number): {x: number; lift: number} {
  if (u < .5) return {x: STEP - 4 * STEP * u, lift: 0};                      // planted
  const s = (u - .5) * 2, ease = s * s * (3 - 2 * s);
  return {x: -STEP + 2 * STEP * ease, lift: LIFT * Math.sin(Math.PI * s)};   // swinging forward
}

/** u = distance walked / CYCLE. k = how much of a stride (1 walking, 0 standing). */
export function gaitPose(u: number, facing: 1 | -1, k = 1): Pose {
  const feet = {L: foot(frac(u)), R: foot(frac(u + .5))};
  // the body is highest when the planted leg is upright, lowest when both feet are apart
  const planted = frac(u) < .5 ? feet.L : feet.R;
  const height = Math.sqrt((2 * BONE - .5) ** 2 - (planted.x * k) ** 2);
  const dy = GROUND - height - 365;
  const leg = (side: 'L' | 'R') => {
    const root = {x: HIPS[side], y: 365};
    const end = {x: root.x + facing * feet[side].x * k, y: GROUND - dy - feet[side].lift * k};
    const mid = {x: (root.x + end.x) / 2, y: (root.y + end.y) / 2};
    const vx = end.x - root.x, vy = end.y - root.y, d = Math.hypot(vx, vy);
    const out = Math.sqrt(Math.max(0, BONE * BONE - (d / 2) ** 2));
    // perpendicular to the leg, pointing the way the person is going
    const joint = {x: mid.x + facing * (vy / d) * out, y: mid.y - facing * (vx / d) * out};
    return {root, joint, end, ctrl: {x: 2 * joint.x - mid.x, y: 2 * joint.y - mid.y}};
  };
  const arm = (side: 'L' | 'R') => {
    const root: Pt = {x: side === 'L' ? 176 : 224, y: 252}, swing = -facing * (feet[side].x / STEP) * .42 * k;
    const end = {x: root.x + Math.sin(swing) * 112, y: root.y + Math.cos(swing) * 112};
    const joint = {x: (root.x + end.x) / 2, y: (root.y + end.y) / 2};
    return {root, joint, end, ctrl: joint};
  };
  return {
    xf: {dx: 0, dy, lean: 0, bs: 1}, yaw: 0, headTilt: 0, blink: 1, exact: true,
    legs: {L: leg('L'), R: leg('R')}, arms: {L: arm('L'), R: arm('R')}, handFront: {L: false, R: true},
  } as unknown as Pose;
}
