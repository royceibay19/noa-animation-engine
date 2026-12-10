// V5.1 cinematic camera engine (pure, world coordinates, shared by the renderer AND quality control).
// Eight reusable camera families + a static hold, all deterministic functions of shot-local progress:
//   dolly-in / dolly-out  physical translation of the camera along its view axis (field of view never changes:
//                          this is NOT a zoom - focal-length zoom stays a separate renderer parameter)
//   truck                  lateral translation along the camera's right vector (orientation constant)
//   pan                    camera position fixed, horizontal rotation about the world vertical axis
//   tilt                   camera position fixed, vertical rotation about the camera's right axis
//   pedestal               vertical translation of camera and aim together (orientation constant)
//   arc                    bounded arc around the subject: constant radius and height, aim locked on the subject
//   crane                  jib sweep: combined vertical + horizontal translation with the aim locked on the subject
//   hold                   static fallback
// Motion uses a quintic minimum-jerk profile (zero velocity AND acceleration at both ends: no abrupt starts/stops),
// inside a shot-local time window, with amplitude capped so peak speed / acceleration stay below fixed limits.
// No random shake. The base framing (size -> distance, angle -> height, screen thirds, QC corrections) is exactly
// the M6 director's, so QC corrections keep their meaning. `legacy` reproduces the V5 (M6/M7) camera bit-for-bit.
import {directCamera, FOV, ASPECT, HEIGHT} from '../../m6/rig/camera.ts';
import type {Cam, CamShot, Correction, V3} from '../../m6/rig/camera.ts';
export {FOV, ASPECT, HEIGHT};
export type {Cam, CamShot, Correction, V3};

export const FAMILIES = ['dolly-in', 'dolly-out', 'truck', 'pan', 'tilt', 'pedestal', 'arc', 'crane'] as const;
export type Family = typeof FAMILIES[number] | 'hold' | 'legacy';
export type Subject = V3 | string | {mix: [string, string, number]};
/** One shot's camera move. intensity 0..1.5 scales the amplitude (1 = default); dir picks the side / sense:
 *  truck/pan/arc +1 = towards +x (screen right), tilt/pedestal/crane +1 = upwards. window = shot-local [start, end]
 *  of the motion in 0..1. from: pan/tilt start on this point (angle still capped). reveal: the subject may be outside
 *  the frame while the move is still travelling towards it (pan/tilt only). */
export type CamMove = {family: Family; dir: 1 | -1; intensity: number; window: [number, number]; from?: Subject; reveal?: boolean;
  source: 'auto' | 'override' | 'fallback' | 'legacy'; reasons: string[]; requested?: {family: Family; intensity: number}};

// ---- limits (documented in the report; tests assert them)
export const LIMITS = {
  minSeconds: 1.0,            // shorter shots hold (a move would have to be too fast to read as smooth)
  maxIntensity: 1.5,
  linSpeed: .20,              // peak translation speed, in units of the framing distance per second
  linAccel: .30,              // peak translation acceleration, framing distances / s^2
  angSpeed: 9,                // peak pan/tilt/arc angular speed, degrees / s
  angAccel: 14,               // degrees / s^2
  panMax: 16, tiltMax: 14,    // degrees (caps even when a `from` point is further away)
  arcMax: .26,                // radians: half-sweep cap of the arc (flat 2D characters - never a full orbit)
  minEffective: .2,           // capped intensity below this -> hold
};
// quintic minimum-jerk profile: peak velocity 1.875 A/T, peak acceleration 5.7735 A/T^2
const PEAK_V = 1.875, PEAK_A = 10 / Math.sqrt(3);
export const smooth = (x: number) => {const u = Math.max(0, Math.min(1, x)); return u * u * u * (u * (u * 6 - 15) + 10);};
export const progress = (move: Pick<CamMove, 'window'>, u: number) => smooth((u - move.window[0]) / Math.max(1e-6, move.window[1] - move.window[0]));

const TAN = Math.tan((FOV / 2) * Math.PI / 180);
const DEG = Math.PI / 180;
const sub = (a: V3, b: V3): V3 => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const add = (a: V3, b: V3): V3 => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
const mul = (a: V3, k: number): V3 => [a[0] * k, a[1] * k, a[2] * k];
const dot = (a: V3, b: V3) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const cross = (a: V3, b: V3): V3 => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const len = (a: V3) => Math.hypot(a[0], a[1], a[2]);
const norm = (a: V3): V3 => {const l = len(a) || 1; return [a[0] / l, a[1] / l, a[2] / l];};
/** Rodrigues rotation of v about unit axis k by angle a. */
const rot = (v: V3, k: V3, a: number): V3 => {const c = Math.cos(a), s = Math.sin(a); return add(add(mul(v, c), mul(cross(k, v), s)), mul(k, dot(k, v) * (1 - c)));};
export const vec = {sub, add, mul, dot, cross, len, norm, rot};

/** The static framing every family starts from (identical to the M6 director's static camera). */
export function baseFraming(shot: CamShot, target: V3, corr: Correction = {}): {pos: V3; look: V3; d: number; width: number} {
  const c = shot.camera, d = (HEIGHT[c.size] ?? 3) / (2 * TAN) * (corr.distScale ?? 1);
  const width = d * 2 * TAN * ASPECT;
  const thirds = c.screenPos === 'left-third' ? .17 : c.screenPos === 'right-third' ? -.17 : 0;
  const look: V3 = [target[0] + thirds * width + (corr.lookDx ?? 0), target[1] + (corr.lookDy ?? 0), target[2]];
  const yOff = c.angle === 'high' ? d * .42 : c.angle === 'low' ? -Math.min(d * .22, target[1] - .45) : 0;
  return {pos: [target[0] + (corr.lookDx ?? 0), target[1] + yOff + (corr.lookDy ?? 0), target[2] + d], look, d, width};
}

/** Nominal amplitude of a family at intensity 1 (metres for translations, radians for rotations) given the framing
 *  distance D. Used for the speed / acceleration caps and reported in the camera plan. */
export function nominal(family: Family, D: number): {kind: 'lin' | 'ang'; A: number} {
  switch (family) {
    case 'dolly-in': return {kind: 'lin', A: .24 * D};
    case 'dolly-out': return {kind: 'lin', A: .26 * D};
    case 'truck': return {kind: 'lin', A: .24 * D * 2 * TAN * ASPECT};
    case 'pedestal': return {kind: 'lin', A: .16 * D * 2 * TAN};
    case 'crane': return {kind: 'lin', A: Math.hypot(.30, .15, .10) * D};
    case 'pan': return {kind: 'ang', A: 10 * DEG};
    case 'tilt': return {kind: 'ang', A: 9 * DEG};
    case 'arc': return {kind: 'ang', A: 2 * .15};
    default: return {kind: 'lin', A: 0};
  }
}
/** Intensity after the speed / acceleration caps for a shot of `seconds` (0 = must hold). */
export function cappedIntensity(move: Pick<CamMove, 'family' | 'intensity' | 'window'>, seconds: number, D: number): {intensity: number; capped: string | null} {
  if (move.family === 'hold' || move.family === 'legacy') return {intensity: 0, capped: null};
  const I = Math.max(0, Math.min(LIMITS.maxIntensity, move.intensity));
  const T = Math.max(1e-3, (move.window[1] - move.window[0]) * seconds);
  if (seconds < LIMITS.minSeconds) return {intensity: 0, capped: `shot ${seconds.toFixed(2)} s < ${LIMITS.minSeconds} s`};
  const n = nominal(move.family, D);
  const vmax = n.kind === 'lin' ? LIMITS.linSpeed * D : LIMITS.angSpeed * DEG, amax = n.kind === 'lin' ? LIMITS.linAccel * D : LIMITS.angAccel * DEG;
  const Amax = Math.min(vmax * T / PEAK_V, amax * T * T / PEAK_A);
  const k = n.A * I > Amax ? Amax / n.A : I;
  return {intensity: +k.toFixed(4), capped: k < I - 1e-6 ? `speed/acceleration cap: intensity ${I.toFixed(2)} -> ${k.toFixed(2)} for ${T.toFixed(2)} s of motion` : null};
}

export type Cam51 = Cam & {family: Family; s: number};
/** The camera of one frame. u = shot-local progress 0..1, seconds = shot length, from = resolved `move.from`.
 *  legacy (and a missing move) reproduce the V5 director exactly. */
export function directCamera51(shot: CamShot, u: number, target: V3, firstActorChest: V3 | null, panFrom: V3 | undefined, corr: Correction = {}, move?: CamMove, seconds = 3, from?: V3): Cam51 {
  if (!move || move.family === 'legacy') return {...directCamera(shot, u, target, firstActorChest, panFrom, corr), family: 'legacy', s: u};
  const base = baseFraming(shot, target, corr);
  if (move.family === 'hold') return {pos: base.pos, look: base.look, fov: FOV, family: 'hold', s: 0};
  const L = base.look, P = base.pos, toL = sub(L, P), D0 = len(toL), f = norm(toL), r = norm(cross(f, [0, 1, 0]));
  const I = cappedIntensity(move, seconds, D0).intensity, s = progress(move, u), dir = move.dir;
  let pos = P, look = L;
  switch (move.family) {
    case 'dolly-in': {const k = 1 + .14 * I - .24 * I * s; pos = sub(L, mul(f, D0 * k)); break;}
    case 'dolly-out': {const k = 1 - .08 * I + .26 * I * s; pos = sub(L, mul(f, D0 * k)); break;}
    case 'truck': {const x = dir * .24 * I * D0 * 2 * TAN * ASPECT * (s - .5); pos = add(P, mul(r, x)); look = add(L, mul(r, x)); break;}
    case 'pedestal': {const y = dir * .16 * I * D0 * 2 * TAN * (s - .5); pos = add(P, [0, y, 0]); look = add(L, [0, y, 0]); break;}
    case 'pan': case 'tilt': {
      const cap = (move.family === 'pan' ? LIMITS.panMax : LIMITS.tiltMax) * DEG, nomA = nominal(move.family, D0).A;
      let a0: number;
      if (from) {   // signed angle from the subject direction to the `from` point, in the pan (yaw) or tilt (pitch) plane
        const v = sub(from, P);
        a0 = move.family === 'pan' ? Math.atan2(dot(v, r), dot(v, [f[0], 0, f[2]]) / (Math.hypot(f[0], f[2]) || 1))
          : Math.atan2(v[1], Math.hypot(v[0], v[2])) - Math.atan2(f[1], Math.hypot(f[0], f[2]));
        a0 = Math.sign(a0 || dir) * Math.min(Math.abs(a0), cap, nomA * I);   // `from` picks the side and may shorten, never lengthen, the sweep
      } else a0 = dir * Math.min(cap, nomA * I);
      // the move ENDS on the subject: start rotated by a0 and turn back to 0
      const a = a0 * (1 - s);
      if (move.family === 'pan') look = add(P, rot(toL, [0, 1, 0], -a));   // +a = aim to the right (towards +r)
      else look = add(P, rot(toL, r, a));                                     // +a = aim upwards
      break;
    }
    case 'arc': {
      const b0 = Math.min(LIMITS.arcMax, .15 * I), b = dir * b0 * (2 * s - 1);
      const h = sub(P, L), hr: V3 = [h[0], 0, h[2]], R = len(hr), a0 = Math.atan2(hr[0], hr[2]);
      pos = [L[0] + Math.sin(a0 + b) * R, P[1], L[2] + Math.cos(a0 + b) * R]; break;
    }
    case 'crane': {
      // jib: rises (dir +1) or descends (dir -1) while swinging sideways and easing back; aim stays on the subject
      const up = dir * .30 * I * D0 * (s - .35), side = .15 * I * D0 * (s - .5), back = .10 * I * D0 * s;
      pos = add(add(add(P, [0, up, 0]), mul(r, side)), mul(f, -back)); break;
    }
  }
  return {pos, look, fov: FOV, family: move.family, s};
}

/** Helpers for tests / QC: orientation of a camera as yaw / pitch (radians). */
export const yawPitch = (c: Cam) => {const v = norm(sub(c.look, c.pos)); return {yaw: Math.atan2(v[0], -v[2]), pitch: Math.asin(Math.max(-1, Math.min(1, v[1])))};};
