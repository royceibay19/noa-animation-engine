// The other people in a busy place: where each one is at time t. Fixed list, no randomness, so every render matches.
import type {Who, Face} from './noa.ts';
import type {Pose} from '../../v55/rig/performer55.ts';

export type Passerby = {who: Who; x: number; z: number; view: 'front' | 'side'; facing: 1 | -1; face: Face; pose?: Pose};
type Walker = {who: Who; z: number; speed: number; start: number; face: Face};
type Stander = {who: Who; x: number; z: number; face: Face};
const SPAN = 6;   // walkers loop from -3 to +3 m, outside the picture at both ends

const PLACES: Record<string, {walkers: Walker[]; standers: Stander[]}> = {
  kalsada: {
    walkers: [
      {who: 'man', z: -1.35, speed: .55, start: .6, face: 'neutral'},
      {who: 'teen', z: -1.7, speed: -.65, start: 2.9, face: 'happy'},
      {who: 'child', z: -1.2, speed: .8, start: 4.3, face: 'happy'},
      {who: 'woman', z: -4.45, speed: -.4, start: 1.7, face: 'neutral'},
      {who: 'man', z: -4.5, speed: .35, start: 5.1, face: 'worried'},
      {who: 'teen', z: -4.4, speed: .5, start: 3.4, face: 'neutral'},
    ],
    standers: [
      {who: 'woman', x: -.9, z: -1.05, face: 'happy'},    // vendor behind the food cart
      {who: 'lola', x: .8, z: -.95, face: 'neutral'},
      {who: 'baby', x: 1.12, z: -.9, face: 'happy'},
    ],
  },
};

const REST = {hipL: {x: 177, y: 365}, hipR: {x: 223, y: 365}};
/** A looping walk seen from the side: legs and arms swing in opposite pairs, the knee bends while the leg comes forward. */
function walkPose(phase: number, facing: 1 | -1): Pose {
  const leg = (hip: {x: number; y: number}, p: number) => {
    const swing = Math.sin(p) * .42 * facing, lift = Math.max(0, Math.cos(p));
    const end = {x: hip.x + Math.sin(swing) * 182, y: hip.y + Math.cos(swing) * 182 - lift * 18};
    const joint = {x: (hip.x + end.x) / 2 + facing * lift * 34, y: (hip.y + end.y) / 2};
    return {root: hip, joint, end, ctrl: {x: 2 * joint.x - (hip.x + end.x) / 2, y: 2 * joint.y - (hip.y + end.y) / 2}};
  };
  const arm = (x: number, p: number) => {
    const root = {x, y: 252}, swing = Math.sin(p) * .4 * facing;
    const end = {x: x + Math.sin(swing) * 112, y: 252 + Math.cos(swing) * 112};
    const joint = {x: (root.x + end.x) / 2, y: (root.y + end.y) / 2};
    return {root, joint, end, ctrl: joint};
  };
  return {
    xf: {dx: 0, dy: -Math.abs(Math.cos(phase)) * 6, lean: 2 * facing, bs: 1}, yaw: 0, headTilt: 0, blink: 1,
    legs: {L: leg(REST.hipL, phase), R: leg(REST.hipR, phase + Math.PI)},
    arms: {L: arm(168, phase + Math.PI), R: arm(232, phase)},
    handFront: {L: false, R: true},
  } as unknown as Pose;
}

export function crowdAt(place: string, t: number): Passerby[] {
  const p = PLACES[place];
  if (!p) return [];
  const walking = p.walkers.map((w): Passerby => {
    const x = ((((w.start + w.speed * t) % SPAN) + SPAN) % SPAN) - SPAN / 2, facing = w.speed < 0 ? -1 : 1;
    return {who: w.who, x, z: w.z, view: 'side', facing, face: w.face, pose: walkPose(w.start + t * Math.abs(w.speed) * 9, facing)};
  });
  return [...walking, ...p.standers.map((s): Passerby => ({...s, view: 'front', facing: 1}))];
}
