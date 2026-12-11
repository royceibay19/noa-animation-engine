// Where Aling Nena's shoulders, elbows and wrists are, on the 540 x 960 picture.
// Each arm is two bones of the same fixed length, so it can bend but never stretch.
export type V = [number, number, number];
export type P2 = [number, number];
export type Cam = {pos: V; look: V};
export type Limb = {shoulder: P2; elbow: P2; wrist: P2; flip: 1 | -1; point: number; tongs?: P2};

export const BONE = 84;
export const STALL: Cam = {pos: [0, 2.45, 4.15], look: [0, 1.42, 0]};
export const WRAP: Cam = {pos: [0, 2.85, 3.5], look: [0, 1.3, .05]};
export const HER: V = [-.12, .22, -.36];
export const WRAPPING: V = [0, .22, -.36];
const SIZE = .93;   // PEOPLE.nena.size

/** Where a point of her drawing (400 x 600) sits in the 3D world. */
export const onNena = (at: V, x: number, y: number): V => [at[0] + (x / 400 - .5) * 1.6 * SIZE, at[1] + (1.05 + (.5 - y / 600) * 2.4) * SIZE, at[2]];

/** The screen position of a world point (same lens as the 3D camera: 38 degrees). */
export function onScreen(cam: Cam, p: V): P2 {
  const sub = (a: V, b: V): V => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
  const dot = (a: V, b: V) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
  const unit = (a: V): V => {const n = Math.hypot(...a); return [a[0] / n, a[1] / n, a[2] / n];};
  const cross = (a: V, b: V): V => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
  const ahead = unit(sub(cam.look, cam.pos)), right = unit(cross(ahead, [0, 1, 0])), up = cross(right, ahead);
  const d = sub(p, cam.pos), focal = 480 / Math.tan(19 * Math.PI / 180), depth = dot(d, ahead);
  return [270 + focal * dot(d, right) / depth, 480 - focal * dot(d, up) / depth];
}

/** The elbow that joins two bones from shoulder to wrist, bending toward `out` (-1 left, +1 right). */
export function elbowOf(shoulder: P2, wrist: P2, out: 1 | -1): P2 {
  const dx = wrist[0] - shoulder[0], dy = wrist[1] - shoulder[1], d = Math.hypot(dx, dy);
  const rise = Math.sqrt(Math.max(0, BONE * BONE - d * d / 4));
  let nx = -dy / d, ny = dx / d;
  if (nx * out < 0) {nx = -nx; ny = -ny;}
  return [shoulder[0] + dx / 2 + nx * rise, shoulder[1] + dy / 2 + ny * rise];
}

/** Both arms in a shot at time t: screen-left first. */
export function rig(shot: 'stall' | 'wrap', t: number): [Limb, Limb] {
  const cam = shot === 'stall' ? STALL : WRAP, her = shot === 'stall' ? HER : WRAPPING;
  const at = (p: V) => onScreen(cam, p);
  const arm = (side: -1 | 1, wrist: P2, point: number, tongs?: P2): Limb => {
    const shoulder = at(onNena(her, 200 + side * 48, 254));
    return {shoulder, wrist, elbow: elbowOf(shoulder, wrist, side), flip: side < 0 ? 1 : -1, point, tongs};
  };
  if (shot === 'stall') {
    const lift = Math.sin(t * 2.2) * 6, rest = at([-.34, 1.06, .14]), turon = at([.2, 1.17, .18]);
    return [arm(-1, [rest[0], rest[1] - 28], -14), arm(1, [turon[0] - 10, turon[1] - 14 + lift], -34, [turon[0] + 42, turon[1] + 30 + lift])];
  }
  const z = .16 + Math.sin(t * 2.6) * .02, l = at([-.22, 1.07, z]), r = at([.22, 1.07, z]);
  return [arm(-1, [l[0] - 8, l[1] - 30], -14), arm(1, [r[0] + 8, r[1] - 30], 14)];
}
