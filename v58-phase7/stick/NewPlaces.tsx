// Six more places along the street: karinderya, palengke, pawnshop, jeepney stop, basketball court, barangay hall.
import React from 'react';
import {DoubleSide} from 'three';
import {Box, Ball, Wheel} from './PhStreet';
import {LogoSign} from './LogoSign';
import {Surface, TinRoof, Window, Laundry, Plant, UpperFloor} from './Filipino';
import {SPOTS} from './barangay.ts';

type V = [number, number, number];
const Cyl = ({p, r, h, c}: {p: V; r: number; h: number; c: string}) => <mesh position={p} castShadow><cylinderGeometry args={[r, r, h, 24]} /><meshStandardMaterial color={c} roughness={.6} /></mesh>;
const Stool = ({p, c}: {p: V; c: string}) => <group position={p}><Cyl p={[0, .36, 0]} r={.14} h={.05} c={c} />{[-.08, .08].map(x => <Box key={x} p={[x, .17, 0]} s={[.04, .34, .04]} c={c} />)}</group>;

function Karinderya({t}: {t: number}) {
  return <group>
    <Surface p={[0, .02, -2.45]} s={[3.2, .08, 1.6]} c="#b9b2a4" kind="tile" tile={.9} />
    <Surface p={[0, 1.25, -3.2]} s={[3.2, 2.5, .1]} c="#e8c27a" kind="plaster" tile={1.4} />
    {[-1.6, 1.6].map(x => <Surface key={x} p={[x, 1.25, -2.65]} s={[.1, 2.5, 1.2]} c="#d9a95c" kind="plaster" tile={1.4} />)}
    <UpperFloor c="#c9856a" t={t} />
    <Window p={[-.75, 1.55, -3.12]} w={.8} h={.6} />
    {/* menu board */}
    <Box p={[.65, 1.65, -3.12]} s={[.95, .62, .03]} c="#26402f" />
    {[1.85, 1.72, 1.59, 1.46].map((y, i) => <Box key={y} p={[.55 + (i % 2) * .08, y, -3.1]} s={[.55 - (i % 3) * .1, .035, .01]} c="#f4f4ee" />)}
    {/* counter with covered pots of ulam */}
    <Surface p={[.45, .36, -2.0]} s={[1.9, .7, .4]} c="#a97c4f" kind="wood" tile={.6} />
    {['#c98a3c', '#7a3b1e', '#5d8a3a', '#d9b25f'].map((food, i) => <group key={food} position={[-.22 + i * .45, .72, -1.97]}>
      <Cyl p={[0, .07, 0]} r={.17} h={.14} c="#c9d1d6" /><Cyl p={[0, .145, 0]} r={.14} h={.012} c={food} />
    </group>)}
    <Stool p={[-.9, 0, -1.55]} c="#2f77c4" /><Stool p={[1.35, 0, -1.55]} c="#c0392b" />
    <Plant p={[-1.4, .06, -1.75]} />
    <LogoSign p={[0, 2.3, -1.66]} w={2.7} h={.36} bg="#a8321f" fg="#fff3c4" text={SPOTS.karinderya.sign!} />
  </group>;
}

const Umbrella = ({p, a, b}: {p: V; a: string; b: string}) => <group position={p}>
  <Box p={[0, -.55, 0]} s={[.035, 1.1, .035]} c="#6b5442" />
  {Array.from({length: 8}, (_, i) => <mesh key={i} castShadow><coneGeometry args={[.7, .3, 3, 1, true, i * Math.PI / 4, Math.PI / 4]} /><meshStandardMaterial color={i % 2 ? a : b} side={DoubleSide} /></mesh>)}
</group>;

function Palengke() {
  const fruit = ['#f39c12', '#e74c3c', '#8bc34a', '#f1c40f'];
  return <group>
    <Surface p={[0, .01, -2.45]} s={[3.4, .06, 1.7]} c="#a8a49a" kind="plaster" tile={1.2} />
    <Surface p={[0, 1.3, -3.2]} s={[3.3, 2.6, .1]} c="#a9b4b0" kind="block" />
    {[-1.6, 0, 1.6].map(x => <Box key={x} p={[x, 1.4, -2.2]} s={[.09, 2.8, .09]} c="#6b7f8c" />)}
    <TinRoof p={[0, 2.92, -2.55]} w={3.5} d={1.7} c="#b58a6a" />
    {/* fruit and vegetables in crates */}
    {[-1.05, -.25].map((x, n) => <group key={x} position={[x, 0, -1.95]}>
      <Surface p={[0, .3, 0]} s={[.72, .58, .45]} c="#b0834f" kind="wood" tile={.35} />
      {Array.from({length: 18}, (_, i) => <Ball key={i} p={[-.26 + (i % 6) * .105, .64 + Math.floor(i / 12) * .08, -.12 + Math.floor(i / 6) % 2 * .14 + Math.floor(i / 12) * .07]} r={.062} c={fruit[(n * 2 + Math.floor(i / 6)) % 4]} />)}
    </group>)}
    {/* fish on ice */}
    <group position={[1.05, 0, -1.95]}>
      <Box p={[0, .3, 0]} s={[.8, .58, .45]} c="#3b6ea5" />
      <Box p={[0, .62, 0]} s={[.76, .05, .42]} c="#e8f4f8" />
      {Array.from({length: 5}, (_, i) => <mesh key={i} position={[-.27 + i * .135, .68, 0]} scale={[.45, .35, 1.4]} castShadow><sphereGeometry args={[.11, 14, 10]} /><meshStandardMaterial color="#8fa6b3" metalness={.4} roughness={.4} /></mesh>)}
    </group>
    {/* hanging scale */}
    <Box p={[.45, 2.0, -2.2]} s={[.012, .75, .012]} c="#333333" /><Cyl p={[.45, 1.55, -2.2]} r={.13} h={.04} c="#c9d1d6" />
    <Umbrella p={[-1.15, 1.95, -2.35]} a="#e74c3c" b="#f1c40f" />
    <LogoSign p={[0, 2.5, -1.7]} w={1.9} h={.38} bg="#1f6b3a" fg="#fff3c4" text={SPOTS.palengke.sign!} />
  </group>;
}

function Sanglaan({t}: {t: number}) {
  return <group>
    <Surface p={[0, 1.25, -2.9]} s={[3.2, 2.5, .7]} c="#f2d16b" kind="plaster" tile={1.4} />
    <UpperFloor c="#9fb4c7" t={t} laundry={false} />
    {/* barred teller window and a glass case of jewellery */}
    <Window p={[.35, 1.45, -2.52]} w={1.35} h={.8} />
    <Surface p={[.35, .42, -2.3]} s={[1.65, .82, .45]} c="#7a4a2a" kind="wood" tile={.6} />
    <Box p={[.35, .9, -2.3]} s={[1.55, .14, .4]} c="#cfe8f5" />
    {Array.from({length: 6}, (_, i) => <mesh key={i} position={[-.25 + i * .24, 1.0, -2.14]} rotation={[Math.PI / 2.6, 0, 0]} castShadow><torusGeometry args={[.055, .017, 10, 20]} /><meshStandardMaterial color="#f6c453" metalness={.6} roughness={.35} /></mesh>)}
    {/* door */}
    <Surface p={[-1.1, .85, -2.52]} s={[.65, 1.7, .06]} c="#5b3a22" kind="wood" tile={.5} />
    <Plant p={[1.4, 0, -2.2]} size={1.3} />
    <LogoSign p={[0, 2.25, -2.5]} w={2.5} h={.38} bg="#6a1f1f" fg="#ffd23f" text={SPOTS.sanglaan.sign!} />
  </group>;
}

function WaitingShed({t}: {t: number}) {
  return <group>
    <Surface p={[0, 1.25, -3.2]} s={[2.9, 2.5, .1]} c="#7fa8c9" kind="block" />
    {[-1.35, 1.35].map(x => <Box key={x} p={[x, 1.2, -2.1]} s={[.1, 2.4, .1]} c="#2f77c4" />)}
    <TinRoof p={[0, 2.55, -2.5]} w={3.15} d={1.6} c="#7f9a8c" tires={false} />
    <Surface p={[0, .5, -2.75]} s={[2.4, .09, .4]} c="#a97c4f" kind="wood" tile={.4} />
    {[-1.0, 1.0].map(x => <Box key={x} p={[x, .24, -2.75]} s={[.09, .48, .34]} c="#5b5148" />)}
    {/* a tricycle waiting for a passenger */}
    <group position={[.85, 0, -1.95]} scale={.8}>
      <Box p={[-.28, .6, 0]} s={[.72, .7, .5]} c="#c0392b" /><Box p={[-.28, .75, .26]} s={[.46, .3, .02]} c="#cfe8f5" />
      <Box p={[.36, .5, 0]} s={[.5, .14, .2]} c="#2f77c4" /><Box p={[.6, .78, 0]} s={[.05, .5, .05]} c="#999999" />
      <Wheel p={[-.3, .2, .28]} r={.2} /><Wheel p={[.6, .2, .15]} r={.2} />
    </group>
    <Laundry p={[0, 3.35, -3.1]} w={2.6} t={t} />
    <LogoSign p={[0, 2.2, -1.95]} w={2.3} h={.36} bg="#1d3d6b" text={SPOTS.shed.sign!} />
  </group>;
}

function Court() {
  return <group>
    <Surface p={[0, .01, -2.45]} s={[3.4, .05, 1.8]} c="#7d8f6a" kind="plaster" tile={1.2} />
    <mesh position={[0, .045, -2.2]} rotation={[-Math.PI / 2, 0, 0]}><ringGeometry args={[.55, .6, 40]} /><meshBasicMaterial color="#f4f4ee" /></mesh>
    {/* wire fence */}
    {Array.from({length: 13}, (_, i) => <Box key={i} p={[-1.62 + i * .27, 1.1, -3.25]} s={[.025, 2.2, .025]} c="#8b969b" />)}
    {[.6, 1.4, 2.2].map(y => <Box key={y} p={[0, y, -3.25]} s={[3.3, .025, .025]} c="#8b969b" />)}
    {/* hoop */}
    <Box p={[.75, 1.3, -2.8]} s={[.09, 2.6, .09]} c="#4a5560" />
    <Box p={[.75, 2.5, -2.7]} s={[.95, .62, .05]} c="#f4f4ee" /><Box p={[.75, 2.42, -2.66]} s={[.35, .25, .02]} c="#c0392b" /><Box p={[.75, 2.42, -2.65]} s={[.28, .18, .02]} c="#f4f4ee" />
    <mesh position={[.75, 2.25, -2.45]} rotation={[Math.PI / 2, 0, 0]}><torusGeometry args={[.18, .018, 10, 28]} /><meshStandardMaterial color="#e8641b" /></mesh>
    <mesh position={[.75, 2.1, -2.45]}><cylinderGeometry args={[.18, .11, .28, 16, 3, true]} /><meshBasicMaterial color="#ffffff" wireframe /></mesh>
    {/* the ball */}
    <Ball p={[.2, .8, -1.5]} r={.17} c="#e67e22" />
    <LogoSign p={[-.6, 3.05, -2.7]} w={1.75} h={.36} bg="#8a4a12" fg="#fff3c4" text={SPOTS.court.sign!} />
  </group>;
}

function Hall({t}: {t: number}) {
  return <group>
    <Surface p={[0, .06, -2.3]} s={[3.2, .12, 1.2]} c="#b9b2a4" kind="tile" />
    <Surface p={[0, 1.65, -3.0]} s={[3.1, 3.2, .5]} c="#eef0ea" kind="plaster" tile={1.4} />
    <Box p={[0, 2.12, -2.7]} s={[3.2, .1, .15]} c="#1f4f9a" />
    <TinRoof p={[0, 3.42, -2.75]} w={3.4} d={1.1} c="#6f8fb8" tires={false} />
    <Surface p={[.35, .95, -2.73]} s={[.75, 1.75, .06]} c="#5b3a22" kind="wood" tile={.5} />
    <Window p={[-.75, 1.35, -2.72]} w={.7} h={.65} /><Window p={[1.2, 1.35, -2.72]} w={.45} h={.65} />
    {[-.9, .05, 1.0].map(x => <Window key={x} p={[x, 2.9, -2.72]} w={.6} h={.45} />)}
    {/* flag pole */}
    <Box p={[-1.4, 1.5, -2.0]} s={[.035, 3.0, .035]} c="#bbbbbb" />
    <group position={[-1.4, 2.82, -2.0]} rotation={[0, Math.sin(t * 2) * .25, 0]}>
      <Box p={[.25, .07, 0]} s={[.48, .14, .015]} c="#1f4f9a" /><Box p={[.25, -.07, 0]} s={[.48, .14, .015]} c="#c0392b" />
      <mesh position={[.07, 0, .012]}><circleGeometry args={[.08, 3]} /><meshBasicMaterial color="#ffffff" /></mesh>
    </group>
    <Plant p={[1.4, .12, -1.9]} size={1.2} />
    <LogoSign p={[0, 2.38, -2.68]} w={2.4} h={.36} bg="#1f4d3c" text={SPOTS.hall.sign!} />
  </group>;
}

export const NEW_PLACES: Record<string, (p: {t: number}) => React.ReactNode> = {
  karinderya: Karinderya, palengke: Palengke, sanglaan: Sanglaan, shed: WaitingShed, court: Court, hall: Hall,
};
