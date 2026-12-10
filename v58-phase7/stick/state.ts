// Everything visible at frame f, as data. The renderer only draws what this returns, so tests can check that each
// scene shows what its line in the scene list says.
import {bake, poseAt} from '../../v55/rig/performer55.ts';
import type {Baked, Pose} from '../../v55/rig/performer55.ts';
import {performerScene, NOA_SCALE} from './motion.ts';
import {gaitPose, CYCLE} from './gait.ts';
import type {Timed} from './motion.ts';
import {cameraAt, transitionAt} from './camera.ts';
import type {Cam, Transition} from './camera.ts';
import {captionChunks, captionAt} from './captions.ts';
import {crowdAt} from './crowd.ts';
import type {Passerby} from './crowd.ts';
import type {Caption, Chunk} from './captions.ts';
import type {Face, View} from './noa.ts';

export type Video = {scenes: Timed[]; frames: number; spelling?: Record<string, string>};
export type FrameState = {
  index: number; local: number; scene: Timed; pose: Pose; view: View; facing: 1 | -1; face: Face; mouthOpen: number; prop: string | null;
  camera: Cam; transition: Transition; blur: number; caption: Caption | null;
  /** other people in the place, and the time that moves them (keeps going across cuts) */
  crowd: Passerby[]; time: number;
  /** during a dissolve: the last frame of the scene being left */
  previous: FrameState | null;
  /** second panel of a split scene */
  split: FrameState | null;
};

const baked = new WeakMap<Timed, Baked>();
const bakedFor = (s: Timed) => {let b = baked.get(s); if (!b) {b = bake(performerScene(s)); baked.set(s, b);} return b;};
const halves = new WeakMap<Timed, Timed>();
function secondPanel(s: Timed): Timed {
  let h = halves.get(s);
  if (!h) {h = {...s, ...(s.split as {place: string; face: string; action: string}), prop: null, split: null, view: 'front'}; halves.set(s, h);}
  return h;
}

/** metres of floor covered by one walking cycle of Noa's drawing (600 units = 2.4 m before scaling) */
const CYCLE_M = CYCLE * .004 * NOA_SCALE;
/** While Noa is moving across the floor, the walk comes from gait.ts (side view, feet planted). */
function walking(scene: Timed, local: number, pose: Pose): {pose: Pose; facing: 1 | -1} | null {
  if (!scene.action.startsWith('walk')) return null;
  const b = bakedFor(scene), len = scene.to - scene.from;
  const x = (f: number) => poseAt(b, 'noa', Math.max(0, Math.min(len - 1, f))).root[0];
  const speed = (x(local + 2) - x(local - 2)) / 4 * 30;   // m per second
  const stride = Math.min(1, Math.abs(speed) / .3);
  if (stride < .05) return null;
  const facing = speed < 0 ? -1 : 1, gait = gaitPose(facing * x(local) / CYCLE_M, facing, stride);
  return {facing, pose: {...pose, ...gait, root: [pose.root[0], 0, pose.root[2]], blink: pose.blink}};
}

function look(scene: Timed, index: number, local: number, t: number): FrameState {
  const base = poseAt(bakedFor(scene), 'noa', local), walk = walking(scene, local, base), pose = walk?.pose ?? base, speaking = scene.words.some(w => t >= w.start && t < w.end);
  return {
    index, local, scene, pose, view: walk ? 'side' : scene.view, facing: walk?.facing ?? 1, face: scene.face as Face,
    mouthOpen: speaking ? .2 + .65 * Math.abs(Math.sin(t * 17)) : 0, prop: scene.prop,
    camera: cameraAt(scene, local, pose.root[0]), transition: {kind: 'none', u: 1}, blur: 0, caption: null, previous: null, split: null,
    crowd: crowdAt(scene.place, (scene.from + local) / 30), time: (scene.from + local) / 30,
  };
}

const chunked = new WeakMap<Timed, Chunk[]>();
const chunksFor = (s: Timed, fix?: Record<string, string>) => {let c = chunked.get(s); if (!c) {c = captionChunks(s.words, fix); chunked.set(s, c);} return c;};

export function stateAt(video: Video, f: number): FrameState {
  let index = video.scenes.findIndex(s => f < s.to);
  if (index < 0) index = video.scenes.length - 1;
  const scene = video.scenes[index], len = scene.to - scene.from, local = Math.max(0, Math.min(len - 1, f - scene.from));
  const s = look(scene, index, local, f / 30);
  s.transition = transitionAt(scene, local);
  s.caption = captionAt(chunksFor(scene, video.spelling), f);
  // whip: the camera races sideways, out of one scene and into the next
  let slide = 0;
  if (s.transition.kind === 'whip') {s.blur = 1 - s.transition.u; slide = s.blur * 1.1;}
  else if (video.scenes[index + 1]?.transition === 'whip' && len - local <= 3) {s.blur = (4 - (len - local)) / 3; slide = -s.blur * 1.1;}
  if (slide) s.camera = {...s.camera, pos: [s.camera.pos[0] + slide, s.camera.pos[1], s.camera.pos[2]], look: [s.camera.look[0] + slide, s.camera.look[1], s.camera.look[2]]};
  if (s.transition.kind === 'dissolve' && index > 0) {
    const before = video.scenes[index - 1];
    s.previous = look(before, index - 1, before.to - before.from - 1, (scene.from - 1) / 30);
  }
  // the speaking mouth belongs to the main panel only
  if (scene.split) s.split = {...look(secondPanel(scene), index, local, -1)};
  return s;
}
