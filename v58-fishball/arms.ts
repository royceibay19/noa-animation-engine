// Where Boyet's shoulders, elbows and hands are on the 540 x 960 picture.
import {STALL, onScreen, elbowOf} from '../v58-turon/arm.ts';
import type {Limb, P2, V} from '../v58-turon/arm.ts';

export const HIM: V = [-.02, .17, -.36];
export const SIZE = 1.0;
/** Where a point of his drawing (400 x 600) sits in the 3D world. */
const onHim = (x: number, y: number): V => [HIM[0] + (x / 400 - .5) * 1.6 * SIZE, HIM[1] + (1.05 + (.5 - y / 600) * 2.4) * SIZE, HIM[2]];

/** Screen-left arm stirs the pan with the strainer; screen-right arm holds up a stick of fish balls. */
export function rig(t: number): [Limb, Limb] {
  const arm = (side: -1 | 1, dx: number, dy: number, point: number): Limb => {
    const shoulder = onScreen(STALL, onHim(200 + side * 48, 256));
    const wrist: P2 = [shoulder[0] + dx, shoulder[1] + dy];
    return {shoulder, wrist, elbow: elbowOf(shoulder, wrist, side), flip: side < 0 ? 1 : -1, point};
  };
  const stir = Math.sin(t * 3) * 9, wave = Math.sin(t * 2.2) * 5;
  return [arm(-1, -34 + stir, 92, -4), arm(1, 92, -14 + wave, -125)];
}
