// Two looks for the fish ball video: Boyet selling at his cart, and the fish balls up close.
import React from 'react';
import {Sky, Camera} from '../v58-phase7/stick/StickScene';
import {Rod, Puffs} from '../v58-bananacue/kit.tsx';
import {Shine} from '../v58-bananacue/banana.tsx';
import {Day} from '../v58-turon/scenes.tsx';
import {STALL} from '../v58-turon/arm.ts';
import {Boyet, Arm} from './boyet.tsx';
import {rig} from './arms.ts';
import {NoaPanel} from '../v58-phase7/stick/StickScene';
import {poseFor} from '../v58-phase7/stick/acting.ts';
import {boyetSvg} from './boyet.tsx';
import {HIM, SIZE} from './arms.ts';
import {Cart, Jug, Pan, Sauce, StickPlate, BallStick, Ball, BananaLeaf} from './fishball.tsx';

export function CartScene({t}: {t: number}) {
  return <>
    <Camera pos={STALL.pos} look={STALL.look} fov={38} />
    <Day t={t} />
    <Boyet t={t} />
    <Cart />
    <Pan t={t} at={[-.38, .95, .34]} />
    <StickPlate at={[.4, .935, .26]} />
    <Jug at={[.66, .925, .62]} />
    <Sauce at={[-.02, .925, .86]} color="#8A4A12" name="MATAMIS" />
    <Sauce at={[.2, .925, .89]} color="#B3261A" name="MAANGHANG" />
    <Sauce at={[.42, .925, .86]} color="#D9C27A" name="SUKA" />
    <Puffs t={t} at={[-.38, 1.15, .34]} n={10} spread={.4} rise={.6} size={.2} strength={.2} />
  </>;
}
export function CartArms({t}: {t: number}) {
  const [left, right] = rig(t);
  return <><Arm {...left} hold="strainer" /><Arm {...right} hold="stick" /></>;
}

/** The whole cart seen from a step back, with Boyet waving behind it. */
export function FullCart({t, gesture = 'wave'}: {t: number; gesture?: 'wave' | 'show' | 'jump'}) {
  return <>
    <Camera pos={[1.1 - Math.min(t, 6) * .12, 2.45, 6.3]} look={[0, 1.38, .2]} fov={38} />
    <Day t={t} />
    <group position={HIM} scale={SIZE}><NoaPanel svg={boyetSvg(poseFor(gesture, 'front', 1, t))} /></group>
    <Cart />
    <Pan t={t} at={[-.38, .95, .34]} />
    <StickPlate at={[.4, .935, .26]} />
    <Jug at={[.66, .925, .62]} />
    <Sauce at={[-.02, .925, .86]} color="#8A4A12" name="MATAMIS" />
    <Sauce at={[.2, .925, .89]} color="#B3261A" name="MAANGHANG" />
    <Sauce at={[.42, .925, .86]} color="#D9C27A" name="SUKA" />
  </>;
}

export function BallsScene({t}: {t: number}) {
  const dip = (x: number, z: number, color: string) => <group position={[x, 0, z]}>
    <Rod at={[0, .06, 0]} r={.22} top={.28} h={.2} color="#EDE7DA" sides={40} />
    <mesh position={[0, .165, 0]} rotation={[-Math.PI / 2, 0, 0]}><circleGeometry args={[.255, 40]} /><meshStandardMaterial color={color} roughness={.15} /></mesh>
  </group>;
  return <>
    <Camera pos={[.1 + Math.sin(t * .5) * .15, 3.35, 3.5]} look={[0, .2, 0]} fov={38} />
    <Sky color="#4a2c16" /><Shine />
    <hemisphereLight args={['#fff6e6', '#6a4a2a', .04]} />
    <directionalLight position={[-2.5, 4.5, 2]} intensity={.28} color="#fff1d6" castShadow />
    <mesh position={[0, -.1, 0]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow><planeGeometry args={[40, 40]} /><meshStandardMaterial color="#6b3f1f" roughness={.9} /></mesh>
    <BananaLeaf at={[0, -.06, .15]} turn={-.8} width={4.2} depth={2.2} />
    {[0, 1, 2].map(i => <BallStick key={i} at={[-.2 + i * .12, .17, -.35 + i * .42]} turn={.75} scale={2.1} seed={i} glow={0} />)}
    {dip(-.78, .75, '#7A3C0C')}{dip(-.45, -1.0, '#A61F14')}
    {[[.72, -.35], [.9, -.1], [.62, -.12]].map(([x, z], i) => <Ball key={i} at={[x, .07, z]} r={.135} seed={i + 1} glow={0} />)}
    <Puffs t={t} at={[-.1, .4, 0]} n={10} spread={.7} rise={.8} size={.35} strength={.16} />
  </>;
}
