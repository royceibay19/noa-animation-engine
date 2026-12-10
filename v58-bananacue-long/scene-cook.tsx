// Aling Nena cooks banana cue step by step: pick the saba, peel, fry, add brown sugar, skewer.
import React from 'react';
import {Color} from 'three';
import {Sky} from '../v58-phase7/stick/StickScene';
import {Box, Rod, Ground, Puffs, ramp, mix} from '../v58-bananacue/kit.tsx';
import type {V} from '../v58-bananacue/kit.tsx';
import {BananaCue, Saba, Shine} from '../v58-bananacue/banana.tsx';
import {Pop, Title, Tag} from '../v58-bananacue/overlays.tsx';
import type {P} from '../v58-bananacue-stick/scenes.ts';
import {Actor, Lens, shot} from '../v58-bananacue-stick/actor.tsx';
import {camAt, around, SWING} from '../v58-bananacue-stick/cast.ts';

const tint = (a: string, b: string, k: number) => '#' + new Color(a).lerp(new Color(b), k).getHexString();
const PAN: V = [-.1, 1.03, .45];

function Pan({t, liquid, bubble, busy}: {t: number; liquid: string; bubble: string; busy: number}) {
  return <group position={PAN}>
    <Rod at={[0, 0, 0]} r={.5} top={.58} h={.12} color="#26221f" sides={48} />
    <mesh position={[0, .062, 0]} rotation={[-Math.PI / 2, 0, 0]}><torusGeometry args={[.58, .035, 10, 56]} /><meshStandardMaterial color="#4a443f" metalness={.7} roughness={.35} /></mesh>
    <mesh position={[0, .064, 0]} rotation={[-Math.PI / 2, 0, 0]}><circleGeometry args={[.54, 48]} /><meshPhysicalMaterial color={liquid} roughness={.38} clearcoat={.35} clearcoatRoughness={.2} envMapIntensity={.18} emissive={liquid} emissiveIntensity={.18} /></mesh>
    <Box at={[-.82, .04, 0]} size={[.5, .06, .1]} color="#1a1614" />
    {busy > 0 && Array.from({length: 40}, (_, i) => {
      const u = (t * (1.1 + (i % 5) * .23) + i * .37) % 1, a = i * 2.39, d = .5 * (.35 + .65 * (((i * 29) % 40) / 40));
      return <mesh key={i} position={[Math.cos(a) * d, .074, Math.sin(a) * d]} scale={(.008 + .032 * u) * busy}><sphereGeometry args={[1, 10, 8]} /><meshPhysicalMaterial color={bubble} roughness={.12} clearcoat={.6} envMapIntensity={.3} transparent opacity={.85} /></mesh>;
    })}
  </group>;
}

/** A saba still in its skin: short, plump, yellow with a green tip. */
function Unpeeled({at, turn = 0}: {at: V; turn?: number}) {
  return <group position={at} rotation={[0, turn, 0]}>
    <mesh rotation={[0, 0, Math.PI / 2]} scale={[1, 1, .9]} castShadow><capsuleGeometry args={[.085, .24, 8, 6]} /><meshStandardMaterial color="#D9A404" roughness={.55} flatShading /></mesh>
    <Rod at={[.22, 0, 0]} r={.025} h={.08} color="#6f7d22" turn={[0, 0, Math.PI / 2]} />
    <Rod at={[-.215, 0, 0]} r={.018} h={.04} color="#4a3510" turn={[0, 0, Math.PI / 2]} />
  </group>;
}

function Kitchen({t}: {t: number}) {
  return <>
    <Sky color="#F3B766" /><Shine />
    <hemisphereLight args={['#fff0d6', '#6a4424', .45]} />
    <directionalLight position={[-2.5, 4, 2.5]} intensity={.9} color="#ffe3b5" castShadow />
    <Ground color="#9a6b43" />
    <Box at={[0, 2, -2.2]} size={[8, 4.4, .1]} color="#C98B52" />
    <Box at={[0, 3.05, -2.05]} size={[3.6, .55, .12]} color="#B23A2E" />
    {[1.75, 2.45].map(y => <group key={y}><Box at={[0, y, -2.05]} size={[3.4, .08, .3]} color="#5b3318" />
      {[-1.4, -.95, .95, 1.4].map((x, i) => <Rod key={x} at={[x, y + .2, -2.05]} r={.13} h={.3} color={['#C0392B', '#E9A52F', '#2E9E8F', '#D9C8A0'][(i + Math.round(y)) % 4]} />)}</group>)}
    <Box at={[0, .86, .25]} size={[3.3, .12, 1.6]} color="#9a6a3d" />
    {[-1.45, 1.45].map(x => <Box key={x} at={[x, .4, .25]} size={[.14, .8, 1.4]} color="#6d4422" />)}
    {Array.from({length: 12}, (_, i) => {const a = i / 12 * Math.PI * 2, h = .09 + .04 * Math.sin(t * 21 + i * 3);
      return <mesh key={i} position={[PAN[0] + Math.cos(a) * .5, .96, PAN[2] + Math.sin(a) * .4]}><coneGeometry args={[.035, h, 8]} /><meshBasicMaterial color={i % 2 ? '#4aa3ff' : '#ffb02e'} /></mesh>;})}
  </>;
}

export function CookWorld({t, d, c, talk}: P) {
  const peel = c('peel'), fry = c('fry'), sugar = c('sugar'), melt = c('melt'), glossy = c('glossy'), skew = c('skewer'), hot = c('hot'), saba = c('saba');
  const inPan = t >= fry, lifted = t >= skew - .3;
  const sweet = ramp(t, sugar + .5, 2.2), coat = ramp(t, melt + .4, 2.4), stirring = t > melt + .3 && t < glossy;
  const liquid = tint(tint('#E8B93C', '#8f4208', sweet), '#6b2a03', ramp(t, glossy - 1, 2)), bubble = tint('#ffe08a', '#c0640f', sweet);
  const cam = camAt(t, [
    shot(0, [0, 2.5, 5.4], [0, 1.55, -.3]), shot(saba - .4, [0, 2.45, 5], [0, 1.55, -.3]),
    shot(saba + .5, [.85, 3.05, 1.75], [.85, .95, .5]), shot(peel - .2, [.85, 2.9, 1.65], [.85, .95, .5]),
    shot(fry - .35, [.8, 2.8, 1.7], [.82, .95, .5]), shot(fry + .4, [0, 3, 4.3], [-.1, 1.38, .1]),
    shot(sugar - .3, [-.15, 2.95, 3.8], [-.1, 1.3, .2]), shot(sugar + .6, [-.1, 3, 2.6], [-.1, 1.1, .45]),
    shot(glossy, [-.1, 2.7, 2.3], [-.1, 1.1, .45]), shot(skew, [.15, 2.45, 3.1], [.15, 1.25, .35]),
    shot(hot - .3, [.2, 2.4, 3.5], [.2, 1.45, 0]), around(hot + .6, [.2, 1.65, -.3], SWING * .5, 4.2, 2.35), around(d, [.2, 1.65, -.3], SWING * .5, 3.9, 2.3)]);
  const stir = stirring ? Math.sin(t * 5) : 0;
  const raw = '#E3B945', fried = tint(raw, '#C9770A', ramp(t, fry + .6, Math.max(.5, c('gold') - fry)));   // turns golden in the oil
  return <>
    <Lens cam={cam} />
    <Kitchen t={t} />
    <Actor who="nena" at={[-.6, .3, -.75]} yaw={cam.yaw} t={t} lead={1} gesture={t >= hot ? 'shrug' : t < saba ? 'talk' : inPan ? 'give' : 'show'} face="happy" />
    <Actor who="noa" at={[.75, .3, -.85]} yaw={cam.yaw} t={t} lead={-1} gesture={t >= hot ? 'shrug' : t > sugar && t < glossy ? 'think' : 'point'}
      face={t >= hot ? 'shocked' : t < saba ? 'happy' : 'neutral'} mouthOpen={talk} />
    <Pan t={t} liquid={liquid} bubble={bubble} busy={inPan ? ramp(t, fry, .5) : 0} />
    {/* the cutting board with the bananas still in their skins */}
    <Box at={[.85, .94, .55]} size={[.85, .05, .75]} color="#A9743A" />
    {[0, 1, 2, 3].map(i => {
      const at: V = [.74 + (i % 2) * .2, 1.05 + (i > 1 ? .03 : 0), .33 + i * .15], turn = .25 - i * .12;
      if (t >= fry + i * .22) return null;                       // it is in the pan now
      return t >= peel + .35 + i * .25 ? <Saba key={i} at={at} turn={[i, turn, 0]} scale={.36} seed={i + 1} coat={0} plain={raw} /> : <Unpeeled key={i} at={at} turn={turn} />;
    })}
    {/* the peels left behind */}
    {t >= peel + .6 && [0, 1, 2].map(i => <Box key={i} at={[.55 + i * .13, .975, .78 - i * .05]} size={[.3, .02, .07]} color="#D4AC1C" turn={[0, i * .9, 0]} />)}
    {/* in the pan: peeled, then golden, then glazed */}
    {inPan && [0, 1, 2, 3].map(i => {
      if (lifted && i < 2) return null;
      const drop = ramp(t, fry + i * .22, .35), turn = stirring ? t * 2 + i * 2 : i;
      return <Saba key={i} at={[PAN[0] - .22 + (i % 2) * .42 + stir * .05, mix(1.9, 1.14, drop), PAN[2] - .18 + Math.floor(i / 2) * .36]}
        turn={[turn, .55 - i * .3, 0]} scale={.44} seed={i + 1} coat={coat} plain={fried} />;
    })}
    {/* a wooden spoon going round */}
    {stirring && <group position={[PAN[0] + Math.cos(t * 5) * .3, 1.2, PAN[2] + Math.sin(t * 5) * .22]} rotation={[.5, 0, -.8]}>
      <Rod at={[0, .35, 0]} r={.025} h={.8} color="#B8813F" /><Box at={[0, -.07, 0]} size={[.14, .16, .03]} color="#B8813F" />
    </group>}
    {/* brown sugar sprinkling in */}
    {t > sugar + .2 && t < sugar + 2.6 && <>
      <group position={[PAN[0] + .3, 1.95, PAN[2] - .1]} rotation={[0, 0, 1.9]}><Rod at={[0, 0, 0]} r={.13} top={.19} h={.18} color="#8a5a2e" /></group>
      {Array.from({length: 90}, (_, i) => {const u = (t * 1.5 + i * .137) % 1, a = i * 2.4, r = .34 * ((i * 17) % 90) / 90;
        return <mesh key={i} position={[PAN[0] + .12 * (1 - u) + Math.cos(a) * r * u, 1.9 - u * .78, PAN[2] + Math.sin(a) * r * u]} rotation={[i, i * 2, 0]}><boxGeometry args={[.025, .025, .025]} /><meshStandardMaterial color={i % 3 ? '#9A5414' : '#C98326'} /></mesh>;})}
    </>}
    {/* two finished sticks, lifted out onto the tray */}
    {lifted && <>
      <Box at={[.85, .98, .55]} size={[.95, .03, .75]} color="#C9CDD1" />
      {[0, 1].map(i => {const u = ramp(t, skew - .3 + i * .5, .7);
        return <group key={i} position={[mix(PAN[0], .85, u), 1.1 + Math.sin(Math.PI * u) * .55, mix(PAN[2], .4 + i * .3, u)]} rotation={[0, -.2, 0]}><BananaCue scale={.36} seed={i + 2} /></group>;})}
    </>}
    <Puffs t={t} at={[PAN[0], 1.2, PAN[2] - .1]} n={14} spread={.7} rise={1.1} size={.32} strength={inPan ? (t >= hot ? .55 : .24) : 0} />
  </>;
}

export function CookTop({t, c}: P) {
  const step = (n: number, text: string, from: number, until: number) =>
    <Pop t={t} at={from} until={until} top={80}><Tag size={25}>{`${n}. ${text}`}</Tag></Pop>;
  return <>
    <Pop t={t} at={.2} until={c('saba') - .1} top={90}><Title size={50}>{'PAANO\nLUTUIN?'}</Title></Pop>
    {step(1, 'PUMILI NG SABA', c('saba'), c('peel') - .05)}
    <Pop t={t} at={c('firm')} until={c('peel') - .05} top={150}><Title size={34}>{'HINOG PERO\nMATIGAS PA'}</Title></Pop>
    {step(2, 'BALATAN AT IPRITO', c('peel'), c('sugar') - .05)}
    <Pop t={t} at={c('gold') - .1} until={c('sugar') - .05} top={150}><Title size={34}>MEDYO GINTO</Title></Pop>
    {step(3, 'LAGYAN NG\nBROWN SUGAR', c('sugar'), c('glossy') - .05)}
    <Pop t={t} at={c('coat') - .4} until={c('glossy') - .05} top={185}><Title size={34}>{'HALUIN NANG\nDAHAN-DAHAN'}</Title></Pop>
    {step(4, 'HANGUIN AT TUHUGIN', c('glossy'), c('hot') - .05)}
    <Pop t={t} at={c('hot')} top={95}><Title size={56} color="#fff">{'INGAT!\nMAINIT!'}</Title></Pop>
  </>;
}
