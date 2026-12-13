// The small things the champorado story names: cacao, corn, the clay pot, sticky rice, dried fish, a noodle plate and rain outside.
import React from 'react';
import {Cy, Orb, Ring, Lines, RB, Art, words} from '../../parts/props/base.tsx';
import type {V} from '../../parts/props/base.tsx';
import {Turned} from '../../parts/places/kit3d.tsx';
import {dice} from '../../lib/noise.ts';

const Plain = ({at, s = 1, children}: {at: V; s?: number; children: React.ReactNode}) => <Lines.Provider value={false}><group position={at} scale={s}>{children}</group></Lines.Provider>;
const Bean = ({at, turn = 0}: {at: V; turn?: number}) => <group position={at} rotation={[.3, turn, .2]}><Orb at={[0, 0, 0]} r={.036} scale={[1.45, .75, 1]} color={Math.round(turn * 3) % 2 ? '#6A3216' : '#8A4620'} rough={.4} line={.004} /></group>;

/** Cacao beans falling into a heap, from `from` seconds; `n` of them. */
export function BeanRain({t, from, at, n = 34, high = 1.4}: {t: number; from: number; at: V; n?: number; high?: number}) {
  const r = dice(5);
  return <Plain at={at}>{Array.from({length: n}, (_, i) => {
    const a = r() * 7, rad = Math.sqrt(r()) * .22, land = (1 - rad / .22) * .09 + (i % 3) * .012, u = (t - from - i * .035) / .45;
    return u < 0 ? null : <Bean key={i} at={[Math.cos(a) * rad, Math.max(land, high * (1 - u * u)), Math.sin(a) * rad]} turn={a} />;
  })}</Plain>;
}
/** Beans hopping in an arc from one hand to another, again and again: paying. */
export function PayBeans({t, from, a, b}: {t: number; from: number; a: V; b: V}) {
  return <Plain at={[0, 0, 0]}>{Array.from({length: 7}, (_, i) => {
    const u = (t - from - i * .16) / .6;
    if (u < 0) return null;
    const k = Math.min(1, u), p = a.map((v, j) => v + (b[j] - v) * k) as V;
    return <group key={i} scale={1}><Bean at={[p[0], p[1] + Math.sin(k * Math.PI) * .45 - (u > 1 ? i * .006 : 0), p[2]]} turn={i + k * 4} /></group>;
  })}</Plain>;
}
export function Corn({at, s = 1, turn = 0}: {at: V; s?: number; turn?: number}) {
  return <Plain at={at} s={s}><group rotation={[0, 0, turn]}>
    <Cy at={[0, 0, 0]} r={.075} top={.035} h={.36} color="#F6C21E" rough={.5} line={.006} />
    {Array.from({length: 60}, (_, i) => {const row = Math.floor(i / 10), a = (i % 10) * .628 + row * .3, y = -.15 + row * .058, rad = .076 - row * .0065;
      return <Orb key={i} at={[Math.cos(a) * rad, y, Math.sin(a) * rad]} r={.022 - row * .0012} color={i % 3 ? '#FFD22E' : '#E8AC10'} rough={.4} line={0} />;})}
    {[-1, 1].map(k => <group key={k} position={[k * .07, -.11, 0]} rotation={[0, 0, -k * .5]}><Orb at={[0, 0, 0]} r={.05} scale={[.6, 2.6, 1]} color="#6A9A34" line={.004} /></group>)}
  </group></Plain>;
}
/** A clay pot of thick champurrado with a wooden whisk, steaming. */
export function ChocoPot({at, t, s = 1}: {at: V; t: number; s?: number}) {
  return <Plain at={at} s={s}>
    <Turned at={[0, 0, 0]} profile={[[.01, 0], [.15, 0], [.25, .12], [.26, .22], [.18, .34], [.2, .38], [.17, .39]]} color="#9A4A2A" rough={.5} />
    <Ring at={[0, .2, 0]} r={.262} thick={.012} turn={[Math.PI / 2, 0, 0]} color="#F4E0B0" />
    <Cy at={[0, .37, 0]} r={.175} h={.012} color="#4A2008" rough={.2} line={0} />
    <group position={[.06, .5, 0]} rotation={[0, t * 4, -.3]}><Cy at={[0, 0, 0]} r={.017} h={.46} color="#B8783E" line={.004} />
      {[0, 1, 2, 3, 4, 5].map(i => <Cy key={i} at={[Math.cos(i) * .045, -.16, Math.sin(i) * .045]} r={.012} h={.09} color="#8A5424" line={0} />)}</group>
    {[0, 1, 2, 3].map(i => {const u = (t * .5 + i * .25) % 1; return <mesh key={i} position={[Math.sin(u * 6 + i) * .07, .44 + u * .42, .02]}><sphereGeometry args={[.035 + u * .05, 14, 10]} /><meshBasicMaterial color="#FFF8EE" transparent opacity={.34 * (1 - u)} depthWrite={false} /></mesh>;})}
  </Plain>;
}
/** A wooden bowl heaped with sticky rice, beside a labelled sack. */
export function StickyRice({at, s = 1}: {at: V; s?: number}) {
  const r = dice(12);
  return <Plain at={at} s={s}>
    <Turned at={[0, 0, 0]} profile={[[.01, 0], [.13, 0], [.23, .12], [.25, .14]]} color="#A8672E" rough={.6} />
    <Orb at={[0, .12, 0]} r={.22} scale={[1, .55, 1]} color="#FBF6E8" rough={.7} line={0} />
    {Array.from({length: 190}, (_, i) => {const a = i * 2.4, u = Math.sqrt(r()), y = .12 + Math.sqrt(Math.max(0, 1 - u * u)) * .12;
      return <mesh key={i} position={[Math.cos(a) * u * .215, y + .006, Math.sin(a) * u * .215]} rotation={[r(), r() * 6, r()]} scale={[.022, .009, .01]}><sphereGeometry args={[1, 8, 6]} /><meshStandardMaterial color={i % 4 ? '#FFFDF4' : '#EFE6CC'} roughness={.5} /></mesh>;})}
    <group position={[-.38, 0, -.06]} rotation={[0, .25, 0]}>
      <Turned at={[0, 0, 0]} profile={[[.01, 0], [.16, 0], [.19, .2], [.16, .34], [.09, .38], [.12, .44], [.01, .42]]} color="#E8D0A0" rough={.95} />
      <Art at={[0, .19, .195]} w={.32} h={.13} id="malagkit" draw={(x, w, h) => {x.fillStyle = '#FFF8EA'; x.fillRect(0, 0, w, h); words(x, 'MALAGKIT', w / 2, h / 2, h * .62, '#A8321E', w * .9);}} />
    </group>
  </Plain>;
}
/** Dried fish on a plate. */
export function Tuyo({at, s = 1}: {at: V; s?: number}) {
  return <Plain at={at} s={s}>
    <Cy at={[0, .012, 0]} r={.25} h={.024} color="#F4EEDF" rough={.25} />
    <Ring at={[0, .026, 0]} r={.235} thick={.008} turn={[Math.PI / 2, 0, 0]} color="#3A6AB8" />
    {[[-.09, -.3], [0, .12], [.095, -.12]].map(([z, a], i) => <group key={i} position={[0, .048 + i * .007, z]} rotation={[0, a, 0]}>
      <Orb at={[0, 0, 0]} r={.07} scale={[2.2, .3, .62]} color={['#C8862E', '#B87224', '#D8983A'][i]} metal={.45} rough={.35} line={.005} />
      <Orb at={[.04, .012, 0]} r={.05} scale={[2.2, .16, .2]} color="#8A5018" line={0} />
      <group position={[-.175, 0, 0]}>{[-1, 1].map(k => <group key={k} rotation={[0, k * .5, 0]}><Orb at={[-.03, 0, 0]} r={.03} scale={[1.7, .25, .55]} color="#9A601C" line={.004} /></group>)}</group>
      <Orb at={[.115, .022, .016]} r={.014} color="#FFF4D0" line={.003} /><Orb at={[.118, .032, .018]} r={.007} color="#1A0C04" line={0} />
    </group>)}
  </Plain>;
}
/** A plate of pancit, for the next video. */
export function Pancit({at, s = 1}: {at: V; s?: number}) {
  const r = dice(44);
  return <Plain at={at} s={s}>
    <Cy at={[0, .012, 0]} r={.3} h={.024} color="#F4EEDF" rough={.25} />
    <Ring at={[0, .026, 0]} r={.285} thick={.01} turn={[Math.PI / 2, 0, 0]} color="#D8402A" />
    <Orb at={[0, .03, 0]} r={.21} scale={[1, .42, 1]} color="#D8983A" line={0} />
    {Array.from({length: 46}, (_, i) => {const u = Math.sqrt(r()) * .19, a = r() * 7, y = .045 + Math.sqrt(Math.max(0, 1 - (u / .21) ** 2)) * .065;
      return <group key={i} position={[Math.cos(a) * u, y, Math.sin(a) * u]} rotation={[Math.PI / 2 + r() * .4 - .2, 0, r() * 7]}><Ring at={[0, 0, 0]} r={.04 + r() * .03} thick={.007} arc={3 + r() * 2} color={i % 3 ? '#F2C056' : '#E8A838'} /></group>;})}
    {Array.from({length: 14}, (_, i) => {const a = i * 2.4, u = .04 + (i % 4) * .035;
      return <RB key={i} at={[Math.cos(a) * u, .12, Math.sin(a) * u]} size={[.045, .016, .022]} turn={[0, a, .2]} r={.006} color={['#E8702A', '#5CA83E', '#C8862E'][i % 3]} line={.003} />;})}
    {[-.05, .08].map((x, i) => <Cy key={x} at={[x, .135, .04 - i * .08]} r={.045} h={.018} color="#C8E070" rough={.3} line={.003} />)}
  </Plain>;
}
/** Rain that falls only outside the kitchen. */
export function RainOutside({t}: {t: number}) {
  const r = dice(31);
  return <>{Array.from({length: 420}, (_, i) => {const x = (r() - .5) * 15, z = -6 + r() * 13, y = ((r() * 7 - t * (7 + r() * 2)) % 7 + 7) % 7;
    return Math.abs(x) < 2.35 && z > -1.75 && z < 3.3 ? null : <mesh key={i} position={[x, y, z]} rotation={[0, 0, .1]}><planeGeometry args={[.01, .28]} /><meshBasicMaterial color="#B9C8FF" transparent opacity={.45} depthWrite={false} /></mesh>;})}</>;
}
const wrap = (inside: string) => `<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="1800" viewBox="0 0 400 600">${inside}</svg>`;
export const heart = wrap('<path d="M200 440 C40 330 30 200 120 170 C170 155 200 195 200 215 C200 195 230 155 280 170 C370 200 360 330 200 440 Z" fill="#FF4A6A" stroke="#241612" stroke-width="22" stroke-linejoin="round"/>');
