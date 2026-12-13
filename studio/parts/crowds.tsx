// A few more people for each place (champorado video): enough that it looks lived in, not crowded. The ones the narrator talks about are placed by the scene itself.
import React from 'react';
import {Person3D} from './person3d.tsx';
import type {Who3D} from './person3d.tsx';
import type {V} from './base3d.tsx';
import {deck} from './places/galleon.tsx';

type One = {who: Who3D; at: V; size: number; turn?: number; face?: 'happy' | 'laugh' | 'think' | 'smug' | 'shocked'; arms?: 'rest' | 'holdUp' | 'chin' | 'hips' | 'cheer' | 'reach' | 'cup'};
const Group = ({t, people}: {t: number; people: One[]}) => <>{people.map((p, i) => <Person3D key={i} {...p} t={t} seed={i * 1.7 + 1} />)}</>;
/** Someone who strolls to and fro along x. */
function Walker({t, who, z, from, to, size, speed = .35, offset = 0}: {t: number; who: Who3D; z: number; from: number; to: number; size: number; speed?: number; offset?: number}) {
  const span = to - from, u = ((t * speed + offset) % (span * 2) + span * 2) % (span * 2), back = u > span;
  return <Person3D who={who} at={[from + (back ? span * 2 - u : u), 0, z]} size={size} turn={back ? -.8 : .8} t={t} walk={t * 3} />;
}

export function KitchenFamily({t}: {t: number}) {
  return <Group t={t} people={[
    {who: 'nanay', at: [.95, 0, -.55], size: .9, turn: -.35, face: 'happy', arms: 'reach'},
    {who: 'bunso', at: [-.82, 0, .95], size: .55, turn: .4, face: 'laugh', arms: 'cheer'},
  ]} />;
}
export function MarketCrowd({t}: {t: number}) {
  return <>
    <Group t={t} people={[
      {who: 'rosa', at: [-1.5, 0, .05], size: .82, turn: .45, face: 'happy', arms: 'hips'},
      {who: 'mateo', at: [1.35, 0, -.85], size: .88, turn: -.4, face: 'happy', arms: 'holdUp'},
    ]} />
    <Walker t={t} who="pepe" z={-1.6} from={-2.2} to={2.2} size={.62} speed={.45} offset={1.4} />
  </>;
}
/** The crew, to be placed inside <Galleon> so they ride with the ship. */
export function ShipCrew({t}: {t: number}) {
  const on = (who: Who3D, x: number, z: number, size: number, face: One['face'], arms: One['arms'], turn = .15): One => ({who, at: [x, deck(x), z], size, face, arms, turn});
  return <>
    <Group t={t} people={[
      on('marino', -.95, .3, .52, 'happy', 'holdUp', .4),
      on('kusinero', 1.5, .2, .54, 'happy', 'cup', -.1),
    ]} />
    <Person3D who="marino" at={[.3, 4.36, .02]} size={.3} face="shocked" arms="cheer" t={t} />
  </>;
}
