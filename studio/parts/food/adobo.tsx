// The adobo story's things: bowls of adobo, a clay pot on a wood fire, an old book and a glass of halo-halo.
import React from 'react';
import {RB, Cy, Orb, Ring, Art, words} from '../props/base.tsx';
import type {V} from '../props/base.tsx';
import {Glow} from '../set.tsx';
import {LeafPlate} from './food.tsx';

export type Kind = 'toyo' | 'puti' | 'gata';
const LOOK: Record<Kind, {sauce: string; meat: string; top: string}> = {
  toyo: {sauce: '#4A210C', meat: '#8A4418', top: '#B0662A'},
  puti: {sauce: '#C79A48', meat: '#C98F45', top: '#EBC478'},
  gata: {sauce: '#F4E6C4', meat: '#C07A34', top: '#E0A250'},
};
/** Chunks in their sauce with bay leaves and peppercorns. */
function Stew({y, r, kind}: {y: number; r: number; kind: Kind}) {
  const c = LOOK[kind];
  return <group position={[0, y, 0]}>
    <Cy at={[0, 0, 0]} r={r} h={.014} color={c.sauce} rough={.2} line={0} />
    {[[-.45, -.2], [.1, -.45], [.48, 0], [-.1, .12], [-.5, .35], [.25, .42]].map(([x, z], i) => <group key={i} position={[x * r, .03, z * r]} rotation={[0, i * 1.3, .15 * (i % 3 - 1)]}>
      <RB at={[0, 0, 0]} size={[r * .5, r * .3, r * .38]} r={r * .12} color={c.meat} rough={.35} line={.004} />
      <RB at={[0, r * .16, 0]} size={[r * .36, r * .06, r * .26]} r={r * .03} color={c.top} rough={.3} line={0} />
    </group>)}
    {[[-.15, -.3, .4], [.3, .2, -.7]].map(([x, z, a], i) => <Orb key={i} at={[x * r, r * .36, z * r]} r={1} scale={[r * .26, r * .03, r * .11]} color="#5E7A2A" line={.004} />)}
    {Array.from({length: 9}, (_, i) => <Orb key={i} at={[Math.cos(i * 2.4) * r * .66, .022, Math.sin(i * 2.4) * r * .66]} r={r * .045} color="#2A1A10" line={0} />)}
  </group>;
}
export function AdoboBowl({at, kind = 'toyo', s = 1}: {at: V; kind?: Kind; s?: number}) {
  return <group position={at} scale={s}>
    <LeafPlate at={[0, 0, 0]} r={.3} />
    <Cy at={[0, .08, 0]} r={.14} top={.21} h={.12} color="#B9532E" rough={.55} />
    <Ring at={[0, .14, 0]} r={.205} thick={.016} turn={[Math.PI / 2, 0, 0]} color="#D2703F" />
    <Stew y={.138} r={.19} kind={kind} />
  </group>;
}
/** A palayok over three stones and burning wood. */
export function Palayok({at, t, s = 1}: {at: V; t: number; s?: number}) {
  return <group position={at} scale={s}>
    {[0, 1, 2].map(i => {const a = i * 2.09 + .5; return <Orb key={i} at={[Math.cos(a) * .2, .06, Math.sin(a) * .2]} r={.085} scale={[1, .75, 1]} color="#8A8078" rough={.9} />;})}
    {[-.7, 0, .7].map((a, i) => <Cy key={i} at={[Math.sin(a) * .2, .035, Math.cos(a) * .2]} r={.032} h={.34} turn={[Math.PI / 2, 0, -a]} color="#6A3E1E" />)}
    {[0, 1, 2, 3, 4].map(i => {const h = .09 + Math.abs(Math.sin(t * 9 + i * 2)) * .07;
      return <mesh key={i} position={[(i - 2) * .05, .04 + h / 2, .12 - Math.abs(i - 2) * .02]}><coneGeometry args={[.035, h, 10]} /><meshBasicMaterial color={i % 2 ? '#FFC22A' : '#FF6A12'} toneMapped={false} /></mesh>;})}
    <Glow at={[0, .12, .25]} size={.8} color="#FF8A20" strength={.35 + Math.sin(t * 13) * .08} />
    <Orb at={[0, .3, 0]} r={.22} scale={[1, .82, 1]} color="#A4502C" rough={.75} />
    <Cy at={[0, .46, 0]} r={.14} top={.165} h={.07} color="#A4502C" rough={.75} />
    <Ring at={[0, .495, 0]} r={.162} thick={.018} turn={[Math.PI / 2, 0, 0]} color="#C0653A" />
    <Stew y={.5} r={.15} kind="puti" />
  </group>;
}
/** An open book with the 1613 entry written in it. `glow` 0 to 1 lights up the entry. */
export function OldBook({at, s = 1, glow = 0}: {at: V; s?: number; glow?: number}) {
  const lit = glow > .5;
  const page = (left: boolean) => (x: CanvasRenderingContext2D, w: number, h: number) => {
    x.fillStyle = '#EFDDAE'; x.fillRect(0, 0, w, h);
    x.strokeStyle = '#8A6A3A'; x.lineWidth = 5; x.strokeRect(24, 24, w - 48, h - 48);
    x.fillStyle = 'rgba(70,45,20,.45)';
    for (let y = 150; y < h - 60; y += 46) if (left || y < 230 || y > 470) x.fillRect(60, y, w - 120 - ((y * 7) % 90), 12);
    if (left) words(x, 'VOCABULARIO', w / 2, 90, 48, '#3A240E', w - 80);
    else {
      words(x, '1613', w / 2, 90, 56, '#3A240E');
      if (lit) {x.fillStyle = 'rgba(255,215,40,.55)'; x.fillRect(46, 245, w - 92, 210);}
      words(x, 'Adobo', w / 2, 295, 80, '#2A1606', w - 90);
      words(x, 'de los naturales', w / 2, 390, 54, '#2A1606', w - 90);
    }
  };
  return <group position={at} scale={s} rotation={[-.35, 0, 0]}>
    <RB at={[0, 0, -.03]} size={[.98, .66, .04]} r={.015} color="#5A2A18" />
    {[true, false].map(left => <group key={String(left)} position={[left ? -.232 : .232, 0, 0]} rotation={[0, left ? .09 : -.09, 0]}>
      <RB at={[0, 0, -.004]} size={[.45, .6, .024]} r={.008} color="#E4CE98" line={.004} />
      <Art at={[0, 0, .012]} w={.43} h={.58} id={`book${left ? 'L' : 'R'}${lit ? 1 : 0}`} draw={page(left)} />
    </group>)}
  </group>;
}
/** A Spanish soldier's helmet of the 1500s: a high crest and a brim that turns up front and back. */
export function Morion({at, s = 1}: {at: V; s?: number}) {
  const steel = {color: '#AEB6C2', metal: .75, rough: .32};
  return <group position={at} scale={s} rotation={[.08, 0, 0]}>
    <Orb at={[0, .02, 0]} r={.2} scale={[1, .85, .9]} {...steel} />
    <Ring at={[0, .13, 0]} r={.13} thick={.018} arc={Math.PI} {...steel} />
    <Orb at={[0, -.02, 0]} r={.3} scale={[1, .13, .7]} {...steel} />
    {[-1, 1].map(k => <Orb key={k} at={[k * .27, .035, 0]} r={.07} scale={[1, .7, .6]} {...steel} />)}
    <Orb at={[.05, .24, -.02]} r={.06} scale={[1.6, .9, .5]} color="#C8201C" rough={.8} />
  </group>;
}
/** A tall glass of halo-halo. */
export function HaloHalo({at, s = 1}: {at: V; s?: number}) {
  const layers: [string, number][] = [['#E8D8B0', .035], ['#8A2A4A', .08], ['#F2C23A', .125], ['#4A9A3A', .17], ['#C8402A', .215], ['#FFF6EC', .26]];
  return <group position={at} scale={s}>
    {layers.map(([color, y], i) => <Cy key={i} at={[0, y, 0]} r={.085 + i * .008} top={.093 + i * .008} h={.046} color={color} line={0} />)}
    <Orb at={[0, .295, 0]} r={.12} scale={[1, .6, 1]} color="#FDFBF6" rough={.9} />
    <Orb at={[.02, .39, .02]} r={.065} color="#7A3AA0" rough={.5} />
    <RB at={[-.06, .36, .04]} size={[.07, .05, .06]} r={.012} color="#F6C440" />
    <Cy at={[.09, .42, -.02]} r={.01} h={.24} turn={[0, 0, -.45]} color="#D8D8E0" metal={.8} rough={.25} />
    <mesh position={[0, .16, 0]}><cylinderGeometry args={[.142, .092, .3, 32, 1, true]} /><meshStandardMaterial color="#DDF2FF" transparent opacity={.22} roughness={.05} depthWrite={false} /></mesh>
    <Ring at={[0, .31, 0]} r={.142} thick={.008} turn={[Math.PI / 2, 0, 0]} color="#E8F8FF" />
    <Cy at={[0, .005, 0]} r={.1} h={.012} color="#CFE8F4" />
  </group>;
}
