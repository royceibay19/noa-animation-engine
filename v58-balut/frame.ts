// Places a flat sign in front of the camera, so it stays fully on screen while the camera moves.
type V3 = [number, number, number];
export const FOV = 38, ASPECT = 540 / 960;
const unit = (a: V3): V3 => {const l = Math.hypot(...a); return [a[0] / l, a[1] / l, a[2] / l];};

/** `x`, `y` are screen spots from -1 to 1; `share` is how much of the screen's width the sign takes. */
export function onScreen(pos: V3, look: V3, x: number, y: number, share: number, far = 2) {
  const f = unit([look[0] - pos[0], look[1] - pos[1], look[2] - pos[2]]);
  const r = unit([-f[2], 0, f[0]]);
  const u: V3 = [r[1] * f[2] - r[2] * f[1], r[2] * f[0] - r[0] * f[2], r[0] * f[1] - r[1] * f[0]];
  const high = Math.tan(FOV * Math.PI / 360) * far, wide = high * ASPECT;
  const at = [0, 1, 2].map(i => pos[i] + f[i] * far + r[i] * x * wide + u[i] * y * high) as V3;
  return {at, width: share * 2 * wide, turn: [Math.asin(f[1]), Math.atan2(-f[0], -f[2]), 0, 'YXZ'] as [number, number, number, 'YXZ']};
}
