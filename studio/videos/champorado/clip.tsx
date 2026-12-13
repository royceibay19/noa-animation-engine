// Silent test clip: the three places, each with the camera coming down from above to whoever is being talked about.
import React from 'react';
import {useCurrentFrame} from 'remotion';
import {Stage} from '../../parts/stage.tsx';
import {Fly} from '../../parts/kit.tsx';
import {Light, Glow} from '../../parts/set.tsx';
import {Person3D} from '../../parts/person3d.tsx';
import {Sky} from '../../parts/props/sky.tsx';
import {Champorado} from '../../parts/food/halohalo.tsx';
import {Kitchen, Table, Chair} from '../../parts/places/kitchen.tsx';
import {Plaza, Stall, Basket} from '../../parts/places/mexico.tsx';
import {Galleon, Sea} from '../../parts/places/galleon.tsx';
import {tour} from '../../lib/swoop.ts';
import {KitchenFamily, MarketCrowd, ShipCrew} from '../../parts/crowds.tsx';
import {Islands, deck} from '../../parts/places/galleon.tsx';

const EACH = 5.6;
/** Where a spot on the turned ship is in the world. */
const onShip = (x: number, z: number, up: number): [number, number, number] => [x * Math.cos(-.32) + z * Math.sin(-.32), deck(x) + up, -x * Math.sin(-.32) + z * Math.cos(-.32)];
export const seconds = EACH * 3;

export default function Clip() {
  const all = useCurrentFrame() / 30, shot = Math.min(2, Math.floor(all / EACH)), t = all - shot * EACH;
  return <Stage time={shot === 0 ? 'evening' : 'sunny'} width={540} height={960}>
    {shot === 0 && <group key="kitchen">
      <Fly t={t} stops={tour([{at: .9, target: [.46, .82, .95]}, {at: 2.7, target: [.95, 1.25, -.55]}, {at: 4.2, target: [-.38, 1.33, -.22]}], {from: [[-2.5, 10.8, 9], [0, 0, -.8]]})} />
      <Light back="#1C2A40" fill={['#D8E0FF', '#5A3A24', .9]} sun={['#FFD090', 2.2, [1.5, 4, 3.5]]} rim={['#8AB0FF', 1]} reach={7} haze={[16, 40]} />
      <Kitchen t={all} />
      <KitchenFamily t={all} />
      <Chair at={[-.55, 0, -.42]} />
      <Person3D who="ramon" face="happy" arms="reach" at={[-.38, 0, -.22]} size={.95} turn={.3} t={all} />
      <Table />
      <Champorado at={[-.05, .8, .38]} s={1.15} />
      <Person3D who="migo" face={t < 1.3 ? 'think' : 'shocked'} arms={t < 1.3 ? 'chin' : 'cheer'} keys={[{at: 0, face: 'think', arms: 'chin'}, {at: EACH * 0 + 1.2, face: 'shocked', arms: 'cheer'}]} at={[.46, 0, .95]} size={.66} turn={-.25} t={t} />
    </group>}
    {shot === 1 && <group key="mexico">
      <Fly t={t} stops={tour([{at: .9, target: [-.45, .95, .32], close: 3.4}, {at: 2.7, target: [1.3, 1.25, -.85], close: 3.4}, {at: 4.2, target: [-1.5, 1.15, .05], close: 3.4}], {from: [[4, 14, 12.5], [0, 0, -4]]})} />
      <Light back="#8CC4EC" fill={['#FFF4DC', '#8A5A38', 1]} sun={['#FFD090', 2.5, [-4, 5, 4]]} rim={['#FFB060', 1]} reach={9} haze={[20, 48]} />
      <Sky weather="morning" t={all} />
      <Plaza t={all} />
      <MarketCrowd t={all} />
      <Stall at={[-.45, 0, -.35]} t={all} />
      <Basket at={[-.78, .7, -.33]} beans />
      <Basket at={[-.12, .7, -.33]} />
      <Person3D who="lupita" keys={[{at: 0, face: 'happy', arms: 'hips'}, {at: 1.5, face: 'laugh', arms: 'holdUp'}]} at={[-.5, 0, .32]} size={.82} turn={.2} t={t} />
      <Basket at={[.55, 0, .75]} />
      <Person3D who="migo" face="think" arms="chin" at={[.62, 0, .2]} size={.62} turn={-.45} t={all} />
    </group>}
    {shot === 2 && <group key="galleon">
      <Fly t={t} stops={tour([{at: .9, target: onShip(.45, .34, .7), close: 4.6}, {at: 2.7, target: onShip(-.95, .3, .72), close: 3.6}, {at: 4.2, target: onShip(1.5, .2, .74), close: 3.6}], {from: [[8, 14.5, 15], [-.5, .6, -2.5]]})} />
      <Light back="#8CC4EC" fill={['#FFFFFF', '#2A5A7A', .9]} sun={['#FFE0A8', 2.6, [-4, 5, 5]]} rim={['#FFD0A0', 1]} reach={7} haze={[18, 46]} />
      <Sky weather="clear" t={all} />
      <Glow at={[3, 4.4, -8]} size={6} color="#FFE080" strength={.5} />
      <Galleon t={all} turn={-.32}>
        <ShipCrew t={all} />
        <Person3D who="kapitan" face="laugh" arms="reach" at={[.7, deck(.7), .34]} size={.62} turn={.15} t={all} />
        <Person3D who="migo" face="shocked" arms="cheer" at={[.1, deck(.1), .36]} size={.5} turn={.25} t={all} />
      </Galleon>
      <Islands t={all} />
      <Sea t={all} />
    </group>}
  </Stage>;
}
