// M6 camera math, shared by the renderer AND quality control (so QC measures exactly what is rendered).
// Same director as M2-M5 plus per-shot corrections (framing shift, distance scale) and a screen projection.
export type V3 = [number, number, number];
export type CamShot = {camera: {size: string; angle: string; move: string; subject: string; screenPos: string}};
export type Cam = {pos: V3; look: V3; fov: number};
/** Per-shot correction from QC: the camera is pedestalled by lookDy (> 0: subject goes DOWN on screen) and trucked
 *  by lookDx (> 0: subject goes LEFT); distScale > 1 pulls back; exposure is a brightness factor. */
export type Correction = {lookDy?: number; lookDx?: number; distScale?: number; exposure?: number; contrast?: number; why?: string[]};

export const FOV = 40, ASPECT = 1080 / 1920;
const TAN = Math.tan((FOV / 2) * Math.PI / 180);
export const HEIGHT: Record<string, number> = {EWS: 9, WS: 4.2, MS: 2.1, MCU: 1.35, CU: .8, INSERT: .5};
const clamp = (x: number) => Math.max(0, Math.min(1, x));
const ease = (x: number) => {const u = clamp(x); return u * u * (3 - 2 * u);};
const lerp = (a: number, b: number, u: number) => a + (b - a) * u;
const mix = (a: V3, b: V3, u: number): V3 => [lerp(a[0], b[0], u), lerp(a[1], b[1], u), lerp(a[2], b[2], u)];

export function directCamera(shot: CamShot, u: number, target: V3, firstActorChest: V3 | null, panFrom?: V3, corr: Correction = {}): Cam {
  const c = shot.camera, k = ease(u);
  let d = (HEIGHT[c.size] ?? 3) / (2 * TAN) * (corr.distScale ?? 1), az = 0, side = 0;
  if (c.move === 'push-in') d *= lerp(1.2, .88, k);
  if (c.move === 'pull-out') d *= lerp(.85, 1.18, k);
  if (c.move === 'orbit') az = lerp(-.3, .3, k);
  const width = d * 2 * TAN * ASPECT;
  if (c.move === 'track') side = lerp(-.12, .12, k) * width;
  const thirds = c.screenPos === 'left-third' ? .17 : c.screenPos === 'right-third' ? -.17 : 0;
  const look: V3 = [target[0] + thirds * width + side + (corr.lookDx ?? 0), target[1] + (corr.lookDy ?? 0), target[2]];
  const yOff = c.angle === 'high' ? d * .42 : c.angle === 'low' ? -Math.min(d * .22, target[1] - .45) : 0;
  // corrections pedestal the camera (pos and look move together) so perspective is unchanged
  const pos: V3 = [target[0] + side + Math.sin(az) * d + (corr.lookDx ?? 0), target[1] + yOff + (corr.lookDy ?? 0), target[2] + Math.cos(az) * d];
  if (c.move === 'reveal' && firstActorChest) {
    const dEnd = HEIGHT.WS / (2 * TAN), end = firstActorChest, kk = ease(clamp(u * 1.25));
    const dx = corr.lookDx ?? 0, dy = corr.lookDy ?? 0, lk = mix(target, end, kk);
    return {pos: [end[0] + dx, end[1] + dEnd * .38 + dy, end[2] + dEnd], look: [lk[0] + dx, lk[1] + dy, lk[2]], fov: lerp(23, FOV, kk)};
  }
  if (c.move === 'pan' && panFrom) return {pos, look: mix([panFrom[0] + (corr.lookDx ?? 0), panFrom[1] + (corr.lookDy ?? 0), panFrom[2]], look, ease(clamp(u * 1.4))), fov: FOV};
  return {pos, look, fov: FOV};
}

/** Project a world point to normalized screen coords (x right, y down, 0..1) + depth along the view axis. */
export function project(cam: Cam, p: V3, zoom = 1): {x: number; y: number; depth: number} {
  const f = norm(sub(cam.look, cam.pos)), r = norm(cross(f, [0, 1, 0])), up = cross(r, f);
  const v = sub(p, cam.pos), z = dot(v, f);
  const t = Math.tan((cam.fov / zoom / 2) * Math.PI / 180);
  return {x: .5 + dot(v, r) / (z * t * ASPECT) / 2, y: .5 - dot(v, up) / (z * t) / 2, depth: z};
}
/** World units per screen height at a given depth. */
export const visibleHeight = (cam: Cam, depth: number, zoom = 1) => 2 * depth * Math.tan((cam.fov / zoom / 2) * Math.PI / 180);

const sub = (a: V3, b: V3): V3 => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const dot = (a: V3, b: V3) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const cross = (a: V3, b: V3): V3 => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const norm = (a: V3): V3 => {const l = Math.hypot(...a) || 1; return [a[0] / l, a[1] / l, a[2] / l];};
