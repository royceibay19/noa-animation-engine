// The "Isang Pindot Lang" cast: Noa in her hoodie and the barangay people, acting, walking, and seen
// from the side or the front depending on where the camera is.
import React from 'react';
import {Camera, NoaPanel} from '../v58-phase7/stick/StickScene';
import {noaSvg, NOA_DESIGN, PEOPLE} from '../v58-phase7/stick/noa.ts';
import type {Who, Face} from '../v58-phase7/stick/noa.ts';
import {poseFor} from '../v58-phase7/stick/acting.ts';
import type {Gesture} from '../v58-phase7/stick/acting.ts';
import {gaitPose, CYCLE} from '../v58-phase7/stick/gait.ts';
import {around, viewFor} from './cast.ts';
import type {Key, V} from './cast.ts';

/** A plain camera position written as "stand here, look there". */
export const shot = (at: number, pos: V, look: V): Key => around(at, look, Math.atan2(pos[0] - look[0], pos[2] - look[2]), Math.hypot(pos[0] - look[0], pos[2] - look[2]), pos[1]);
export const Lens = ({cam}: {cam: {pos: V; look: V}}) => <Camera pos={cam.pos} look={cam.look} fov={38} />;

type Pt = {x: number; y: number};
export type Hands = {L: Pt; R: Pt; mouth: Pt; view: 'side' | 'front' | 'back'};
type Props = {
  who: Who; at: V; yaw: number; t: number;
  /** Stands side-on, facing this way. Leave out for someone facing the viewer. */
  side?: 1 | -1;
  /** Which arm does the gesture when facing the viewer. */
  lead?: 1 | -1;
  gesture?: Gesture; face?: Face; mouthOpen?: number; prop?: string; shirt?: string;
  /** Walks here from `from`, starting at time `start`. */
  walk?: {from: [number, number]; start: number; speed?: number};
  /** Things drawn on top: a hat on the head, and anything held (given where the hands are). */
  hat?: boolean; extra?: (h: Hands) => string; scale?: number;
};

/** A woven salakot, in the drawing's 400 x 600 space. */
const SALAKOT = '<path d="M58 96 Q200 -34 342 96 Q200 124 58 96 Z" fill="#C99A4B" stroke="#1C1818" stroke-width="7" stroke-linejoin="round"/><path d="M200 34 L120 100 M200 34 L200 108 M200 34 L280 100" stroke="#8A6428" stroke-width="4"/><circle cx="200" cy="34" r="9" fill="#8A6428"/>';

export function Actor({who, at, yaw, t, side, lead = 1, gesture = 'idle', face = 'neutral', mouthOpen = 0, prop, shirt, walk, hat, extra, scale = 1}: Props) {
  const size = (who === 'noa' ? 1 : PEOPLE[who].size) * scale;
  let [x, y, z] = at, view: 'side' | 'front' = 'front', facing: 1 | -1 = side ?? lead, turn = 0, pose;
  const length = walk ? Math.hypot(at[0] - walk.from[0], at[2] - walk.from[1]) / (walk.speed ?? 1.3) : 0;
  if (walk && t < walk.start + length) {
    const u = Math.max(0, (t - walk.start) / length);
    x = walk.from[0] + (at[0] - walk.from[0]) * u; z = walk.from[1] + (at[2] - walk.from[1]) * u;
    view = 'side'; facing = at[0] > walk.from[0] ? 1 : -1;
    pose = gaitPose(facing * x / (CYCLE * .004 * size), facing, 1);
  } else {
    if (side) ({view, turn} = viewFor(yaw, side));
    pose = poseFor(gesture, view, facing, t + who.length);
  }
  const hands: Hands = {L: pose.arms.L.end, R: pose.arms.R.end, mouth: {x: view === 'side' ? 200 + 64 * facing : 200 + turn * 34, y: 190}, view};
  const grow = who === 'noa' ? 1 : PEOPLE[who].head;
  const on = (hat ? `<g transform="translate(200,215) scale(${grow}) translate(-200,-215)">${SALAKOT}</g>` : '') + (extra ? extra(hands) : '');
  const svg = noaSvg({design: NOA_DESIGN, who, shirt, view, facing, turn, face, pose, mouthOpen, prop})
    .replace(/<\/svg>$/, `<g transform="translate(0,${pose.xf.dy.toFixed(1)})">${on}</g></svg>`);
  return <group position={[x, y, z]} rotation={[0, yaw, 0]} scale={size}><NoaPanel svg={svg} /></group>;
}
