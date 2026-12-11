// Three looks for the turon video, built from the user's reference pictures:
// Aling Nena at her stall, Aling Nena rolling turon, and the finished turon on a banana leaf.
import React from 'react';
import {Sky, Camera} from '../v58-phase7/stick/StickScene';
import {Rod, Heap, Puffs} from '../v58-bananacue/kit.tsx';
import type {V} from '../v58-bananacue/kit.tsx';
import {Shine} from '../v58-bananacue/banana.tsx';
import {TuronPlate, BananaLeaf} from './turon.tsx';
import {Nena, Arm, onNena, onScreen} from './nena.tsx';
import type {Cam} from './nena.tsx';
import {Tindahan} from './store.tsx';
import {Table, TuronPile, BananaCueTray, Maruya, Puto, LeafPlate} from './food.tsx';

const STALL: Cam = {pos: [0, 2.45, 4.15], look: [0, 1.5, 0]};
const WRAP: Cam = {pos: [0, 2.95, 3.45], look: [0, 1.38, .15]};
const HER: V = [-.12, .42, -.36];
const WRAPPING: V = [0, .42, -.36];

const Day = ({t}: {t: number}) => <>
  <Sky color="#BFE3F2" />
  <hemisphereLight args={['#fff8ea', '#c29a70', 1.75]} />
  <directionalLight position={[-2.2, 4.2, 3]} intensity={1.7} color="#ffe6bd" castShadow />
  <Tindahan t={t} />
</>;

/** Aling Nena picking up turon with her tongs. */
export function StallScene({t}: {t: number}) {
  return <>
    <Camera pos={STALL.pos} look={STALL.look} fov={38} />
    <Day t={t} />
    <Nena at={HER} t={t} />
    <Table />
    <BananaCueTray at={[-.37, .95, .5]} />
    <TuronPile at={[.34, .96, .36]} />
    <Maruya at={[.2, .95, .87]} />
    <Puto at={[.68, .95, .8]} />
    <LeafPlate at={[-.82, .955, .2]} r={.16} />
    <Rod at={[-.82, 1.04, .2]} r={.1} top={.12} h={.12} color="#E8E2D6" />
    <Heap at={[-.82, 1.1, .2]} r={.095} color="#A9601A" grain="#D99A3E" />
    <Puffs t={t} at={[.34, 1.25, .36]} n={8} spread={.3} rise={.5} size={.18} strength={.14} />
  </>;
}
export function StallArms({t}: {t: number}) {
  const s = (p: V) => onScreen(STALL, p), up = Math.sin(t * 2.2) * 7;
  const left = s(onNena(HER, 160, 250)), right = s(onNena(HER, 240, 250)), turon = s([.32, 1.28, .38]);
  const rest = s([-.42, 1.2, .2]), work: [number, number] = [turon[0] - 22, turon[1] - 66 + up];
  return <>
    <Arm shoulder={left} elbow={[left[0] - 54, left[1] + 70]} wrist={rest} flip={1} point={-24} />
    <Arm shoulder={right} elbow={[right[0] + 72, right[1] + 56]} wrist={work} flip={-1} point={16} tongs={[turon[0] + 6, turon[1] + up]} />
  </>;
}

/** A banana slice cut lengthwise, with the line of tiny seeds down the middle. */
function Slice({at, turn}: {at: V; turn: number}) {
  return <group position={at} rotation={[0, turn, 0]}>
    <mesh scale={[.24, .024, .075]} castShadow><sphereGeometry args={[1, 32, 18]} /><meshStandardMaterial color="#F7DC7E" roughness={.5} /></mesh>
    <mesh position={[0, .022, 0]} scale={[.17, .005, .022]}><sphereGeometry args={[1, 24, 12]} /><meshStandardMaterial color="#E4AE35" /></mesh>
    {Array.from({length: 13}, (_, i) => <mesh key={i} position={[-.12 + i * .02, .029, (i % 2) * .012 - .006]}><sphereGeometry args={[.0045, 6, 6]} /><meshStandardMaterial color="#6B4410" /></mesh>)}
  </group>;
}

/** Rolling: saba and langka inside, the near edge of the wrapper already folded over them. */
export function WrapScene({t}: {t: number}) {
  const move = Math.sin(t * 2.6) * .025;
  return <>
    <Camera pos={WRAP.pos} look={WRAP.look} fov={38} />
    <Day t={t} />
    <Nena at={WRAPPING} t={t} />
    <Table />
    <BananaLeaf at={[0, .955, .52]} width={1.12} depth={.78} />
    <mesh position={[0, .975, .48]} rotation={[0, Math.PI / 4, 0]} receiveShadow castShadow><boxGeometry args={[.46, .012, .46]} /><meshStandardMaterial color="#F1DDAC" roughness={.9} /></mesh>
    <Slice at={[-.02, 1.005, .44]} turn={.04} />
    <Slice at={[.03, 1.018, .49]} turn={-.07} />
    {[0, 1, 2, 3, 4].map(i => <mesh key={i} position={[-.18 + i * .09, 1.047, .44 + (i % 2) * .045]} rotation={[0, .4 - i * .2, 0]} scale={[.085, .016, .022]} castShadow><sphereGeometry args={[1, 14, 10]} /><meshStandardMaterial color="#FFC400" roughness={.4} /></mesh>)}
    {/* the folded part, being rolled away from the viewer */}
    <mesh position={[0, 1.025, .58 + move]} rotation={[0, 0, Math.PI / 2]} castShadow><capsuleGeometry args={[.062, .46, 10, 24]} /><meshStandardMaterial color="#EBD39C" roughness={.8} /></mesh>
    {/* brown sugar and langka at her side, finished ones at the other, all on leaves */}
    <LeafPlate at={[-.72, .955, .34]} r={.2} />
    <Rod at={[-.72, 1.03, .34]} r={.13} top={.17} h={.1} color="#E8E2D6" />
    <Heap at={[-.72, 1.08, .34]} r={.135} color="#A9601A" grain="#D99A3E" />
    <LeafPlate at={[-.62, .955, .82]} r={.17} turn={.6} />
    {Array.from({length: 16}, (_, i) => <mesh key={i} position={[-.62 + Math.cos(i * 2.4) * .1 * ((i % 4) / 3), 1.01 + (i % 3) * .014, .82 + Math.sin(i * 2.4) * .08 * ((i % 4) / 3)]} rotation={[0, i, .2]} scale={[.065, .018, .022]} castShadow><sphereGeometry args={[1, 12, 8]} /><meshStandardMaterial color={i % 2 ? '#FFC400' : '#FFD84D'} /></mesh>)}
    <LeafPlate at={[.7, .955, .52]} r={.24} turn={1.45} />
    {[0, 1, 2, 3].map(i => <mesh key={i} position={[.7, 1.035, .36 + i * .1]} rotation={[0, .1, Math.PI / 2]} castShadow><capsuleGeometry args={[.036, .24, 8, 16]} /><meshStandardMaterial color="#EBD39C" roughness={.75} /></mesh>)}
  </>;
}
export function WrapArms({t}: {t: number}) {
  const s = (p: V) => onScreen(WRAP, p), move = Math.sin(t * 2.6) * .025;
  const left = s(onNena(WRAPPING, 160, 250)), right = s(onNena(WRAPPING, 240, 250));
  const l = s([-.23, 1.09, .55 + move]), r = s([.23, 1.09, .55 + move]);
  return <>
    <Arm shoulder={left} elbow={[l[0] - 58, (left[1] + l[1]) / 2 + 8]} wrist={[l[0] - 14, l[1] - 36]} flip={1} point={-20} />
    <Arm shoulder={right} elbow={[r[0] + 58, (right[1] + r[1]) / 2 + 8]} wrist={[r[0] + 14, r[1] - 36]} flip={-1} point={20} />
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
    <BananaLeaf at={[.1, -.07, .15]} turn={-.8} width={4.2} depth={2.2} />
    <TuronPlate at={[0, 0, 0]} turn={-.28} scale={1.05} />
    <Puffs t={t} at={[-.1, .5, 0]} n={10} spread={.7} rise={.8} size={.35} strength={.16} />
  </>;
}
