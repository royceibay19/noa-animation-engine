// The shots of the fish ball video that the previews do not have: the snake rumour, making the fish balls,
// frying, dipping, the story from China, and the ending.
import React from 'react';
import {Color} from 'three';
import {Camera, NoaPanel} from '../v58-phase7/stick/StickScene';
import {poseFor} from '../v58-phase7/stick/acting.ts';
import {Box, Rod, Heap, Puffs, ramp, mix} from '../v58-bananacue/kit.tsx';
import type {V} from '../v58-bananacue/kit.tsx';
import {Actor} from '../v58-bananacue-stick/actor.tsx';
import {Day} from '../v58-turon/scenes.tsx';
import {STALL} from '../v58-turon/arm.ts';
import {nenaSvg} from '../v58-turon/nena.tsx';
import {BananaLeaf} from '../v58-turon/turon.tsx';
import {LeafPlate} from '../v58-turon/food.tsx';
import {Boyet} from './boyet.tsx';
import {Cart, Ball, BallStick, Pan, Jug, Sauce, StickPlate} from './fishball.tsx';
import {CartScene} from './scenes.tsx';

export type P = {t: number; d: number; c: (cue: string) => number; talk: number};
const tint = (a: string, b: string, k: number) => '#' + new Color(a).lerp(new Color(b), k).getHexString();
const Eye = ({pos, look}: {pos: V; look: V}) => <Camera pos={pos} look={look} fov={38} />;
const Appear = ({t, at, where, children}: {t: number; at: number; where: V; children: React.ReactNode}) =>
  t < at ? null : <group position={where} scale={.6 + .4 * ramp(t, at, .3)}>{children}</group>;

// ---------------------------------------------------------------- Noa tells the story at the cart
const NOA_AT: V = [0, .22, -.4];
const TELL_POS: V = [0, 2.5, 4.35], TELL_LOOK: V = [0, 1.7, 0];
const Teller = ({p, gesture, face = 'happy'}: {p: P; gesture: 'talk' | 'point' | 'shrug' | 'think' | 'show' | 'wave'; face?: 'happy' | 'shocked' | 'neutral'}) =>
  <Actor who="noa" at={NOA_AT} yaw={0} t={p.t} lead={1} gesture={gesture} face={face} mouthOpen={p.talk} />;
const Counter = ({t, children}: {t: number; children: React.ReactNode}) => <>
  <Eye pos={TELL_POS} look={TELL_LOOK} />
  <Day t={t} />
  {children}
  <Cart />
</>;

/** The snake of the rumour: a green cartoon snake that rises from behind the counter and sticks out its tongue. */
export function Snake({t, at}: {t: number; at: V}) {
  const n = 24;
  const spot = (i: number): V => {const u = i / (n - 1); return [Math.sin(u * 7 + t * 3) * .13 * (1 - u * .4), u * .78, Math.cos(u * 4) * .03];};
  const head = spot(n - 1), flick = Math.max(0, Math.sin(t * 7));
  return <group position={at}>
    {Array.from({length: n}, (_, i) => <mesh key={i} position={spot(i)} castShadow><sphereGeometry args={[.05 + .035 * Math.min(1, i / 8), 18, 14]} /><meshStandardMaterial color={i % 4 < 2 ? '#4E9A2E' : '#86C232'} roughness={.55} /></mesh>)}
    <group position={head}>
      <mesh position={[0, .07, .03]} scale={[1.15, .9, 1]} castShadow><sphereGeometry args={[.12, 24, 18]} /><meshStandardMaterial color="#5DAE35" roughness={.5} /></mesh>
      {[-.055, .055].map(x => <group key={x} position={[x, .11, .13]}>
        <mesh><sphereGeometry args={[.037, 16, 12]} /><meshStandardMaterial color="#fff" /></mesh>
        <mesh position={[0, 0, .031]}><sphereGeometry args={[.016, 12, 10]} /><meshStandardMaterial color="#111" /></mesh>
      </group>)}
      <Box at={[0, .025, .13 + flick * .06]} size={[.018, .008, .12]} color="#E2261C" />
    </group>
  </group>;
}
const LEFT: V = [-.38, .935, .42], RIGHT: V = [.38, .935, .42];

export function HookShot(p: P) {
  const snake = ramp(p.t, p.c('ahas') - .15, .45);
  return <Counter t={p.t}>
    <Teller p={p} gesture={p.t >= p.c('totoo') ? 'shrug' : 'point'} face={p.t >= p.c('ahas') - .2 ? 'shocked' : 'happy'} />
    <StickPlate at={[-.36, .935, .5]} />
    {snake > 0 && <Snake t={p.t} at={[.52, mix(.2, .95, snake), .34]} />}
  </Counter>;
}

/** Boyet at his cart; his mother pops in beside him when she is named. */
export function MeetShot(p: P) {
  const here = p.t >= p.c('nena') && p.t < p.c('siya') + .6;
  return <>
    <CartScene t={p.t} />
    {here && <group position={[-.64, .36, -.55]} scale={.7 + .13 * ramp(p.t, p.c('nena'), .3)}><NoaPanel svg={nenaSvg(poseFor('wave', 'front', 1, p.t))} /></group>}
  </>;
}

// ---------------------------------------------------------------- making them: close over the counter
const BOARD: V = [0, 3.35, 2.3], ON_BOARD: V = [0, 1.0, .22];
const Making = ({t, children}: {t: number; children: React.ReactNode}) => <>
  <Eye pos={BOARD} look={ON_BOARD} />
  <Day t={t} />
  <Cart />
  <BananaLeaf at={[0, .955, .25]} width={1.25} depth={.95} />
  {children}
</>;
const Fish = ({at, turn = 0}: {at: V; turn?: number}) => <group position={at} rotation={[0, turn, 0]}>
  <mesh scale={[.19, .045, .075]} castShadow><sphereGeometry args={[1, 28, 18]} /><meshStandardMaterial color="#8FA9BC" metalness={.35} roughness={.4} /></mesh>
  <mesh position={[0, .016, 0]} scale={[.16, .036, .05]}><sphereGeometry args={[1, 20, 14]} /><meshStandardMaterial color="#5F7C93" metalness={.3} roughness={.45} /></mesh>
  <mesh position={[-.22, 0, 0]} rotation={[Math.PI / 2, 0, -Math.PI / 2]} scale={[1, 1, .3]}><coneGeometry args={[.065, .1, 3]} /><meshStandardMaterial color="#6F8CA3" /></mesh>
  <mesh position={[.12, .036, .028]}><sphereGeometry args={[.016, 12, 10]} /><meshStandardMaterial color="#fff" /></mesh>
  <mesh position={[.122, .048, .032]}><sphereGeometry args={[.008, 10, 8]} /><meshStandardMaterial color="#111" /></mesh>
</group>;
const Bowl = ({at, r = .24}: {at: V; r?: number}) => <group position={at}>
  <Rod at={[0, .05, 0]} r={r * .72} top={r} h={.1} color="#EDE7DA" sides={40} />
  <mesh position={[0, .1, 0]} rotation={[-Math.PI / 2, 0, 0]}><torusGeometry args={[r, .013, 8, 40]} /><meshStandardMaterial color="#fff" /></mesh>
</group>;
const PASTE = '#E6D8C4';

/** Una: the fish is ground, then flour and seasoning go in. */
export function MinceShot(p: P) {
  const grind = ramp(p.t, p.c('giling') + .3, 1), flour = p.c('harina'), spice = p.c('pampalasa');
  return <Making t={p.t}>
    {[0, 1, 2].map(i => grind > (i + 1) / 3 - .05 ? null : <Fish key={i} at={[-.28 + i * .03, 1.03 + i * .005, .02 + i * .22]} turn={.25 - i * .2} />)}
    <Bowl at={[.2, .96, .24]} r={.27} />
    {grind > 0 && <group position={[.2, 1.06, .24]} scale={[1, .5 + grind * .5, 1]}>
      <mesh scale={[.22 * (.4 + .6 * grind), .06, .22 * (.4 + .6 * grind)]}><sphereGeometry args={[1, 28, 16]} /><meshStandardMaterial color={PASTE} roughness={.85} /></mesh>
    </group>}
    {p.t > flour && p.t < flour + 1 && Array.from({length: 90}, (_, i) => {const u = (p.t * 1.7 + i * .137) % 1, a = i * 2.4, r = .1 * ((i * 17) % 90) / 90;
      return <mesh key={i} position={[.2 + Math.cos(a) * r, 1.65 - u * .55, .24 + Math.sin(a) * r]}><boxGeometry args={[.018, .018, .018]} /><meshStandardMaterial color="#FFFDF6" /></mesh>;})}
    {p.t > flour + .6 && <Heap at={[.2, 1.1, .24]} r={.11} color="#FBF7EA" grain="#EDE5D0" />}
    {p.t > spice && Array.from({length: 40}, (_, i) => {const k = Math.min(1, (p.t - spice) * 1.8 - (i % 10) * .05), a = i * 2.4, r = .17 * Math.sqrt(i / 40);
      return k < 0 ? null : <mesh key={i} position={[.2 + Math.cos(a) * r, mix(1.6, 1.15 - r * .2, k), .24 + Math.sin(a) * r]}><boxGeometry args={[.014, .014, .014]} /><meshStandardMaterial color={['#2f2a25', '#E2542C', '#E8C23A'][i % 3]} /></mesh>;})}
    <group position={[-.32, .975, .64]}><Rod at={[0, .07, 0]} r={.07} top={.085} h={.14} color="#C9A66B" /><Heap at={[0, .14, 0]} r={.07} color="#FBF7EA" grain="#EDE5D0" /></group>
  </Making>;
}

/** Pangalawa: rolled into balls, then boiled. */
export function BoilShot(p: P) {
  const roll = p.c('bilog'), boil = p.c('kulo');
  const spots: V[] = Array.from({length: 9}, (_, i) => [.02 + (i % 3) * .15, 1.03, .06 + Math.floor(i / 3) * .17]);
  return <Making t={p.t}>
    <Bowl at={[-.36, .96, .2]} r={.23} />
    <mesh position={[-.36, 1.05, .2]} scale={[.19, .08, .19]}><sphereGeometry args={[1, 28, 16]} /><meshStandardMaterial color={PASTE} roughness={.85} /></mesh>
    {p.t < boil - .1 && spots.map((to, i) => {
      const k = ramp(p.t, roll + i * .1 - .3, .3);
      if (k <= 0) return null;
      const from: V = [-.36, 1.12, .2];
      return <mesh key={i} position={from.map((v, j) => mix(v, to[j], k) + (j === 1 ? Math.sin(Math.PI * k) * .25 : 0)) as V} castShadow><sphereGeometry args={[.062, 24, 18]} /><meshStandardMaterial color={PASTE} roughness={.8} /></mesh>;
    })}
    {p.t >= boil - .1 && <group position={[.22, .98, .24]}>
      <Rod at={[0, .07, 0]} r={.27} top={.3} h={.16} color="#9AA3AB" sides={40} />
      <mesh position={[0, .153, 0]} rotation={[-Math.PI / 2, 0, 0]}><circleGeometry args={[.28, 40]} /><meshStandardMaterial color="#BFE3EE" roughness={.15} /></mesh>
      {spots.map((_, i) => {const a = i * 2.4, r = .2 * Math.sqrt((i + .4) / 9);
        return <mesh key={i} position={[Math.cos(a) * r, .175 + Math.sin(p.t * 6 + i) * .012, Math.sin(a) * r]} castShadow><sphereGeometry args={[.062, 24, 18]} /><meshStandardMaterial color="#F2E9D8" roughness={.6} /></mesh>;})}
      {Array.from({length: 30}, (_, i) => {const u = (p.t * (1.4 + (i % 5) * .25) + i * .37) % 1, a = i * 2.39, r = .25 * (.3 + .7 * ((i * 29) % 30) / 30);
        return <mesh key={i} position={[Math.cos(a) * r, .16, Math.sin(a) * r]} scale={.004 + .022 * u}><sphereGeometry args={[1, 8, 6]} /><meshStandardMaterial color="#fff" transparent opacity={.7} roughness={.1} /></mesh>;})}
      <Puffs t={p.t} at={[0, .25, 0]} n={12} spread={.45} rise={.8} size={.24} strength={.4} />
    </group>}
  </Making>;
}

// ---------------------------------------------------------------- frying
const PAN: V = [-.38, .95, .34];
export const fryIsClose = (p: P) => p.t >= p.c('lumobo') - .35;
/** Close on the pan: pale balls swell and turn golden; the oil spits at "Ingat". */
function CloseFry(p: P) {
  const grow = ramp(p.t, p.c('lumobo'), .9), gold = ramp(p.t, p.c('lumobo') + .2, p.c('ginto') - p.c('lumobo'));
  const spit = p.t > p.c('ingat');
  return <group position={PAN}>
    <Rod at={[0, .03, 0]} r={.3} top={.38} h={.09} color="#2a2623" sides={48} />
    <mesh position={[0, .077, 0]} rotation={[-Math.PI / 2, 0, 0]}><torusGeometry args={[.38, .022, 10, 56]} /><meshStandardMaterial color="#5a534c" metalness={.5} roughness={.35} /></mesh>
    <mesh position={[0, .08, 0]} rotation={[-Math.PI / 2, 0, 0]}><circleGeometry args={[.36, 48]} /><meshStandardMaterial color="#E4B23A" roughness={.2} /></mesh>
    {Array.from({length: 12}, (_, i) => {
      const a = i * 2.4, d = .28 * Math.sqrt((i + .5) / 12), at: V = [Math.cos(a) * d, .115 + Math.sin(p.t * 4 + i * 1.7) * .009, Math.sin(a) * d], r = .052 + .018 * grow;
      return gold >= 1 ? <Ball key={i} at={at} r={r} seed={i} turn={p.t * .4 + i} glow={.05} />
        : <mesh key={i} position={at} castShadow><sphereGeometry args={[r, 28, 20]} /><meshStandardMaterial color={tint('#F2E6CC', '#BF8A1E', gold)} roughness={.55} /></mesh>;
    })}
    {Array.from({length: 40}, (_, i) => {
      const u = (p.t * (1.3 + (i % 5) * .25) + i * .37) % 1, a = i * 2.39 + 1, d = .33 * (.4 + .6 * ((i * 29) % 40) / 40);
      return <mesh key={i} position={[Math.cos(a) * d, .09, Math.sin(a) * d]} scale={.004 + .02 * u}><sphereGeometry args={[1, 8, 6]} /><meshStandardMaterial color="#FFE9A0" roughness={.15} transparent opacity={.85} /></mesh>;
    })}
    {spit && Array.from({length: 26}, (_, i) => {const u = (p.t * 1.9 + i * .213) % 1, a = i * 2.4, r = .1 + u * .35;
      return <mesh key={i} position={[Math.cos(a) * r, .1 + Math.sin(Math.PI * u) * (.2 + (i % 4) * .07), Math.sin(a) * r]}><sphereGeometry args={[.011, 8, 6]} /><meshStandardMaterial color="#FFD84D" emissive="#C98A10" /></mesh>;})}
    <Puffs t={p.t} at={[0, .2, 0]} n={12} spread={.5} rise={.7} size={.2} strength={spit ? .35 : .18} />
  </group>;
}
export function FryShot(p: P) {
  if (!fryIsClose(p)) return <CartScene t={p.t} />;
  return <>
    <Eye pos={[PAN[0], 2.45, 1.55]} look={[PAN[0], 1.0, PAN[2]]} />
    <Day t={p.t} />
    <Cart />
    <CloseFry {...p} />
  </>;
}

// ---------------------------------------------------------------- dipping in the three sauces
const DIPS: [string, number, string][] = [['matamis', -.4, '#7A3C0C'], ['maanghang', 0, '#B3261A'], ['suka', .4, '#E3CE86']];
export function DipShot(p: P) {
  const said = DIPS.map(([cue]) => p.c(cue));
  const which = p.t >= said[2] - .2 ? 2 : p.t >= said[1] - .2 ? 1 : 0;
  const inAt = said[which] - .15, down = Math.max(0, Math.sin(Math.PI * Math.min(1, Math.max(0, (p.t - inAt) / .8))));
  const x = DIPS[which][1], coated = p.t > said[0] + .25;
  const stickX = which ? mix(DIPS[which - 1][1], x, ramp(p.t, said[which] - .2, .25)) : mix(.1, x, ramp(p.t, p.c('tusok') + .6, .4));
  return <>
    <Eye pos={[0, 3.25, 2.55]} look={[0, 1.1, .3]} />
    <Day t={p.t} />
    <Cart />
    <BananaLeaf at={[0, .955, .3]} width={1.45} depth={.95} />
    {DIPS.map(([name, dx, color]) => <group key={name} position={[dx, .96, .42]}>
      <Bowl at={[0, 0, 0]} r={.17} />
      <mesh position={[0, .104, 0]} rotation={[-Math.PI / 2, 0, 0]}><circleGeometry args={[.16, 40]} /><meshStandardMaterial color={color} roughness={.15} /></mesh>
    </group>)}
    {/* the stick, held upright and dipped */}
    <group position={[stickX + .07, 1.42 - down * .24, .44]} rotation={[0, 0, 1.05]}>
      <BallStick at={[0, 0, 0]} scale={.92} seed={2} glow={.05} />
      {coated && [-.13, -.02].map(bx => <mesh key={bx} position={[bx, 0, 0]}><sphereGeometry args={[.066, 24, 16]} /><meshStandardMaterial color={DIPS[which][2]} transparent opacity={which === 2 ? .2 : .55} roughness={.1} /></mesh>)}
    </group>
  </>;
}

// ---------------------------------------------------------------- where it came from
export const Lantern = ({t, side}: {t: number; side: number}) => <group rotation={[0, 0, Math.sin(t * 2 + side) * .07]}>
  <Rod at={[0, .22, 0]} r={.008} h={.16} color="#5a3510" />
  <mesh scale={[1, .82, 1]}><sphereGeometry args={[.15, 28, 20]} /><meshStandardMaterial color="#D7261E" emissive="#7a100a" roughness={.5} /></mesh>
  {[.125, -.125].map(y => <Rod key={y} at={[0, y, 0]} r={.07} h={.035} color="#E9B82C" />)}
  {[0, 1, 2].map(i => <Rod key={i} at={[-.025 + i * .025, -.2, 0]} r={.006} h={.12} color="#E9B82C" />)}
</group>;
/** Chinese fish ball soup: white balls in clear broth. */
export const Soup = () => <group>
  <LeafPlate at={[0, 0, 0]} r={.27} />
  <Rod at={[0, .09, 0]} r={.15} top={.23} h={.13} color="#2E5E9E" sides={40} />
  <mesh position={[0, .157, 0]} rotation={[-Math.PI / 2, 0, 0]}><circleGeometry args={[.215, 40]} /><meshStandardMaterial color="#E8C877" roughness={.15} /></mesh>
  {Array.from({length: 6}, (_, i) => <mesh key={i} position={[Math.cos(i * 1.05) * .12, .175, Math.sin(i * 1.05) * .12]}><sphereGeometry args={[.055, 20, 14]} /><meshStandardMaterial color="#F7F2E4" roughness={.5} /></mesh>)}
  {Array.from({length: 12}, (_, i) => <Box key={i} at={[Math.cos(i * 2.4) * .08, .172, Math.sin(i * 2.4) * .08]} size={[.022, .006, .012]} color="#4E9A2E" turn={[0, i, 0]} />)}
</group>;
export function ChinaShot(p: P) {
  return <Counter t={p.t}>
    <Teller p={p} gesture={p.t >= p.c('tsino') ? 'show' : p.t >= p.c('china') ? 'point' : 'think'} face={p.t >= p.c('china') ? 'happy' : 'neutral'} />
    <Appear t={p.t} at={p.c('china') - .2} where={LEFT}><Soup /></Appear>
    <Appear t={p.t} at={p.c('china') - .2} where={[-.58, 2.05, .66]}><Lantern t={p.t} side={0} /></Appear>
    <Appear t={p.t} at={p.c('china')} where={[.58, 2.05, .66]}><Lantern t={p.t} side={2} /></Appear>
    <Appear t={p.t} at={p.c('asya') - .5} where={RIGHT}><StickPlate at={[0, 0, 0]} /></Appear>
  </Counter>;
}

/** The neighbours coming to buy at the cart. */
export function Neighbours(p: {t: number; jump: (n: number) => number}) {
  return <>
    <Actor who="bea" at={[-.78, -.2 + p.jump(0), 1.5]} yaw={0} t={p.t} lead={1} gesture="jump" face="happy" scale={.8} />
    <Actor who="rico" at={[.82, .02 + p.jump(1), 1.35]} yaw={0} t={p.t} lead={-1} gesture="point" face="happy" scale={.72} />
    <Actor who="liza" at={[-1.0, .02 + p.jump(2), .9]} yaw={0} t={p.t} lead={1} gesture="wave" face="happy" scale={.72} />
  </>;
}

export function RumorShot(p: P) {
  const snake = ramp(p.t, p.c('ahas') - .6, .5);
  return <Counter t={p.t}>
    <Teller p={p} gesture="think" face="neutral" />
    <StickPlate at={[-.36, .935, .5]} />
    {snake > 0 && <Snake t={p.t} at={[.52, mix(.2, .95, snake), .34]} />}
  </Counter>;
}
export function TruthShot(p: P) {
  const gone = ramp(p.t, p.c('walang'), .7);
  return <Counter t={p.t}>
    <Teller p={p} gesture={p.t >= p.c('vera') ? 'show' : 'point'} face="happy" />
    <StickPlate at={[-.36, .935, .5]} />
    {gone < 1 && <Snake t={p.t * .3} at={[.52, mix(.95, .1, gone), .34]} />}
    {gone >= 1 && <StickPlate at={[.38, .935, .45]} />}
  </Counter>;
}
export function MysteryShot(p: P) {
  return <Counter t={p.t}>
    <Teller p={p} gesture={p.t >= p.c('walang') ? 'shrug' : 'think'} face={p.t >= p.c('walang') ? 'shocked' : 'neutral'} />
    <StickPlate at={[-.34, .935, .5]} />
    <Jug at={[.5, .925, .55]} />
  </Counter>;
}
export function AskShot(p: P) {
  const happy = p.t >= p.c('comment');
  const said = (k: string) => p.t >= p.c(k) && p.t < p.c(k) + .8;
  const lit = [said('matamis') || said('halo'), said('maanghang') || said('halo'), false];
  return <>
    <Eye pos={STALL.pos} look={STALL.look} />
    <Day t={p.t} />
    <Actor who="liza" at={[-.55, .3, -.62]} yaw={0} t={p.t} lead={1} gesture={happy ? 'jump' : 'talk'} face="happy" />
    <Actor who="rico" at={[.57, .3, -.62]} yaw={0} t={p.t} lead={-1} gesture={happy ? 'jump' : 'think'} face="happy" />
    <group position={[-.2, 0, 0]}><Boyet t={p.t} /></group>
    <Actor who="noa" at={[.55, .36, -.12]} yaw={0} t={p.t} lead={-1} gesture={happy ? 'jump' : 'show'} face="happy" mouthOpen={p.talk} scale={.7} />
    <Cart />
    <Pan t={p.t} at={PAN} />
    {[['#8A4A12', 'MATAMIS'], ['#B3261A', 'MAANGHANG'], ['#D9C27A', 'SUKA']].map(([color, name], i) =>
      <group key={name} position={[-.02 + i * .22, .925 + (lit[i] ? .12 : 0), i === 1 ? .89 : .86]}><Sauce at={[0, 0, 0]} color={color} name={name} /></group>)}
    <StickPlate at={[.4, .935, .26]} />
  </>;
}
