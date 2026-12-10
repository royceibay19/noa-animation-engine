// Scene 1 (the frying pan, then Noa wondering) and scene 5 (white sugar beside brown sugar).
import React from 'react';
import {Color} from 'three';
import {Light, Sky} from '../v58-phase7/stick/StickScene';
import {Box, Rod, Ground, Heap, Puffs, ramp, mix, skewer} from '../v58-bananacue/kit.tsx';
import {BananaCue, Saba, Board, Shine} from '../v58-bananacue/banana.tsx';
import {Pop, Title, Tag, Magnifier} from '../v58-bananacue/overlays.tsx';
import type {P} from './scenes.ts';
import {Actor, Lens, shot} from './actor.tsx';
import {camAt, around, SWING} from './cast.ts';
import type {Hands} from './actor.tsx';

/** A jar of white sugar in one hand, a banana cue in the other. */
const weighing = (h: Hands) => `<g transform="translate(${h.L.x},${h.L.y - 22})"><rect x="-44" y="-40" width="88" height="100" rx="16" fill="#DFF1FF" stroke="#1C1818" stroke-width="6"/><rect x="-36" y="-10" width="72" height="62" rx="10" fill="#fff"/><rect x="-48" y="-58" width="96" height="22" rx="8" fill="#D64541" stroke="#1C1818" stroke-width="6"/><text y="28" text-anchor="middle" font-family="Arial" font-weight="900" font-size="26" fill="#1C1818">PUTI</text></g>`
  + skewer(h.R.x, h.R.y, h.R.x + 14, h.R.y - 140);

function Bubbles({t, at, r, color, n = 46}: {t: number; at: [number, number, number]; r: number; color: string; n?: number}) {
  return <group position={at}>{Array.from({length: n}, (_, i) => {
    const u = (t * (1.1 + (i % 5) * .23) + i * .37) % 1, a = i * 2.39, d = r * (.35 + .65 * (((i * 29) % n) / n));
    return <mesh key={i} position={[Math.cos(a) * d, .008, Math.sin(a) * d]} scale={.008 + .038 * u * (1 - Math.max(0, u - .85) * 6)}>
      <sphereGeometry args={[1, 12, 8]} /><meshPhysicalMaterial color={color} roughness={.12} clearcoat={.6} envMapIntensity={.3} transparent opacity={.85} /></mesh>;
  })}</group>;
}
function Pan({t, at, radius, liquid, bubble}: {t: number; at: [number, number, number]; radius: number; liquid: string; bubble: string}) {
  return <group position={at}>
    <Rod at={[0, 0, 0]} r={radius * .86} top={radius} h={.12} color="#26221f" sides={48} />
    <mesh position={[0, .062, 0]} rotation={[-Math.PI / 2, 0, 0]}><torusGeometry args={[radius, .035, 10, 56]} /><meshStandardMaterial color="#4a443f" metalness={.7} roughness={.35} /></mesh>
    <mesh position={[0, .064, 0]} rotation={[-Math.PI / 2, 0, 0]}><circleGeometry args={[radius - .04, 48]} /><meshPhysicalMaterial color={liquid} roughness={.38} clearcoat={.35} clearcoatRoughness={.2} envMapIntensity={.18} emissive={liquid} emissiveIntensity={.22} /></mesh>
    <Box at={[radius + .24, .04, 0]} size={[.5, .06, .1]} color="#1a1614" />
    <Bubbles t={t} at={[0, .066, 0]} r={radius - .08} color={bubble} />
  </group>;
}

export function HookWorld({t, d, c, talk}: P) {
  const wide = c('puti') - 1.6, lifted = ramp(t, .7, .9);
  const cam = camAt(t, [shot(0, [.25, 2.85, 1.9], [0, 1.02, .42]), shot(1.7, [-.3, 2.5, 2.2], [0, 1.15, .35]), shot(wide + .5, [0, 2.15, 4.7], [0, 1.66, -.4]),
    shot(c('puti') - .3, [0, 2.05, 4.4], [-.05, 1.7, -.6]), around(d, [-.05, 1.72, -.7], -SWING * .7, 3.8, 2)]);
  return <>
    <Lens cam={cam} />
    <Sky color="#4a2410" /><Shine />
    <hemisphereLight args={['#ffe2bd', '#3a2010', .35]} />
    <directionalLight position={[-2.5, 4, 2]} intensity={1.1} color="#ffd9a0" castShadow />
    <pointLight position={[1, 1.9, 1.2]} color="#ffa94d" intensity={1.2} distance={4} />
    <Ground color="#5a3a24" />
    {/* kitchen wall with shelves */}
    <Box at={[0, 2, -2.2]} size={[7, 4.4, .1]} color="#8a5230" />
    {[1.75, 2.55].map(y => <group key={y}><Box at={[0, y, -2.05]} size={[3.4, .08, .3]} color="#5b3318" />
      {[-1.3, -.85, .8, 1.25].map((x, i) => <Rod key={x} at={[x, y + .2, -2.05]} r={.13} h={.3} color={['#C0392B', '#E9A52F', '#2E9E8F', '#D9C8A0'][(i + Math.round(y)) % 4]} />)}</group>)}
    <Box at={[0, .86, .15]} size={[2.8, .12, 1.5]} color="#9a6a3d" />
    {[-1.25, 1.25].map(x => <Box key={x} at={[x, .4, .15]} size={[.14, .8, 1.3]} color="#6d4422" />)}
    {/* the stove flame */}
    {Array.from({length: 12}, (_, i) => {const a = i / 12 * Math.PI * 2, h = .09 + .04 * Math.sin(t * 21 + i * 3);
      return <mesh key={i} position={[Math.cos(a) * .5, .96, .45 + Math.sin(a) * .4]}><coneGeometry args={[.035, h, 8]} /><meshBasicMaterial color={i % 2 ? '#4aa3ff' : '#ffb02e'} /></mesh>;})}
    <Pan t={t} at={[0, 1.03, .45]} radius={.58} liquid="#9a4a06" bubble="#e08a1c" />
    <Saba at={[-.2, 1.15, .3]} turn={[Math.sin(t * 3) * .12, .5, 0]} scale={.52} seed={1} />
    <Saba at={[.2, 1.15, .52]} turn={[Math.sin(t * 3 + 2) * .12, .3, 0]} scale={.52} seed={3} />
    <Saba at={[-.12, 1.15, .72]} turn={[Math.sin(t * 3 + 4) * .12, .1, 0]} scale={.5} seed={4} />
    <Puffs t={t} at={[0, 1.2, .35]} n={16} spread={.7} rise={1.1} size={.35} strength={.28} />
    {/* a finished stick is lifted out, dripping */}
    {t > .7 && t < wide && <group position={[.05, 1.15 + lifted * .45, .65]} rotation={[0, 0, .25 * lifted]}>
      <BananaCue scale={.5} seed={5} />
      {[0, 1, 2].map(i => {const u = (t * 1.4 + i * .33) % 1; return <mesh key={i} position={[-.18 + i * .22, -.1 - u * .3, .02]} scale={[.018, .03 + u * .02, .018]}><sphereGeometry args={[1, 10, 8]} /><meshPhysicalMaterial color="#8a3c04" roughness={.1} clearcoat={1} /></mesh>;})}
    </group>}
    {t >= wide && <Actor who="noa" at={[0, .3, -.8]} yaw={cam.yaw} t={t} gesture="shrug" face={t > c('puti') ? 'worried' : 'neutral'} mouthOpen={talk} extra={weighing} />}
  </>;
}
export function HookTop({t, c}: P) {
  return <>
    <Pop t={t} at={.15} top={105}><Title>{'BAKIT BROWN\nSUGAR?'}</Title></Pop>
    <Pop t={t} at={c('puti')} top={215}><div style={{transform: 'translateX(165px) rotate(14deg)'}}><Title size={110} color="#fff">?</Title></div></Pop>
  </>;
}

const tint = (a: string, b: string, k: number) => '#' + new Color(a).lerp(new Color(b), k).getHexString();
function Bowl({x, color, grain}: {x: number; color: string; grain: string}) {
  return <group position={[x, 0, 0]}>
    <Rod at={[0, .13, 0]} r={.32} top={.46} h={.22} color="#8a5a2e" sides={40} />
    <mesh position={[0, .245, 0]} rotation={[-Math.PI / 2, 0, 0]}><torusGeometry args={[.445, .025, 10, 48]} /><meshStandardMaterial color="#a8713c" /></mesh>
    <Heap at={[0, .22, 0]} r={.41} color={color} grain={grain} />
  </group>;
}
/** When the comparison moves from the bowls to the pans, and then to the bananas. */
const steps = (c: P['c']) => ({pans: c('molasses') + 1.5, coat: c('lasa') - .25});

export function SugarsWorld({t, d, c, talk}: P) {
  const {pans, coat} = steps(c), cooked = ramp(t, pans + .15, 1.2);
  return <>
    <Lens cam={camAt(t, t < pans
      ? [shot(0, [0, 3.4, 4.3], [0, .1, 0]), shot(c('molasses') - .1, [0, 3.2, 3.9], [.05, .1, 0]), shot(pans, [.35, 2.7, 3.2], [.35, .1, 0])]
      : [shot(pans, [0, 3.7, 4.2], [0, 0, 0]), shot(coat, [0, 3.5, 4], [0, 0, 0]), shot(coat + .6, [.42, 2.3, 2.3], [.48, .1, 0]), shot(d, [.46, 2.05, 2.05], [.5, .15, 0])])} />
    <Sky color="#F6C877" /><Shine />
    <hemisphereLight args={['#fff3dd', '#8a6438', .45]} />
    <directionalLight position={[-3, 5, 2]} intensity={1.2} color="#ffe9c4" castShadow />
    <Board at={[0, -.1, 0]} width={2.6} depth={2} />
    <Ground color="#e9b565" y={-.2} />
    {t < pans && <Actor who="noa" at={[0, -.75, -1.25]} yaw={0} t={t} gesture={t > c('molasses') - .4 ? 'point' : 'talk'} face="happy" mouthOpen={talk} scale={.9} />}
    {t < pans ? <>
      <Bowl x={-.52} color="#FBF8F0" grain="#dfe6ee" />
      <Bowl x={.52} color="#9A5414" grain="#d9963f" />
    </> : <>
      <Pan t={t} at={[-.55, .05, 0]} radius={.46} liquid={tint('#FBF8F0', '#E39420', cooked)} bubble={tint('#ffffff', '#f0a93a', cooked)} />
      <Pan t={t} at={[.55, .05, 0]} radius={.46} liquid={tint('#9A5414', '#5c2102', cooked)} bubble={tint('#c07a2c', '#8f3c06', cooked)} />
      {t >= coat && [0, 1].map(i => {const drop = ramp(t, coat + i * .15, .35), wet = ramp(t, coat + .35 + i * .15, .8);
        return <Saba key={i} at={[.45 + i * .2, mix(1.2, .2, drop), -.12 + i * .25]} turn={[wet * 4 + i, .35 - i * .5, 0]} scale={.5} seed={i + 1} coat={wet} />;})}
      <Puffs t={t} at={[.55, .25, 0]} n={14} spread={.6} rise={1} size={.38} strength={ramp(t, c('aroma') - .3) * .55} />
      <Puffs t={t} at={[-.55, .2, 0]} n={8} spread={.4} rise={.7} size={.28} strength={cooked * .25} />
    </>}
  </>;
}
export function SugarsTop({t, c}: P) {
  const {pans, coat} = steps(c);
  return <>
    {t < pans && <>
      <Pop t={t} at={.25} until={c('molasses') + .1} top={555}><div style={{display: 'flex', gap: 60}}><Tag>PUTING ASUKAL</Tag><Tag back="#7a3a08" color="#fff">BROWN SUGAR</Tag></div></Pop>
      <Magnifier t={t} at={c('molasses') - .1} until={pans} />
      <Pop t={t} at={c('molasses')} until={pans} top={120}><Title>MOLASSES</Title></Pop>
    </>}
    <Pop t={t} at={pans + .35} until={coat + .1} top={150}><Tag size={26}>{'Pareho silang\nnagka-caramel'}</Tag></Pop>
    {([['KULAY', 'kulay'], ['LASA', 'lasa'], ['AROMA', 'aroma']] as const).map(([word, cue], i) =>
      <div key={word} style={{position: 'absolute', left: 25 + i * 168, top: 62, width: 154, height: 60}}>
        <Pop t={t} at={c(cue) - .05} top={0}><Tag back="#FFE14D">{word}</Tag></Pop></div>)}
  </>;
}
