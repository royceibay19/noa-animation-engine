// The three places of the champorado video: a kitchen on a rainy morning, a market in old Mexico, a galleon at sea.
import React from 'react';
import {RB, Cy, Orb, Ring} from '../props/base.tsx';
import type {V} from '../props/base.tsx';
import {Glow} from '../set.tsx';

/** A window with rain running down outside. */
export function RainWindow({at, t, w = 1.3, h = 1.2}: {at: V; t: number; w?: number; h?: number}) {
  return <group position={at}>
    <mesh><planeGeometry args={[w, h]} /><meshBasicMaterial color="#3A5A8C" /></mesh>
    {Array.from({length: 70}, (_, i) => {const x = ((i * .618) % 1 - .5) * (w - .08), y = h / 2 - ((i * .377 + t * (1.1 + (i % 4) * .2)) % 1) * (h - .14);
      return <mesh key={i} position={[x, y - .05, .006]} rotation={[0, 0, .12]}><planeGeometry args={[.01, .11]} /><meshBasicMaterial color="#D8E8FF" transparent opacity={.75} /></mesh>;})}
    {[-w / 2, 0, w / 2].map(x => <RB key={x} at={[x, 0, .02]} size={[.07, h + .07, .05]} color="#7A4A24" />)}
    {[-h / 2, 0, h / 2].map(y => <RB key={y} at={[0, y, .02]} size={[w + .14, .07, .05]} color="#7A4A24" />)}
  </group>;
}
/** A home kitchen while it pours outside: plank wall, the window, a warm hanging lamp, a clay pot and a long table. */
export function RainyKitchen({t}: {t: number}) {
  return <>
    <mesh rotation={[-Math.PI / 2, 0, 0]} receiveShadow><planeGeometry args={[40, 40]} /><meshStandardMaterial color="#8A6A4A" roughness={.8} /></mesh>
    <RB at={[0, 2.5, -1.45]} size={[7, 5, .1]} color="#5E7A8E" line={0} />
    {Array.from({length: 15}, (_, i) => <RB key={i} at={[-3.5 + i * .5, 2.5, -1.39]} size={[.018, 5, .006]} r={.002} color="#3E586C" line={0} />)}
    <RainWindow at={[0, 2.15, -1.33]} t={t} w={1.7} h={1.25} />
    <Cy at={[.62, 3.3, -.3]} r={.008} h={1.1} color="#2A2420" line={0} />
    <Cy at={[.62, 2.72, -.3]} r={.2} top={.07} h={.16} color="#E8A23A" />
    <Orb at={[.62, 2.62, -.3]} r={.07} color="#FFF2B0" glow="#FFD060" />
    <Glow at={[.62, 2.5, -.1]} size={2.4} color="#FFB84A" strength={.4} />
    <RB at={[-1.35, 1.75, -1.2]} size={[.85, .06, .3]} color="#7A4A24" />
    {[-1.62, -1.38, -1.12].map((x, i) => <Cy key={x} at={[x, 1.9, -1.2]} r={.08} top={.09} h={.2} color={['#E8E4DA', '#D8583A', '#3FA886'][i]} />)}
  </>;
}
/** The kitchen table; its top is at .78. */
export function Table({at = [0, 0, .25]}: {at?: V}) {
  return <group position={at}>
    <RB at={[0, .74, 0]} size={[2.3, .08, .8]} color="#B87A3E" />
    {[-1.05, 1.05].map(x => [-.32, .32].map(z => <RB key={`${x}${z}`} at={[x, .36, z]} size={[.09, .72, .09]} color="#7A4A24" />))}
  </group>;
}
/** A string of paper flags, the kind cut for a fiesta. */
function Picado({y, z}: {y: number; z: number}) {
  const colors = ['#E4463A', '#F6C440', '#2FA58A', '#C4467A', '#3A7AC8'];
  return <>{Array.from({length: 17}, (_, i) => {const x = -2.4 + i * .3, drop = Math.sin((i / 16) * Math.PI) * -.22;
    return <RB key={i} at={[x, y + drop, z]} size={[.22, .26, .01]} r={.004} turn={[0, 0, Math.sin(i) * .08]} color={colors[i % 5]} line={.004} />;})}</>;
}
function Cactus({at, s = 1}: {at: V; s?: number}) {
  const green = '#3F9A4A';
  return <group position={at} scale={s}>
    <Cy at={[0, .55, 0]} r={.14} h={1.1} color={green} /><Orb at={[0, 1.1, 0]} r={.14} color={green} />
    {[-1, 1].map(k => <group key={k}><Cy at={[k * .24, .55 + k * .1, 0]} r={.08} h={.24} turn={[0, 0, Math.PI / 2]} color={green} />
      <Cy at={[k * .34, .73 + k * .1, 0]} r={.08} h={.36} color={green} /><Orb at={[k * .34, .91 + k * .1, 0]} r={.08} color={green} /></group>)}
  </group>;
}
/** An adobe house with round roof beams, a doorway and two windows. */
function Adobe({at, w = 1.4, h = 1.8, color}: {at: V; w?: number; h?: number; color: string}) {
  return <group position={at}>
    <RB at={[0, h / 2, 0]} size={[w, h, .5]} r={.07} color={color} />
    {Array.from({length: 4}, (_, i) => <Cy key={i} at={[-w * .36 + i * w * .24, h - .18, .28]} r={.045} h={.14} turn={[Math.PI / 2, 0, 0]} color="#6A3E1E" />)}
    <RB at={[0, h * .24, .256]} size={[w * .28, h * .48, .02]} color="#5A2E18" />
    {[-1, 1].map(k => <RB key={k} at={[k * w * .3, h * .55, .256]} size={[w * .18, h * .18, .02]} color="#2A8AA8" />)}
  </group>;
}
/** A cacao pod, ripe yellow or red. */
export function Pod({at, s = 1, color = '#E8A020', turn = .5}: {at: V; s?: number; color?: string; turn?: number}) {
  return <group position={at} scale={s} rotation={[0, 0, turn]}>
    <Orb at={[0, 0, 0]} r={.1} scale={[1, 1.7, 1]} color={color} rough={.55} />
    {[-.045, 0, .045].map(x => <Orb key={x} at={[x, 0, .085]} r={.012} scale={[.7, 9, .6]} color="#A8601A" line={0} />)}
    <Cy at={[0, .18, 0]} r={.014} h={.05} color="#5E7A2A" />
  </group>;
}
export function Basket({at}: {at: V}) {
  return <group position={at}>
    <Cy at={[0, .13, 0]} r={.19} top={.27} h={.26} color="#B8884A" />
    <Ring at={[0, .26, 0]} r={.27} thick={.022} turn={[Math.PI / 2, 0, 0]} color="#8A6030" />
    <Pod at={[-.1, .32, 0]} color="#E8A020" turn={1} /><Pod at={[.1, .33, .04]} color="#C8402A" turn={-.8} /><Pod at={[0, .39, -.05]} color="#D89028" turn={.2} />
  </group>;
}
export function MexicoMarket() {
  return <>
    <mesh rotation={[-Math.PI / 2, 0, 0]} receiveShadow><planeGeometry args={[40, 40]} /><meshStandardMaterial color="#D89A5A" roughness={.9} /></mesh>
    <Adobe at={[-1.55, 0, -1.9]} color="#E8834A" h={2.1} /><Adobe at={[0, 0, -2.4]} color="#F4C25A" w={1.6} h={2.6} /><Adobe at={[1.6, 0, -1.9]} color="#D8583A" />
    <Picado y={2.55} z={-1.2} /><Picado y={3.15} z={-1.9} />
    <Cactus at={[-1.25, 0, -.7]} /><Cactus at={[1.4, 0, -.9]} s={.8} />
    <Glow at={[-1.8, 3.6, -3]} size={3.5} color="#FFD060" strength={.45} />
  </>;
}
/** A galleon on a rolling sea. `sail` moves it from right to left as it goes from 0 to 1. */
export function Galleon({t, at = [0, 0, -.6]}: {t: number; at?: V}) {
  const roll = Math.sin(t * 2.2) * .05, lift = Math.sin(t * 1.7) * .06;
  return <group position={[at[0], at[1] + lift, at[2]]} rotation={[0, 0, roll]}>
    <RB at={[0, .72, 0]} size={[1.9, .5, .6]} r={.18} color="#8A4A22" />
    <RB at={[.82, 1.08, 0]} size={[.55, .42, .55]} r={.06} color="#9A5A2A" />
    <RB at={[-.95, .9, 0]} size={[.4, .24, .45]} r={.08} turn={[0, 0, -.45]} color="#7A3E1A" />
    <RB at={[0, .99, .02]} size={[1.95, .07, .66]} color="#E8B84A" />
    {[-.5, -.15, .2, .55].map(x => <Orb key={x} at={[x, .72, .31]} r={.06} scale={[1, 1, .3]} color="#2A1A10" />)}
    {([[-.45, 2.0, .78], [.25, 2.3, .95]] as const).map(([x, top, w]) => <group key={x}>
      <Cy at={[x, (top + .9) / 2 + .2, 0]} r={.03} h={top - .5} color="#5A3418" />
      {[0, 1].map(i => <group key={i} position={[x, top - .1 - i * .5, .04]}>
        <Orb at={[0, 0, 0]} r={w / 2 * (1 - i * .08)} scale={[1, .46, .16 + Math.sin(t * 3 + i) * .02]} color="#FFF6E4" rough={.9} />
        <Cy at={[0, w * .23, .03]} r={.018} h={w * 1.05} turn={[0, 0, Math.PI / 2]} color="#5A3418" />
      </group>)}
    </group>)}
    <RB at={[.42, 2.62, 0]} size={[.34, .2, .012]} r={.004} turn={[0, 0, Math.sin(t * 6) * .12]} color="#C8323E" />
  </group>;
}
export function Sea({t}: {t: number}) {
  return <>
    <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, .3, -4]}><planeGeometry args={[40, 12]} /><meshStandardMaterial color="#1F6FA8" roughness={.35} /></mesh>
    {[[-1.3, .34, '#2A88C0'], [-.2, .22, '#3AA0D0'], [.7, .08, '#55B8E0']].map(([z, y, color], row) => <group key={row} position={[((t * (.25 + row * .1) * (row % 2 ? -1 : 1)) % .55), 0, 0]}>
      {Array.from({length: 17}, (_, i) => <Orb key={i} at={[-4.4 + i * .55, (y as number) + Math.sin(t * 2.5 + i + row) * .04, z as number]} r={.36} scale={[1.15, .55, .6]} color={color as string} rough={.3} />)}
    </group>)}
  </>;
}
