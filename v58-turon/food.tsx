// The food on Aling Nena's table. Everything sits on banana leaves (the user's rule for this video).
import React from 'react';
import {Box, Rod} from '../v58-bananacue/kit.tsx';
import type {V} from '../v58-bananacue/kit.tsx';
import {BananaCue, Board} from '../v58-bananacue/banana.tsx';
import {Turon, BananaLeaf} from './turon.tsx';

/** A round metal plate lined with a banana leaf. */
export function LeafPlate({at, r, turn = 0}: {at: V; r: number; turn?: number}) {
  return <group position={at}>
    <Rod at={[0, 0, 0]} r={r} top={r * 1.07} h={.03} color="#B9C0C6" sides={40} />
    <BananaLeaf at={[0, .028, 0]} turn={turn} width={r * 2.25} depth={r * 1.7} />
  </group>;
}
export function Table({y = .94}: {y?: number}) {
  return <group>
    <Board at={[0, y - .06, .42]} width={2.2} depth={1.35} />
    <Box at={[0, (y - .12) / 2, 1.0]} size={[2.1, y - .12, .06]} color="#7A4B26" />
  </group>;
}
export function TuronPile({at, scale = 1}: {at: V; scale?: number}) {
  const spots = [[-.13, 0, .1], [.13, 0, .09], [-.14, 0, -.05], [.13, 0, -.06], [0, 0, -.17], [-.07, 1, .05], [.1, 1, -.03], [-.05, 1, -.1], [.02, 2, -.01]];
  return <group position={at} scale={scale}>
    <LeafPlate at={[0, 0, 0]} r={.31} turn={.3} />
    {spots.map(([x, up, z], i) => <Turon key={i} at={[x, .085 + up * .085, z]} turn={[i * .7, .45 + ((i % 3) - 1) * .18, 0]} scale={.29} seed={i} />)}
  </group>;
}
export function BananaCueTray({at}: {at: V}) {
  return <group position={at}>
    <Box at={[0, 0, 0]} size={[.62, .03, .58]} color="#AEB6BD" />
    <BananaLeaf at={[0, .025, 0]} turn={-.15} width={.64} depth={.52} />
    {[0, 1, 2, 3, 4].map(i => <BananaCue key={i} at={[-.02 + (i % 2) * .03, .085, -.2 + i * .1]} turn={[i, .3, 0]} scale={.215} seed={i + 1} />)}
    {[0, 1, 2].map(i => <BananaCue key={i} at={[0, .16, -.14 + i * .12]} turn={[i * 2, .36, 0]} scale={.215} seed={i + 3} />)}
  </group>;
}
/** Maruya: flat, ragged banana fritters dusted with sugar. */
export function Maruya({at}: {at: V}) {
  return <group position={at}>
    <LeafPlate at={[0, 0, 0]} r={.22} turn={-.4} />
    {[[-.07, .06, .03], [.08, .06, -.02], [0, .06, -.09], [.02, .11, 0]].map(([x, y, z], i) => <group key={i} position={[x, y, z]} rotation={[.08 * (i % 2), i * 1.3, .05]}>
      {Array.from({length: 9}, (_, k) => <mesh key={k} position={[Math.cos(k * .7) * .052, (k % 3) * .004, Math.sin(k * .7) * .048]} scale={[.045, .022, .045]} castShadow><sphereGeometry args={[1, 10, 8]} /><meshStandardMaterial color={k % 2 ? '#D99B3C' : '#E8B457'} roughness={.8} flatShading /></mesh>)}
      <mesh scale={[.08, .028, .075]} castShadow><sphereGeometry args={[1, 14, 10]} /><meshStandardMaterial color="#E3A948" roughness={.8} flatShading /></mesh>
      {Array.from({length: 14}, (_, k) => <mesh key={k} position={[Math.cos(k * 2.4) * .06 * ((k % 5) / 5), .03, Math.sin(k * 2.4) * .06 * ((k % 4) / 4)]}><boxGeometry args={[.007, .007, .007]} /><meshStandardMaterial color="#FFF8E7" /></mesh>)}
    </group>)}
  </group>;
}
/** Puto: soft white rice cakes with a bit of cheese on top. */
export function Puto({at}: {at: V}) {
  return <group position={at}>
    <LeafPlate at={[0, 0, 0]} r={.18} turn={.5} />
    {[[-.07, .04], [.07, .05], [0, -.07]].map(([x, z], i) => <group key={i} position={[x, .06, z]}>
      <mesh scale={[.068, .052, .068]} castShadow><sphereGeometry args={[1, 24, 16]} /><meshStandardMaterial color="#FBF6E6" roughness={.9} /></mesh>
      <Box at={[0, .052, 0]} size={[.05, .008, .022]} color="#F6C233" turn={[0, i, 0]} />
    </group>)}
  </group>;
}
