// Single dishes shown side by side when a story compares them.
import React from 'react';
import {Box, Rod} from '../base3d.tsx';
import type {V} from '../base3d.tsx';
import {LeafPlate} from './food.tsx';

/** A banana slice cut lengthwise, with the line of tiny seeds down the middle. */
export function Slice({at, turn}: {at: V; turn: number}) {
  return <group position={at} rotation={[0, turn, 0]}>
    <mesh scale={[.24, .024, .075]} castShadow><sphereGeometry args={[1, 32, 18]} /><meshStandardMaterial color="#F7DC7E" roughness={.5} /></mesh>
    <mesh position={[0, .022, 0]} scale={[.17, .005, .022]}><sphereGeometry args={[1, 24, 12]} /><meshStandardMaterial color="#E4AE35" /></mesh>
    {Array.from({length: 13}, (_, i) => <mesh key={i} position={[-.12 + i * .02, .029, (i % 2) * .012 - .006]}><sphereGeometry args={[.0045, 6, 6]} /><meshStandardMaterial color="#6B4410" /></mesh>)}
  </group>;
}
/** Turrón: the Spanish sweet, a pale bar full of almonds. */
export const Turron = () => <group>
  <LeafPlate at={[0, 0, 0]} r={.26} />
  {[[-.03, .075, .07, .12], [.03, .075, -.07, -.1], [0, .15, 0, .02]].map(([x, y, z, a], i) => <group key={i} position={[x, y, z]} rotation={[0, a, 0]}>
    <Box at={[0, 0, 0]} size={[.34, .075, .11]} color="#F1DFB4" />
    <Box at={[0, .04, 0]} size={[.34, .008, .11]} color="#D9A95C" />
    {[-.12, -.05, .03, .11].map((ax, k) => <mesh key={ax} position={[ax, (k % 2) * .02 - .008, .058]} scale={[.026, .017, .008]}><sphereGeometry args={[1, 12, 8]} /><meshStandardMaterial color="#8A5426" /></mesh>)}
    {[-.1, .0, .09].map(ax => <mesh key={ax} position={[ax, .05, 0]} scale={[.028, .012, .018]}><sphereGeometry args={[1, 12, 8]} /><meshStandardMaterial color="#A86B30" /></mesh>)}
  </group>)}
</group>;
/** Savory lumpia: thin, small rolls. */
export const Lumpia = () => <group>
  <LeafPlate at={[0, 0, 0]} r={.26} />
  {[[-.11, 0], [-.037, 0], [.037, 0], [.11, 0], [-.073, 1], [0, 1], [.073, 1], [0, 2]].map(([z, up], i) =>
    <mesh key={i} position={[0, .075 + up * .058, z]} rotation={[0, (i % 3 - 1) * .08, Math.PI / 2]} castShadow><capsuleGeometry args={[.031, .3, 8, 14]} /><meshStandardMaterial color={i % 2 ? '#D08F38' : '#BE7A26'} roughness={.5} /></mesh>)}
</group>;
export const Monggo = () => <group>
  <LeafPlate at={[0, 0, 0]} r={.26} />
  <Rod at={[0, .07, 0]} r={.14} top={.19} h={.09} color="#EDE7DA" />
  {Array.from({length: 150}, (_, i) => {const u = Math.sqrt(((i * 37) % 150) / 150), a = i * 2.4;
    return <mesh key={i} position={[Math.cos(a) * u * .16, .12 + (1 - u) * .09 + (i % 4) * .004, Math.sin(a) * u * .16]} scale={[.017, .014, .017]}><sphereGeometry args={[1, 8, 6]} /><meshStandardMaterial color={i % 3 ? '#6E8B2E' : '#8CA83E'} roughness={.6} /></mesh>;})}
</group>;
