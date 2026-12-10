// The barangay in 3D: work site, Jun's house, the busy street, Aling Nena's store and the loan booth.
// Open fronts so the characters can act inside. All names invented. Everything moves from the time t.
import React from 'react';
import {Box, Ball, Wheel, PhStreet} from './PhStreet';
import {LogoSign} from './LogoSign';
import {Other} from './StickScene';
import {crowdAt} from './crowd.ts';
import {SPOTS} from './barangay.ts';

type V = [number, number, number];
const Cone = ({p}: {p: V}) => <group position={p}>
  <mesh position={[0, .2, 0]} castShadow><coneGeometry args={[.12, .4, 20]} /><meshStandardMaterial color="#f26a1b" /></mesh>
  <Box p={[0, .02, 0]} s={[.28, .04, .28]} c="#f26a1b" />
</group>;

function Ground() {
  return <group>
    <Box p={[9, -.06, .9]} s={[34, .12, 5]} c="#c7baa0" />
    <Box p={[9, -.09, -2.85]} s={[34, .12, 2.5]} c="#6d6864" />
    <Box p={[9, -.06, -4.75]} s={[34, .12, 1.3]} c="#c7baa0" />
    {Array.from({length: 22}, (_, i) => <Box key={i} p={[-6 + i * 1.5, -.025, -2.85]} s={[.7, .01, .08]} c="#e8e0c8" />)}
  </group>;
}

/** Houses and trees far behind, so there is no empty sky between places. The street has its own shops. */
const HOUSES = ['#d7a77a', '#9fc3b4', '#e3c46b', '#c99ab0', '#a9bccb', '#c7b08a'];
function FarSide() {
  return <group>{Array.from({length: 26}, (_, i) => {
    const x = -6 + i * 1.25;
    if (Math.abs(x - SPOTS.street.x) < 3.1) return null;
    const h = 1.4 + ((i * 7) % 5) * .22;
    return <group key={i} position={[x, 0, -5.5]}>
      <Box p={[0, h / 2, 0]} s={[1.12, h, .5]} c={HOUSES[i % 6]} />
      <Box p={[0, h + .06, .1]} s={[1.2, .12, .75]} c="#8f989e" />
      <Box p={[-.2, h - .5, .26]} s={[.34, .34, .03]} c="#4d6b7a" />
      {i % 3 === 0 && <Ball p={[.6, h + .35, .2]} r={.34} c="#5f9a4a" />}
    </group>;
  })}</group>;
}

function WorkSite() {
  return <group position={[SPOTS.work.x, 0, 0]}>
    <Box p={[0, .01, -2.4]} s={[3.4, .06, 1.6]} c="#b39a72" />
    {/* unfinished concrete frame with scaffolding */}
    {[-1.45, -.5, .5, 1.45].map(x => <Box key={x} p={[x, 1.35, -3.05]} s={[.2, 2.7, .2]} c="#a7a49c" />)}
    {[1.45, 2.65].map(y => <Box key={y} p={[0, y, -3.05]} s={[3.15, .16, .45]} c="#b9b6ad" />)}
    {[-1.45, -.5, .5, 1.45].map(x => <Box key={x} p={[x, 2.95, -3.05]} s={[.04, .45, .04]} c="#8b4a2a" />)}
    <Box p={[0, .7, -3.2]} s={[3.1, 1.4, .1]} c="#8f8b82" />
    {[1.05, 1.5].map(x => <Box key={x} p={[x, .75, -2.6]} s={[.05, 1.5, .05]} c="#6b7f8c" />)}
    <Box p={[1.27, 1.0, -2.6]} s={[.55, .05, .3]} c="#c08a45" />
    {Array.from({length: 9}, (_, i) => <Box key={i} p={[-1.35 + (i % 3) * .28, .12 + Math.floor(i / 3) * .17, -1.95]} s={[.26, .16, .2]} c="#9d9a92" />)}
    <Cone p={[.75, 0, -1.7]} /><Cone p={[1.35, 0, -1.85]} />
    <LogoSign p={[0, 2.15, -2.8]} w={2.3} h={.36} bg="#1d3d6b" fg="#ffd23f" text={SPOTS.work.sign} />
  </group>;
}

/** A room with the front wall taken off. */
function Room({wall, floor, roof, children}: {wall: string; floor: string; roof: string; children: React.ReactNode}) {
  return <group>
    <Box p={[0, .02, -2.45]} s={[3.2, .08, 1.6]} c={floor} />
    <Box p={[0, 1.2, -3.2]} s={[3.2, 2.4, .1]} c={wall} />
    {[-1.6, 1.6].map(x => <Box key={x} p={[x, 1.2, -2.55]} s={[.1, 2.4, 1.4]} c={wall} />)}
    <Box p={[0, 2.5, -2.45]} s={[3.45, .16, 1.75]} c={roof} />
    {children}
  </group>;
}

function House() {
  return <group position={[SPOTS.house.x, 0, 0]}>
    <Room wall="#8ec6b8" floor="#c9a877" roof="#b0472f">
      {/* window with curtains */}
      <Box p={[-.85, 1.35, -3.13]} s={[.75, .6, .04]} c="#cfe8f5" />
      <Box p={[-1.15, 1.35, -3.08]} s={[.2, .66, .04]} c="#e07a3f" /><Box p={[-.55, 1.35, -3.08]} s={[.2, .66, .04]} c="#e07a3f" />
      {/* calendar and family photo */}
      <Box p={[.2, 1.5, -3.13]} s={[.28, .38, .03]} c="#ffffff" /><Box p={[.2, 1.64, -3.11]} s={[.28, .1, .03]} c="#c0392b" />
      <Box p={[.95, 1.45, -3.13]} s={[.46, .34, .03]} c="#7a5836" /><Box p={[.95, 1.45, -3.11]} s={[.38, .26, .03]} c="#f4d06f" />
      {/* table with two stools */}
      <Box p={[.5, .62, -2.35]} s={[1.0, .07, .6]} c="#a97c4f" />
      {[.08, .92].map(x => <Box key={x} p={[x, .31, -2.35]} s={[.08, .62, .08]} c="#7a5836" />)}
      {[-.25, 1.25].map(x => <group key={x}><Box p={[x, .36, -2.3]} s={[.32, .06, .32]} c="#c0392b" /><Box p={[x, .18, -2.3]} s={[.07, .34, .07]} c="#8b2c20" /></group>)}
      {/* cabinet with a rice cooker */}
      <Box p={[-1.2, .35, -2.9]} s={[.55, .62, .45]} c="#a97c4f" />
      <Box p={[-1.2, .35, -2.66]} s={[.03, .5, .02]} c="#6b4a2c" />
      <mesh position={[-1.2, .77, -2.88]} castShadow><cylinderGeometry args={[.16, .15, .2, 24]} /><meshStandardMaterial color="#f2f2ee" /></mesh>
      <mesh position={[-1.2, .89, -2.88]}><cylinderGeometry args={[.13, .16, .05, 24]} /><meshStandardMaterial color="#c0392b" /></mesh>
      <Box p={[-1.2, .75, -2.72]} s={[.07, .05, .02]} c="#333333" />
    </Room>
    <LogoSign p={[0, 2.12, -1.68]} w={1.9} h={.34} bg="#7a4a2a" fg="#fff3c4" text={SPOTS.house.sign} />
  </group>;
}

function Store() {
  const goods = ['#2c3e50', '#e74c3c', '#3498db', '#ecf0f1', '#f1c40f'];
  return <group position={[SPOTS.store.x, 0, 0]}>
    <Room wall="#f2b45e" floor="#b9b2a4" roof="#2f7d3b">
      {[.55, 1.1, 1.65].map(y => <Box key={y} p={[0, y, -3.0]} s={[2.9, .05, .3]} c="#7a5836" />)}
      {/* top shelf phones, middle shelf shoes, bottom TVs */}
      {Array.from({length: 9}, (_, i) => <group key={i} position={[-1.2 + i * .3, 1.82, -2.98]}><Box p={[0, 0, 0]} s={[.14, .27, .04]} c="#1d1d1d" /><Box p={[0, 0, .025]} s={[.11, .21, .01]} c={goods[(i % 4) + 1]} /></group>)}
      {Array.from({length: 7}, (_, i) => <group key={i} position={[-1.15 + i * .38, 1.21, -2.95]}><Box p={[0, 0, 0]} s={[.24, .1, .14]} c={goods[i % 5]} /><Box p={[-.06, .08, 0]} s={[.11, .09, .13]} c={goods[i % 5]} /></group>)}
      {[-.95, 0, .95].map(x => <group key={x}><Box p={[x, .81, -2.95]} s={[.68, .44, .1]} c="#1d1d1d" /><Box p={[x, .81, -2.89]} s={[.6, .36, .02]} c="#4fb3e8" /></group>)}
      {/* counter */}
      <Box p={[.75, .38, -2.0]} s={[1.35, .72, .35]} c="#c0392b" />
      <Box p={[.75, .77, -2.0]} s={[1.45, .07, .42]} c="#f3e2b3" />
    </Room>
    <LogoSign p={[0, 2.18, -1.68]} w={2.8} h={.36} bg="#a8321f" text={SPOTS.store.sign} />
  </group>;
}

function LoanBooth({t}: {t: number}) {
  return <group position={[SPOTS.booth.x, 0, 0]}>
    <Box p={[0, .9, -3.0]} s={[2.2, 1.8, .12]} c="#5b3f8f" />
    {[-1.05, 1.05].map(x => <Box key={x} p={[x, 1.05, -2.05]} s={[.08, 2.1, .08]} c="#c9c9c9" />)}
    {Array.from({length: 8}, (_, i) => <Box key={i} p={[-.98 + i * .28, 2.12, -2.45]} s={[.28, .12, 1.15]} rot={[.18, 0, 0]} c={i % 2 ? '#ffffff' : '#8e44ad'} />)}
    <Box p={[0, .38, -2.15]} s={[1.5, .72, .4]} c="#f1c40f" />
    {/* a phone on a stand and a pile of coins on the desk */}
    <Box p={[-.4, .93, -2.1]} s={[.2, .34, .05]} c="#1d1d1d" /><Box p={[-.4, .93, -2.07]} s={[.16, .27, .01]} c="#7ee08a" />
    {Array.from({length: 5}, (_, i) => <mesh key={i} position={[.35, .76 + i * .035, -2.1]} castShadow><cylinderGeometry args={[.11, .11, .03, 20]} /><meshStandardMaterial color="#f6c453" /></mesh>)}
    {/* flag that waves */}
    <Box p={[1.35, 1.0, -1.9]} s={[.04, 2.0, .04]} c="#888888" />
    <Box p={[1.52, 1.75 + Math.sin(t * 3) * .02, -1.9]} s={[.3, .42, .02]} rot={[0, Math.sin(t * 3) * .35, 0]} c="#e74c3c" />
    <LogoSign p={[0, 2.45, -1.9]} w={2.7} h={.38} bg="#4a2a7a" fg="#ffd23f" text={SPOTS.booth.sign} />
  </group>;
}

/** Things standing in the gaps between places. */
function Between() {
  return <group>
    {[2.25, 15.75].map(x => <group key={x} position={[x, 0, -1.9]}>
      <Box p={[0, 1.6, 0]} s={[.11, 3.2, .11]} c="#7a6652" />
      <Box p={[0, 3.0, 0]} s={[.55, .07, .07]} c="#5d4c3c" />
    </group>)}
    <group position={[15.75, 0, -1.6]}><Box p={[0, .45, 0]} s={[.5, .3, .22]} c="#2f77c4" /><Wheel p={[-.24, .18, .1]} r={.18} /><Wheel p={[.24, .18, .1]} r={.18} /></group>
    {[-2.1, 20.2].map(x => <group key={x} position={[x, 0, -2.1]}><Box p={[0, .6, 0]} s={[.14, 1.2, .14]} c="#7a5836" /><Ball p={[0, 1.5, 0]} r={.55} c="#5f9a4a" /></group>)}
  </group>;
}

export function Barangay({t}: {t: number}) {
  return <group>
    <Ground />
    <FarSide />
    <WorkSite />
    <House />
    <group position={[SPOTS.street.x, 0, 0]}>
      <PhStreet t={t} inBarangay driveTime={t - 7} />
      {crowdAt('kalsada', t).map(p => <Other key={p.id} p={p} />)}
    </group>
    <Store />
    <LoanBooth t={t} />
    <Between />
  </group>;
}
