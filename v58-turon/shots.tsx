// The new shots of the turon video: slicing, sugar and langka, frying, the story of the name, and the ending.
// Aling Nena's stall and wrapping shots come from scenes.tsx.
import React from 'react';
import {Color} from 'three';
import {Camera} from '../v58-phase7/stick/StickScene';
import {Box, Rod, Heap, Puffs, ramp, mix} from '../v58-bananacue/kit.tsx';
import type {V} from '../v58-bananacue/kit.tsx';
import {Actor} from '../v58-bananacue-stick/actor.tsx';
import {Day, Slice, StallScene} from './scenes.tsx';
import {STALL} from './arm.ts';
import {Nena} from './nena.tsx';
import {HER} from './arm.ts';
import {Turon, TuronPlate, BananaLeaf} from './turon.tsx';
import {Table, TuronPile, LeafPlate} from './food.tsx';

export type P = {t: number; d: number; c: (cue: string) => number; talk: number};
const tint = (a: string, b: string, k: number) => '#' + new Color(a).lerp(new Color(b), k).getHexString();
const Eye = ({pos, look}: {pos: V; look: V}) => <Camera pos={pos} look={look} fov={38} />;
/** Something that pops onto the table at time `at`. */
const Appear = ({t, at, where, children}: {t: number; at: number; where: V; children: React.ReactNode}) =>
  t < at ? null : <group position={where} scale={.6 + .4 * ramp(t, at, .3)}>{children}</group>;

// ---------------------------------------------------------------- 1 and 2: close over the cutting board
const BOARD: V = [0, 3.35, 2.3], ON_BOARD: V = [0, 1.0, .22];
const Banana = ({at, turn}: {at: V; turn: number}) => <group position={at} rotation={[0, turn, 0]}>
  <mesh rotation={[0, 0, Math.PI / 2]} scale={[1, 1, .9]} castShadow><capsuleGeometry args={[.07, .2, 8, 6]} /><meshStandardMaterial color="#E3AE0C" roughness={.55} flatShading /></mesh>
  <Rod at={[.185, 0, 0]} r={.02} h={.07} color="#6f7d22" turn={[0, 0, Math.PI / 2]} />
  <Rod at={[-.178, 0, 0]} r={.015} h={.035} color="#4a3510" turn={[0, 0, Math.PI / 2]} />
</group>;

export function SliceShot({t, c}: P) {
  const cut = c('hiwa');
  const done = Math.min(3, Math.max(0, Math.floor((t - cut) / .35) + 1));
  const chop = t > cut - .3 && t < cut + 1.2 ? Math.abs(Math.sin((t - cut) * 9)) : 1;
  return <>
    <Eye pos={BOARD} look={ON_BOARD} />
    <Day t={t} />
    <Table />
    <BananaLeaf at={[0, .955, .25]} width={1.25} depth={.95} />
    {[0, 1, 2, 3].map(i => (i === 3 && t > cut - .2) ? null : <Banana key={i} at={[-.3 + (i % 2) * .07, 1.05, -.02 + i * .17]} turn={.35 - i * .14} />)}
    {t > cut - .2 && <Banana at={[.05, 1.05, .02]} turn={.05} />}
    <group position={[.12, 1.02, .36]} scale={.85}>
      {Array.from({length: done}, (_, i) => <Slice key={i} at={[i * .07 - .05, i * .008, i * .13 - .08]} turn={.12 - i * .1} />)}
    </group>
    {/* the knife */}
    <group position={[.36, 1.09 + chop * .14, .14 + Math.max(0, done - 1) * .09]} rotation={[0, .35, -.12 - chop * .25]}>
      <Box at={[-.1, 0, 0]} size={[.34, .09, .008]} color="#D9DEE2" />
      <Box at={[.14, .015, 0]} size={[.17, .05, .03]} color="#3a2312" />
    </group>
  </>;
}

export function SugarShot({t, c}: P) {
  const sweet = c('sugar'), fruit = c('langka'), coat = ramp(t, sweet + .5, .8);
  const slice = (i: number): V => {
    const inBowl: V = [-.36, 1.14 + i * .03, .12 + i * .05], out: V = [.16 + i * .05, 1.03 + i * .008, .2 + i * .14];
    const down = ramp(t, sweet - .2 + i * .15, .35), back = ramp(t, sweet + .7 + i * .15, .5);
    const start: V = [.14 + i * .05, 1.03, .2 + i * .14];
    return start.map((v, k) => mix(mix(v, inBowl[k], down), out[k], back) + (k === 1 ? Math.sin(Math.PI * back) * .18 : 0)) as V;
  };
  return <>
    <Eye pos={BOARD} look={ON_BOARD} />
    <Day t={t} />
    <Table />
    <BananaLeaf at={[0, .955, .25]} width={1.25} depth={.95} />
    <Rod at={[-.36, 1.01, .18]} r={.22} top={.28} h={.1} color="#EDE7DA" />
    <Heap at={[-.36, 1.05, .18]} r={.23} color="#A9601A" grain="#D99A3E" />
    {[0, 1, 2].map(i => {
      const p = slice(i);
      return <group key={i} position={p} scale={.85}>
        <Slice at={[0, 0, 0]} turn={.12 - i * .1} />
        {t > sweet + .45 + i * .15 && Array.from({length: 34}, (_, k) => <mesh key={k} position={[((k * 37) % 34) / 34 * .4 - .2, .028, ((k * 13) % 11) / 11 * .1 - .05]} rotation={[k, k * 2, 0]} scale={coat}><boxGeometry args={[.016, .012, .016]} /><meshStandardMaterial color={k % 3 ? '#8F4B0C' : '#C98326'} /></mesh>)}
      </group>;
    })}
    {/* langka strips: waiting in a dish, then laid on top */}
    <LeafPlate at={[.45, .975, -.06]} r={.15} />
    {Array.from({length: 12}, (_, i) => {
      const k = ramp(t, fruit + i * .06, .35), onTop = i < 7;
      const dish: V = [.45 + Math.cos(i * 2.4) * .07, 1.04 + (i % 3) * .012, -.06 + Math.sin(i * 2.4) * .06];
      const top: V = [.1 + (i % 4) * .06, 1.09, .22 + (i % 3) * .13];
      const p = onTop ? dish.map((v, j) => mix(v, top[j], k) + (j === 1 ? Math.sin(Math.PI * k) * .2 : 0)) as V : dish;
      return <mesh key={i} position={p} rotation={[0, i * .8, .15]} scale={[.075, .018, .022]} castShadow><sphereGeometry args={[1, 14, 10]} /><meshStandardMaterial color={i % 2 ? '#FFC400' : '#FFD84D'} roughness={.4} /></mesh>;
    })}
  </>;
}

// ---------------------------------------------------------------- 4: frying
const PAN: V = [.3, 1.0, .22];
function Fryer({t, c}: P) {
  const gold = c('ginto'), caramel = c('karamel');
  const browning = tint('#EBD39C', '#CE8A2A', ramp(t, c('prito') + .5, Math.max(.5, gold - c('prito') - .5)));
  const syrup = ramp(t, caramel, 1);
  return <group position={PAN}>
    <Rod at={[0, .02, 0]} r={.3} top={.36} h={.09} color="#26221f" sides={48} />
    <mesh position={[0, .067, 0]} rotation={[-Math.PI / 2, 0, 0]}><torusGeometry args={[.36, .022, 10, 56]} /><meshStandardMaterial color="#4a443f" metalness={.5} roughness={.35} /></mesh>
    <mesh position={[0, .07, 0]} rotation={[-Math.PI / 2, 0, 0]}><circleGeometry args={[.34, 48]} /><meshStandardMaterial color={tint('#E8B93C', '#8F4208', syrup)} roughness={.25} /></mesh>
    <Box at={[.5, .06, 0]} size={[.32, .045, .07]} color="#1a1614" />
    {Array.from({length: 34}, (_, i) => {
      const u = (t * (1.2 + (i % 5) * .22) + i * .37) % 1, a = i * 2.39, r = .31 * (.4 + .6 * (((i * 29) % 34) / 34));
      return <mesh key={i} position={[Math.cos(a) * r, .078, Math.sin(a) * r]} scale={.005 + .022 * u}><sphereGeometry args={[1, 8, 6]} /><meshStandardMaterial color={tint('#FFE9A0', '#C0640F', syrup)} roughness={.15} transparent opacity={.85} /></mesh>;
    })}
    {[-.13, .01, .15].map((z, i) => {
      const y = mix(.55, .12, ramp(t, c('prito') + i * .2, .35)), roll = Math.sin(t * 2.5 + i) * .15;
      if (t < c('prito') + i * .2) return null;
      return t >= gold
        ? <Turon key={i} at={[0, .12, z]} turn={[roll + i, .12 - i * .1, 0]} scale={.4} seed={i + 1} />
        : <mesh key={i} position={[0, y, z]} rotation={[roll, .12 - i * .1, Math.PI / 2]} castShadow><capsuleGeometry args={[.055, .29, 8, 18]} /><meshStandardMaterial color={browning} roughness={.55} /></mesh>;
    })}
    {t > caramel - .2 && t < caramel + 1.4 && Array.from({length: 60}, (_, i) => {const u = (t * 1.6 + i * .137) % 1, a = i * 2.4, r = .22 * ((i * 17) % 60) / 60;
      return <mesh key={i} position={[Math.cos(a) * r, .65 - u * .52, Math.sin(a) * r]} rotation={[i, i * 2, 0]}><boxGeometry args={[.016, .016, .016]} /><meshStandardMaterial color={i % 3 ? '#9A5414' : '#C98326'} /></mesh>;})}
    <Puffs t={t} at={[0, .2, 0]} n={14} spread={.5} rise={.8} size={.2} strength={t > c('ingat') ? .5 : .2} />
  </group>;
}
/** Wide while Aling Nena drops them in, then close on the pan as they turn golden. */
export const fryIsClose = (p: P) => p.t >= p.c('ginto') - .5;
export function FryShot(p: P) {
  const close = fryIsClose(p);
  return <>
    {close ? <Eye pos={[PAN[0], 2.35, 1.35]} look={[PAN[0], 1.02, PAN[2]]} /> : <Eye pos={STALL.pos} look={STALL.look} />}
    <Day t={p.t} />
    <Nena at={HER} t={p.t} />
    <Table />
    <Fryer {...p} />
    <TuronPile at={[-.45, .96, .35]} scale={.8} />
  </>;
}

// ---------------------------------------------------------------- Noa tells the story behind the table
const NOA_AT: V = [0, .24, -.4];
const Teller = ({p, gesture, face = 'happy'}: {p: P; gesture: 'talk' | 'point' | 'shrug' | 'think' | 'show' | 'wave'; face?: 'happy' | 'shocked' | 'neutral'}) =>
  <Actor who="noa" at={NOA_AT} yaw={0} t={p.t} lead={1} gesture={gesture} face={face} mouthOpen={p.talk} />;
const TELL_POS: V = [0, 2.5, 4.35], TELL_LOOK: V = [0, 1.72, 0];
const Counter = ({t, children}: {t: number; children: React.ReactNode}) => <>
  <Eye pos={TELL_POS} look={TELL_LOOK} />
  <Day t={t} />
  {children}
  <Table />
</>;

export function HookShot(p: P) {
  const k = ramp(p.t, p.c('ibang') - .6, 1.2);
  const lerp = (a: V, b: V) => a.map((v, i) => mix(v, b[i], k)) as V;
  return <>
    <Eye pos={lerp([0, 2.35, 3.5], TELL_POS)} look={lerp([0, 1.62, .2], TELL_LOOK)} />
    <Day t={p.t} />
    <Teller p={p} gesture={p.t >= p.c('paano') ? 'shrug' : p.t >= p.c('ibang') ? 'show' : 'point'} face={p.t < p.c('ibang') ? 'shocked' : 'happy'} />
    <Table />
    <TuronPlate at={[0, 1.0, .45]} turn={-.2} scale={.46} />
    <Puffs t={p.t} at={[0, 1.2, .45]} n={9} spread={.4} rise={.6} size={.2} strength={.2} />
  </>;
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
const LEFT: V = [-.38, .965, .42], RIGHT: V = [.38, .965, .42];

export function NameShot(p: P) {
  return <Counter t={p.t}>
    <Teller p={p} gesture={p.t >= p.c('hiniram') ? 'shrug' : p.t >= p.c('turron') ? 'point' : 'think'} face={p.t >= p.c('hiniram') ? 'happy' : 'neutral'} />
    <Appear t={p.t} at={p.c('turron')} where={LEFT}><Turron /></Appear>
    <Appear t={p.t} at={p.c('hiniram')} where={RIGHT}><TuronPile at={[0, 0, 0]} scale={.85} /></Appear>
  </Counter>;
}
export function LumpiaShot(p: P) {
  return <Counter t={p.t}>
    <Teller p={p} gesture={p.t >= p.c('tsino') - .5 ? 'talk' : 'show'} />
    <Appear t={p.t} at={.1} where={LEFT}><Lumpia /></Appear>
    <Appear t={p.t} at={p.c('lumpia')} where={RIGHT}><TuronPile at={[0, 0, 0]} scale={.85} /></Appear>
  </Counter>;
}
export function NamesShot(p: P) {
  const malabon = p.c('malabon');
  return <Counter t={p.t}>
    <Teller p={p} gesture={p.t >= p.c('valencia') ? 'show' : p.t >= malabon ? 'point' : 'talk'} />
    {p.t < malabon
      ? <TuronPile at={[0, .965, .42]} />
      : <><Appear t={p.t} at={p.c('monggo') - .3} where={LEFT}><Monggo /></Appear><Appear t={p.t} at={malabon} where={RIGHT}><TuronPile at={[0, 0, 0]} scale={.85} /></Appear></>}
  </Counter>;
}

/** Her stall at merienda time, with the neighbours lining up. */
export function TodayShot(p: P) {
  const jump = (at: number) => Math.max(0, Math.sin(Math.min(1, Math.max(0, (p.t - at) / .4)) * Math.PI)) * .12;
  return <>
    <StallScene t={p.t} />
    <Actor who="jun" at={[-.4, -.05 + jump(p.c('kanto')), 1.3]} yaw={0} t={p.t} lead={1} gesture="point" face="happy" scale={.66} />
    <Actor who="bea" at={[.42, .15 + jump(p.c('paaralan')), 1.3]} yaw={0} t={p.t} lead={-1} gesture="jump" face="happy" scale={.66} />
  </>;
}
export function MysteryShot(p: P) {
  return <Counter t={p.t}>
    <Teller p={p} gesture={p.t >= p.c('walang') ? 'shrug' : 'think'} face={p.t >= p.c('walang') ? 'shocked' : 'neutral'} />
    <TuronPile at={[0, .965, .42]} />
  </Counter>;
}
export function AskShot(p: P) {
  const happy = p.t >= p.c('comment');
  return <Counter t={p.t}>
    <Actor who="liza" at={[-.54, .28, -.55]} yaw={0} t={p.t} lead={1} gesture={happy ? 'jump' : 'talk'} face="happy" />
    <Actor who="jun" at={[.56, .28, -.55]} yaw={0} t={p.t} lead={-1} gesture={happy ? 'jump' : 'think'} face="happy" />
    <Teller p={p} gesture={happy ? 'point' : 'show'} />
    <Actor who="bea" at={[.38, .42, -.05]} yaw={0} t={p.t} lead={-1} gesture={happy ? 'jump' : 'wave'} face="happy" />
    <TuronPile at={[-.28, .965, .5]} />
  </Counter>;
}
