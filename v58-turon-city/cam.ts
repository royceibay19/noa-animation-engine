// Where the camera is in the city shots of the turon video: down from the sky to whoever is talking, and back up.
import type {SceneId} from '../v58-turon/timeline.ts';
import {along, SKY, HIGH, NOA, NEAR, BOYET as STALL, GROUP, CORNER, KIDS} from '../v58-fishball-city/cam.ts';
import type {Pose} from '../v58-fishball-city/cam.ts';

/** The shots that happen out in the city. The cooking close-ups stay as they were. */
export const CITY: SceneId[] = ['hook', 'meet', 'name', 'lumpia', 'names', 'today', 'mystery', 'ask'];

/** The camera's stops in one shot: [seconds into the shot, where]. */
export function keys(id: SceneId, d: number, c: (cue: string) => number): [number, Pose][] {
  switch (id) {
    case 'hook': return [[0, SKY], [.35, SKY], [2.3, NOA], [d, NOA]];
    case 'meet': return [[0, NOA], [Math.max(.9, c('nena') - .1), STALL], [d, STALL]];
    case 'name': return [[0, SKY], [.25, SKY], [1.8, NOA], [d, NOA]];
    case 'lumpia': return [[0, NOA], [d, NEAR]];
    case 'names': return [[0, NEAR], [c('batangas') - .3, NEAR], [c('batangas') + .5, HIGH], [c('malabon') - .6, HIGH], [c('malabon') + .2, NOA], [d, NOA]];
    case 'today': return [[0, NOA], [c('merienda'), STALL], [c('kanto') - .3, STALL], [c('kanto') + .4, CORNER], [c('palengke') - .2, CORNER],
      [c('palengke') + .4, HIGH], [c('paaralan') - .2, HIGH], [c('paaralan') + .6, KIDS], [d, KIDS]];
    case 'mystery': return [[0, KIDS], [.9, NOA], [c('walang'), NEAR], [d, NEAR]];
    case 'ask': return [[0, NEAR], [.9, GROUP], [c('comment') - .1, GROUP], [d - .15, SKY], [d, SKY]];
    default: return [[0, GROUP], [d, GROUP]];
  }
}
export const cameraAt = (id: SceneId, t: number, d: number, c: (cue: string) => number): Pose => along(keys(id, d, c), t);
