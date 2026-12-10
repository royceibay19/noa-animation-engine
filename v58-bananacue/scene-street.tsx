// Scene 6: a golden-hour street today. Noa buys a banana cue and takes a bite.
import React from 'react';
import {Light, Sky, NoaPanel} from '../v58-phase7/stick/StickScene';
import {Barangay} from '../v58-phase7/stick/BarangaySet';
import {SPOTS, PEOPLE_IN} from '../v58-phase7/stick/barangay.ts';
import {noaSvg, NOA_DESIGN, PEOPLE} from '../v58-phase7/stick/noa.ts';
import {NOA_SCALE} from '../v58-phase7/stick/motion.ts';
import {Box, Rod, Move, Noa, Puffs, ramp, skewer} from './kit.tsx';
import {BananaCue, Shine} from './banana.tsx';
import {Pop, Title, Tag} from './overlays.tsx';
import type {P} from './scenes.ts';

const HIDE = Object.values(PEOPLE_IN).flat().map(r => r.who);
const COIN = '<circle cx="342" cy="262" r="24" fill="#F2C230" stroke="#1C1818" stroke-width="6"/><text x="342" y="272" text-anchor="middle" font-family="Arial" font-weight="900" font-size="28" fill="#6b4a05">₱</text>';

function Cart({t}: {t: number}) {
  return <group position={[.55, 0, .35]}>
    <Box at={[0, .72, 0]} size={[1, .1, .62]} color="#C9CDD1" />
    <Box at={[0, .45, 0]} size={[.92, .45, .55]} color="#1F7A5C" />
    <Box at={[0, .45, .285]} size={[.72, .24, .01]} color="#FFE14D" />
    {[-.4, .4].map(x => <Rod key={x} at={[x, .17, .3]} r={.17} h={.08} color="#222" turn={[Math.PI / 2, 0, 0]} />)}
    {[0, 1, 2, 3].map(i => <BananaCue key={i} at={[-.18 + (i % 2) * .04, .835, -.2 + i * .13]} turn={[0, -.15, 0]} scale={.26} seed={i + 1} />)}
    <Rod at={[.3, .81, .02]} r={.15} top={.2} h={.08} color="#2c2724" />
    <mesh position={[.3, .852, .02]} rotation={[-Math.PI / 2, 0, 0]}><circleGeometry args={[.18, 28]} /><meshStandardMaterial color="#B4620F" roughness={.15} /></mesh>
    <Puffs t={t} at={[.3, .9, .02]} n={10} spread={.25} rise={.7} size={.22} strength={.35} />
    <Rod at={[.44, 1.6, -.28]} r={.02} h={1.7} color="#555" />
    <mesh position={[.44, 2.5, -.28]} castShadow><coneGeometry args={[.72, .34, 8]} /><meshStandardMaterial color="#E4572E" flatShading /></mesh>
  </group>;
}

/** The moments of the scene: paying, getting the stick, the bite. */
const steps = (c: P['c']) => ({buy: c('tiyak') + 1.4, bite: c('kagat')});

export function StreetWorld({t, d, c}: P) {
  const {buy, bite} = steps(c), end = c('kasaysayan');
  const eating = t >= bite - .25 && t < bite + 1.1, bitten = t >= bite + .15;
  const hand = eating ? {x: 318, y: 214} : {x: 318, y: 275};
  const extra = t < buy ? COIN : eating ? skewer(hand.x, hand.y, 236, 178, bitten ? 1 : 2) : skewer(hand.x, hand.y, 338, 132, bitten ? 1 : 2);
  const chewing = t > bite + .15 && t < bite + 1.1;
  const x = SPOTS.palengke.x;
  const vendor = noaSvg({design: NOA_DESIGN, who: 'nena', view: 'front', face: 'happy', prop: null});
  return <>
    <Move t={t} keys={[[0, [0, 2.4, 7], [0, 1.35, 0]], [buy - .3, [.05, 1.75, 4.9], [0, 1.2, .2]], [buy + 1, [-.25, 1.7, 4], [-.2, 1.25, .45]], [bite - .15, [-.45, 1.75, 3.7], [-.45, 1.5, .55]],
      [bite + .2, [-.45, 1.78, 3.1], [-.45, 1.62, .55]], [end - .5, [-.45, 1.76, 3.35], [-.45, 1.6, .55]], [d, [0, 2.5, 6.4], [0, 1.45, 0]]]} />
    <Sky color="#FFB866" /><Light time="evening" x={0} z={0} /><Shine />
    <group position={[-x, 0, 0]}><Barangay t={t} camX={x} hide={HIDE} /></group>
    <group position={[.72, 0, -.3]} scale={NOA_SCALE * PEOPLE.nena.size}><NoaPanel svg={vendor} /></group>
    <Cart t={t} />
    <Noa at={[-.48, 0, .6]} t={t} emotion={t >= bite + .5 ? 'happy' : 'curious'} viewYaw={t < buy ? .55 : 0}
      handPose={t < buy ? {x: 325, y: 270} : hand} extra={extra}
      speaking={eating && !(t > bite + .7)} mouthOpen={t < bite + .15 ? .95 : chewing ? .15 + .3 * Math.abs(Math.sin(t * 13)) : .1} />
  </>;
}
export function StreetTop({t, c}: P) {
  const {bite} = steps(c);
  return <>
    <Pop t={t} at={c('tiyak') + .2} until={c('cue') - .2} top={90}><Tag size={21}>{'Sa ilang bahagi ng Batangas noong 1970s,\ntinawag itong “sundot-saging”'}</Tag></Pop>
    <Pop t={t} at={bite + .15} until={bite + 1} top={170}><Title size={74} color="#fff">KRUNCH!</Title></Pop>
    <Pop t={t} at={c('kasaysayan') - .1} top={60}><Title size={46}>{'BAWAT KAGAT,\nMAY KASAYSAYAN.'}</Title></Pop>
    {t >= bite + .15 && <div style={{position: 'absolute', inset: 0, background: 'radial-gradient(circle at 50% 42%, rgba(255,220,130,.35), transparent 60%)', opacity: ramp(t, bite + .15, .8)}} />}
  </>;
}
