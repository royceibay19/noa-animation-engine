// Camera and transitions per frame. Positions are relative to the spot where Noa stands. The camera always moves.
import type {Timed} from './motion.ts';

export type Cam = {pos: [number, number, number]; look: [number, number, number]; fov: number};
export type Transition = {kind: 'none' | 'whip' | 'dissolve'; u: number};
const LOOK_Y = .95, RISE = .4, BACK = 4.2;
const LENGTH = {whip: 6, dissolve: 10};

export function cameraAt(scene: Timed, local: number, focusX: number): Cam {
  const len = scene.to - scene.from, u = len > 1 ? Math.max(0, Math.min(1, local / (len - 1))) : 0;
  const k = Math.min(1, len / 45);   // short scenes move less, so nothing jumps
  let zoom = 1, side = 0;
  if (scene.camera === 'push-in') zoom = 1 + k * (.04 - .08 * u);
  else if (scene.camera === 'pull-out') zoom = 1 - k * (.04 - .08 * u);
  else side = k * (scene.camera === 'drift-left' ? .18 - .36 * u : -.18 + .36 * u);
  const x = focusX * .35;   // follow a walk a little
  return {pos: [x + side, LOOK_Y + RISE * zoom, BACK * zoom], look: [x + side * .5, LOOK_Y, 0], fov: 38};
}

/** The transition INTO this scene (the first frames of it). */
export function transitionAt(scene: Timed, local: number): Transition {
  const kind = scene.transition as 'cut' | 'whip' | 'dissolve';
  if (kind === 'cut') return {kind: 'none', u: 1};
  const frames = Math.min(LENGTH[kind], scene.to - scene.from);
  return local < frames ? {kind, u: local / frames} : {kind: 'none', u: 1};
}
