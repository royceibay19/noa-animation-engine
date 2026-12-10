// Scenes 2 to 4: the cane field before the Spanish, muscovado making, then the American-era mill and market.
// These are illustrations of the periods, not records of real events.
import React from 'react';
import {DoubleSide} from 'three';
import {Light, Sky} from '../v58-phase7/stick/StickScene';
import {Box, Rod, Ground, Heap, Puffs, ramp} from '../v58-bananacue/kit.tsx';
import {Pop, Tag, Title, Illustration, Grain} from '../v58-bananacue/overlays.tsx';
import type {P} from './scenes.ts';
import {Actor, Lens, shot} from './actor.tsx';
import {camAt, around, SWING} from './cast.ts';
import type {Hands} from './actor.tsx';
import {BlueSky, SkyThings} from '../v58-phase7/stick/SceneryView';

const Roof = ({at, w, d, color = '#B98B45'}: {at: [number, number, number]; w: number; d: number; color?: string}) =>
  <group position={at}>{[-1, 1].map(s => <Box key={s} at={[s * w * .24, 0, 0]} size={[w * .55, .1, d]} turn={[0, 0, -s * .42]} color={color} />)}</group>;

function Cane({x, z, t, i, h = 2.1}: {x: number; z: number; t: number; i: number; h?: number}) {
  const sway = Math.sin(t * 1.7 + x * 2 + z) * .06;
  return <group position={[x, 0, z]} rotation={[0, i, sway]}>
    <Rod at={[0, h / 2, 0]} r={.035} h={h} color={i % 3 ? '#93AE34' : '#B5A63A'} sides={8} />
    {[.25, .5, .75].map(u => <Rod key={u} at={[0, h * u, 0]} r={.044} h={.03} color="#6d7d22" sides={8} />)}
    {[0, 1, 2, 3, 4].map(k => <group key={k} position={[0, h * (.82 + k * .045), 0]} rotation={[0, k * 1.9, (k % 2 ? 1 : -1) * (.75 + Math.sin(t * 2.3 + i + k) * .09)]}>
      <mesh position={[0, .34, 0]} scale={[.07, .42, 1]}><circleGeometry args={[1, 12]} /><meshStandardMaterial color={k % 2 ? '#5DA832' : '#7CBF3C'} side={DoubleSide} /></mesh>
    </group>)}
  </group>;
}
const FIELD = Array.from({length: 150}, (_, i) => ({i, x: ((i * 61) % 150) / 150 * 11 - 5.5, z: -1.1 - ((i * 97) % 150) / 150 * 5.5, h: 1.5 + ((i * 13) % 7) / 10}))
  .filter(p => !(Math.abs(p.x) < .75 && p.z > -3.2));

/** A bolo in whichever hand is working. */
const bolo = (facing: 1 | -1) => (h: Hands) => {
  const p = facing > 0 ? h.R : h.L;
  return `<g transform="translate(${p.x},${p.y}) scale(${facing},1)"><path d="M-6 4 L26 -26" stroke="#5b3a1c" stroke-width="16" stroke-linecap="round"/><path d="M22 -24 L76 -94 Q100 -110 94 -76 L44 -10 Z" fill="#C3CDD6" stroke="#1C1818" stroke-width="5" stroke-linejoin="round"/></g>`;
};
/** A piece of cane, from the hand to the mouth. */
const chewing = (facing: 1 | -1) => (h: Hands) => {
  const p = facing > 0 ? h.R : h.L;
  return `<path d="M${p.x} ${p.y} L${h.mouth.x} ${h.mouth.y}" stroke="#1C1818" stroke-width="26" stroke-linecap="round"/><path d="M${p.x} ${p.y} L${h.mouth.x} ${h.mouth.y}" stroke="#A9C445" stroke-width="16" stroke-linecap="round"/><circle cx="${p.x}" cy="${p.y}" r="15" fill="#BA7A4E" stroke="#1C1818" stroke-width="6"/>`;
};

export function FieldWorld({t, d, c, talk}: P) {
  const swing = (n: number) => Math.sin(t * 6 + n) > 0 ? 'show' as const : 'give' as const;
  const points = t > c('tubo') - .5;
  const cam = camAt(t, [shot(0, [0, 4.4, 9.5], [0, 1.5, -3]), shot(2.6, [-.2, 2, 6.4], [0, 1.2, -.8]), shot(c('tubo') - .5, [-.2, 1.65, 4.8], [-.15, 1.2, .1]),
    shot(c('tubo') + .35, [-.2, 1.65, 4.7], [-.15, 1.2, .1]), around(c('tubo') + 1.25, [-.8, 1.62, -1], SWING, 4.6, 1.95), around(d, [-.8, 1.62, -1], SWING, 4.3, 1.9)]);
  return <>
    <Lens cam={cam} />
    <BlueSky /><SkyThings t={t} /><Light time="sunny" x={0} z={0} />
    <Ground color="#86A845" />
    <Box at={[0, .005, -1]} size={[1.5, .01, 12]} color="#C69C66" />
    {[[-9, 5, -26, '#4f8a5b'], [3, 7.5, -32, '#5f9a76'], [12, 4.5, -24, '#487f52']].map(([x, h, z, color], i) =>
      <mesh key={i} position={[x as number, (h as number) / 2 - .4, z as number]}><coneGeometry args={[(h as number) * 1.35, h as number, 40]} /><meshStandardMaterial color={color as string} /></mesh>)}
    {[[-2.6, -8.5], [2.4, -10]].map(([x, z]) => <group key={x} position={[x, 0, z]}>
      {[-.7, .7].map(px => [-.5, .5].map(pz => <Rod key={`${px}${pz}`} at={[px, .35, pz]} r={.07} h={.7} color="#6d4a24" />))}
      <Box at={[0, 1.2, 0]} size={[1.7, 1, 1.3]} color="#C9A460" /><Box at={[0, 1.05, .66]} size={[.4, .65, .02]} color="#4a3118" /><Roof at={[0, 2.05, 0]} w={2.1} d={1.7} />
    </group>)}
    {FIELD.map(p => <Cane key={p.i} x={p.x} z={p.z} t={t} i={p.i} h={p.h} />)}
    <Actor who="man" at={[-.8, 0, -1]} yaw={cam.yaw} t={t} side={1} gesture={swing(0)} face="happy" hat extra={bolo(1)} />
    <Actor who="woman" at={[.95, 0, -1.9]} yaw={cam.yaw} t={t} side={-1} gesture={swing(2.4)} hat extra={bolo(-1)} />
    <Actor who="child" at={[.8, 0, .1]} yaw={cam.yaw} t={t} side={-1} gesture="think" face="happy" mouthOpen={.2 + .3 * Math.abs(Math.sin(t * 8))} extra={chewing(-1)} />
    <Actor who="noa" at={[-.5, 0, .85]} yaw={cam.yaw} t={t} walk={{from: [-2, 1.4], start: 1}} gesture={points ? 'point' : 'talk'} face={points ? 'happy' : 'neutral'} mouthOpen={talk} />
    <Puffs t={t} at={[0, .3, .5]} n={18} spread={3} rise={1.6} size={.06} color="#fff6c2" strength={.9} speed={.12} />
  </>;
}
export function FieldTop({t, c}: P) {
  return <>
    <Pop t={t} at={.4} top={85}><Tag size={26}>{'BAGO DUMATING\nANG MGA ESPANYOL'}</Tag></Pop>
    <Pop t={t} at={c('tubo')} top={205}><Title size={64}>TUBO</Title></Pop>
    <Illustration />
  </>;
}

function Carabao({t}: {t: number}) {
  const bob = Math.abs(Math.sin(t * 4)) * .03;
  return <group position={[0, bob, 0]}>
    <mesh position={[0, .68, 0]} scale={[.58, .36, .3]} castShadow><sphereGeometry args={[1, 28, 20]} /><meshStandardMaterial color="#55504c" /></mesh>
    {[[-.34, -.16], [-.34, .16], [.34, -.16], [.34, .16]].map(([x, z], i) => <Rod key={i} at={[x + Math.sin(t * 4 + i * 1.7) * .06, .24, z]} r={.065} h={.5} color="#47423f" />)}
    <mesh position={[.66, .82, 0]} scale={[.22, .19, .18]} castShadow><sphereGeometry args={[1, 24, 16]} /><meshStandardMaterial color="#55504c" /></mesh>
    <mesh position={[.83, .76, 0]} scale={[.1, .1, .12]}><sphereGeometry args={[1, 16, 12]} /><meshStandardMaterial color="#8a7f78" /></mesh>
    {[-1, 1].map(s => <group key={s}><mesh position={[.6, .98, s * .2]} rotation={[Math.PI / 2, 0, s > 0 ? 0 : Math.PI]}><torusGeometry args={[.19, .03, 8, 24, Math.PI * .75]} /><meshStandardMaterial color="#D9CDB4" /></mesh>
      <mesh position={[.8, .88, s * .1]}><sphereGeometry args={[.025, 10, 8]} /><meshBasicMaterial color="#0d0b0a" /></mesh></group>)}
    <Rod at={[-.62, .6, 0]} r={.022} h={.4} color="#3a3634" turn={[0, 0, -.45]} />
  </group>;
}
function Mill({t}: {t: number}) {
  const spin = t * 1.6;
  return <group>
    <Box at={[0, .2, 0]} size={[1.25, .2, .8]} color="#6d4422" />
    {[-1, 1].map(s => <group key={s} position={[s * .27, .78, 0]} rotation={[0, s * spin, 0]}>
      <Rod at={[0, 0, 0]} r={.26} h={.95} color="#B27B42" />
      {Array.from({length: 8}, (_, i) => <Box key={i} at={[Math.cos(i * .785) * .26, 0, Math.sin(i * .785) * .26]} size={[.035, .93, .035]} color="#6d4422" />)}
    </group>)}
    {[-.62, .62].map(x => <Box key={x} at={[x, .8, 0]} size={[.12, 1.4, .16]} color="#7c4f28" />)}
    <Box at={[0, 1.52, 0]} size={[1.45, .14, .2]} color="#7c4f28" />
    <group position={[0, 1.66, 0]} rotation={[0, Math.sin(t * .35) * .3 - 2.3, 0]}><Box at={[.85, 0, 0]} size={[1.8, .09, .11]} color="#8a5a2e" /></group>
    {/* a cane stalk being drawn in */}
    <Rod at={[0, .82, .75 - ((t * .35) % .55)]} r={.04} h={.95} color="#93AE34" turn={[Math.PI / 2, 0, 0]} sides={10} />
    <Box at={[0, .34, .45]} size={[.5, .08, .35]} color="#5b3318" /><Box at={[0, .39, .45]} size={[.4, .02, .27]} color="#C9B24A" />
  </group>;
}
function Cauldron({t}: {t: number}) {
  return <group>
    {Array.from({length: 9}, (_, i) => <mesh key={i} position={[Math.cos(i * .7) * .62, .14, Math.sin(i * .7) * .55]} scale={.17}><dodecahedronGeometry args={[1, 0]} /><meshStandardMaterial color="#7d7268" /></mesh>)}
    {[-.28, -.08, .12, .3, 0].map((x, i) => <mesh key={i} position={[x, .17 + (i === 4 ? .08 : 0), .5]}><coneGeometry args={[.08, .26 + .08 * Math.sin(t * 17 + i * 2.1), 10]} /><meshBasicMaterial color={i % 2 ? '#ffd02e' : '#ff6a13'} /></mesh>)}
    <pointLight position={[0, .5, .8]} color="#ff8a2a" intensity={3 + Math.sin(t * 13)} distance={4} />
    <mesh position={[0, .86, 0]} castShadow><sphereGeometry args={[.62, 40, 20, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2]} /><meshStandardMaterial color="#2b2624" metalness={.6} roughness={.45} side={DoubleSide} /></mesh>
    <mesh position={[0, .86, 0]} rotation={[-Math.PI / 2, 0, 0]}><torusGeometry args={[.62, .045, 10, 48]} /><meshStandardMaterial color="#453d38" metalness={.6} /></mesh>
    <mesh position={[0, .82, 0]} rotation={[-Math.PI / 2, 0, 0]}><circleGeometry args={[.59, 40]} /><meshStandardMaterial color="#B5660F" roughness={.2} /></mesh>
    {Array.from({length: 18}, (_, i) => {const u = (t * 1.5 + i * .31) % 1; return <mesh key={i} position={[Math.cos(i * 2.4) * .45 * ((i % 6) / 6 + .2), .83, Math.sin(i * 2.4) * .45 * ((i % 6) / 6 + .2)]} scale={.05 * u}><sphereGeometry args={[1, 10, 8]} /><meshStandardMaterial color="#e39a2c" roughness={.15} /></mesh>;})}
    <Rod at={[Math.cos(t * 2.4) * .22, 1.15, Math.sin(t * 2.4) * .18]} r={.028} h={.85} color="#8a5a2e" turn={[0, 0, .3]} />
    <Puffs t={t} at={[0, .95, 0]} n={18} spread={.75} rise={1.5} size={.5} strength={.45} />
  </group>;
}

export function MuscovadoWorld({t, d, c, talk}: P) {
  const look = c('muscovado');
  const cam = camAt(t, [shot(0, [-3.1, 2.1, 5.4], [-2.35, .95, -.3]), shot(1.5, [-1.9, 2, 5.2], [-2.25, .95, -.3]), shot(2.2, [.3, 2.1, 4.4], [.4, 1, -.3]),
    around(look - 1, [.65, 1.1, -.6], -SWING, 3.5, 1.9), shot(look - .1, [2.45, 2.15, 4.3], [2.45, 1.5, 0]), shot(d, [2.5, 2.05, 3.7], [2.52, 1.58, 0])]);
  return <>
    <Lens cam={cam} />
    <Sky color="#FFD79A" /><Light time="sunny" x={0} z={0} />
    <Ground color="#A9764A" />
    {/* open shed with a thatched roof */}
    {[-3.6, -1.1, 1.2, 3.7].map(x => <Rod key={x} at={[x, 1.5, -1.7]} r={.09} h={3} color="#6d4422" />)}
    <Box at={[0, 3, -1.6]} size={[8.4, .35, 1.2]} color="#B98B45" />
    <Box at={[0, 1.1, -2.5]} size={[9, 1.1, .08]} color="#8f6636" />
    <group position={[-2.2, 0, 0]}><Mill t={t} /></group>
    <group position={[-3.15 + t * .13, 0, .55]} scale={.72}><Carabao t={t} /></group>
    <Cauldron t={t} />
    <Actor who="man" at={[.85, 0, -.75]} yaw={cam.yaw} t={t} side={-1} gesture={Math.sin(t * 4.8) > 0 ? 'give' : 'show'} shirt="#A9763F" hat />
    {/* the finished sugar, on a table */}
    <Box at={[2.5, .74, .1]} size={[1.5, .1, .8]} color="#8a5a2e" />
    {[-.65, .65].map(x => <Box key={x} at={[2.5 + x, .36, .1]} size={[.1, .72, .6]} color="#6d4422" />)}
    <Heap at={[2.22, .79, .18]} r={.36} color="#9A5414" grain="#E0A04A" />
    {[0, 1, 2].map(i => <mesh key={i} position={[2.78 + i * .17, .87, .3 - (i % 2) * .2]} scale={[1, .7, 1]}><sphereGeometry args={[.1, 20, 12, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2]} /><meshStandardMaterial color="#7a4a1e" side={DoubleSide} /></mesh>)}
    <Actor who="noa" at={[2.75, .1, -.45]} yaw={cam.yaw} t={t} lead={1} gesture="show" face={t > look + .3 ? 'happy' : 'neutral'} mouthOpen={talk}
      extra={h => `<g transform="translate(${h.R.x},${h.R.y - 8})"><path d="M-40 -4 Q0 -48 40 -4 Z" fill="#9A5414" stroke="#1C1818" stroke-width="5"/><path d="M-46 -4 H46 Q36 28 0 28 Q-36 28 -46 -4 Z" fill="#C9A06A" stroke="#1C1818" stroke-width="5"/></g>`} />
  </>;
}
export function MuscovadoTop({t, c}: P) {
  return <>
    <Pop t={t} at={.4} top={85}><Tag size={22}>PANAHON NG MGA ESPANYOL</Tag></Pop>
    <Pop t={t} at={c('muscovado') - .05} top={160}><Title size={54}>MUSCOVADO</Title></Pop>
    <Illustration />
  </>;
}

function Gear({at, r, speed, t, color}: {at: [number, number, number]; r: number; speed: number; t: number; color: string}) {
  const teeth = Math.round(r * 20);
  return <group position={at} rotation={[0, 0, t * speed]}>
    <Rod at={[0, 0, 0]} r={r} h={.14} color={color} turn={[Math.PI / 2, 0, 0]} sides={40} />
    {Array.from({length: teeth}, (_, i) => {const a = i / teeth * Math.PI * 2; return <Box key={i} at={[Math.cos(a) * (r + .05), Math.sin(a) * (r + .05), 0]} size={[.14, .1, .13]} turn={[0, 0, a]} color={color} />;})}
    <Rod at={[0, 0, .08]} r={r * .22} h={.08} color="#2d2a28" turn={[Math.PI / 2, 0, 0]} />
    {[0, 1, 2].map(i => <Box key={i} at={[0, 0, .08]} size={[r * 1.7, .08, .03]} turn={[0, 0, i * Math.PI / 3]} color="#3b3531" />)}
  </group>;
}
function Sack({at, sugar, grain}: {at: [number, number, number]; sugar?: string; grain?: string}) {
  return <group position={at}>
    <Rod at={[0, .19, 0]} r={.22} top={.25} h={.38} color="#C7A56C" sides={16} />
    <mesh position={[0, .38, 0]} rotation={[-Math.PI / 2, 0, 0]}><torusGeometry args={[.25, .03, 8, 24]} /><meshStandardMaterial color="#b08d55" /></mesh>
    {sugar && <Heap at={[0, .37, 0]} r={.23} color={sugar} grain={grain!} />}
  </group>;
}
/** When we leave the mill for the market. */
const marketAt = (c: P['c']) => c('merkado') - .2;

export function AmericanWorld({t, d, c, talk}: P) {
  const m = marketAt(c);
  const mill = camAt(t, [shot(0, [.5, 2.2, 6.6], [0, 1.6, -1]), shot(m, [-.2, 1.8, 5.7], [0, 1.3, -1])]);
  if (t < m) return <>
    <Lens cam={mill} />
    <Sky color="#D9CBB0" /><Light time="day" x={0} z={0} />
    <Ground color="#9c8a72" />
    <Box at={[0, 1.9, -2.6]} size={[8, 3.8, .2]} color="#9C5A3C" />
    {[-2.4, -.8, .8, 2.4].map(x => <group key={x}><Box at={[x, 2.6, -2.48]} size={[.7, .9, .06]} color="#3a2b22" /><Box at={[x, 2.6, -2.44]} size={[.04, .9, .02]} color="#c9b48e" /><Box at={[x, 2.6, -2.44]} size={[.7, .04, .02]} color="#c9b48e" /></group>)}
    {[-1.6, 1.7].map(x => <group key={x}><Rod at={[x, 4.3, -3.2]} r={.22} h={1.6} color="#7d4630" /><Puffs t={t} at={[x, 5, -3.1]} n={12} spread={.7} rise={1.6} size={.8} color="#6e6862" strength={.6} /></group>)}
    <Gear at={[-.55, 1.55, -1.8]} r={.7} speed={1.1} t={t} color="#6b6560" />
    <Gear at={[.52, 1.02, -1.75]} r={.43} speed={-1.8} t={t} color="#8a6a45" />
    <Gear at={[.95, 1.85, -1.85]} r={.3} speed={2.5} t={t} color="#5b5550" />
    <Rod at={[.2, 2.3, -1.75]} r={.025} h={1.9} color="#2d2420" turn={[0, 0, 1.25]} />
    <Box at={[0, .55, -.35]} size={[5, .12, .55]} color="#4a423c" />
    {Array.from({length: 11}, (_, i) => <Rod key={i} at={[-2.5 + i * .5, .47, -.35]} r={.08} h={.62} color="#7d7570" turn={[Math.PI / 2, 0, 0]} />)}
    {[0, 1, 2, 3, 4].map(i => <Sack key={i} at={[((t * .55 + i * .9) % 4.5) - 2.25, .6, -.35]} />)}
    <Actor who="man" at={[-.6, 0, .3]} yaw={mill.yaw} t={t} walk={{from: [-1.8, .3], start: 0, speed: 1}} gesture="point" shirt="#E8DEC8" hat />
    <Actor who="noa" at={[.55, 0, .35]} yaw={mill.yaw} t={t} lead={-1} gesture="point" face="shocked" mouthOpen={talk} />
  </>;
  const cam = camAt(t, [shot(m, [.15, 2.5, 5.8], [0, 1.55, -.2]), shot(m + .9, [-.1, 2.3, 5], [-.2, 1.5, -.2]), around(m + 2, [-.72, 1.5, -.25], SWING, 3.8, 2), around(d, [-.72, 1.5, -.25], SWING, 3.5, 1.95)]);
  return <>
    <Lens cam={cam} />
    <Sky color="#E6D5B4" /><Light time="day" x={0} z={0} />
    <Ground color="#b39c7a" />
    {/* stone-and-wood shop row with shell-pane windows */}
    <Box at={[0, 1.7, -3]} size={[8, 3.4, .2]} color="#C9B596" />
    {[-2.2, -.75, .75, 2.2].map(x => <group key={x}><Box at={[x, 2.45, -2.88]} size={[1.1, .8, .05]} color="#5d4630" />{[0, 1, 2].map(i => <Box key={i} at={[x - .34 + i * .34, 2.45, -2.84]} size={[.26, .66, .02]} color="#EFE3C4" />)}<Box at={[x, .7, -2.88]} size={[.75, 1.4, .05]} color="#6b4f33" /></group>)}
    <Roof at={[0, 2.75, -.7]} w={2.8} d={.7} color="#A8865A" />
    {[-1.3, 1.3].map(x => <Rod key={x} at={[x, 1.35, -.7]} r={.05} h={2.7} color="#6d4422" />)}
    <Box at={[0, .72, .25]} size={[2.3, .12, .8]} color="#8a6038" />
    <Box at={[0, .34, .55]} size={[2.2, .64, .08]} color="#6d4a2a" />
    <Sack at={[-.28, .78, .27]} sugar="#9A5414" grain="#E0A04A" />
    <Sack at={[.45, .78, .27]} sugar="#F1E8D2" grain="#ffffff" />
    <Actor who="woman" at={[.65, 0, -.55]} yaw={cam.yaw} t={t} side={-1} gesture="give" face="happy" shirt="#F4EEDF" />
    <Actor who="lola" at={[-1.5, 0, -1.7]} yaw={cam.yaw} t={t} walk={{from: [-3, -1.7], start: m, speed: .5}} shirt="#D8CDB4" />
    <Actor who="man" at={[1.5, 0, -1.9]} yaw={cam.yaw} t={t} walk={{from: [3, -1.9], start: m, speed: .5}} shirt="#B9A889" hat />
    <Actor who="noa" at={[-.72, .08, -.25]} yaw={cam.yaw} t={t} side={1} gesture={t > c('mura') ? 'talk' : 'point'} face={t > c('mura') ? 'happy' : 'neutral'} mouthOpen={talk} />
  </>;
}
export function AmericanTop({t, c}: P) {
  const m = marketAt(c);
  return <>
    <Pop t={t} at={.3} top={85}><Tag size={22}>PANAHON NG MGA AMERIKANO</Tag></Pop>
    <Pop t={t} at={m + .5} top={165}><Title size={40}>{'MUSCOVADO,\nTINATANGKILIK PA RIN'}</Title></Pop>
    <Grain frame={Math.round(t * 30)} />
    <Illustration />
  </>;
}
