// Scene 6: a golden-hour street today. Noa buys a banana cue and takes a bite.
import React from 'react';
import {Light, Sky} from '../v58-phase7/stick/StickScene';
import {Barangay} from '../v58-phase7/stick/BarangaySet';
import {SPOTS, PEOPLE_IN} from '../v58-phase7/stick/barangay.ts';
import {Box, Rod, Puffs, ramp, skewer} from '../v58-bananacue/kit.tsx';
import {BananaCue, Shine} from '../v58-bananacue/banana.tsx';
import {Pop, Title, Tag} from '../v58-bananacue/overlays.tsx';
import type {P} from './scenes.ts';
import {Actor, Lens, shot} from './actor.tsx';
import {camAt, around, SWING} from './cast.ts';
import type {Hands} from './actor.tsx';
import {SkyThings, Traffic} from '../v58-phase7/stick/SceneryView';

const HIDE = Object.values(PEOPLE_IN).flat().map(r => r.who);
const coin = (h: Hands) => `<circle cx="${h.R.x + 6}" cy="${h.R.y - 14}" r="24" fill="#F2C230" stroke="#1C1818" stroke-width="6"/><text x="${h.R.x + 6}" y="${h.R.y - 4}" text-anchor="middle" font-family="Arial" font-weight="900" font-size="28" fill="#6b4a05">₱</text>`;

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

export function StreetWorld({t, d, c, talk}: P) {
  const {buy, bite} = steps(c), end = c('kasaysayan');
  const eating = t >= bite - .25 && t < bite + 1.1, bitten = t >= bite + .15, left = bitten ? 1 : 2;
  const holding = (h: Hands) => eating ? skewer(h.R.x, h.R.y, h.mouth.x + 12, h.mouth.y - 4, left) : skewer(h.R.x, h.R.y, h.R.x + 18, h.R.y - 140, left);
  const x = SPOTS.palengke.x;
  const noa: [number, number, number] = [-.48, 0, .6];
  // she stands side-on to the vendor; for the bite the camera comes round to her front
  const cam = camAt(t, [shot(0, [0, 2.4, 7], [0, 1.35, 0]), shot(buy - .3, [.05, 1.75, 4.9], [0, 1.2, .2]), shot(buy + 1, [-.2, 1.7, 4.2], [-.2, 1.25, .45]),
    shot(bite - 1, [-.3, 1.7, 3.9], [-.4, 1.4, .55]), around(bite - .1, [-.48, 1.5, .6], SWING, 3.2, 1.75), around(bite + .25, [-.48, 1.58, .6], SWING, 2.7, 1.75),
    around(end - .5, [-.48, 1.55, .6], SWING, 3, 1.75), shot(d, [0, 2.5, 6.4], [0, 1.45, 0])]);
  return <>
    <Lens cam={cam} />
    <Sky color="#FFB866" /><Light time="evening" x={0} z={0} /><Shine /><SkyThings t={t} />
    <group position={[-x, 0, 0]}><Barangay t={t} camX={x} hide={HIDE} /></group>
    <Traffic t={t} farOnly />
    <Actor who="nena" at={[.75, 0, -.3]} yaw={cam.yaw} t={t} side={-1} gesture={t < buy + .4 ? 'give' : 'talk'} face="happy" />
    <Cart t={t} />
    <Actor who="bea" at={[1.25, 0, -1.15]} yaw={cam.yaw} t={t} walk={{from: [2.8, -1.15], start: .4, speed: .7}} face="happy" />
    <Actor who="jun" at={[-2.5, 0, -1.2]} yaw={cam.yaw} t={t} walk={{from: [-3.2, -1.4], start: buy, speed: .5}} face="happy" />
    <Actor who="noa" at={noa} yaw={cam.yaw} t={t} side={1} gesture={t < buy ? 'give' : eating ? 'think' : 'show'}
      face={t >= bite + .5 ? 'happy' : 'neutral'} extra={t < buy ? coin : holding}
      mouthOpen={eating ? (t < bite + .15 ? .95 : .15 + .3 * Math.abs(Math.sin(t * 13))) : talk} />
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
