// Two new lights: a low warm afternoon with purple-blue shadows, and a street-lamp night.
import React from 'react';
import {Light} from './set.tsx';
import {Glow} from './cards.tsx';
import {Cy, Orb} from './props/base.tsx';
import type {V} from './base3d.tsx';

/** A low warm sun. The sky and ground light are cool, so shadows turn purple-blue. */
export const Gold = () => <Light back="#F1D2B2" fill={['#A6BCFF', '#43307A', .76]} sun={['#FFBC6C', 3.5, [-8, 6, 6]]} rim={['#FFB870', 1.7]} haze={[19, 46]} shine={.55} reach={16} />;
/** Deep blue night. Put `Lamp`s where the warm light should be. */
export const Night = () => <Light back="#171A48" fill={['#5A70C8', '#1C1236', .75]} sun={['#8FA6FF', .9, [-6, 9, 3]]} rim={['#7A8CFF', 1.6]} haze={[16, 48]} shine={.6} reach={16} />;
/** A street lamp that really lights what is under it. About 3.4 tall. */
export function Lamp({at}: {at: V}) {
  return <group position={at}>
    <Cy at={[0, 1.6, 0]} r={.06} h={3.2} color="#27303C" />
    <Orb at={[0, 3.3, 0]} r={.17} color="#FFE6A8" glow="#FFD070" />
    <Glow at={[0, 3.3, .2]} size={2.6} color="#FFC060" strength={.7} />
    <pointLight position={[0, 3.1, .3]} color="#FFB55A" intensity={14} distance={9} decay={1.6} />
  </group>;
}
