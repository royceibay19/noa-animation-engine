// The champorado thumbnail in the close-up style (parts/thumbclose.tsx).
import React from 'react';
import {Stage} from '../../parts/stage.tsx';
import {Fly} from '../../parts/kit.tsx';
import {Person, Light, Glow} from '../../parts/set.tsx';
import {Champorado} from '../../parts/food/halohalo.tsx';
import {Puffs} from '../../parts/base3d.tsx';
import {CloseThumb} from '../../parts/thumbclose.tsx';

export default function Thumb() {
  return <CloseThumb small="GALING SA" big="INUMIN?!" accent="#E8501E">
    <Stage time="sunny" width={540} height={960}>
      <Fly t={0} stops={[[0, [0, 2.3, 4.6], [0, 1.25, 0]]]} />
      <Light back="#16283E" fill={['#C8D8FF', '#3A2418', .9]} sun={['#FFD090', 2.6, [-3, 4, 4]]} rim={['#6AB0FF', 2]} />
      <Glow at={[0, 1.2, -1]} size={4.2} color="#FF9A30" strength={.55} />
      <Person who="migo" face="shocked" arms="cheer" at={[.02, -.9, -.35]} size={1.38} t={0} />
      <group position={[-.04, .3, 1.25]} rotation={[.42, 0, 0]}><Champorado at={[0, 0, 0]} s={2.0} /></group>
      <Puffs t={1.2} at={[-.35, .75, 1.35]} n={10} spread={.45} rise={.6} size={.26} strength={.22} />
    </Stage>
  </CloseThumb>;
}
