// How the camera moves round people, and which way we see them from there.
export type V = [number, number, number];
export type Key = {at: number; look: V; yaw: number; far: number; height: number};
/** How far round the camera goes to get from someone's side to their front. */
export const SWING = 40 * Math.PI / 180;

/** A camera position: at time `at`, `far` metres from `look`, `yaw` round to the right, at `height`. */
export const around = (at: number, look: V, yaw: number, far: number, height: number): Key => ({at, look, yaw, far, height});

const clamp = (u: number) => Math.max(0, Math.min(1, u));
const ease = (u: number) => {const v = clamp(u); return v * v * (3 - 2 * v);};

/** The camera at time t. Angle and distance are blended separately, so it travels in an arc. */
export function camAt(t: number, keys: Key[]): {pos: V; look: V; yaw: number} {
  let i = 0;
  while (i + 2 < keys.length && t >= keys[i + 1].at) i++;
  const a = keys[i], b = keys[i + 1] ?? a, k = ease((t - a.at) / Math.max(.001, b.at - a.at));
  const mix = (p: number, q: number) => p + (q - p) * k;
  const look = a.look.map((v, j) => mix(v, b.look[j])) as V, yaw = mix(a.yaw, b.yaw), far = mix(a.far, b.far);
  return {pos: [look[0] + far * Math.sin(yaw), mix(a.height, b.height), look[2] + far * Math.cos(yaw)], look, yaw};
}

/** Someone standing side-on, facing 1 (screen right) or -1, seen by a camera that has gone `yaw` round. */
export function viewFor(yaw: number, facing: 1 | -1): {view: 'side' | 'front'; turn: number} {
  const round = clamp(yaw * facing / SWING);
  if (round < .3) return {view: 'side', turn: 0};
  return {view: 'front', turn: round > .999 ? 0 : facing * (1 - round) / .7};
}
