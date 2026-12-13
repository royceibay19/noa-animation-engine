// Preview stills of the champorado places and cast, drawn before the voice is recorded.
import React from 'react';
import {Stage} from '../../parts/stage.tsx';
import {Fly} from '../../parts/kit.tsx';
import {Light, Glow} from '../../parts/set.tsx';
import {Person3D} from '../../parts/person3d.tsx';
import {Sky} from '../../parts/props/sky.tsx';
import {Champorado} from '../../parts/food/halohalo.tsx';
import {Kitchen, Table, Chair} from '../../parts/places/kitchen.tsx';
import {Plaza, Stall, Basket} from '../../parts/places/mexico.tsx';
import {Galleon, Sea} from '../../parts/places/galleon.tsx';

export default function Preview({platform}: {platform: string}) {
  const T = 1.3;
  return <Stage time={platform === 'kitchen' ? 'evening' : 'sunny'} width={540} height={960}>
    {platform === 'kitchen' && <>
      <Fly t={0} stops={[[0, [-.8, 2.35, 6.1], [0, 1.35, -.2]]]} />
      <Light back="#1C2A40" fill={['#D8E0FF', '#5A3A24', .85]} sun={['#FFD090', 2.2, [1.5, 4, 3.5]]} rim={['#8AB0FF', 1]} reach={4} />
      <Kitchen t={T} />
      <Chair at={[-.55, 0, -.42]} />
      <Person3D who="ramon" face="happy" arms="reach" at={[-.45, 0, -.25]} size={.95} t={0} />
      <Table />
      <Champorado at={[-.05, .8, .38]} s={1.15} />
      <Person3D who="migo" face="shocked" arms="cheer" at={[.46, 0, .95]} size={.64} t={0} />
    </>}
    {platform === 'mexico' && <>
      <Fly t={0} stops={[[0, [.8, 2.4, 7.4], [0, 1.45, -.5]]]} />
      <Light back="#8CC4EC" fill={['#FFF4DC', '#8A5A38', 1]} sun={['#FFD090', 2.6, [-4, 5, 4]]} rim={['#FFB060', 1]} reach={6} />
      <Sky weather="morning" t={T} />
      <Plaza t={T} />
      <Stall at={[-.45, 0, -.35]} t={T} />
      <Basket at={[-.78, .7, -.33]} beans />
      <Basket at={[-.12, .7, -.33]} />
      <Person3D who="lupita" face="laugh" arms="holdUp" at={[-.5, 0, .32]} size={.8} t={0} />
      <Basket at={[.55, 0, .75]} />
      <Person3D who="migo" face="think" arms="chin" at={[.62, 0, .2]} size={.6} t={0} />
    </>}
    {platform === 'galleon' && <>
      <Fly t={0} stops={[[0, [3.2, 3.2, 10.6], [.15, 1.95, 0]]]} />
      <Light back="#8CC4EC" fill={['#FFFFFF', '#2A5A7A', .9]} sun={['#FFE0A8', 2.7, [-4, 5, 5]]} rim={['#FFD0A0', 1]} reach={5} />
      <Sky weather="clear" t={T} />
      <Glow at={[3, 4.4, -8]} size={6} color="#FFE080" strength={.5} />
      <Galleon t={T} turn={-.32}>
        <Person3D who="kapitan" face="laugh" arms="reach" at={[.52, .9, .2]} size={.48} t={0} />
        <Person3D who="migo" face="shocked" arms="cheer" at={[-.42, .9, .2]} size={.4} t={0} />
      </Galleon>
      <Sea t={T} />
    </>}
  </Stage>;
}
