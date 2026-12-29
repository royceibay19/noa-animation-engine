// Lola and her granddaughter standing in the 3D rooms. What they do is in acting.ts, how they look in cast.ts (locked).
import React from 'react';
import {Card} from '../../parts/cards.tsx';
import type {V} from '../../parts/base3d.tsx';
import {LIGHT, layers} from './acting.ts';
import type {Acted} from './acting.ts';

/** How far in front of somebody their arms close: whoever is hugged stands between. */
export const REACH = .12;
export function HandaanPerson({at = [0, 0, 0], size = 1, light = 'day', ...p}: Acted & {at?: V; size?: number}) {
  const {back, front} = layers({light, ...p}), {tint} = LIGHT[light] ?? LIGHT.day, card = {s: 2.13 * size, tint, detail: 2};
  return <group position={at}>
    <mesh position={[0, .014, 0]} rotation={[-Math.PI / 2, 0, 0]} scale={[size, size * .45, 1]}><circleGeometry args={[.44, 32]} /><meshBasicMaterial color="#000" transparent opacity={.42} depthWrite={false} /></mesh>
    <Card svg={back} at={[0, 1.02 * size, 0]} shadow {...card} />{front && <Card svg={front} at={[0, 1.02 * size, REACH]} {...card} />}
  </group>;
}
