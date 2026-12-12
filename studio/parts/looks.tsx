// Two new lights: a low warm afternoon with purple-blue shadows, and a street-lamp night.
import React from 'react';
import {Light} from './set.tsx';
import {Glow} from './cards.tsx';
import {Cy, Orb} from './props/base.tsx';
import type {V} from './base3d.tsx';

/** A low warm sun. The sky and ground light are cool, so shadows turn purple-blue. */
export const Gold = () => <Light back="#F6CFA4" fill={['#B7C6FF', '#5A3F8C', 1.05]} sun={['#FFBE6A', 3.5, [-9, 5.2, 4]]} rim={['#FFD09A', 1.3]} haze={[17, 52]} reach={16} />;
/** Deep blue night. Put `Lamp`s where the warm light should be. */
export const Night = () => <Light back="#141C46" fill={['#6478C8', '#22163A', .85]} sun={['#8FA6FF', .7, [-6, 9, 3]]} rim={['#6F8CFF', 1]} haze={[18, 55]} reach={16} />;
/** A street lamp that really lights what is under it. About 3.4 tall. */
export function Lamp({at}: {at: V}) {
  return <group position={at}>
    <Cy at={[0, 1.6, 0]} r={.06} h={3.2} color="#27303C" />
    <Orb at={[0, 3.3, 0]} r={.17} color="#FFE6A8" glow="#FFD070" />
    <Glow at={[0, 3.3, .2]} size={2.6} color="#FFC060" strength={.7} />
    <pointLight position={[0, 3.1, .3]} color="#FFB55A" intensity={14} distance={9} decay={1.6} />
  </group>;
}
