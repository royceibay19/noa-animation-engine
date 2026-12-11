// Three looks for the turon video, built from the user's reference pictures:
// Aling Nena at her stall, Aling Nena rolling turon, and the finished turon on a banana leaf.
import React from 'react';
import {Camera, Light, Sky} from '../v58-phase7/stick/StickScene';
import {Barangay} from '../v58-phase7/stick/BarangaySet';
import {SPOTS, PEOPLE_IN} from '../v58-phase7/stick/barangay.ts';
import {Box, Rod, Heap, Puffs} from '../v58-bananacue/kit.tsx';
import type {V} from '../v58-bananacue/kit.tsx';
import {BananaCue, Board, Shine} from '../v58-bananacue/banana.tsx';
import {Actor} from '../v58-bananacue-stick/actor.tsx';
import {Turon, TuronPlate, BananaLeaf, BambooTray} from './turon.tsx';

const HIDE = Object.values(PEOPLE_IN).flat().map(r => r.who);
/** Her yellow flowered blouse from the picture, drawn over the dress. */
const flowers = () => [[176, 318], [222, 306], [196, 352], [160, 372], [236, 358], [212, 396]].map(([x, y], i) =>
  [0, 1, 2, 3, 4].map(k => `<circle cx="${x + Math.cos(k * 1.257) * 7}" cy="${y + Math.sin(k * 1.257) * 7}" r="5.5" fill="${i % 2 ? '#4C84C4' : '#E2536B'}"/>`).join('') + `<circle cx="${x}" cy="${y}" r="4" fill="#FFF3B0"/>`).join('');
const Nena = ({at, t, gesture, scale}: {at: V; t: number; gesture: 'give' | 'show' | 'talk'; scale?: number}) =>
  <Actor who="nena" at={at} yaw={0} t={t} lead={1} gesture={gesture} face="happy" shirt="#F2C94C" extra={flowers} scale={scale} />;

const Street = ({t}: {t: number}) => <>
  <Sky color="#A9DCF5" /><Light time="sunny" x={0} z={0} />
  <group position={[-SPOTS.store.x, 0, 0]}><Barangay t={t} camX={SPOTS.store.x} hide={HIDE} /></group>
</>;

function Table({y = .9, width = 2.5, depth = 1.1, z = .35}: {y?: number; width?: number; depth?: number; z?: number}) {
  return <group>
    <Board at={[0, y - .06, z]} width={width} depth={depth} />
    {/* a cloth down the front of the table */}
    <Box at={[0, (y - .12) / 2, z + depth / 2 - .08]} size={[width - .08, y - .12, .04]} color="#B23A2E" />
    {Array.from({length: 9}, (_, i) => <Box key={i} at={[-width / 2 + .18 + i * (width - .36) / 8, (y - .12) / 2, z + depth / 2 - .055]} size={[.07, y - .12, .01]} color="#F3E2B3" />)}
  </group>;
}
const Tray = ({at, w, d}: {at: V; w: number; d: number}) => <group position={at}>
  <Box at={[0, 0, 0]} size={[w, .025, d]} color="#BFC5CA" />
  {[-1, 1].map(s => <React.Fragment key={s}><Box at={[0, .03, s * d / 2]} size={[w, .05, .02]} color="#D9DEE2" /><Box at={[s * w / 2, .03, 0]} size={[.02, .05, d]} color="#D9DEE2" /></React.Fragment>)}
</group>;
function Jar({at, candy}: {at: V; candy: string[]}) {
  return <group position={at}>
    {Array.from({length: 22}, (_, i) => <mesh key={i} position={[Math.cos(i * 2.4) * .07 * ((i % 3) / 2 + .3), .03 + i * .011, Math.sin(i * 2.4) * .07]}><sphereGeometry args={[.035, 10, 8]} /><meshStandardMaterial color={candy[i % candy.length]} /></mesh>)}
    <mesh position={[0, .17, 0]}><cylinderGeometry args={[.12, .12, .34, 24]} /><meshPhysicalMaterial color="#EAF6FA" transparent opacity={.28} roughness={.08} depthWrite={false} /></mesh>
    <Rod at={[0, .37, 0]} r={.1} h={.06} color="#C0392B" />
  </group>;
}
/** The round weighing scale hanging beside her. */
function Scale({at, t}: {at: V; t: number}) {
  return <group position={at} rotation={[0, 0, Math.sin(t * 1.3) * .02]}>
    <Box at={[0, .55, 0]} size={[.015, .75, .015]} color="#555b60" />
    <mesh rotation={[Math.PI / 2, 0, 0]} castShadow><cylinderGeometry args={[.19, .19, .08, 36]} /><meshStandardMaterial color="#9DA4AA" metalness={.6} roughness={.35} /></mesh>
    <mesh position={[0, 0, .045]}><circleGeometry args={[.155, 36]} /><meshStandardMaterial color="#F6F3E8" /></mesh>
    {Array.from({length: 12}, (_, i) => <mesh key={i} position={[Math.sin(i * Math.PI / 6) * .125, Math.cos(i * Math.PI / 6) * .125, .05]} rotation={[0, 0, -i * Math.PI / 6]}><boxGeometry args={[.008, .028, .004]} /><meshBasicMaterial color="#222222" /></mesh>)}
    <group position={[0, 0, .056]} rotation={[0, 0, -.5]}><Box at={[0, .055, 0]} size={[.012, .12, .004]} color="#C0392B" /></group>
  </group>;
}

/** Aling Nena behind her table of turon and banana cue, in front of her tindahan. */
export function StallScene({t}: {t: number}) {
  return <>
    <Camera pos={[0, 2.35, 5.1]} look={[0, 1.3, -.3]} fov={38} />
    <Street t={t} />
    <Nena at={[-.05, .22, -.5]} t={t} gesture="give" />
    <Table />
    {/* turon piled on a banana leaf */}
    <Tray at={[.42, .92, .5]} w={.78} d={.62} />
    <BananaLeaf at={[.42, .945, .5]} width={.74} depth={.56} />
    {[[-.17, 0, .17], [.18, 0, .16], [-.16, 0, -.01], [.19, 0, -.02], [-.17, 0, -.18], [.17, 0, -.18], [-.1, 1, .07], [.14, 1, .06], [.01, 2, .02]].map(([x, up, z], i) =>
      <Turon key={i} at={[.43 + x, 1.005 + up * .105, .5 + z]} turn={[0, .22 + (i % 3) * .07, 0]} scale={.34} seed={i} />)}
    {/* banana cue beside it */}
    <Tray at={[-.42, .92, .5]} w={.72} d={.62} />
    {[0, 1, 2, 3].map(i => <BananaCue key={i} at={[-.44, .985 + (i % 2) * .02, .28 + i * .145]} turn={[0, .12, 0]} scale={.24} seed={i + 1} />)}
    <Jar at={[-1.02, .9, .12]} candy={['#E74C3C', '#F5E6C8', '#3E8E5A']} />
    <Jar at={[1.0, .9, .1]} candy={['#F1C40F', '#E86A92', '#5DADE2']} />
    <Jar at={[.76, .9, -.1]} candy={['#E67E22', '#FFFFFF', '#8E44AD']} />
    <Scale at={[-.78, 2.12, -.15]} t={t} />
  </>;
}

/** One gloved hand, fingers pointing toward -z. */
function Hand({at, side}: {at: V; side: 1 | -1}) {
  const skin = <meshStandardMaterial color="#B8774C" roughness={.55} />;
  return <group position={at} rotation={[0, side * .75, 0]} scale={.72}>
    <mesh scale={[.1, .06, .115]} castShadow><sphereGeometry args={[1, 24, 18]} />{skin}</mesh>
    {[-.066, -.022, .022, .066].map((x, i) => <mesh key={x} position={[x, -.012, -.135 + Math.abs(x) * .3]} rotation={[Math.PI / 2 - .22, 0, 0]} castShadow><capsuleGeometry args={[.021, .1 - (i % 3 ? 0 : .02), 6, 12]} />{skin}</mesh>)}
    <mesh position={[-side * .115, -.015, -.045]} rotation={[Math.PI / 2, 0, side * .75]} castShadow><capsuleGeometry args={[.025, .075, 6, 12]} />{skin}</mesh>
    <mesh position={[0, .015, .15]} rotation={[Math.PI / 2 + .25, 0, 0]} castShadow><capsuleGeometry args={[.05, .1, 6, 14]} />{skin}</mesh>
  </group>;
}
/** A slice of saba cut lengthwise, with the line of tiny seeds down the middle. */
function Slice({at, turn}: {at: V; turn: number}) {
  return <group position={at} rotation={[0, turn, 0]}>
    <mesh scale={[.21, .022, .072]} castShadow><sphereGeometry args={[1, 32, 18]} /><meshStandardMaterial color="#F7DF8B" roughness={.5} /></mesh>
    <mesh position={[0, .02, 0]} scale={[.15, .005, .022]}><sphereGeometry args={[1, 24, 12]} /><meshStandardMaterial color="#E9B93F" /></mesh>
    {Array.from({length: 11}, (_, i) => <mesh key={i} position={[-.1 + i * .02, .027, (i % 2) * .012 - .006]}><sphereGeometry args={[.0045, 6, 6]} /><meshStandardMaterial color="#6B4410" /></mesh>)}
  </group>;
}
const Sheet = ({at, r, turn = 0}: {at: V; r: number; turn?: number}) =>
  <mesh position={at} rotation={[0, turn, 0]} scale={[1.12, 1, .92]} receiveShadow castShadow><cylinderGeometry args={[r, r, .008, 48]} /><meshStandardMaterial color="#E9D3A2" roughness={.9} /></mesh>;

/** Aling Nena rolling: saba and langka on a lumpia wrapper, brown sugar close by. */
export function WrapScene({t}: {t: number}) {
  const roll = Math.sin(t * 3) * .02;
  return <>
    <Camera pos={[0, 3.2, 3.1]} look={[0, 1.3, .05]} fov={38} />
    <Street t={t} />
    <Nena at={[0, .25, -.52]} t={t} gesture="talk" />
    <Table />
    <Box at={[0, .925, .52]} size={[.96, .03, .72]} color="#7E878E" />
    {[0, 1, 2, 3].map(i => <Sheet key={i} at={[.008 * i, .942 + i * .009, .52 - .006 * i]} r={.31} turn={i * .3} />)}
    <group position={[0, 1.01, .5]} scale={1.3}><Slice at={[-.05, 0, -.045]} turn={.08} /><Slice at={[.06, .012, .045]} turn={-.12} /></group>
    {[0, 1, 2, 3].map(i => <mesh key={i} position={[-.15 + i * .1, 1.06, .47 + (i % 2) * .06]} rotation={[0, .5 - i * .3, 0]} scale={[.1, .016, .024]} castShadow><sphereGeometry args={[1, 14, 10]} /><meshStandardMaterial color="#FFC400" roughness={.4} /></mesh>)}
    <Hand at={[-.31, 1.04, .62 + roll]} side={-1} />
    <Hand at={[.34, 1.04, .62 - roll]} side={1} />
    {/* brown sugar, langka, and the ones already rolled */}
    <Rod at={[-.76, .96, .36]} r={.17} top={.22} h={.1} color="#E8E2D6" />
    <Heap at={[-.76, 1.0, .36]} r={.17} color="#A9601A" grain="#D99A3E" />
    <Rod at={[-.7, .945, .74]} r={.15} top={.18} h={.07} color="#E8E2D6" />
    {Array.from({length: 14}, (_, i) => <mesh key={i} position={[-.7 + Math.cos(i * 2.4) * .09 * ((i % 4) / 3), 1.0 + (i % 3) * .012, .74 + Math.sin(i * 2.4) * .09 * ((i % 4) / 3)]} rotation={[0, i, .2]} scale={[.06, .016, .02]} castShadow><sphereGeometry args={[1, 12, 8]} /><meshStandardMaterial color={i % 2 ? '#FFC400' : '#FFD84D'} /></mesh>)}
    <Tray at={[.76, .92, .5]} w={.46} d={.62} />
    {[0, 1, 2, 3].map(i => <mesh key={i} position={[.76, .975, .28 + i * .14]} rotation={[0, .08, Math.PI / 2]} castShadow><capsuleGeometry args={[.042, .27, 8, 16]} /><meshStandardMaterial color="#EAD9B4" roughness={.75} /></mesh>)}
  </>;
}

/** The finished turon, close up, like the photo. */
export function PlateScene({t}: {t: number}) {
  return <>
    <Camera pos={[.1 + Math.sin(t * .5) * .15, 3.35, 3.5]} look={[0, .2, 0]} fov={38} />
    <Sky color="#4a2c16" /><Shine />
    <hemisphereLight args={['#fff6e6', '#6a4a2a', .22]} />
    <directionalLight position={[-2.5, 4.5, 2]} intensity={.6} color="#fff1d6" castShadow />
    <mesh position={[0, -.1, 0]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow><planeGeometry args={[40, 40]} /><meshStandardMaterial color="#6b3f1f" roughness={.9} /></mesh>
    <TuronPlate at={[0, 0, 0]} turn={-.28} scale={1.05} />
    <Puffs t={t} at={[-.1, .5, 0]} n={10} spread={.7} rise={.8} size={.35} strength={.16} />
  </>;
}
