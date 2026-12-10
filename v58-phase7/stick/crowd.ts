// The other people in a busy place: where each one is at time t. Fixed list, no randomness, so every render matches.
import {PEOPLE as BODIES} from './noa.ts';
import type {Who, Face} from './noa.ts';
import {gaitPose, CYCLE} from './gait.ts';
import {NOA_SCALE} from './motion.ts';
import type {Pose} from '../../v55/rig/performer55.ts';

export type Passerby = {id: string; who: Exclude<Who, 'noa'>; shirt?: string; x: number; z: number; view: 'front' | 'side'; facing: 1 | -1; face: Face; pose?: Pose};
type Walker = {id: string; who: Exclude<Who, 'noa' | 'baby'>; shirt: string; z: number; speed: number; start: number; face: Face};
type Stander = {who: Exclude<Who, 'noa'>; x: number; z: number; face: Face};
const EDGE = 3;   // metres from the middle: outside the picture on both sides

// Each walker crosses once and is gone. Every one has their own clothes, so a newcomer never looks like someone returning.
const KINDS = ['man', 'teen', 'child', 'woman'] as const;
const SHIRTS = ['#4E9A6B', '#F4F4EE', '#F2B134', '#3F6FB5', '#E07A3F', '#6E7B8B', '#C2548A', '#2F8F9D'];
const FACES: Face[] = ['neutral', 'happy', 'neutral', 'worried'];
/** `start` is where a walker is at 0 s, measured along their own direction; below -EDGE means they have not entered yet. */
const walkers: Walker[] = Array.from({length: KINDS.length * SHIRTS.length}, (_, i) => {
  const near = i % 2 === 0, way = i % 4 < 2 ? 1 : -1, pace = [.55, .45, .65, .4, .5][i % 5];
  return {
    id: `w${i}`, who: KINDS[(i + Math.floor(i / 4)) % 4], shirt: SHIRTS[Math.floor(i / 4)],
    z: near ? [-1.35, -1.7, -1.2][i % 3] : [-4.45, -4.5, -4.4][i % 3],
    // six are already on the street; the rest walk in one by one, one every 2.8 s
    speed: way * pace, start: i < 6 ? [-.9, .8, 1.6, -1.7, .1, -2.4][i] : -EDGE - (i - 6) * 2.8 * pace, face: FACES[i % 4],
  };
});

const PLACES: Record<string, {walkers: Walker[]; standers: Stander[]}> = {
  kalsada: {
    walkers,
    standers: [
      {who: 'woman', x: -.9, z: -1.05, face: 'happy'},    // vendor behind the food cart
      {who: 'lola', x: .8, z: -.95, face: 'neutral'},
      {who: 'baby', x: 1.12, z: -.9, face: 'happy'},
    ],
  },
};

export function crowdAt(place: string, t: number): Passerby[] {
  const p = PLACES[place];
  if (!p) return [];
  const walking = p.walkers.flatMap((w): Passerby[] => {
    const way = w.speed < 0 ? -1 : 1, along = w.start + Math.abs(w.speed) * t;
    if (along < -EDGE || along > EDGE) return [];
    const stride = CYCLE * .004 * NOA_SCALE * BODIES[w.who].size;   // metres per walking cycle for a body this size
    return [{id: w.id, who: w.who, shirt: w.shirt, x: along * way, z: w.z, view: 'side', facing: way, face: w.face, pose: gaitPose(along / stride, way)}];
  });
  return [...walking, ...p.standers.map((s, i): Passerby => ({...s, id: `s${i}`, view: 'front', facing: 1}))];
}
