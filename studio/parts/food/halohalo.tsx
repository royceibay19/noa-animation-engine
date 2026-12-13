// The halo-halo story's things: the toppings, a wide bowl that fills up, ice, the old mongo-ya stall, the ice plant and champorado.
import React from 'react';
import {RB, Cy, Orb, Ring, Art, words} from '../props/base.tsx';
import type {V} from '../props/base.tsx';

export type Topping = 'saba' | 'langka' | 'kaong' | 'nata' | 'ube' | 'flan';
export const TOPPINGS: Topping[] = ['saba', 'langka', 'kaong', 'nata', 'ube', 'flan'];
/** One kind of topping, big enough to read on a phone. About .16 wide at s = 1. */
export function Heap({kind, at, s = 1}: {kind: Topping; at: V; s?: number}) {
  const spots: [number, number, number][] = [[-.045, 0, .01], [.045, 0, .02], [0, 0, -.04], [0, .04, .005]];
  return <group position={at} scale={s}>
    {kind === 'saba' && spots.map((p, i) => <group key={i} position={p} rotation={[.3 * (i % 2), i, .25]}><Cy at={[0, 0, 0]} r={.042} h={.032} color="#F2B92A" line={.004} /><Cy at={[0, .018, 0]} r={.016} h={.006} color="#C98318" line={0} /></group>)}
    {kind === 'langka' && spots.map((p, i) => <RB key={i} at={p} size={[.11, .028, .038]} r={.012} turn={[0, i * 1.1, .2 * (i % 3 - 1)]} color="#FFD21E" line={.004} />)}
    {kind === 'kaong' && spots.map((p, i) => <Orb key={i} at={p} r={.038} color={i % 2 ? '#3FB85A' : '#E4463A'} rough={.2} line={.004} />)}
    {kind === 'nata' && spots.map((p, i) => <RB key={i} at={p} size={[.055, .055, .055]} r={.01} turn={[0, i * .7, 0]} color="#F4FBF2" rough={.25} line={.004} />)}
    {kind === 'ube' && <><Orb at={[0, .02, 0]} r={.085} color="#8A3FB8" rough={.65} /><Orb at={[.02, .07, .01]} r={.045} color="#9B52C8" rough={.65} line={0} /></>}
    {kind === 'flan' && <><Cy at={[0, 0, 0]} r={.085} top={.07} h={.07} color="#F6C24A" rough={.3} /><Cy at={[0, .04, 0]} r={.07} h={.014} color="#8A4A12" rough={.15} line={0} /></>}
  </group>;
}
/** A wide bowl of crushed ice. `drop` gives, per topping, how far it has come: undefined = not yet, 0 = just thrown, 1 = landed. */
export function HaloBowl({at, s = 1, drop, spin = 0}: {at: V; s?: number; drop: Partial<Record<Topping, number>>; spin?: number}) {
  return <group position={at} scale={s}>
    <Cy at={[0, .02, 0]} r={.1} h={.03} color="#CFE8F4" />
    <Cy at={[0, .09, 0]} r={.17} top={.29} h={.12} color="#8ED0E8" rough={.15} />
    <Ring at={[0, .152, 0]} r={.285} thick={.014} turn={[Math.PI / 2, 0, 0]} color="#E8F8FF" />
    <Orb at={[0, .14, 0]} r={.26} scale={[1, .34, 1]} color="#FDFEFF" rough={.9} />
    <group rotation={[0, spin, 0]}>
      {TOPPINGS.map((kind, i) => {
        const u = drop[kind];
        if (u === undefined) return null;
        const a = i * 1.05 + .5, x = Math.cos(a) * .15, z = Math.sin(a) * .13, k = Math.min(1, Math.max(0, u));
        return <Heap key={kind} kind={kind} at={[x, .235 + (1 - k * k) * .8, z]} s={1 + (1 - k) * .5} />;
      })}
    </group>
  </group>;
}
/** A clear block of ice. */
export function IceBlock({at, s = 1, turn = 0}: {at: V; s?: number; turn?: number}) {
  return <group position={at} scale={s} rotation={[0, turn, 0]}>
    <RB at={[0, .16, 0]} size={[.46, .32, .34]} r={.035} color="#BEE6FA" rough={.05} metal={.15} />
    <RB at={[-.1, .2, .175]} size={[.05, .2, .006]} r={.003} color="#FFFFFF" line={0} />
    <RB at={[.0, .24, .175]} size={[.025, .1, .006]} r={.002} color="#FFFFFF" line={0} />
  </group>;
}
/** A mound of shaved ice. */
export const Crushed = ({at, s = 1}: {at: V; s?: number}) => <group position={at} scale={s}>
  <Cy at={[0, .02, 0]} r={.17} h={.035} color="#8A5A32" />
  <Orb at={[0, .08, 0]} r={.14} scale={[1, .7, 1]} color="#FDFEFF" rough={.95} />
  {[[-.07, .14, .05], [.06, .15, 0], [.0, .18, -.03]].map(([x, y, z], i) => <RB key={i} at={[x, y, z]} size={[.05, .05, .05]} r={.008} turn={[.5, i, .4]} color="#E4F6FF" line={.003} />)}
</group>;
const board = (text: string, fill: string, ink: string) => (x: CanvasRenderingContext2D, w: number, h: number) => {
  x.fillStyle = fill; x.fillRect(0, 0, w, h);
  x.strokeStyle = ink; x.lineWidth = 12; x.strokeRect(14, 14, w - 28, h - 28);
  words(x, text, w / 2, h / 2 + 4, h * .46, ink, w - 70);
};
/** The mongo-ya stall: a wooden counter under a short curtain, with its name board. `lit` false = closed and dark. */
export function MongoStall({at, lit = true}: {at: V; lit?: boolean}) {
  const wood = lit ? '#A8672E' : '#5A4638', dark = lit ? '#6A3C18' : '#362A24';
  return <group position={at}>
    {[-.78, .78].map(x => <RB key={x} at={[x, 1.02, -.2]} size={[.08, 2.04, .08]} color={dark} />)}
    <RB at={[0, 2.1, -.1]} size={[1.85, .1, .6]} color={dark} />
    <Art at={[0, .42, .335]} w={1.0} h={.3} id={`mongoya${lit ? 1 : 0}`} draw={board('MONGO-YA', lit ? '#F4E4C0' : '#8A8078', '#3A1E0A')} />
    {[-.6, -.2, .2, .6].map(x => <RB key={x} at={[x, 1.9, .18]} size={[.37, .3, .02]} r={.008} color={lit ? '#27407A' : '#2A2E40'} />)}
    <RB at={[0, .38, .15]} size={[1.6, .76, .34]} color={wood} />
    <RB at={[0, .78, .17]} size={[1.72, .06, .44]} color={dark} />
    {[-.4, 0, .4].map(x => <RB key={x} at={[x, .38, .325]} size={[.02, .66, .006]} r={.002} color={dark} line={0} />)}
  </group>;
}
/** A glass jar of sweet mung beans. */
export function Beans({at, s = 1}: {at: V; s?: number}) {
  return <group position={at} scale={s}>
    <Cy at={[0, .09, 0]} r={.11} h={.18} color="#6E7A2A" rough={.35} />
    {Array.from({length: 14}, (_, i) => <Orb key={i} at={[Math.cos(i * 2.4) * .075, .185 + (i % 3) * .008, Math.sin(i * 2.4) * .075]} r={.022} color={i % 2 ? '#8A9A34' : '#B0A848'} line={0} />)}
    <Ring at={[0, .19, 0]} r={.112} thick={.012} turn={[Math.PI / 2, 0, 0]} color="#E8F8FF" />
  </group>;
}
/** A small jar with sugar, or a can of milk. */
export function Tin({at, label, color, s = 1}: {at: V; label: string; color: string; s?: number}) {
  return <group position={at} scale={s}>
    <Cy at={[0, .1, 0]} r={.085} h={.2} color={color} rough={.35} />
    <Cy at={[0, .21, 0]} r={.092} h={.022} color="#D8D8E0" metal={.7} rough={.3} />
    <Art at={[0, .1, .087]} w={.14} h={.08} id={`tin${label}`} draw={board(label, '#FFF8EA', '#3A1E0A')} />
  </group>;
}
/** The ice plant: a brick building with tall chimneys and ice blocks coming out on a ramp. */
export function IcePlant({at, t}: {at: V; t: number}) {
  return <group position={at}>
    <RB at={[0, .75, 0]} size={[2.3, 1.5, .5]} color="#B8583A" />
    <RB at={[0, 1.55, 0]} size={[2.42, .12, .6]} color="#E8DCC0" />
    {[-.75, .75].map(x => <group key={x}><Cy at={[x, 2.05, -.05]} r={.14} top={.11} h={.9} color="#8A4430" /><Cy at={[x, 2.52, -.05]} r={.15} h={.08} color="#E8DCC0" />
      {[0, 1, 2].map(i => {const u = (t * .5 + i / 3) % 1; return <Orb key={i} at={[x + u * .25, 2.62 + u * .6, -.05]} r={.07 + u * .1} color="#F4F4F8" rough={1} line={0} />;})}</group>)}
    <Art at={[0, 1.28, .262]} w={1.45} h={.34} id="planta" draw={board('PLANTA NG YELO', '#F4E4C0', '#3A1E0A')} />
    {[-.78, .78].map(x => <RB key={x} at={[x, .72, .256]} size={[.36, .42, .02]} color="#6AB0D8" />)}
    <RB at={[0, .48, .258]} size={[.66, .96, .02]} color="#2A2420" />
    <RB at={[0, .14, .62]} size={[.6, .05, .8]} turn={[.16, 0, 0]} color="#A8672E" />
    {[0, 1].map(i => {const u = (t * .45 + i * .5) % 1; return <IceBlock key={i} at={[0, .18 - u * .12, .3 + u * .7]} s={.62} />;})}
  </group>;
}
/** A bowl of champorado with a swirl of milk. */
export function Champorado({at, s = 1}: {at: V; s?: number}) {
  return <group position={at} scale={s}>
    <Cy at={[0, .02, 0]} r={.26} h={.02} color="#FFF4DC" />
    <Cy at={[0, .1, 0]} r={.13} top={.23} h={.14} color="#E8E4DA" rough={.3} />
    <Cy at={[0, .172, 0]} r={.215} h={.01} color="#4A2410" rough={.25} line={0} />
    <Ring at={[0, .175, 0]} r={.228} thick={.015} turn={[Math.PI / 2, 0, 0]} color="#D8402A" />
    <Ring at={[0, .182, 0]} r={.11} thick={.022} arc={4.4} turn={[-Math.PI / 2, 0, 0]} color="#FFF6E4" />
    <Ring at={[.01, .184, 0]} r={.045} thick={.018} arc={4.4} turn={[-Math.PI / 2, 0, 2]} color="#FFF6E4" />
    <Cy at={[.18, .3, -.06]} r={.013} h={.3} turn={[0, 0, -.6]} color="#D8D8E0" metal={.8} rough={.25} />
  </group>;
}
