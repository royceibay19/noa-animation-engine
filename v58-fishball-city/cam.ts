// Where the camera is in the city shots: it dives from the sky to whoever is talking, and zooms back out.
import type {SceneId} from '../v58-fishball/timeline.ts';

export type V3 = [number, number, number];
export type Pose = {pos: V3; look: V3};

/** The shots that happen out in the city. The cooking close-ups stay as they were. */
export const CITY: SceneId[] = ['hook', 'meet', 'china', 'today', 'rumor', 'truth', 'mystery', 'ask'];

export const SKY: Pose = {pos: [17, 25, 33], look: [-1, .2, -.5]};
export const HIGH: Pose = {pos: [7, 13, 23], look: [-.5, 1, 0]};
export const NOA: Pose = {pos: [-1.15, 2.35, 8.1], look: [-1.15, 1.35, 3.4]};
export const NEAR: Pose = {pos: [-1.2, 2.2, 7.4], look: [-1.2, 1.38, 3.4]};
export const BOYET: Pose = {pos: [.2, 2.8, 9.0], look: [.2, 1.55, 2.75]};
export const GROUP: Pose = {pos: [.05, 3.5, 11.4], look: [.05, 1.5, 3]};
export const CORNER: Pose = {pos: [-1.5, 8.5, 17], look: [-4.2, .8, 0]};
export const KIDS: Pose = {pos: [0, 4.2, 13.8], look: [0, 1.25, 3.5]};

/** The camera's stops in one shot: [seconds into the shot, where]. */
export function keys(id: SceneId, d: number, c: (cue: string) => number): [number, Pose][] {
  switch (id) {
    case 'hook': return [[0, SKY], [.35, SKY], [2.3, NOA], [d, NOA]];
    case 'meet': return [[0, NOA], [c('boyet') - .1, BOYET], [c('nena'), BOYET], [c('nena') + .7, GROUP], [d, GROUP]];
    case 'china': return [[0, SKY], [.25, SKY], [1.8, NOA], [d, NOA]];
    case 'today': return [[0, NOA], [1.2, HIGH], [c('kariton') - .5, HIGH], [c('kariton') + .2, BOYET], [c('kanto') - .3, BOYET],
      [c('kanto') + .4, CORNER], [c('paaralan') - .2, CORNER], [c('paaralan') + .5, KIDS], [d, KIDS]];
    case 'rumor': return [[0, KIDS], [.9, NOA], [d, NOA]];
    case 'truth': return [[0, NOA], [d, NEAR]];
    case 'mystery': return [[0, NEAR], [c('walang'), NOA], [d, NOA]];
    case 'ask': return [[0, NOA], [.9, GROUP], [c('comment') - .1, GROUP], [d - .15, SKY], [d, SKY]];
    default: return [[0, GROUP], [d, GROUP]];
  }
}

const smooth = (k: number) => k * k * (3 - 2 * k);
/** Where the camera is at time t, moving smoothly from stop to stop. */
export function along(list: [number, Pose][], t: number): Pose {
  const next = list.findIndex(([at]) => at > t);
  if (next === 0) return list[0][1];
  if (next < 0) return list[list.length - 1][1];
  const [t0, a] = list[next - 1], [t1, b] = list[next], k = smooth((t - t0) / (t1 - t0));
  const mix = (x: V3, y: V3) => x.map((v, i) => v + (y[i] - v) * k) as V3;
  return {pos: mix(a.pos, b.pos), look: mix(a.look, b.look)};
}
export const cameraAt = (id: SceneId, t: number, d: number, c: (cue: string) => number): Pose => along(keys(id, d, c), t);
