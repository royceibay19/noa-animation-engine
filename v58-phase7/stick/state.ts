// Everything visible at frame f, as data. The renderer only draws what this returns, so tests can check that each
// scene shows what its line in the scene list says.
import {bake, poseAt} from '../../v55/rig/performer55.ts';
import type {Baked, Pose} from '../../v55/rig/performer55.ts';
import {performerScene} from './motion.ts';
import type {Timed} from './motion.ts';
import type {Face, View} from './noa.ts';

export type Video = {scenes: Timed[]; frames: number};
export type FrameState = {index: number; local: number; scene: Timed; pose: Pose; view: View; facing: 1 | -1; face: Face; mouthOpen: number; prop: string | null};

const baked = new WeakMap<Timed, Baked>();
const bakedFor = (s: Timed) => {let b = baked.get(s); if (!b) {b = bake(performerScene(s)); baked.set(s, b);} return b;};

export function stateAt(video: Video, f: number): FrameState {
  let index = video.scenes.findIndex(s => f < s.to);
  if (index < 0) index = video.scenes.length - 1;
  const scene = video.scenes[index], local = Math.max(0, Math.min(scene.to - scene.from - 1, f - scene.from));
  const t = f / 30, speaking = scene.words.some(w => t >= w.start && t < w.end);
  return {
    index, local, scene, pose: poseAt(bakedFor(scene), 'noa', local), view: scene.view, facing: 1,
    face: scene.face as Face, mouthOpen: speaking ? .2 + .65 * Math.abs(Math.sin(t * 17)) : 0, prop: scene.prop,
  };
}
