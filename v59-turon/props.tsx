// Aling Nena's store and kitchen, in the same rounded, outlined, labelled style as the heist props.
import React from 'react';
import {CylinderGeometry, BufferGeometry, BufferAttribute, BackSide} from 'three';
import {RB, Cy, Orb, Ring, Art, words, INK} from '../v59-heist/props/base.tsx';
import type {V} from '../v59-heist/props/base.tsx';
import {Heap} from '../v58-bananacue/kit.tsx';
import {LeafPlate} from '../v58-turon/food.tsx';
import {dice} from '../v58-balut/noise.ts';

const PACKS = ['#E8463A', '#2A8AE0', '#F2B01E', '#2FA55A', '#9A4AC8', '#E86A1E'];

/** A glass candy jar with a red lid. */
export function CandyJar({at, s = 1, seed = 1}: {at: V; s?: number; seed?: number}) {
  const r = dice(seed);
  return <group position={at} scale={s}>
    {Array.from({length: 22}, (_, i) => <Orb key={i} at={[(r() - .5) * .13, .025 + r() * .13, (r() - .5) * .13]} r={.028} color={PACKS[i % 6]} line={.003} rough={.3} />)}
    <mesh position={[0, .105, 0]}><cylinderGeometry args={[.1, .1, .21, 24]} /><meshStandardMaterial color="#DDF2FF" transparent opacity={.28} roughness={.05} metalness={.2} /></mesh>
    <Cy at={[0, .23, 0]} r={.08} h={.045} color="#D8342A" rough={.35} />
  </group>;
}
/** A soy sauce, vinegar or soft drink bottle with a label. */
export function Bottle({at, color, label}: {at: V; color: string; label: string}) {
  return <group position={at}>
    <Cy at={[0, .11, 0]} r={.05} h={.22} color={color} rough={.2} />
    <Cy at={[0, .26, 0]} r={.048} top={.018} h={.08} color={color} rough={.2} />
    <Cy at={[0, .315, 0]} r={.022} h={.035} color="#E8C030" />
    <Art at={[0, .11, .053]} w={.085} h={.09} id={'bottle' + label} px={128} draw={(x, W, H) => {x.fillStyle = '#FFF8E8'; x.fillRect(0, 0, W, H); words(x, label, W / 2, H / 2, H * .36, '#B01818', W * .92);}} />
  </group>;
}
/** Strips of snack packs hanging from the roof of the store. */
export function Sachets({at, seed = 1}: {at: V; seed?: number}) {
  return <group position={at}>
    {[0, 1, 2, 3, 4].map(i => <group key={i} position={[(i % 2) * .008, -i * .125, 0]}>
      <RB at={[0, 0, 0]} size={[.13, .115, .03]} color={PACKS[(i + seed) % 6]} />
      <RB at={[0, 0, .018]} size={[.085, .045, .004]} color="#FFF4D0" line={0} />
    </group>)}
  </group>;
}
/** The whole sari-sari store behind the counter: posts, shelves full of goods, awning and sign. Front is toward +z. */
export function Store({at}: {at: V}) {
  return <group position={at}>
    <RB at={[0, 1.35, -.14]} size={[2.34, 2.7, .1]} color="#2FA08A" />
    <RB at={[0, 1.55, -.07]} size={[2.14, 1.5, .04]} color="#6A3E1E" />
    {[-1.14, 1.14].map(x => <RB key={x} at={[x, 1.35, .08]} size={[.11, 2.7, .34]} color="#B97A3C" />)}
    {[.86, 1.34, 1.84].map(y => <RB key={y} at={[0, y, .06]} size={[2.16, .045, .3]} color="#9A6232" />)}
    {[-.9, -.66, .68, .92].map((x, i) => <CandyJar key={x} at={[x, .885, .08]} seed={i + 2} />)}
    {['TOYO', 'SUKA', 'PATIS', 'COLA', 'SOFT', 'TOYO', 'SUKA', 'COLA'].map((l, i) => <Bottle key={i} at={[-.9 + i * .26 + (i > 3 ? .02 : 0), 1.365, .08]} color={['#4A2210', '#E8E4C0', '#A86A1E', '#7A1810', '#E8761E'][i % 5]} label={l} />)}
    {Array.from({length: 9}, (_, i) => <group key={i} position={[-.9 + i * .225, 1.99, .08]}>
      <RB at={[0, 0, 0]} size={[.17, .24, .12]} color={PACKS[i % 6]} />
      <Art at={[0, 0, .064]} w={.13} h={.08} id={'pack' + i} px={128} draw={(x, W, H) => {x.fillStyle = '#FFF8E0'; x.fillRect(0, 0, W, H); words(x, ['MANI', 'KENDI', 'KAPE', 'GATAS', 'CHIPS'][i % 5], W / 2, H / 2, H * .55, INK, W * .9);}} />
    </group>)}
    <Sachets at={[-.98, 2.2, .26]} seed={0} /><Sachets at={[.98, 2.2, .26]} seed={3} />
    {Array.from({length: 11}, (_, i) => <group key={i} position={[-1.1 + i * .22, 2.43, .34]}>
      <RB at={[0, 0, 0]} size={[.22, .035, .5]} turn={[.42, 0, 0]} color={i % 2 ? '#FFF4E4' : '#E0392E'} />
      <Cy at={[0, -.115, .235]} r={.11} h={.02} turn={[Math.PI / 2, 0, 0]} color={i % 2 ? '#FFF4E4' : '#E0392E'} />
    </group>)}
    <RB at={[0, 2.78, .14]} size={[2.05, .34, .08]} color="#B01E18" />
    <Art at={[0, 2.78, .182]} w={1.95} h={.27} id="store-sign" px={768} draw={(x, W, H) => {x.fillStyle = '#C9241C'; x.fillRect(0, 0, W, H); words(x, 'TINDAHAN NI ALING NENA', W / 2, H / 2, H * .62, '#FFF6D8', W * .94);}} />
  </group>;
}
/** A wooden counter with plank front and two paper price signs. Its top is at y. */
export function Counter({at = [0, 0, 0], y = .78, w = 2.1, tags = true}: {at?: V; y?: number; w?: number; tags?: boolean}) {
  return <group position={at}>
    <RB at={[0, y - .035, 0]} size={[w, .07, .72]} color="#E0A258" rough={.45} />
    <RB at={[0, (y - .07) / 2, .28]} size={[w - .1, y - .07, .06]} color="#A86A34" />
    {Array.from({length: 7}, (_, i) => <RB key={i} at={[-w / 2 + .2 + i * (w - .4) / 6, (y - .07) / 2, .315]} size={[.018, y - .12, .012]} color="#7A4620" line={0} />)}
    {tags && ([['TURON ₱15', -.58], ['BAWAL UTANG', .58]] as const).map(([text, x]) => <group key={text} position={[x, y - .27, .335]} rotation={[0, 0, x * .06]}>
      <RB at={[0, 0, 0]} size={[.5, .2, .015]} color="#FFF2CC" />
      <Art at={[0, 0, .01]} w={.46} h={.16} id={text} px={384} draw={(c, W, H) => {c.fillStyle = '#FFF2CC'; c.fillRect(0, 0, W, H); words(c, text, W / 2, H / 2, H * .5, '#B01818', W * .92);}} />
    </group>)}
  </group>;
}
/** One smooth banana shape: thick in the middle, thin at the ends, curved. `grow` makes the slightly bigger copy used as its outline. */
const bananas = new Map<number, BufferGeometry>();
function banana(grow: number) {
  let g = bananas.get(grow);
  if (!g) {
    g = new CylinderGeometry(1, 1, .3 + grow * 2, 16, 40, false);
    const p = g.attributes.position as BufferAttribute;
    for (let i = 0; i < p.count; i++) {
      const u = Math.max(-1, Math.min(1, p.getY(i) / (.15 + grow))), fat = .048 * Math.pow(Math.max(0, 1 - Math.pow(Math.abs(u), 4)), .5) + .012 + grow;
      p.setXYZ(i, u * (.15 + grow), -p.getX(i) * fat, p.getZ(i) * fat + u * u * .055 - .02);
    }
    g.computeVertexNormals();
    bananas.set(grow, g);
  }
  return g;
}
/** One ripe saba in its peel, with a stem and a dark tip. Lies along x. */
export function RipeSaba({at, turn = 0, s = 1}: {at: V; turn?: number; s?: number}) {
  return <group position={at} rotation={[0, turn, 0]} scale={s}>
    <mesh geometry={banana(0)} castShadow receiveShadow><meshStandardMaterial color="#FFCE1E" roughness={.45} /></mesh>
    <mesh geometry={banana(.006)}><meshBasicMaterial color={INK} side={BackSide} /></mesh>
    <Orb at={[.16, 0, .035]} r={.02} scale={[1.5, .9, .9]} color="#6A8A1E" line={.004} />
    <Orb at={[-.155, 0, .035]} r={.013} color="#4A2A10" line={.003} />
  </group>;
}
/** A bunch of ripe saba on a leaf. */
export function SabaBunch({at, s = 1}: {at: V; s?: number}) {
  return <group position={at} scale={s}>
    <LeafPlate at={[0, 0, 0]} r={.27} turn={.2} />
    {[0, 1, 2, 3].map(i => <RipeSaba key={i} at={[-.01 + (i % 2) * .03, .085 + (i === 3 ? .075 : 0), -.11 + (i % 3) * .11]} turn={-.2 + i * .13} s={1.15} />)}
  </group>;
}
/** A kitchen knife lying flat, point toward -x. */
export function Knife({at, turn = 0}: {at: V; turn?: number}) {
  return <group position={at} rotation={[0, turn, 0]}>
    <RB at={[-.1, 0, 0]} size={[.24, .012, .055]} r={.005} color="#D8E0E8" metal={.9} rough={.2} />
    <RB at={[.09, 0, 0]} size={[.14, .03, .042]} color="#3A2418" />
    {[.06, .12].map(x => <Orb key={x} at={[x, .017, 0]} r={.007} color="#E8C030" line={0} />)}
  </group>;
}
export function SugarBowl({at}: {at: V}) {
  return <group position={at}>
    <LeafPlate at={[0, 0, 0]} r={.22} />
    <Cy at={[0, .08, 0]} r={.12} top={.17} h={.11} color="#F4EEE0" rough={.3} />
    <Ring at={[0, .136, 0]} r={.165} thick={.012} turn={[Math.PI / 2, 0, 0]} color="#2A6AC8" />
    <Heap at={[0, .13, 0]} r={.14} color="#A9601A" grain="#E8AA4E" />
  </group>;
}
export function Langka({at, n = 16}: {at: V; n?: number}) {
  return <group position={at}>
    <LeafPlate at={[0, 0, 0]} r={.2} turn={.6} />
    {Array.from({length: n}, (_, i) => <Orb key={i} at={[Math.cos(i * 2.4) * .12 * ((i % 4) / 3), .06 + (i % 3) * .022, Math.sin(i * 2.4) * .09 * ((i % 4) / 3)]} r={1} scale={[.062, .022, .028]} color={i % 2 ? '#FFC400' : '#FFDC50'} line={0} rough={.35} />)}
  </group>;
}
/** A gas stove with a black pan of hot oil. The pan's oil is at y + .23. */
export function Stove({at, t, hot = 1}: {at: V; t: number; hot?: number}) {
  return <group position={at}>
    <RB at={[0, .05, 0]} size={[.86, .1, .6]} color="#C8D0DA" metal={.7} rough={.35} />
    {[-.28, .28].map(x => <Cy key={x} at={[x, .05, .32]} r={.035} h={.04} turn={[Math.PI / 2, 0, 0]} color="#22222A" />)}
    {Array.from({length: 12}, (_, i) => {const a = i / 12 * Math.PI * 2, f = .7 + .3 * Math.sin(t * 19 + i * 2);
      return <mesh key={i} position={[Math.cos(a) * .24, .13 + f * .015 * hot, Math.sin(a) * .18]} scale={[.022, .05 * f * hot + .001, .022]}><sphereGeometry args={[1, 10, 8]} /><meshBasicMaterial color={i % 2 ? '#4AA8FF' : '#FFB030'} toneMapped={false} /></mesh>;})}
    <Cy at={[0, .19, 0]} r={.3} top={.39} h={.08} color="#2A2A32" metal={.6} rough={.4} />
    <Ring at={[0, .232, 0]} r={.385} thick={.018} turn={[Math.PI / 2, 0, 0]} color="#14141A" metal={.6} />
    <RB at={[.56, .22, 0]} size={[.34, .045, .07]} color="#5A3418" />
    <mesh position={[0, .233, 0]} rotation={[-Math.PI / 2, 0, 0]}><circleGeometry args={[.37, 40]} /><meshStandardMaterial color="#E8A012" roughness={.08} metalness={.35} emissive="#5A2E00" /></mesh>
    {Array.from({length: 40}, (_, i) => {const u = (t * (1.4 + (i % 5) * .25) + i * .37) % 1, a = i * 2.4, r = .06 + ((i * 7) % 11) / 11 * .29;
      return <mesh key={i} position={[Math.cos(a) * r, .24, Math.sin(a) * r * .95]} scale={(.006 + u * .018) * hot}><sphereGeometry args={[1, 10, 8]} /><meshStandardMaterial color="#FFE9A0" transparent opacity={.85 * (1 - u * .6)} roughness={.1} /></mesh>;})}
  </group>;
}
/** A framed board with a painted map of southern Luzon and a pin on each place named. */
export function PlaceMap({at, pins}: {at: V; pins: {name: string; x: number; y: number; on: boolean}[]}) {
  return <group position={at}>
    <RB at={[0, 0, 0]} size={[1.62, 1.3, .08]} color="#8A5426" />
    <Art at={[0, 0, .045]} w={1.48} h={1.16} id="luzon-south" px={640} draw={(x, W, H) => {
      x.fillStyle = '#3FA8E0'; x.fillRect(0, 0, W, H);
      x.fillStyle = '#FFD84A'; x.strokeStyle = INK; x.lineWidth = 7; x.lineJoin = 'round';
      x.beginPath();
      [[.22, 0], [.62, 0], [.6, .2], [.52, .3], [.7, .42], [.74, .56], [.94, .7], [.9, .84], [.72, .72], [.6, .8], [.5, .66], [.38, .76], [.2, .68], [.16, .5], [.3, .46], [.36, .34], [.26, .22]]
        .forEach(([u, v], i) => i ? x.lineTo(u * W, v * H) : x.moveTo(u * W, v * H));
      x.closePath(); x.fill(); x.stroke();
      words(x, 'LUZON', W * .8, H * .14, H * .09, '#fff', W * .3);
    }} />
    {pins.filter(p => p.on).map(p => <group key={p.name} position={[p.x, p.y, .06]}>
      <Cy at={[0, .03, .02]} r={.004} top={.025} h={.08} color="#B01810" />
      <Orb at={[0, .1, .02]} r={.045} color="#E8301E" rough={.25} />
      <RB at={[0, -.065, .02]} size={[.4, .105, .025]} color="#FFFDF2" />
      <Art at={[0, -.065, .035]} w={.37} h={.085} id={'pin' + p.name} px={256} draw={(c, W, H) => {c.fillStyle = '#FFFDF2'; c.fillRect(0, 0, W, H); words(c, p.name, W / 2, H / 2, H * .72, INK, W * .95);}} />
    </group>)}
  </group>;
}
/** A market stall with a striped roof and baskets of fruit. */
export function Stall({at, name, s = 1}: {at: V; name: string; s?: number}) {
  return <group position={at} scale={s}>
    {[-.48, .48].map(x => <Cy key={x} at={[x, .7, 0]} r={.03} h={1.4} color="#9A6232" />)}
    <RB at={[0, .55, .05]} size={[1.1, .09, .5]} color="#C98A48" />
    <RB at={[0, .27, .1]} size={[1.04, .5, .36]} color="#8A5426" />
    {Array.from({length: 6}, (_, i) => <RB key={i} at={[-.5 + i * .2, 1.42, .14]} size={[.2, .04, .62]} turn={[.34, 0, 0]} color={i % 2 ? '#FFF4E4' : '#2A9A5A'} />)}
    <RB at={[0, 1.64, 0]} size={[.9, .22, .05]} color="#FFE070" />
    <Art at={[0, 1.64, .03]} w={.86} h={.18} id={'stall' + name} px={384} draw={(x, W, H) => {x.fillStyle = '#FFE070'; x.fillRect(0, 0, W, H); words(x, name, W / 2, H / 2, H * .68, INK, W * .92);}} />
    {['#FFB020', '#E8463A', '#7AC030'].map((c, k) => <group key={c} position={[-.34 + k * .34, .65, .12]}>
      <Cy at={[0, 0, 0]} r={.1} top={.14} h={.11} color="#B07838" />
      {Array.from({length: 7}, (_, i) => <Orb key={i} at={[Math.cos(i) * .07 * (i ? 1 : 0), .07 + (i ? 0 : .045), Math.sin(i) * .06 * (i ? 1 : 0)]} r={.048} color={c} line={.003} />)}
    </group>)}
  </group>;
}
/** A school front with a flag. */
export function School({at, s = 1}: {at: V; s?: number}) {
  return <group position={at} scale={s}>
    <RB at={[0, .6, 0]} size={[1.3, 1.2, .3]} color="#F4D078" />
    <Cy at={[0, 1.36, 0]} r={.9} top={.02} h={.34} sides={4} turn={[0, Math.PI / 4, 0]} color="#C9402C" />
    {[-.42, 0, .42].map(x => [.82, .42].map(y => !(x === 0 && y < .6) && <RB key={x + ',' + y} at={[x, y, .16]} size={[.26, .24, .02]} color="#7AC4F0" rough={.2} />))}
    <RB at={[0, .27, .16]} size={[.28, .54, .03]} color="#6A3E1E" />
    <RB at={[0, 1.06, .17]} size={[.86, .16, .03]} color="#FFF8E8" />
    <Art at={[0, 1.06, .19]} w={.82} h={.13} id="school-sign" px={384} draw={(x, W, H) => {x.fillStyle = '#FFF8E8'; x.fillRect(0, 0, W, H); words(x, 'PAARALAN', W / 2, H / 2, H * .75, '#1A3A8A', W * .9);}} />
    <Cy at={[.76, .9, .1]} r={.014} h={1.8} color="#C8D0DA" metal={.7} />
    <RB at={[.93, 1.66, .1]} size={[.32, .1, .012]} color="#1A4AB8" /><RB at={[.93, 1.56, .1]} size={[.32, .1, .012]} color="#D8281E" />
  </group>;
}
